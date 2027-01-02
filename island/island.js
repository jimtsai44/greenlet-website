(() => {
'use strict';
/* 剛更新的幾分鐘，瀏覽器可能拿到舊網頁配新程式，遊戲會停在一片藍色。版本不一樣就重新拿一次最新的。每次更新要和 index.html 的 ?v= 一起改 */
const BUILD = '114';
if ((/[?&]v=(\d+)/.exec((document.currentScript || {}).src || '') || [])[1] !== BUILD || typeof L === 'undefined' || typeof ROOM === 'undefined') {
  let again = false; try { again = sessionStorage.getItem('island-fresh') !== BUILD; sessionStorage.setItem('island-fresh', BUILD); } catch (e) { again = false; }
  if (again) { location.replace(`${location.pathname}?fresh=${Date.now()}`); return; }
  if (typeof L === 'undefined' || typeof ROOM === 'undefined') { const box = document.getElementById('toast'); box.textContent = typeof L === 'undefined' ? '遊戲正在更新，請過幾分鐘再重新打開。你的進度還在。' : L('遊戲正在更新，請過幾分鐘再重新打開。你的進度還在。'); box.classList.add('on'); return; }
} else { try { sessionStorage.removeItem('island-fresh'); } catch (e) { /* 沒關係 */ } if (/[?&]fresh=/.test(location.search)) history.replaceState(null, '', location.pathname); }

/* ---------- 遊戲資料：作物、稀有度和突變在 garden.js ---------- */
const MIN = 60e3, HOUR = 60 * MIN;
const WET = 6 * HOUR; // 澆水一次，土可以濕多久
const { CROPS, TREES, RARITY } = GARDEN, MUT = GARDEN;
const ITEMS = { ...CROPS, ...TREES };
const KEEPERS = STORY.KEEPERS; // 每間店的店員
const VILLAGERS = STORY.CAST; // 村民的行程和故事都在 story.js
const FOLK = STORY.FOLK.map(v => Object.assign(v, { folk: true })), PEOPLE = VILLAGERS.concat(FOLK), HOSTS = PEOPLE.filter(v => ABODE[v.key]); HOSTS.forEach(v => { v.place = ABODE[v.key]; }); // FOLK 是住在各處的村民
const OTHERS = [...KEEPERS, ...FOLK], TELLERS = [...VILLAGERS, ...OTHERS]; // 第一部是 VILLAGERS 的故事，第二部是 OTHERS 的
// 牧場裡的動物，點一下可以摸摸
const ANIMALS = [['cow', L('乳牛'), 2.5, 25.5], ['cow', L('乳牛'), 7.5, 26.5], ['pig', L('小豬'), 4.5, 28.5], ['pig', L('小豬'), 8.5, 24.5], ['chicken', L('母雞'), 23.5, -7.5], ['chicken', L('母雞'), 28.5, -6.5], ['chicken', L('母雞'), 25.5, -4.5],
  ['sheep', L('綿羊'), 40.5, 20.5], ['sheep', L('綿羊'), 45.5, 21.5], ['sheep', L('綿羊'), 41.5, 24.5], ['sheep', L('綿羊'), 45.5, 24.5], ['cow', L('乳牛'), 1.5, 28.5], ['chicken', L('母雞'), 22.5, -5.5], ['chicken', L('母雞'), 27.5, -8.5]]
  .map(([kind, name, x, y]) => ({ kind, name, x, y, pen: { sheep: WORLD.SHEEP, chicken: WORLD.HENS }[kind] || WORLD.COWS }));
/* ---------- 野生動物：住在草地上，沒有圍欄。袋鼠一直都在，奇異鳥很少出現 ---------- */
const GROUND = WORLD.reach(), openLand = (x, y, land = 'G') => WORLD.inWorld(x, y) && !!GROUND[WORLD.index(x, y)] && WORLD.walkable(x, y) && !WORLD.inLot(x, y) && WORLD.at(WORLD.TYPE, x, y) === land;
function wildSpot(x, y, land) { // 最靠近的空地，land 是草地或沙漠
  let best = null, bd = 1e9; for (let b = -14; b <= 14; b++) for (let a = -14; a <= 14; a++) { const d = Math.hypot(a, b), i = Math.floor(x) + a, j = Math.floor(y) + b; if (d < bd && openLand(i, j, land) && openLand(i + 1, j, land) && openLand(i - 1, j, land)) { bd = d; best = [i + .5, j + .5]; } } return best || [PLAZA.x, PLAZA.y];
}
const roam = v => Object.assign(v, { pen: [Math.floor(v.x) - 7, Math.floor(v.y) - 6, 15, 13] }); // 活動範圍
[[42, 36], [45, 37], [62, 22], [65, 20], [8, -14], [150, -36], [176, 8]].forEach(([a, b]) => { const [x, y] = wildSpot(a, b); ANIMALS.push(roam({ kind: 'kangaroo', name: L('袋鼠'), wild: true, x, y })); });
const KIWI = { every: 20 * 60e3, odds: .1, spots: [[L('東北邊的森林'), 58, -29], [L('東邊的森林'), 58, -9], [L('南邊的樹林'), 40, 32], [L('北邊的森林'), 28, -38], [L('大湖旁邊'), 62, 6]] }; // 每 20 分鐘看一次，odds 是出現的機率。用時間算，所以家人會看到同一隻
const kiwi = roam({ kind: 'kiwi', name: L('奇異鳥'), wild: true, away: true, x: 0, y: 0 }); ANIMALS.push(kiwi);
const CAMEL = { every: 20 * 60e3, odds: .35, spots: [[80, -35], [100, -60], [95, -30], [74, -50], [114, -52]] }, camels = [0, 1].map(() => roam({ kind: 'camel', name: L('駱駝'), wild: true, away: true, land: 'E', x: 0, y: 0 })); ANIMALS.push(...camels); // 沙漠裡偶爾出現的駱駝
function tickCamels() {
  const n = Math.floor(Date.now() / CAMEL.every); if (camels.turn === n) return; camels.turn = n; const away = ART.hash(n, 5, 812) >= CAMEL.odds;
  const [a, b] = CAMEL.spots[Math.floor(ART.hash(n, 6, 812) * CAMEL.spots.length)]; camels.forEach((v, i) => { v.away = away; if (away) return; [v.x, v.y] = wildSpot(a + i * 3, b + i, 'E'); v.target = null; v.path = []; v.home = [v.x, v.y]; roam(v); });
}
const around = () => ANIMALS.filter(v => !v.away); // 現在在島上的動物
function tickKiwi() {
  const n = Math.floor(Date.now() / KIWI.every); if (kiwi.turn === n) return; const first = kiwi.turn === undefined; kiwi.turn = n; kiwi.away = ART.hash(n, 7, 811) >= KIWI.odds; if (kiwi.away) return;
  const [name, a, b] = KIWI.spots[Math.floor(ART.hash(n, 8, 811) * KIWI.spots.length)], [x, y] = wildSpot(a, b); Object.assign(kiwi, { x, y, target: null, path: [], home: [x, y] }); roam(kiwi);
}

/* ---------- 地圖在 world.js，小屋在 house.js，海洋生物在 sea.js，連線在 net.js ---------- */
const { X0, Y0, W, H, OLD_TREES, DECOR, LAMPS, within, walkable, coast } = WORLD, P = ART.props;
const { RES, RECIPES, PICS } = CRAFT, GOODS = Object.assign(CRAFT.ALL, { crop: { name: L('特殊作物') }, anyfish: { name: L('任何一種漁獲') } }), { BREW } = CRAFT, { MEALS, DISHES, EATS, FISH, FARMED, TRADE, JOBS, LAY } = LIFE;
// 製作時要用的魚：同一種都可以，有特性的也算。配方裡的 shrimp 換成 kin:shrimp；村民的任務和城堡要的魚不受影響
Object.keys(FISH).forEach(k => { GOODS['kin:' + k] = { name: FISH[k].name }; });
[...Object.values(GOODS), ...Object.values(DISHES)].forEach(d => { if (d.cost && typeof d.cost === 'object') d.cost = Object.fromEntries(Object.entries(d.cost).map(([k, n]) => [GOODS['kin:' + k] ? 'kin:' + k : k, n])); });
const MAX_FIELDS = 8, FIELD_COST = { wood: 10, stone: 5 }, SIZES = [[L('小'), 4, 3, 500], [L('中'), 6, 4, 1000], [L('大'), 8, 5, 2000]], MAX_THINGS = 240, MAX_TREES = 50, MAX_SPECIAL = 150, PLAZA = { x: 15.5, y: 13.5 }, MAX_PEOPLE = 30, HOME_REACH = { side: 10, back: 8, front: 12 }, STALL_REACH = 2; // HOME_REACH：擺設只能放在小屋左右、後方、前方幾格內

/* ---------- 存檔 ---------- */
const GUEST = 'family-island-v1', ACTIVE = 'family-island-user'; // 每個帳號在這台裝置上各有一份存檔；沒登入的放在 GUEST
const peek = (store, k) => { try { return window[store].getItem(k) || ''; } catch (e) { return ''; } };
const USER = peek('sessionStorage', ACTIVE) || peek('localStorage', ACTIVE), keyOf = uid => uid ? `${GUEST}:${uid}` : GUEST, KEY = keyOf(USER);
const num = (v, a, b, or) => typeof v === 'number' && v >= a && v <= b ? v : or;
const int = (v, a, b, or) => Number.isInteger(v) && v >= a && v <= b ? v : or;
const RESAT = new Map(DECOR.filter(o => o.res && o.res !== 'sapphire').map(o => [o.tile, o])), cleanBare = d => Array.isArray(d) ? [...new Set(d)].filter(t => RESAT.has(t)).slice(0, 1500) : []; // 採掉以後變成空地的格子。藍寶石很少，一定會長回來
const spot = d => d && int(d.x, X0, X0 + W, null) !== null && int(d.y, Y0, Y0 + H, null) !== null;
// 作物：{ k 種類, done 已經長了多久, at 算到什麼時候 }。done 以「土是濕的」為準
// 會一直結果的作物和果樹：r 是這一輪每顆果實各自的突變（空白就是一般的），m 是種子帶來的突變
// c 是已經採收過幾次，有次數上限的作物才用得到
// 突變用的：m 現在的突變, b 種子本來的突變, e 環境影響算到什麼時候, f 用過的肥料, t 用過生長劑（2 是遠古生長劑）, x 長滿 24 小時的那次突變抽過了
const oneOdd = (p, d) => { const m = [p.m, ...(!d.again && Array.isArray(p.r) ? p.r : [])].find(id => MUT.parse(id) && MUT.parse(id).k === p.k); return m ? { m: MUT.fix(m) } : {}; }; // 從會一直結果改成只收一次的，本來有突變的果實就留下一顆
const cleanPlant = (p, kinds) => p && Object.prototype.hasOwnProperty.call(kinds, p.k) ? { k: p.k, done: num(p.done, 0, 1e12, 0), at: num(p.at, 0, 1e15, Date.now()), ...(p.old && kinds[p.k].again ? { old: true } : {}), ...(int(p.c, 1, 999, 0) && kinds[p.k].times ? { c: p.c } : {}), ...oneOdd(p, kinds[p.k]), ...(p.b === '' || MUT.fix(p.b) ? { b: MUT.fix(p.b) } : {}), ...(num(p.e, 1, 1e15, 0) ? { e: p.e } : {}), ...(has(BREW, p.f) ? { f: p.f } : {}), ...(p.t === true || p.t === 2 ? { t: p.t } : {}), ...(p.x ? { x: 1 } : {}), ...(Array.isArray(p.r) && kinds[p.k].again ? { r: Array.from({ length: kinds[p.k].n }, (_, i) => { const o = MUT.parse(p.r[i]); return o && o.k === p.k ? MUT.fix(p.r[i]) : ''; }) } : {}), ...(p.wet ? { wet: num(p.wet, 0, 1e15, 0) } : {}) } : null;
function cleanField(f) {
  if (!spot(f) || !int(f.w, 3, 8) || !int(f.h, 3, 6) || !Array.isArray(f.plots)) return null;
  return { x: f.x, y: f.y, w: f.w, h: f.h, ...(f.auto === true ? { auto: true } : {}), wet: num(f.wet, 0, 1e15, 0), plots: Array.from({ length: f.w * f.h }, (_, i) => cleanPlant(f.plots[i], CROPS)) };
}
// 果樹：佔 3 × 3 格，x、y 是左上角，樹幹在正中間。舊存檔沒有位置，用以前固定的六個地方
function cleanTree(p, i) {
  const n = cleanPlant(p, TREES), o = OLD_TREES[i], at = !n ? null : spot(p) ? p : o ? { x: o[0] - 1, y: o[1] - 1 } : null;
  return at ? { ...n, x: at.x, y: at.y } : null;
}
/* 收起來的東西（擺設和花盆另外放在 goods 和 carry）：
   { t: 'tree', p 果樹, left 土還會濕多久 }，收起來時不會長；{ t: 'field', w, h }；{ t: 'twin', wet, plots } 種著作物的配種盆栽；{ t: 'tank', k, f, deco } 裡面有魚或佈置過的魚缸 */
const cleanKept = d => (Array.isArray(d) ? d : []).map(q => {
  if (!q || typeof q !== 'object') return null; if (q.t === 'field') return SIZES.some(z => z[1] === q.w && z[2] === q.h) ? { t: 'field', w: q.w, h: q.h } : null;
  if (q.t === 'tree') { const p = cleanPlant(q.p, TREES); return p && { t: 'tree', p, left: num(q.left, 0, 864e5, 0) }; }
  if (q.t === 'twin') { const { wet, plots } = cleanTwin(q); return plots.some(Boolean) ? { t: 'twin', wet, plots } : null; }
  if (q.t === 'tank' && has(LIFE.TANKS, q.k)) { const f = LIFE.cleanTank(q.k, q.f), look = REEF.clean(q.k, q.deco); return f.length || look.deco ? { t: 'tank', k: q.k, f, ...look } : null; } return null;
}).filter(Boolean).slice(0, 200);
// 特殊作物：{ m 突變編號, g 重量是一般的幾倍 }
const cleanSpecial = q => q && typeof q === 'object' && MUT.parse(q.m) && num(q.g, .1, 5, 0) ? { m: MUT.fix(q.m), g: q.g, ...grower(q.b), ...(q.l ? { l: 1 } : {}) } : null; // l：上鎖了
const grower = b => { const n = typeof b === 'string' ? plainText(b, 10) : ''; return n ? { b: n } : {}; }; // 是誰種的。沒有寫的，就當作是自己種的
const odd = q => ({ m: q.m, g: q.g, ...grower(q.b) }); // 一顆突變作物：m 突變, g 重量, b 種植者
const MAX_LAB = 800; // 研究所圖鑑：每個人最多記幾筆，也全部傳給家人
// 一筆：m 突變, b 種植者, n 收到幾個, p 最高的收購價, g 那一顆的重量
const cleanLab = (d, max) => (Array.isArray(d) ? d : []).slice(0, max).map(q => q && typeof q === 'object' && !Array.isArray(q) ? [q.m, q.b, q.n, q.p, q.g] : q).filter(q => Array.isArray(q) && MUT.parse(q[0]) && int(q[2], 0, 1e9, -1) >= 0 && num(q[3], 0, 1e12, -1) >= 0 && num(q[4], .1, 5, 0)).map(q => ({ m: MUT.fix(q[0]), b: plainText(q[1] || '', 10), n: q[2], p: q[3], g: q[4] }));
const TOPS = 7, topFish = list => list.sort((a, b) => LIFE.CATCH[b.k].price - LIFE.CATCH[a.k].price || b.w - a.w || (a.k + a.by < b.k + b.by ? -1 : 1)).slice(0, TOPS); // 最值錢的 7 條，一樣貴的比重量，再一樣就照名字排，大家看到的順序才會相同
const cleanPrize = d => topFish((Array.isArray(d) ? d : []).slice(0, TOPS).filter(q => q && has(LIFE.CATCH, q.k)).map(q => ({ k: q.k, w: num(q.w, 0, 1e4, 0) })));
const cleanWas = d => (Array.isArray(d) ? d : []).slice(-5).filter(q => typeof q === 'string').map(q => plainText(q, 10)).filter(Boolean); // 以前用過的名字
const packLab = list => list.map(q => [q.m, q.b, q.n, q.p, q.g]);
const plainText = (t, n) => String(t).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
const cleanPot = q => ({ w: 1, h: 1, ...(q.auto === true ? { auto: true } : {}), wet: num(q.wet, 0, 1e15, 0), plots: [cleanPlant(Array.isArray(q.plots) ? q.plots[0] : null, CROPS)] }); // 培育花盆：就像只有一格的農田
const cleanTwin = q => ({ w: 2, h: 1, ...(q.auto === true ? { auto: true } : {}), wet: num(q.wet, 0, 1e15, 0), plots: [0, 1].map(i => cleanPlant(Array.isArray(q.plots) ? q.plots[i] : null, CROPS)) }); // 配種盆栽：兩格
const POTS = { pot: cleanPot, twinpot: cleanTwin }, potty = k => k === 'pot' || k === 'twinpot';
const cleanCarry = d => (Array.isArray(d) ? d : []).map(q => q && { wet: num(q.wet, 0, 1e15, 0), p: cleanPlant(q.p, CROPS) }).filter(q => q && q.p).slice(0, GOODS.pot.max); // 帶在身上的花盆
const cleanCrop = d => cleanSpecial(d) || (d && typeof d === 'object' && has(ITEMS, d.i) ? { i: d.i } : d && d.t === 'tankS' ? { t: d.t, f: LIFE.cleanTank(d.t, d.f), ...LIFE.cleanFood(d.food), ...REEF.clean(d.t, d.deco) } : null); // 展示台上的作物：突變的有 m，一般的有 i。小型魚缸是 t 和 f
const cleanOut = q => q.k !== 'stall' && num(q.out, 1, 1e15, 0) ? { out: q.out } : {}; // out：從什麼時候開始超出範圍（伺服器的時間）
const cleanThing = q => q && q.k === 'crop' ? (spot(q) && cleanSpecial(q) ? { k: 'crop', x: q.x, y: q.y, ...cleanSpecial(q), ...cleanOut(q) } : null) : q && typeof q === 'object' && typeof q.k === 'string' && CRAFT.has('place', q.k) && spot(q) ? { k: q.k, x: q.x, y: q.y, ...(q.k === 'sign' ? { t: typeof q.t === 'string' ? plainText(q.t, 20) : '' } : {}), ...(potty(q.k) ? POTS[q.k](q) : {}), ...(GOODS[q.k].tank ? { f: LIFE.cleanTank(q.k, q.f), ...LIFE.cleanFood(q.food), ...REEF.clean(q.k, q.deco) } : {}), ...(GOODS[q.k].stand && cleanCrop(q.on) ? { on: cleanCrop(q.on) } : {}), ...cleanOut(q) } : null;
const counts = (d, ok, max = 1e9) => { const o = {}; if (d && typeof d === 'object') Object.keys(d).forEach(k => { const n = int(d[k], 1, max, 0); if (ok(k) && n) o[k] = n; }); return o; };
function cleanTale(d) { // 每個人的故事進度：ch 聽到第幾章, p 每章的選擇, went 這章要去的地方去過沒, n 這章釣了幾條, paid 東西交出去了, bond 聊過幾天, done 第二部上一章是什麼時候聽完的。main 是第二部的主線。m 他反過來問的那一題怎麼回答（-1 還沒回答, 3 先不說）, mt 什麼時候回答, me 過了一晚提起過了；只存在自己的進度裡，家人看不到
  const o = {}; [...TELLERS.map(v => [v.key, v.tale.length]), ['main', STORY.MAIN.length], ['tower', STORY.TOWER.tale.length]].forEach(([key, max]) => { const q = (d && d[key]) || {}; o[key] = { ch: int(q.ch, 0, max, 0), p: Array.isArray(q.p) ? q.p.slice(0, 9) : [], went: q.went === true, n: int(q.n, 0, 1e6, 0), paid: q.paid === true, bond: int(q.bond, 0, 1e6, 0), met: String(q.met || ''), done: Math.min(int(q.done, 0, 1e15, 0), Date.now()), m: int(q.m, -1, 3, -1), mt: int(q.mt, 0, 1e15, 0), me: q.me === true }; }); const c = d && d.main && d.main.c; STORY.TURNS.forEach(({ id }) => { const q = c && typeof c === 'object' && has(c, id) ? c[id] : null; if (Array.isArray(q) && (q[0] === 0 || q[0] === 1)) (o.main.c = o.main.c || {})[id] = [q[0], int(q[1], 0, 1e15, 0), q[2] ? 1 : 0]; }); return o;
}
const cleanTower = d => { const q = d && typeof d === 'object' ? d : {}, fl = int(q.fl, 0, 3, 0); return { tab: q.tab === true, fl, rm: fl > 2 ? 0 : int(q.rm, 0, fl === 2 ? 5 : 3, 0), t0: int(q.t0, 0, 1e15, 0), at: Math.min(int(q.at, 0, 1e15, 0), Date.now()), old: int(q.old, 0, 2, 0), c: fl > 2 ? int(q.c, 0, 15, 0) : -1, n: typeof q.n === 'string' ? plainText(q.n, 10) : '', st: int(q.st, 1, 3, 1), way: [0, 1].map(i => Array.isArray(q.way) ? int(q.way[i], 0, 1, 0) : 0), ...MOON.clean(q) }; }; // 金字塔：tab 做好古遺跡印記, fl 走完幾層, rm 這一層走到第幾間, t0 聽完第一章和 at 走完上一層的時間, old 這段時間釣到幾條古腔棘魚；寵物：c 顏色, n 名字, st 第幾階, way 每次長大走哪一邊
const unnamed = n => !n || n === '島民' || n === 'Islander'; // 還沒有自己取名字
const cleanLook = d => Object.fromEntries(Object.entries(ART.LOOK).map(([k, q]) => [k, int(d[k], 0, (q.colors || q.names).length - 1, 0)])); // 外型
const cleanTook = d => (Array.isArray(d) ? d : []).filter(q => q && typeof q === 'object' && typeof q.o === 'string' && q.o.length < 129 && typeof q.c === 'string').map(q => ({ o: q.o, f: int(q.f, 0, MAX_FIELDS - 1, 0), i: int(q.i, 0, 39, 0), c: q.c.slice(0, 20), at: num(q.at, 0, 1e15, 0), day: int(q.day, 0, 1e6, 0) })).slice(-60); // 偷摘過誰的哪一株
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const inBag = k => has(ITEMS, k) || has(LIFE.ALL, k);
const cleanDrop = q => q && typeof q === 'object' && ['egg', 'milk', 'wool'].includes(q.k) && num(q.x, X0, X0 + W, null) !== null && num(q.y, Y0, Y0 + H, null) !== null && num(q.until, 0, 1e15, 0) ? { k: q.k, x: q.x, y: q.y, until: q.until } : null;
function oldJobs(d) { // 以前拜託村民、還沒收下的東西
  VILLAGERS.forEach(v => { const q = d && d[v.key]; if (q && has(JOBS, q.k) && q.got !== true) Object.entries(JOBS[q.k].give).forEach(([k, n]) => { if (k === 'coins') S.coins += n; else { const box = CRAFT.isMat(k) ? S.mats : S.bag; box[k] = (box[k] || 0) + n; } }); }); }
function oldTanks(d) { // 以前室內的小魚缸拿掉了：魚回背包，島幣和材料全部退還
  const old = (d.inner && Array.isArray(d.inner.items) ? d.inner.items : []).filter(q => q && q.k === 'tank'), n = old.length + (d.furn && Number.isInteger(d.furn.tank) && d.furn.tank > 0 ? Math.min(d.furn.tank, 999) : 0); if (!n) return;
  old.forEach(q => (Array.isArray(q.f) ? q.f : []).slice(0, 3).forEach(k => { if (typeof k === 'string' && has(LIFE.CATCH, k)) S.bag[k] = (S.bag[k] || 0) + 1; }));
  S.coins += 350 * n; Object.entries({ glass: 4, plank: 2, sand: 4 }).forEach(([k, a]) => { S.mats[k] = (S.mats[k] || 0) + a * n; }); setTimeout(() => news(L`以前的魚缸收回了：退還 ${350 * n}$ 和材料，裡面的魚都回到背包。水族研究所有新的魚缸。`), 4500);
}
/* 水族研究所外面的兩個展示魚缸：左邊 s 是小型魚，右邊 c 是蝦子、梭子蟹和小龍蝦，各放全家最值錢的 7 隻。釣到或在魚缸裡養大的都算，賣掉了紀錄還在 */
const CRUST = new Set(['shrimp', 'glowshrimp', 'crab', 'crayfish']), poolOf = k => CRUST.has(LIFE.sort(k)) ? 'c' : LIFE.sizeOf(k) === 'small' ? 's' : '';
const topPool = list => list.sort((a, b) => FRY.price(b) - FRY.price(a) || b.w - a.w || (a.k + a.by < b.k + b.by ? -1 : 1)).slice(0, TOPS), poolFish = q => { const { z, n, ...o } = FRY.clean(q); return { k: q.k, w: num(q.w, 0, 1e4, 0), ...o }; };
const cleanPools = d => Object.fromEntries(['s', 'c'].map(id => [id, topPool((d && Array.isArray(d[id]) ? d[id] : []).slice(0, TOPS).filter(q => q && has(LIFE.CATCH, q.k) && poolOf(q.k) === id).map(poolFish))]));
const joinPool = q => { const id = poolOf(q.k); if (id && S.pools) S.pools[id] = topPool([...S.pools[id], poolFish(q)]); };
const fresh = () => ({ tower: cleanTower(), pets: [], pools: null, reef: {}, looks: [], halved: 2, kept: [], packed: false, shut: {}, tops: null, labbed: false, prize: null, potted: false, heft: {}, heavy: {}, mut: {}, special: [], lab: [], was: [], carry: [], combo: {}, dex: {}, stat: {}, claim: {}, bought: { b: 0, n: {} }, seeds: { radish: 6 }, drops: [], lay: [], boost: {}, stall: {}, here: 0, lock: {}, guide: 0, castle: '', mats: {}, goods: {}, tools: {}, wear: {}, nodes: {}, bare: [], land: 3, things: [], tale: cleanTale(), light: false, gifted: 1, fixed: false, name: '', ...cleanLook({}), coins: 60, bag: {}, found: {}, fields: [], trees: [], house: null, inner: ROOM.basic(), furn: {}, style: HOUSE.basic(), decor: {}, owned: {}, asked: {}, day: null, got: [], took: [], trade: { n: 0, list: [], got: [] } });
function upgrade(d) { // 舊版存檔：田地和小屋的位置原本是固定的
  const now = Date.now(), old = (p, need) => p && p.total ? { k: p.k, done: need * Math.max(0, Math.min(1, 1 - (p.ready - now) / p.total)), at: now } : null;
  let n = 0;
  d.fields = [[12, 7, 6, 4], [12, 21, 5, 4], [24, 22, 6, 4]].map(([x, y, w, h]) => {
    const part = d.plots.slice(n, n += w * h);
    return { x, y, w, h, wet: Math.max(0, ...part.map(p => (p && p.wetUntil) || 0)), plots: part.map(p => p && CROPS[p.k] ? old(p, CROPS[p.k].grow) : null) };
  });
  d.trees = (d.trees || []).map(p => p && TREES[p.k] ? { ...old(p, p.old ? TREES[p.k].again : TREES[p.k].grow), old: p.old } : null);
  if (d.name) d.house = { x: 4, y: 5 };
  delete d.plots;
}
function learn(id) { // 記進突變圖鑑
  const { k } = MUT.parse(id), list = MUT.traits(id); list.forEach(t => { if (MUT.LIST[k].includes(t)) S.dex[`${k}|${t}`] = (S.dex[`${k}|${t}`] || 0) + 1; }); S.stat.stack = Math.max(S.stat.stack || 0, list.length);
  const q = MUT.combo(id); if (q) S.combo[q] = (S.combo[q] || 0) + 1; return q && S.combo[q] === 1 ? q : ''; // 第一次湊出來的組合
}
const bump = (k, n = 1) => { S.stat[k] = (S.stat[k] || 0) + n; }; // 成就用的次數
let leaving = false; // 正要重新整理：這時候不能再存檔，不然手上的舊進度會蓋掉剛從雲端拿回來的
let S = fresh(), held = !!USER; // held：登入了，但這台裝置沒有這個帳號的進度。看過雲端之前不能存檔，不然空白的進度會蓋掉雲端的
try {
  const raw = localStorage.getItem(KEY), d = JSON.parse(raw);
  if (d && typeof d === 'object') {
    if (Array.isArray(d.plots)) { localStorage.setItem(KEY + '-backup', raw); upgrade(d); }
    S = Object.assign(S, d, cleanLook(d));
    S.fields = (Array.isArray(d.fields) ? d.fields : []).map(cleanField).filter(Boolean).slice(0, MAX_FIELDS);
    S.got = (Array.isArray(d.got) ? d.got : []).filter(q => typeof q === 'string').slice(-80); S.bolt = num(d.bolt, 0, 1e15, 0); S.here = num(d.here, 0, 1e15, 0); S.took = cleanTook(d.took); S.trade = cleanTrade(d.trade); delete S.room;
    S.trees = (Array.isArray(d.trees) ? d.trees : []).map(cleanTree).filter(Boolean).slice(0, MAX_TREES);
    S.house = spot(d.house) ? { x: d.house.x, y: d.house.y } : null; S.style = HOUSE.clean(d.style); S.decor = counts(d.decor, k => has(HOUSE.PARTS, k)); if (!S.owned || typeof S.owned !== 'object') S.owned = {};
    if (d.style && d.style.v !== 2) { const up = HOUSE.upgrade(d.style, S.owned); S.style = up.style; S.decor = up.spare; S.owned = up.owned; } // 舊的小屋換成可以自由擺放的零件
    S.inner = ROOM.clean(d.inner); S.furn = counts(d.furn, k => has(ROOM.ITEMS, k) && !ROOM.ITEMS[k].hall);
    S.pets = FRY.cleanPets(d.pets); S.reef = counts(d.reef || d.decor, k => has(REEF.ITEMS, k)); S.looks = [...new Set(Array.isArray(d.looks) ? d.looks : [])].filter(k => typeof k === 'string' && (has(REEF.SANDS, k) || has(REEF.BACKS, k))); // 魚缸的裝飾（還沒放的，第 77 版曾經放在 decor）、買過的底沙和背景。decor 是小屋的零件，不能混用
    S.mats = counts(d.mats, CRAFT.isMat); S.goods = counts(d.goods, k => CRAFT.has('place', k) || has(BREW, k)); S.tools = counts(d.tools, k => CRAFT.has('tool', k)); S.wear = counts(d.wear, k => !!S.tools[k]); S.nodes = d.land === 3 ? counts(d.nodes, k => /^\d+$/.test(k), 1e15) : {}; S.bare = d.land === 3 ? cleanBare(d.bare) : []; S.land = 3;
    S.things = (Array.isArray(d.things) ? d.things : []).map(cleanThing).filter(Boolean).slice(0, MAX_THINGS); S.tale = cleanTale(d.tale); S.tower = cleanTower(d.tower); S.light = d.light === true; S.potted = d.potted === true; S.labbed = d.labbed === true; S.shut = counts(d.shut, k => /^[a-z]{1,9}$/.test(k), 1); S.prize = Array.isArray(d.prize) ? cleanPrize(d.prize) : null; S.pools = d.pools && typeof d.pools === 'object' ? cleanPools(d.pools) : null; S.gifted = d.gifted === 1 ? 1 : 0; S.fixed = d.fixed === undefined ? !unnamed(d.name) : d.fixed === true; // fixed：名字和裝扮選好了。以前的存檔，取過名字的就算選好了
   
    S.mut = {}; Object.entries(counts(d.mut, k => !!MUT.parse(k))).forEach(([k, n]) => { S.mut[MUT.fix(k)] = (S.mut[MUT.fix(k)] || 0) + n; }); S.lab = cleanLab(d.lab, MAX_LAB); S.was = cleanWas(d.was); S.special = (Array.isArray(d.special) ? d.special : []).map(cleanSpecial).filter(Boolean).slice(0, 300);
    S.dex = counts(d.dex, k => { const [a, t] = k.split('|'); return has(MUT.LIST, a) && MUT.LIST[a].includes(t); }); S.stat = counts(d.stat, k => /^[a-z]+$/.test(k)); S.claim = counts(d.claim, k => /^[a-z:]+$/i.test(k), 9); delete S.traits;
    S.kept = cleanKept(d.kept); S.packed = !S.house && d.packed === true; S.carry = cleanCarry(d.carry); S.halved = 2; if (!d.halved) [...S.fields.flatMap(f => f.plots), ...S.things.flatMap(q => q.plots || []), ...S.carry.map(q => q.p)].forEach(p => { if (!p || !p.c) return; p.c = Math.floor(p.c / 2); if (!p.c) delete p.c; }); // 採收次數上限減半時，已經採收過的次數也減半
    S.combo = counts(d.combo, k => has(MUT.COMBOS, k)); if (!d.combo) S.special.concat(S.things.filter(q => q.m)).forEach(q => { const c2 = MUT.combo(q.m); if (c2) S.combo[c2] = (S.combo[c2] || 0) + 1; }); // 以前就種出來的組合也算
    if (!d.stat) { const n = Math.max(0, ...Object.values(d.traits || {}).filter(Number.isInteger)); if (n) S.stat.mut = n; S.special.concat(S.things.filter(q => q.m)).forEach(q => learn(q.m)); } // 舊存檔：把手上的突變作物記進圖鑑
    S.bought = d.bought && Number.isInteger(d.bought.b) ? { b: d.bought.b, n: counts(d.bought.n, () => true) } : { b: 0, n: {} };
    S.bag = counts(d.bag, inBag); if (d.halved !== 2) { let n = 0; Object.entries({starflower: 8000, phoenix: 9600, moonorchid: 16400, dragonfruit: 12600, dreamlotus: 15000, mermaidtear: 17600}).forEach(([k, p]) => { n += (S.bag[k] || 0) * p; delete S.bag[k]; }); if (n) { S.coins += n; setTimeout(() => news(L`超凡作物改成只收一次，售價也變了。你背包裡以前採收的，已經照原本的價格換成 ${n}$。`), 4000); } } // 以前一株可以收很多次，照新的價格賣會多出十幾倍
    if (d.seeds) S.seeds = counts(d.seeds, k => has(ITEMS, k)); S.boost = counts(d.boost, k => has(LIFE.BOOST, k), 1e15); oldJobs(d.jobs); delete S.jobs; S.castle = String(d.castle || '');
    S.heft = {}; if (d.heft && typeof d.heft === 'object') Object.entries(d.heft).forEach(([k, l]) => { if (has(LIFE.GRAND, k.replace('t:', '')) && Array.isArray(l)) S.heft[k.replace('t:', '')] = [...(S.heft[k.replace('t:', '')] || []), ...l.filter(w => num(w, .001, 1e4, 0))].sort((a, b) => b - a).slice(0, 200); }); oldTanks(d); S.heavy = {}; if (d.heavy && typeof d.heavy === 'object') Object.entries(d.heavy).forEach(([k, w]) => { if (has(LIFE.GRAND, k) && num(w, .001, 1e4, 0)) S.heavy[k] = w; });
    S.stall = d.stall && typeof d.stall === 'object' && !Array.isArray(d.stall) ? { ...d.stall } : {};
    S.drops = (Array.isArray(d.drops) ? d.drops : []).map(cleanDrop).filter(Boolean).slice(0, 40); held = false; S.lock = counts(d.lock, k => /^(bag|seeds|mut):/.test(k) && canLock(k), 1); S.tops = cleanTops(d.tops);
    const old = d.guide === undefined && (S.house || S.fields.length || Object.keys(S.found || {}).length); S.guide = old ? 6 : int(d.guide, 0, 6, 0); if (old) { S.stat.sell = S.stat.sell || 1; S.stat.seed = S.stat.seed || 1; } // 以前就在玩的人，不用再上一次教學
    S.lay = Array.isArray(d.lay) ? d.lay.slice(0, ANIMALS.length).map(t => num(t, 0, 1e15, 0)) : [];
  }
} catch (e) { /* 沒有可用的存檔，從新遊戲開始 */ }
let saveWarned = false, badgeTimer = 0;
function save() {
  if (NET.gone || held || leaving) return; // 這個帳號已經換到別的裝置玩，或還沒看過雲端的進度
  weighAll(); try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { if (!saveWarned) { saveWarned = true; toast(L('這個瀏覽器無法存檔，關掉後進度會消失。')); } }
  if (USER) NET.save(); announce(); clearTimeout(badgeTimer); badgeTimer = setTimeout(() => { badge(); refreshStock(); }, 300);
}

/* ---------- 小工具 ---------- */
const $ = id => document.getElementById(id);
const canvas = $('game'), main = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 成長：土濕的時候正常長，乾的時候慢一半
const need = p => { const d = ITEMS[p.k]; return p.old && d.again ? d.again : d.grow; };
const picksLeft = p => Math.max(1, ITEMS[p.k].times - (p.c || 0)); // 還可以採收幾次
const multi = p => !!ITEMS[p.k].again; // 一次結好幾顆
const fruits = p => { const n = ITEMS[p.k].n; if (!Array.isArray(p.r) || p.r.length !== n) { p.r = Array(n).fill(''); p.r[0] = p.m || ''; } return p.r; }; // 突變種子長出來的，每一輪第一顆會是那種突變
const oddOnes = p => multi(p) ? fruits(p).filter(Boolean) : p.m ? [p.m] : [];
const plantName = p => { if (!multi(p)) return p.m ? MUT.name(p.m) : ITEMS[p.k].name; const n = oddOnes(p).length; return ITEMS[p.k].name + (has(TREES, p.k) ? L('樹') : '') + (n ? L`（${n} 顆突變）` : ''); };
function grown(p, wet, now = Date.now()) { const all = Math.max(0, now - p.at), damp = Math.max(0, Math.min(now, wet || 0) - p.at); return p.done + damp + (all - damp) / 2; }
const progress = (p, wet) => Math.min(1, grown(p, wet) / need(p));
const ripe = (p, wet) => grown(p, wet) >= need(p);
const isWet = wet => Date.now() < (wet || 0);
function timeLeft(p, wet) { const left = Math.max(0, need(p) - grown(p, wet)), damp = Math.max(0, (wet || 0) - Date.now()); return left <= damp ? left : damp + (left - damp) * 2; }
const settle = (p, wet, now = Date.now()) => { p.done = grown(p, wet, now); p.at = now; };
const plotAt = (f, i) => [f.x + i % f.w, f.y + Math.floor(i / f.w)];
const beds = () => [...S.fields, ...S.things.filter(q => potty(q.k))]; // 可以種作物的地方：農田和花盆
const hasBed = f => S.fields.includes(f) || S.things.includes(f), isPot = f => potty(f.k);
function duration(ms) {
  const m = Math.ceil(ms / MIN);
  if (ms < MIN) return Math.max(1, Math.ceil(ms / 1000)) + L(' 秒');
  if (m < 60) return m + L(' 分鐘');
  return Math.floor(m / 60) + L(' 小時') + (m % 60 ? ' ' + m % 60 + L(' 分') : '');
}
let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200);
}
const floats = [];
const float = (x, y, text, icon) => floats.push({ x, y, text, icon, t: performance.now() });
function setCoins(n) { S.coins = n; $('coins').textContent = n; }

/* ---------- 繪圖：先畫在低解析度畫布，再放大成像素風 ---------- */
const low = document.createElement('canvas');
// 圖塊和這張小畫布都放在記憶體裡合成，每格只需上傳一次，手機才順
let c = low.getContext('2d', { willReadFrequently: true }), ox = 0, oy = 0; // ox, oy 是畫面左上角的像素位置
const icons = Object.fromEntries([...Object.keys(ITEMS).map(k => [k, ART.produce(k).toDataURL()]), ...Object.entries({ ...PICS, ...LIFE.PICS }).map(([k, im]) => [k, im.toDataURL()])]); icons.anyfish = icons[Object.keys(LIFE.FISH)[0]]; Object.keys(LIFE.FISH).forEach(k => { icons['kin:' + k] = icons[k]; });
Object.keys(LIFE.GRAND).forEach(k => { let u; Object.defineProperty(icons, k, { get: () => u = u || LIFE.PICS[k].toDataURL() }); }); // 特別的魚：用到才畫
Object.assign(PICS, { chair: LIFE.PICS.chair });
// 以底部中央為準畫一張圖，座標單位是格
function stamp(img, x, y, up = 0) {
  const px = Math.round(x * 16 - img.width / 2) - ox, py = Math.round(y * 16 - img.height - up) - oy;
  if (px < low.width && py < low.height && px + img.width > 0 && py + img.height > 0) c.drawImage(img, px, py);
}
// 頭上的小圖示：驚嘆號是有故事想說，放大鏡是今天的任務，錢幣是旅行商人有新貨。用原本解析度畫，縮到 40% 還是清楚
const MARK = .4; let marks = [];
const mark = (icon, x, y) => marks.push([icon, x, y]), markOf = v => taleReady(v) ? P.bang : P.look, hasNews = v => S.asked[v.key] !== today() || taleReady(v);
function drawMarks(t) {
  const k = scale / 16 * MARK, bob = calm ? 0 : Math.sin(t / 400) * 2 * k; main.imageSmoothingEnabled = false;
  marks.forEach(([icon, x, y]) => { const [sx, sy] = toScreen(x, y); [[P.bubble, 0], [icon, 5]].forEach(([im, up]) => main.drawImage(im, sx - im.width * k / 2, sy - (im.height + up) * k - bob, im.width * k, im.height * k)); });
}
// 角色走到樹後面時，樹會變半透明
function stampTree(img, x, y) {
  const hides = me.y < y && me.y > y - img.height / 16 && Math.abs(me.x - x) < img.width / 32 + .1;
  c.globalAlpha = hides ? .45 : 1; stamp(img, x, y); c.globalAlpha = 1;
}
const shadow = (x, y, rx, ry) => { const s = ART.shadowOf(rx, ry); stamp(s, x, y + (ry + 1) / 16); };
const cropStage = (p, wet) => { const g = progress(p, wet); return g >= 1 ? 4 : p.old ? 3 : g < .12 ? 0 : g < .4 ? 1 : g < .7 ? 2 : 3; };
const treeStage = p => { const g = progress(p, p.wet); return p.old || g >= 1 ? 3 : g < .3 ? 0 : g < .65 ? 1 : 2; };
function stampPart(img, x, y, part) { // 只畫上半部，像從水裡浮出來；底部對齊水面
  const h = Math.round(img.height * Math.max(0, Math.min(1, part)));
  if (h > 0) c.drawImage(img, 0, 0, img.width, h, Math.round(x * 16 - img.width / 2) - ox, Math.round(y * 16 - h) - oy, img.width, h);
}
function twinkle(x, y, r) { // 突變作物旁邊的小亮點
  const t = performance.now(); for (let i = 0; i < 3; i++) { const a = calm ? .5 : (t / 1400 + i / 3 + x * .37) % 1, k = Math.floor(calm ? i : t / 1400 + i / 3 + x * .37); if (a > .7) continue; const px = Math.round((x + (ART.hash(k, i, 71) - .5) * 1.3 * r) * 16) - ox, py = Math.round((y + (ART.hash(k, i, 72) - .7) * r) * 16) - oy; c.fillStyle = '#fffbe0'; if (a > .2 && a < .5) { c.fillRect(px - 1, py, 3, 1); c.fillRect(px, py - 1, 1, 3); } else c.fillRect(px, py, 1, 1); }
}
function aura(m, x, y, r) { // 突變作物周圍的效果：烈焰冒火星、寒冰飄雪花、聖光往上照、轟雷閃電花
  const g = MUT.parse(m).g, t = calm ? 0 : performance.now(), at = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(a * 16) - ox, Math.round(b * 16) - oy, w, h); };
  const mix2 = MUT.combo(m); if (mix2) { const { pal } = MUT.COMBOS[mix2]; for (let i = 0; i < 5; i++) { const a = t / 900 + i * Math.PI * .4; at(x + Math.cos(a) * .62 * r, y - .15 + Math.sin(a) * .42 * r, i % 2 ? 1 : 2, i % 2 ? 1 : 2, pal[i % 2]); } } // 組合：繞著轉的光點
  if (g.includes('holy')) { const v = .13 + (calm ? 0 : Math.sin(t / 600 + x) * .05); for (let i = 0; i < 3; i++) at(x - .4 + i * .13, y - 1.3 * r, 13 - i * 4, Math.round(22 * r), `rgba(255,240,150,${v})`); }
  twinkle(x, y, r);
  for (let i = 0; i < 4; i++) { const a = (t / 1500 + i / 4 + ART.hash(i, Math.floor(x), 94)) % 1, dx = (ART.hash(i, Math.floor(y), 95) - .5) * r + Math.sin(t / 260 + i * 2) * .06;
    if (g.includes('fire')) at(x + dx, y + .3 - a * 1.2 * r, 1, a < .5 ? 2 : 1, a < .4 ? '#ffe27a' : a < .75 ? '#ff9a3a' : '#c8421f'); if (g.includes('ice')) at(x - dx, y - .7 * r + a * r, a > .5 ? 1 : 2, 1, '#eefaff'); if (g.includes('bolt') && (calm || a < .22)) { const s = i % 2 ? 1 : -1, u = x + s * (.3 + dx * .3) * r, v = y - .6 * r + ART.hash(i, Math.floor(t / 330), 98) * .8; at(u, v, 2, 1, '#fffbd0'); at(u - s / 16, v + 1 / 16, 2, 1, '#ffe14a'); at(u, v + 2 / 16, 2, 1, '#ffe14a'); at(u - s / 16, v + 3 / 16, 1, 1, '#b39cff'); } }
}
const waver = (k, x, t) => calm || !k ? 1 : k === 'fire' ? 1 + Math.sin(t / 95 + x * 7) * .05 + Math.sin(t / 41 + x * 3) * .035 + Math.sin(t / 230 + x) * .05 : 1 + Math.sin(t / 640 + x * 5) * .025 + Math.sin(t / 170 + x * 9) * .015; // 光的晃動：營火大一點，路燈小一點
function blaze(x, y, t, s) { // 塔裡的火把和火台，s 是大小。每一座跳得不一樣
  const cx = Math.round(x * 16) - ox, by = Math.round(y * 16) - oy, seed = Math.round(x * 7), f = calm ? 0 : Math.floor(t / 90) + seed * 3, n = Math.round(4 * s), u = calm ? 0 : t;
  for (let i = -n; i <= n; i++) { const k = 1 - Math.abs(i) / (n + 1), h = Math.round((3 + 11 * k) * s * (.65 + ART.hash(f >> (i & 1), i + 9, 96) * .6)), lean = Math.sin(u / 300 + seed) * s; ['#e8602c', '#ffa83a', '#fff0a0'].forEach((col, j) => { const g = Math.round(h * [1, .68, .36][j]); if (g < 1 || j && Math.abs(i) > n - j) return; c.fillStyle = col; const top = Math.ceil(g / 2); c.fillRect(cx + i, by - g + top, 1, g - top); c.fillRect(cx + i + Math.round(lean), by - g, 1, top); }); }
  if (!calm) for (let i = 0; i < 3; i++) { const a = (t / 1500 + i / 3 + seed * .13) % 1, m = Math.floor(t / 1500 + i / 3 + seed * .13); c.fillStyle = a < .5 ? '#ffd86a' : '#e8602c'; c.fillRect(cx + Math.round(((ART.hash(m, i, 97) - .5) * 10 + Math.sin(a * 6 + i) * 2) * s), by - Math.round((8 + a * 18) * s), 1, 1); } // 往上飄的火星
}
const FORGE = [5, 4, 10, '#3a1c1a']; // 熔煉爐的爐口
function hearth(x, y, t, [half, up, high, back, bar]) { // 壁爐和爐子裡的火：底部離 y 幾點、火有多寬多高。圖上本來就有火的，先用 back 蓋掉；bar 是爐門的直條在哪裡
  const cx = Math.round(x * 16) - ox, by = Math.round(y * 16) - oy - up, seed = Math.round(x * 7), u = calm ? 0 : t, f = Math.floor(u / 120) + seed * 3; if (back) { c.fillStyle = back; c.fillRect(cx - half, by - high, half * 2 + 1, high); }
  for (let i = -half; i <= half; i++) { const k = 1 - (i / (half + 1)) ** 2, h = Math.min(high, Math.round(high * k * (.5 + ART.hash((f + i * 5) >> 1, i + 9, 96) * .38 + Math.sin(u / 210 + i * 1.3 + seed) * .16))); ['#e8602c', '#ffa83a', '#fff0a0'].forEach((col, j) => { const g = Math.round(h * [1, .66, .32][j]); if (g < 1 || j && Math.abs(i) > half - j) return; c.fillStyle = col; c.fillRect(cx + i, by - g, 1, g); }); }
  if (!calm) for (let i = 0; i < 2; i++) { const a = (t / 1700 + i / 2 + seed * .13) % 1, m = Math.floor(t / 1700 + i / 2 + seed * .13); c.fillStyle = a < .5 ? '#ffd86a' : '#e8602c'; c.fillRect(cx + Math.round((ART.hash(m, i, 97) - .5) * half * 1.4), by - Math.round(high * (.35 + a * .65)), 1, 1); } // 爐子裡的火星
  if (bar !== undefined) { c.fillStyle = back; c.fillRect(cx + bar, by - high, 1, high); }
}
function flames(x, y, t) { // 營火的火焰，底部在 y
  if (calm) return; const f = Math.floor(t / 90), cx = Math.round(x * 16) - ox, by = Math.round(y * 16) - oy - 6;
  for (let i = -4; i <= 4; i++) { const h = Math.round((11 - Math.abs(i) * 2) * (.7 + ART.hash(f >> (i & 1), i + 9, 96) * .6)), sway = Math.round(Math.sin(t / 140 + i) * .8); [['#e8602c', 0], ['#ffa83a', 3], ['#fff0a0', 6]].forEach(([col, less]) => { if (h > less) { c.fillStyle = col; c.fillRect(cx + i, by - h + less, 1, h - less); } }); if (h > 9) { c.fillStyle = '#ffa83a'; c.fillRect(cx + i + sway, by - h - 2, 1, 1); } }
  for (let i = 0; i < 3; i++) { const a = (t / 1300 + i / 3) % 1, n = Math.floor(t / 1300 + i / 3); c.fillStyle = a < .5 ? '#ffd86a' : '#e8602c'; c.fillRect(cx + Math.round((ART.hash(n, i, 97) - .5) * 14 + Math.sin(a * 6 + i) * 2), by - 10 - Math.round(a * 20), 1, 1); }
}
const picOf = (k, m) => k === 'crop' ? MUT.pic(m) : PICS[k];
const setAlpha = a => { c.globalAlpha = a; };
const sitting = p => p.sit && p.sit.x === p.x && p.sit.y === p.y; // 坐在椅子上：位置算在椅子前面那格，畫在椅子上
function drawRod(p, fish, t) { // 釣竿、釣線和浮標
  const px = (x, y) => [Math.round(x * 16) - ox, Math.round(y * 16) - oy], dx = fish.x - p.x, dy = fish.y - p.y, d = Math.hypot(dx, dy) || 1, at = floatAt(fish, dx / d, dy / d, t);
  const a = px(p.x + dx / d * .35, p.y - .3), b = px(p.x + dx / d * 1.3, p.y - 1.4 + dy / d * .5), bite = fish.bite && t > fish.bite, u = bite && !calm ? t - fish.bite : 0, pull = Math.sin(u / 90) * .1 * Math.min(1, u / 180), f = px(at.x - dy / d * pull, at.y + dx / d * pull + (bite ? .2 : calm ? 0 : Math.sin(t / (at.pulled ? 130 : 500)) * .05));
  const go2 = ([x0, y0], [x1, y1], col, sag, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); c.fillStyle = col; for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n + Math.sin(Math.PI * i / n) * sag), w, w); };
  if (at.pulled || bite) { b[0] += Math.round((f[0] - b[0]) * (bite ? .16 : .08)); if (bite) b[1] += 2 + (calm ? 0 : Math.floor(t / 60) % 2); } go2(a, b, fish.rod === 'rod3' ? '#e0a020' : fish.rod === 'rod2' ? '#5a7a9c' : '#4a2a1c', -2, 2); go2(b, f, '#e8f4f8', bite ? 0 : at.pulled ? 1 : 4, 1);
  if (at.pulled && !bite && !calm) { c.fillStyle = '#e4f8fc'; for (let i = 1; i < 5; i++) { const q = floatAt(fish, dx / d, dy / d, t - i * 110), [x, y] = px(q.x, q.y); c.fillRect(x - 1 - i % 2, y + 2, 5 - i, 1); } } // 拖出來的水痕
  const deep = bite ? sunk(fish, t - fish.bite) : 0;
  if (bite && deep < .75) { const r = 3 + Math.round(deep * 3), y = f[1] - 3 + Math.round(deep * 4); c.fillStyle = '#e4f8fc'; c.fillRect(f[0] - r, f[1] + 1, r * 2 + 1, 1); c.fillStyle = '#e2433b'; c.fillRect(f[0] - 1, y, 3, Math.max(1, f[1] + 1 - y)); return; } // 沉到一半，還看得到上面的紅色
  if (bite) { const r = calm ? 5 : 3 + Math.floor(t / 90) % 5; c.fillStyle = '#e4f8fc'; c.fillRect(f[0] - r, f[1], r * 2 + 1, 1); c.fillRect(f[0] - r + 2, f[1] - 2, r * 2 - 3, 1); c.fillStyle = 'rgba(200,60,60,.55)'; c.fillRect(f[0] - 1, f[1] + 1, 3, 2); return; } // 浮標沉下去，只看得到水裡的影子
  if (!calm) { c.fillStyle = '#c4ecf6'; const r = 3 + Math.floor(t / (at.pulled ? 120 : 400)) % 3; c.fillRect(f[0] - r, f[1] + 2, r * 2 + 1, 1); }
  c.fillStyle = '#fff'; c.fillRect(f[0] - 1, f[1], 3, 2); c.fillStyle = '#e2433b'; c.fillRect(f[0] - 1, f[1] - 2, 3, 2);
}
// 魚影的顏色和深淺，一條一種。體型大的有一條兩倍大，換顏色的三條顏色都不同，金色的偶爾閃一下，發白光的偏白
const SHADES = { big: [['14,40,88', .2, 2], ['14,40,88', .2]], alt: [['150,24,120', .24], ['16,116,62', .26], ['176,84,20', .26]], gold: [['14,40,88', .2], ['14,40,88', .2], ['14,40,88', .2]], holy: [['226,246,255', .26], ['226,246,255', .26], ['226,246,255', .26]] };
function drawShades() { // 好釣的地點：水裡有幾條很淡的魚影慢慢游。出現和消失都要一分半鐘，不會突然冒出來
  const now = Date.now();
  for (const q of WORLD.luckSpots(now)) {
    if (Math.abs(q.x * 16 - ox - low.width / 2) > low.width / 2 + 60 || Math.abs(q.y * 16 - oy - low.height / 2) > low.height / 2 + 60) continue;
    const fade = Math.min(1, (now - q.from) / 9e4, (q.to - now) / 9e4);
    SHADES[q.k].forEach(([rgb, deep, z = 1], i) => {
      const s = now % 864e5 / (calm ? 9000 : 4200 + i * 900) * (i % 2 ? -1 : 1) + q.seed + i * 2.1, at = a => [q.x + Math.cos(a) * (1.4 + i * .5), q.y + Math.sin(a * 1.3 + i) * (.8 + i * .35)], [x, y] = at(s), [x2, y2] = at(s + (i % 2 ? -.05 : .05)), d = Math.hypot(x2 - x, y2 - y) || 1, ux = (x2 - x) / d, uy = (y2 - y) / d;
      if (![-.5, 0, .5].every(k => isWater(x + ux * k, y + uy * k) && isWater(x + ux * k, y + uy * k + .25))) return; // 游到岸邊或橋下就看不到
      c.fillStyle = `rgba(${rgb},${(deep * fade).toFixed(3)})`; c.beginPath(); [[4, 1], [3, 2], [2, 3], [1, 3], [0, 3], [-1, 3], [-2, 2], [-3, 1], [-4, 2], [-5, 3]].forEach(([k, w]) => { for (let e = 0; e < z; e++) c.rect(Math.round(x * 16 + ux * (k * z + e)) - ox - (w * z >> 1), Math.round(y * 16 + uy * (k * z + e)) - oy - (w * z >> 1), w * z, w * z); }); c.fill();
      if (q.k === 'gold' && (now / 1000 + i * 1.3) % 4 < .5) { c.fillStyle = `rgba(255,222,110,${(.75 * fade).toFixed(3)})`; c.fillRect(Math.round(x * 16) - ox, Math.round(y * 16) - oy - 1, 2, 1); c.fillRect(Math.round(x * 16 + ux * 3) - ox, Math.round(y * 16 + uy * 3) - oy, 1, 1); }
    });
  }
}
function drawSplash(q, t) { // 拉竿的時機剛好時，濺起來的水花
  const u = (t - q.t) / 420, x = Math.round(q.x * 16) - ox, y = Math.round(q.y * 16) - oy; if (u >= 1) { me.splash = null; return; }
  c.fillStyle = '#e4f8fc'; const r = Math.round(3 + u * 6); c.fillRect(x - r, y + 1, r * 2 + 1, 1); if (!calm) for (let i = -2; i < 3; i++) c.fillRect(Math.round(x + i * (2 + u * 4)), Math.round(y - Math.sin(Math.PI * u) * (9 - Math.abs(i) * 2)), i % 2 ? 1 : 2, 2);
}
function drawPerson() {
  if (sitting(me)) return stamp(ART.sitting(S), me.x, me.y - .35);
  shadow(me.x, me.y + .3, 6, 2);
  stamp(ART.person(S, me.dir, me.phase ? Math.floor(me.phase) % 4 : 0), me.x, me.y + .4);
}
function drawKeeper(k, t) { // 店員站在櫥窗裡，偶爾動一下
  stamp(ART.bust(k.kind, calm ? 0 : Math.floor(t / 700 + k.x) % 5 === 0 ? 1 : 0), k.x, k.y);
  if ((S.asked[k.key] !== today() || taleReady(k)) && !(k.say && k.say.until > t)) mark(markOf(k), k.x, k.y - 1.1);
}
const ROWS = [['carrot', 'lettuce', 'tomato'], ['corn', 'strawberry', 'radish'], ['pumpkin', 'blueberry', 'carrot'], ['watermelon', 'sunflower', 'lettuce']];
function drawGarden(things) { // 村民的菜園：一排一種，照時間慢慢長大
  WORLD.GARDENS.forEach(([x, y, w, h], n) => {
    if ((x + w + 1) * 16 < ox || (x - 1) * 16 > ox + low.width || (y + h + 1) * 16 < oy || (y - 2) * 16 > oy + low.height) return;
    c.drawImage(ART.plotBase(w, h), x * 16 - 8 - ox, y * 16 - 8 - oy);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { c.drawImage(ART.soil(true), (x + i) * 16 - ox, (y + j) * 16 - oy); const g = (Date.now() / (5 * HOUR) + n * .23 + j * .37 + ART.hash(i, j, 620 + n) * .12) % 1; things.push([y + j + .8, () => stamp(ART.crop(ROWS[n][j], Math.floor(g * 5)), x + i + .5, y + j + 1)]); }
  });
}
function drawVillager(v) {
  const t = performance.now(), bench = v.sit && !v.path.length;
  if (bench) { stamp(ART.beast(v.kind, v.face < 0, 0), v.x, v.y - .42); } else shadow(v.x, v.y + .3, v.kind === 'camel' ? 13 : 6, v.kind === 'camel' ? 3 : 2);
  if (v.fish && !v.path.length) drawRod(v, v.fish, t);
  if (v.show && v.show.until > t && !v.path.length) stamp(LIFE.mini(v.show.k), v.x, v.y - 1.5);
  const act = v.lines && !v.path.length && v.slot && v.slot.act, busy = act && act !== 'nap', tool = CRAFT.ACTS[act] || LIFE.ACTS[act], beat = calm ? 0 : Math.floor(performance.now() / 500);
  if (busy && tool && !v.fish) stamp(tool, v.x + .85, v.y + .4, ['chop', 'fix', 'mine', 'dig', 'broom', 'shear'].includes(act) && beat % 2 ? 2 : 0);
  if (!bench) stamp(ART.beast(v.kind, v.face < 0, act && act !== 'nap' && act !== 'sea' ? (beat >> 1) % 2 : Math.floor(v.phase) % 2), v.x, v.y + .4, v.kind === 'kangaroo' && !calm ? Math.round(Math.abs(Math.sin(v.phase * Math.PI / 2)) * 6) : 0);
  if (v.heart > performance.now()) stamp(P.heart, v.x, v.y - 1.1);
  if (v.lines && !(v.show && v.show.until > t) && !(v.say && v.say.until > performance.now()) && hasNews(v)) mark(markOf(v), v.x, v.y - (v.kind === 'duck' || v.kind === 'hedgehog' ? 1.1 : 1.45)); // 有故事可以聽，或今天的任務還沒完成
}
// 小屋與農田（自己的和朋友的都用這兩個）
function drawHouse(h, style, things, t) {
  const d = HOUSE.dims(style), X = h.x + d.w / 2, Y = h.y + d.rows, one = q => { stamp(HOUSE.pic(q, style, calm ? 0 : t), X + q.x / 16, Y + q.y / 16); if (q.m) aura(q.m, X + q.x / 16, Y + q.y / 16 - .5, 1.1); if (q.k !== 'crop' && HOUSE.PARTS[q.k].smoke) puffs(X + q.x / 16, Y + q.y / 16 - HOUSE.pic(q, style).height / 16 + .1, t); }, wallFirst = [];
  style.parts.forEach(q => { if (q.y <= HOUSE.GROUND) wallFirst.push(q); else if (q.k !== 'crop' && HOUSE.PARTS[q.k].flat) one(q); else things.push([Y + q.y / 16, () => one(q)]); });
  things.push([Y, () => { stamp(HOUSE.wall(style), X, Y - 2 / 16); wallFirst.forEach(one); }]);
}
function puffs(x, y, t) { // 炊煙
  for (let k = 0; k < 4; k++) { const a = calm ? k / 4 : (t / 3200 + k / 4) % 1, z = 3 + Math.round(a * 6); c.globalAlpha = (1 - a) * .75; c.fillStyle = '#f1eef2'; c.fillRect(Math.round(x * 16 + Math.sin(a * 5) * 4 - z / 2) - ox, Math.round(y * 16 - a * 26 - z) - oy, z, z); }
  c.globalAlpha = 1;
}
const shroomLights = f => f.plots.flatMap((p, i) => { if (!p || p.k !== 'glowshroom' || cropStage(p, f.wet) < 3) return []; const [x, y] = plotAt(f, i); return [[x + .5, y + .3, 1.3, 'shroom']]; }).slice(0, 16); // 螢光菇晚上會發光
function houseLights([h, style]) { // 晚上亮著的窗戶和燈，太多的話只算前幾個
  const d = HOUSE.dims(style), X = h.x + d.w / 2, Y = h.y + d.rows; let n = 0; const out = []; style.parts.forEach(q => { const p = q.k !== 'crop' && HOUSE.PARTS[q.k]; if (!p || !(p.glow || p.light) || ++n > 14) return; const im = HOUSE.pic(q, style); out.push([X + q.x / 16, Y + (q.y - im.height * (q.k === 'lamp' ? .8 : .5)) / 16, p.light || 1.4, ...(p.light ? ['lamp'] : [])]); }); return out;
}
function hang(p, ready, x, y, at) { // 突變的果實：成熟了才看得到樣子，還在長的時候只有小亮點
  const list = oddOnes(p); if (!list.length) return;
  if (ready) fruits(p).forEach((m, i) => { if (m) stamp(MUT.fruit(m), x + at[i % at.length][0], y + at[i % at.length][1]); }); aura(list[0], x, y - .6, ready ? 1 : .7);
}
function drawField(f, things) {
  c.drawImage(ART.plotBase(f.w, f.h), f.x * 16 - 8 - ox, f.y * 16 - 8 - oy);
  const soil = ART.soil(isWet(f.wet));
  f.plots.forEach((p, i) => { const [x, y] = plotAt(f, i); c.drawImage(soil, x * 16 - ox, y * 16 - oy); if (p) things.push([y + .8, () => drawCrop(p, f.wet, x, y)]); });
  things.push([f.y + f.h - .1, () => stamp(P.scarecrow, f.x + f.w + .3, f.y + f.h)]);
}
function drawCrop(p, wet, x, y) { // 一株作物，x、y 是那一格的左上角
    const st = cropStage(p, wet); if (multi(p)) { stamp(p.m && st < 4 ? MUT.plant(p.m, st) : ART.crop(p.k, st), x + .5, y + 1); return hang(p, st === 4, x + .5, y + .95, [[-.3, 0], [.3, -.2], [0, -.55]]); } if (!p.m) return stamp(ART.crop(p.k, st), x + .5, y + 1);
    stamp(MUT.plant(p.m, st), x + .5, y + 1); if (st === 4) { stamp(MUT.pic(p.m), x + .5, y + 1.05); } if (st > 0) aura(p.m, x + .5, y + .3, st === 4 ? 1 : .6);
}
const toScreen = (x, y) => [(x - cam.x) * scale + vw / 2, (y - cam.y) * scale + vh / 2];
function board(q) { // 告示牌上的字：跟攤位的名字一樣直接寫，太長就分兩行。變成無主的，下面有「無主」，要往上讓一點
  const s = [...q.t], gaps = s.map((v, i) => v === ' ' ? i + 1 : 0).filter(Boolean), mid = Math.ceil(s.length / 2), half = gaps.length ? gaps.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a) : mid, lines = s.length > 10 ? [s.slice(0, half).join(''), s.slice(half).join('')] : [q.t];
  lines.forEach((v, i) => label(v, q.x + .5, q.y - (q.out && isLost(q) ? 1.5 : 1) - (lines.length - 1 - i) * 15 / scale, 14, '#fff3d6', '#5a2f1a'));
}
function tagBox(text, x, y, fill) { // 作物上方的說明框，一行一項
  const tall = (text.length - 2) * 22; let [sx, sy] = toScreen(x, y);
  main.font = '700 16px "PingFang TC","Microsoft JhengHei",sans-serif'; main.textAlign = 'center'; main.textBaseline = 'middle'; const w = Math.max(...text.map(q => main.measureText(q).width)) + 20; sx = Math.max(w / 2 + 8, Math.min(vw - w / 2 - 8, sx)); sy = Math.max(sy, 130 + tall);
  main.fillStyle = '#4a2413'; main.fillRect(sx - w / 2 - 3, sy - 51 - tall, w + 6, 52 + tall); main.fillStyle = fill; main.fillRect(sx - w / 2, sy - 48 - tall, w, 46 + tall); main.fillStyle = '#43200f'; text.forEach((q, i) => main.fillText(q, sx, sy - 36 - tall + i * 22));
}
function label(text, x, y, size, fill, stroke) { // 文字用原本解析度畫，才看得清楚
  const [sx, sy] = toScreen(x, y);
  main.font = `800 ${size}px "PingFang TC","Microsoft JhengHei",sans-serif`; main.textAlign = 'center'; main.textBaseline = 'middle';
  if (stroke) { main.strokeStyle = stroke; main.lineWidth = size / 4; main.lineJoin = 'round'; main.strokeText(text, sx, sy); }
  main.fillStyle = fill; main.fillText(text, sx, sy);
}

/* ---------- 角色與移動 ---------- */
const DOCK = { x: 80, y: 56.5 }; // 新玩家下船的地方：右下角漁村的碼頭
const homeSpot = () => S.house ? { x: S.house.x + HOUSE.dims(S.style).w / 2, y: S.house.y + HOUSE.dims(S.style).rows + .5 } : S.guide < 6 ? DOCK : PLAZA;
const me = { ...homeSpot(), dir: S.house || S.guide > 5 ? 'down' : 'up', phase: 0, path: [], then: null };
PEOPLE.concat(ANIMALS).forEach(v => Object.assign(v, { phase: 0, face: 1, target: null, wait: 2000, path: [], home: [v.x, v.y] }));
const keys = new Set(), stick = { id: null, x: 0, y: 0 };
function freeStick() { stick.id = null; stick.x = stick.y = 0; const k = document.querySelector('#stick i'); if (k) k.style.transform = ''; }
const prev = new Int32Array(W * H), queue = new Int32Array(W * H);
function pathTo(from, gx, gy) { // 走到最靠近目標、走得到的格子
  const start = WORLD.index(Math.floor(from.x), Math.floor(from.y));
  let best = start, bestD = Infinity, n = 1; prev.fill(-2); prev[start] = -1; queue[0] = start;
  for (let i = 0; i < n; i++) {
    const id = queue[i], x = id % W + X0, y = Math.floor(id / W) + Y0, d = Math.hypot(x + .5 - gx, y + .5 - gy);
    if (d < bestD - 1e-9) { bestD = d; best = id; }
    if (Math.floor(gx) === x && Math.floor(gy) === y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (!walkable(x + dx, y + dy) || prev[id + dy * W + dx] !== -2 || (dx && dy && !(walkable(x + dx, y) && walkable(x, y + dy)))) continue;
      prev[id + dy * W + dx] = id; queue[n++] = id + dy * W + dx;
    }
  }
  const out = [];
  for (let id = best; id !== -1; id = prev[id]) out.unshift({ x: id % W + X0 + .5, y: Math.floor(id / W) + Y0 + .5 });
  return out.slice(1);
}
function face(dx, dy) { me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
function step(who, tx, ty, dist) {
  const dx = tx - who.x, dy = ty - who.y, d = Math.hypot(dx, dy);
  if (d <= dist) { who.x = tx; who.y = ty; return true; }
  who.x += dx / d * dist; who.y += dy / d * dist; return false;
}
// 直直走頂到樹幹、路燈這種小東西，或是差一點點就對準出入口時，自動往旁邊滑過去。有人的地上滑得比較少，才不會從作物和家具旁邊溜走
function roundIt(kx, ky, dist, dt) {
  const flat = Math.abs(kx) > Math.abs(ky), main = flat ? kx : ky, side = flat ? ky : kx, x = Math.floor(me.x), y = Math.floor(me.y), s = Math.sign(main);
  const at = flat ? me.x : me.y, moved = Math.abs(at - (me.was || 0)) > dist * .2; me.was = at;
  if (moved || Math.abs(side) > Math.abs(main) * .5) { me.bump = 0; return; }
  me.bump = (me.bump || 0) + dt; if (me.bump < 150) return;
  const ahead = n => flat ? walkable(x + s, y + n) : walkable(x + n, y + s), here = n => flat ? walkable(x, y + n) : walkable(x + n, y); if (ahead(0)) return;
  const f = flat ? me.y - y : me.x - x, gap = d => { for (let n = 1; n < 3; n++) { if (!here(d * n)) return Infinity; if (ahead(d * n)) return n - 1 + (d < 0 ? f : 1 - f); } return Infinity; };
  let wide = 1; for (const d of [-1, 1]) for (let n = 1; n < 3 && !ahead(d * n); n++) wide++;
  const a = gap(-1), b = gap(1), d = a < b ? -1 : 1, g = Math.min(a, b); if (g > (wide > 2 || WORLD.inLot(flat ? x + s : x, flat ? y : y + s) ? .35 : 1.01)) return;
  const go = d * Math.min(dist * .8, g + .02); if (flat) me.y += go; else me.x += go;
}
function update(dt) {
  if (sheet.open || yard || fix) { me.work = null; return; }
  if (inside) return updateRoom(dt);
  checkPots(); checkSea(); tickKiwi(); tickCamels(); tickTrader(dt); planVillagers(dt); tickDrops(dt); tickFish(); tickWork(dt);
  let kx = 0, ky = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) kx--;
  if (keys.has('ArrowRight') || keys.has('KeyD')) kx++;
  if (keys.has('ArrowUp') || keys.has('KeyW')) ky--;
  if (keys.has('ArrowDown') || keys.has('KeyS')) ky++;
  let pace = 1; if (stick.x || stick.y) { kx = stick.x; ky = stick.y; pace = Math.max(.45, Math.min(1, Math.hypot(kx, ky))); } // 搖桿推得越多走得越快
  const dist = dt * .0052 * (boosted('walk') ? 1.4 : 1) * (1 + .12 * power('walk') + (isNight() ? .12 * power('night') : 0)) * pace;
  if (kx || ky || me.path.length) { me.sit = me.fish = me.work = null; const n = Math.floor(me.phase / 2); if (n !== me.foot) { me.foot = n; const a = Math.floor(me.x), b = Math.floor(me.y); SFX.play(WORLD.stony(a, b) ? 'step' : WORLD.onBridge(a, b) ? 'stepWood' : WORLD.at(WORLD.TYPE, a, b) === 'A' || 'EN'.includes(WORLD.at(WORLD.TYPE, a, b, 'G')) ? 'stepSand' : 'step'); } }
  if (kx || ky) {
    me.path = []; me.then = null;
    const l = Math.hypot(kx, ky), nx = me.x + kx / l * dist, ny = me.y + ky / l * dist;
    if (walkable(Math.floor(nx), Math.floor(me.y))) me.x = nx;
    if (walkable(Math.floor(me.x), Math.floor(ny))) me.y = ny;
    roundIt(kx, ky, dist, dt); face(kx, ky); me.phase += dt * .009;
  } else if (me.path.length) {
    const p = me.path[0]; face(p.x - me.x, p.y - me.y); me.phase += dt * .009;
    if (step(me, p.x, p.y, dist)) me.path.shift();
  } else {
    me.phase = 0;
    if (me.then) { const t = me.then; me.then = null; face(t.x - me.x, t.y - me.y); t.act(); }
  }
  for (const v of PEOPLE.concat(around())) { if (v.abed) continue;
    if (v.wild && !walkable(Math.floor(v.x), Math.floor(v.y))) { [v.x, v.y] = wildSpot(v.x, v.y, v.land); v.target = null; roam(v); } // 住的地方被蓋了房子，就搬到旁邊
    if ((!(v.lines && v.path.length) && !v.sit && !(v.slot && v.slot.run) && Math.hypot(v.x - me.x, v.y - me.y) < (v.pen ? .9 : 1.6)) || (me.then && me.then.villager === v)) { v.phase = 0; if (v.x !== me.x && !v.fish) v.face = Math.sign(me.x - v.x); continue; }
    if (v.path.length) { // 正要走去下一個地方
      const p = v.path[0]; if (!walkable(Math.floor(p.x), Math.floor(p.y))) { v.path = []; v.slot = null; v.abed = false; continue; }
      v.phase += dt * .009; if (Math.abs(p.x - v.x) > .1) v.face = Math.sign(p.x - v.x);
      if (step(v, p.x, p.y, dt * (v.slot && v.slot.run ? .0044 : .003))) v.path.shift(); if (!v.path.length) { v.phase = 0; arrive(v); } continue;
    }
    if (v.fish && performance.now() > v.fish.bite + 900) { if (Math.random() < .6) v.show = { k: LIFE.catchFish(WORLD.zoneAt(v.fish.x, v.fish.y), CLOCK.hour(), false, 1, WORLD.waterAt(v.fish.x, v.fish.y)), until: performance.now() + 2600 }; v.fish.bite = performance.now() + 9000 + Math.random() * 14000; }
    if (v.slot && v.slot.next && (v.wait -= dt) < 0) { v.wait = 7000 + Math.random() * 9000; const p = v.slot.next(v); if (v.slot.run) v.wait = 0; if (p && seen[WORLD.index(...p.map(Math.floor))]) { v.path = pathTo(v, ...p); v.fish = null; } continue; }
    if (v.slot && (v.slot.act || v.slot.next)) { // 正在忙，待在原地；工作的時候做一陣子就換個地方
      v.target = null;
      if (v.slot.job && (v.wait -= dt) < 0) { v.wait = 9000 + Math.random() * 9000; if (v.slot.act === 'water') helpField(v); const a = Math.floor(v.spot[0] + Math.random() * 7 - 3), b = Math.floor(v.spot[1] + Math.random() * 5 - 2); if (WORLD.inWorld(a, b) && seen[WORLD.index(a, b)] && !WORLD.inLot(a, b)) v.path = pathTo(v, a + .5, b + .5); }
      continue;
    }
    if (v.target) {
      v.phase += dt * .009; if (v.target.x !== v.x) v.face = Math.sign(v.target.x - v.x);
      if (step(v, v.target.x, v.target.y, dt * (v.kind === 'kangaroo' ? .0028 : .0012))) { v.target = null; v.phase = 0; v.wait = v.kind === 'kangaroo' && Math.random() < .7 ? 60 : 1500 + Math.random() * 4000; }
    } else if ((v.wait -= dt) < 0) {
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)], x = Math.floor(v.x) + dx, y = Math.floor(v.y) + dy;
      if (walkable(x, y) && (v.pen ? within(x, y, v.pen) : Math.hypot(x + .5 - (v.spot || v.home)[0], y + .5 - (v.spot || v.home)[1]) < 3 && !WORLD.inLot(x, y))) v.target = { x: x + .5, y: y + .5 }; else v.wait = 300;
    }
  }
}

/* ---------- 互動 ---------- */
// x,y 是東西的位置；fx,fy 是站的位置；hit 是可點範圍
function targets() {
  const list = [];
  friends.forEach((f, id) => f.inn || list.push({ x: f.x, y: f.y, fx: f.x + (f.x > me.x ? -1 : 1), fy: f.y, hit: [f.x - .6, f.y - 1.4, f.x + .6, f.y + .5], verb: L('互動'), act: () => openFriend(id) }));
  S.drops.forEach(q => list.push({ x: q.x, y: q.y, fx: q.x, fy: q.y, hit: [q.x - .6, q.y - .9, q.x + .6, q.y + .4], verb: L('撿起'), act: () => { if (S.drops.includes(q)) pick(q); } }));
  PEOPLE.forEach(v => v.abed || list.push({ x: v.x, y: v.y, fx: v.x + (v.x > me.x ? -1 : 1), fy: v.y, hit: [v.x - .6, v.y - 2.6, v.x + .6, v.y + .5], villager: v, verb: L('聊天'), act: () => talk(v) }));
  WORLD.GARDENS.forEach(([gx, gy, gw, gh]) => list.push({ x: gx + gw / 2, y: gy + gh / 2, fx: gx + gw / 2, fy: gy + gh + .5, hit: [gx, gy, gx + gw, gy + gh], verb: L('看菜園'), act: () => toast(L('這是村民一起種的菜園，有空的人就會來照顧。')) }));
  if (!trader.away) list.push({ x: trader.x, y: trader.y, fx: trader.x + (trader.x > me.x ? -1 : 1), fy: trader.y, hit: [trader.x - .6, trader.y - 2.6, trader.x + .6, trader.y + .5], villager: trader, verb: L('看貨'), act: () => openTrader() });
  if (!trader.away) list.push({ x: pack.x, y: pack.y, fx: pack.x + (pack.x > me.x ? -1.3 : 1.3), fy: pack.y, hit: [pack.x - 1.1, pack.y - 1.9, pack.x + 1.1, pack.y + .5], villager: trader, verb: L('摸摸'), act: () => { SFX.play('camel'); pack.heart = performance.now() + 1600; toast(L`${trader.name}的駱駝很喜歡你！`); } });
  around().forEach(v => list.push({ x: v.x, y: v.y, fx: v.x + (v.x > me.x ? -1 : 1), fy: v.y, hit: v.kind === 'camel' ? [v.x - 1.1, v.y - 1.9, v.x + 1.1, v.y + .5] : [v.x - .7, v.y - .9, v.x + .7, v.y + .5], villager: v, verb: L('摸摸'), act: () => { SFX.play(v.kind); v.heart = performance.now() + 1600; today$().pet[ANIMALS.indexOf(v)] = 1; save(); toast(v === kiwi ? L('你摸到奇異鳥了！牠很少出現，今天運氣真好。') : L`${v.name}看起來很開心！`); } }));
  const tree = (p, act, verb = L('看看')) => { const x = p.x + 1, y = p.y + 1; list.push({ x: x + .5, y: y + .5, fx: x + .5, fy: y + 1.5, hit: [x - .4, y - (treeStage(p) > 1 ? 1.4 : .4), x + 1.4, y + 1], tree: p, verb, act }); };
  const care = (p, wet) => ripe(p, wet) ? L('採收') : isWet(wet) ? L('看看') : L('澆水'); S.trees.forEach(p => tree(p, () => useTree(p), care(p, p.wet))); friends.forEach(f => f.trees.forEach(p => { if (!p.hidden) tree(p, () => toast(L`這是${f.name}種的${TREES[p.k].name}樹。`)); }));
  list.push({ x: 28, y: 8.5, fx: 27.5, fy: 9.5, hit: [25.7, 5, 30.3, 9], verb: L('進商店'), act: () => openMenu('garden') });
  list.push({ x: 22.5, y: 8.5, fx: 22.5, fy: 9.5, hit: [19.7, 3.6, 24.5, 9], verb: L('進研究所'), act: () => openMenu('trade') });
  for (const [[x, y], id] of [[WORLD.FOOD, 'food'], [WORLD.MATS, 'mats'], [WORLD.FISHERY, 'fish'], [WORLD.IGLOO, 'snowlab']]) list.push({ x, y: y - .5, fx: x, fy: y + .5, hit: [x - 2.5, y - 4.8, x + 2.5, y], verb: id === 'snowlab' ? L('進研究所') : L('進商店'), act: () => openMenu(id) });
  for (const [id, x] of POOLAT) list.push({ x, y: 39.5, fx: x, fy: 40.5, hit: id === 's' ? [117.6, 37.2, 122, 39.8] : [126.1, 36.9, 128.9, 39.8], verb: L('看魚'), act: () => openPool(id) }); // 水族研究所外面的展示魚缸
  list.push({ x: WORLD.PALACE[0], y: WORLD.PALACE[1] - .5, fx: WORLD.PALACE[0], fy: WORLD.PALACE[1] + .5, hit: [117, 28, 131, 40], verb: L('進研究所'), act: enterSea });
  list.push({ x: WORLD.CASTLE[0], y: WORLD.CASTLE[1] - .5, fx: WORLD.CASTLE[0], fy: WORLD.CASTLE[1] + .5, hit: [WORLD.CASTLE[0] - 6.5, WORLD.CASTLE[1] - 10.5, WORLD.CASTLE[0] + 6.5, WORLD.CASTLE[1]], verb: L('進城堡'), act: () => enterRoom('castle') });
  WORLD.BENCHES.forEach(([x, y]) => [0, 1].forEach(i => list.push(seatAt(x + i + .5, y))));
  const house = (h, style, act, verb = L('看看')) => { const d = HOUSE.dims(style), x = h.x + d.w / 2, y = h.y + d.rows; list.push({ x, y: y - .5, fx: x, fy: y + .5, hit: [h.x + .8, h.y - 1.2, h.x + d.w - .8, y], verb, act }); };
  const field = (f, act, mine, any = !mine && ripeSpots(f).length) => f.plots.forEach((p, i) => { const [x, y] = plotAt(f, i); list.push({ x: x + .5, y: y + .5, fx: x + .5, fy: y + 1.5, hit: [x, y, x + 1, y + 1], plot: [f, i, mine], verb: mine ? (p ? care(p, f.wet) : L('播種')) : any ? L('看看') : L('幫忙澆水'), act: () => act(i) }); });
  const cook = (x, y, act) => list.push({ x: x + .5, y: y + .5, fx: x + .5, fy: y + 1.5, hit: [x, y - .6, x + 1, y + 1], verb: L('用營火'), act });
  cook(Math.floor(CAMPFIRE[0]), Math.floor(CAMPFIRE[1]), () => openFire()); friends.forEach(f => f.things.forEach(q => { if (q.item === 'campfire' && !q.hidden && !isLost(q)) cook(q.x, q.y, () => openFire()); }));
  const stand = (q, verb, act) => list.push({ x: q.x + .5, y: q.y + .5, fx: q.x + .5, fy: q.y + 1.5, hit: [q.x - .2, q.y - 2.6, q.x + 1.2, q.y + 1], show: q.on && q, verb, act }); friends.forEach((f, id) => f.things.forEach(q => { if (q.f && !q.hidden) list.push({ x: q.x + q.w / 2, y: q.y + .5, fx: q.x + q.w / 2, fy: q.y + 1.5, hit: [q.x, q.y + 1 - picOf(q.item).height / 16, q.x + q.w, q.y + 1], verb: L('看魚'), act: () => openTank(q.item, q, null, f) }); else if (q.on && !q.hidden && !isLost(q)) stand(q, L('看看'), () => q.on.t ? openTank(q.on.t, q.on, null, f) : openStand(GOODS[q.item].name, q.on, null, L`這是${f.name}的展示台。`)); }));
  friends.forEach((f, id) => f.things.forEach(q => { if (q.pot && !q.hidden) q.pot.plots.forEach((_, i) => { const x = q.x + i; list.push({ x: x + .5, y: q.y + .5, fx: x + .5, fy: q.y + 1.5, hit: [x, q.y - .9, x + 1, q.y + 1], plot: [q.pot, i, false], verb: L('看看'), act: () => familyPot(id, q.x, q.y, i) }); }); }));
  const market = (q, act) => list.push({ x: q.x + 1.5, y: q.y + .5, fx: q.x + 1.5, fy: q.y + 1.5, hit: [q.x, q.y - 1.8, q.x + 3, q.y + 1], verb: L('看攤位'), act }); friends.forEach((f, id) => f.things.forEach(q => { if (q.item === 'stall' && !q.hidden) market(q, () => openStall(id)); }));
  const lost = (q, w, act) => list.push({ x: q.x + w / 2, y: q.y + .5, fx: q.x + w / 2, fy: q.y + 1.5, hit: [q.x, q.y - .6, q.x + w, q.y + 1], verb: L('拿走'), act }); friends.forEach((f, id) => f.things.forEach(q => { if (q.out && !q.hidden && isLost(q)) lost(q, q.w, () => takeLost(id, q.raw)); }));
  S.things.forEach((q, i) => { const d = GOODS[q.k], w = d.w || 1; if (isLost(q)) lost(q, w, () => takeLost(null, q)); else if (q.k === 'stall') market(q, openMyStall); else if (potty(q.k)) q.plots.forEach((p, n) => { const x = q.x + n; list.push({ x: x + .5, y: q.y + .5, fx: x + .5, fy: q.y + 1.5, hit: [x, q.y - .9, x + 1, q.y + 1], plot: [q, n, true], verb: p ? care(p, q.wet) : L('播種'), act: () => usePlot(q, n) }); }); else if (d.tank) list.push({ x: q.x + w / 2, y: q.y + .5, fx: q.x + w / 2, fy: q.y + 1.5, hit: [q.x, q.y + 1 - picOf(q.k).height / 16, q.x + w, q.y + 1], verb: L('看魚'), act: () => openThing(q, i) }); else if (d.stand) stand(q, q.on ? L('看看') : L('放作物'), () => openThing(q, i)); else if (!d.flat) list.push({ x: q.x + w / 2, y: q.y + .5, fx: q.x + w / 2, fy: q.y + 1.5, hit: [q.x, q.y - .6, q.x + w, q.y + 1], verb: q.k === 'smelter' ? L('用熔煉爐') : q.k === 'sign' ? L('看牌子') : q.k === 'campfire' ? L('用營火') : L('查看'), act: () => openThing(q, i) }); });
  const [lx, ly] = WORLD.LIGHT; list.push({ x: lx + 1.5, y: ly + 1.5, fx: lx + 1.5, fy: ly + 2.5, hit: [lx, ly - 2.5, lx + 3, ly + 2], verb: L('看燈塔'), act: openLight });
  { const [x, y] = WORLD.PYRAMID; list.push({ x, y: y - .5, fx: x, fy: y + .5, hit: [x - 3.5, y - 5, x + 3.5, y], verb: L('看金字塔'), act: openPyramid }); }
  if (shopOpen()) { const [x, y] = shopDoor(); list.push({ x, y: y - 1, fx: x, fy: y, hit: [x - 2.3, y - 5.2, x + 2.3, y - .5], verb: L('進商店'), act: () => openStone() }); }
  if (heard('main', STORY.MAIN.length) && !shopOpen()) list.push({ x: STONE.x, y: STONE.y, fx: STONE.x, fy: STONE.y + 1, hit: [STONE.x - .7, STONE.y - 1.5, STONE.x + .7, STONE.y + .5], verb: L('聊天'), act: () => { const t = one(STORY.HOME); SFX.voice('波波', t); open(STONE.name, saying(STONE, t), button(L('我知道了'), close, { className: 'wide' })); } });
  if (S.house) house(S.house, S.style, () => enterRoom(), L('進屋')); HOSTS.forEach(v => { if (v.lot) house(v.lot, v.place.style, () => enterHome(v), L('拜訪')); });
  S.fields.forEach(f => field(f, i => usePlot(f, i), true));
  friends.forEach((f, id) => { if (f.house && !f.house.hidden) house(f.house, f.style, () => enterRoom(id), L('拜訪')); f.fields.forEach((q, n) => { if (!q.hidden) field(q, () => familyField(id, n)); }); });
  DECOR.forEach(o => { // 可以採集的樹、石頭、沙堆和礦石
    if (!o.res || Math.abs(o.x - cam.x) > 16 || Math.abs(o.y - cam.y) > 16 || WORLD.cleared(o)) return;
    const ty = Math.ceil(o.y) - 1; list.push({ x: o.x, y: ty + .5, fx: o.x, fy: ty + 1.5, hit: [o.x - .7, o.y - (o.tree || o.img.height > 40 ? 1.7 : 1), o.x + .7, o.y + .1], verb: o.by ? o.by === 'weed' ? L('拔草') : L('砍仙人掌') : { wood: o.tree ? L('砍樹') : L('砍木頭'), stone: L('敲石頭'), sand: L('挖沙'), metal: L('挖礦'), icecrystal: L('採冰晶'), sapphire: L('挖寶石') }[o.res], rest: S.nodes[o.tile] > Date.now(), act: () => gather(o) });
  });
  return list;
}
/* ---------- 工具的耐久度：S.wear 記每樣工具用過幾次，用到 uses 次就壞掉 ---------- */
const usesLeft = k => S.tools[k] ? Math.max(1, GOODS[k].uses - (S.wear[k] || 0)) : 0;
function worn(k, r) { // 在工具的圖片下面加一條耐久度
  const n = usesLeft(k) / GOODS[k].uses, bar = el('span', { className: 'wear' }), fill = el('i'), img = r.querySelector('img'), box = el('div', { className: 'pic' });
  fill.style.width = Math.max(4, n * 100) + '%'; fill.style.background = n > .5 ? '#5cae3a' : n > .2 ? '#f0b02a' : '#d8432f'; bar.append(fill); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', n > .5 ? L('耐久度：還很耐用') : n > .2 ? L('耐久度：用了一大半') : L('耐久度：快壞了'));
  img.replaceWith(box); box.append(img, bar); return r;
}
function wearOut(k) { // 工具用掉一次
  if (!S.tools[k] || extra('tool', .2)) return; const left = usesLeft(k) - 1, { name } = GOODS[k];
  if (left > 0) { S.wear[k] = GOODS[k].uses - left; if (left === 5) news(L`${name}快壞了。`); return; }
  delete S.tools[k]; delete S.wear[k]; setTimeout(() => { SFX.play('toolBreak'); feel('angry', true); }, 350); const { at } = GOODS[k]; news(at === 'light' ? L`${name}用壞了！可以到燈塔商店再買一把。` : at ? L`${name}用壞了！可以找石爺爺再買一把。` : L`${name}用壞了！可以按「合成」再做一把。`);
}
/* ---------- 採集 ---------- */
const bestTool = base => ['alloy' + base, 'iron' + base, base].find(k => S.tools[k]); // 有好幾把的話，先用最好的
function gather(o) {
  if (Math.hypot(o.x - me.x, o.y - .5 - me.y) > 2.4) return toast(L('這裡走不過去。'));
  const d = RES[o.res], left = (S.nodes[o.tile] || 0) - Date.now(), weed = o.by === 'weed', tool = weed ? undefined : bestTool(d.with), t = GOODS[tool]; // 拔草只用手：2 秒、1 個木頭
  if (left > 0) return toast(L`這裡剛採過，${duration(left)}後再來。`);
  const n = weed ? 1 + (boosted('gather') ? 1 : 0) : (tool ? d.tool + (t.more || 0) : d.hand) && (tool ? d.tool + (t.more || 0) : d.hand) + (boosted('gather') ? 1 : 0);
  if (!n) return toast(L`要先有${GOODS[d.with].name}才能採${d.name}。按「合成」就能做。`);
  me.path = []; me.then = null; me.sit = null; me.work = { o, n, hand: !tool, tool, t: 0, beat: 0, ms: weed ? 2000 : d.secs * (tool ? 1000 / (t.speed || 1) : 2000) * (1 - (isNight() ? .2 * power('night') : 0)) * (d.with === 'pick' ? 1 - .25 * power('mine') : 1) }; // 空手要花 2 倍時間
}
const waterSecs = n => n <= 12 ? 3 : n <= 24 ? 5 : 10; // 澆水要幾秒：小、中、大塊田。果樹和小塊田一樣
function startWater(x, y, area, field, done) { // area 是 [x, y, w, h]，水滴會落在這個範圍
  me.path = []; me.then = null; me.sit = null; me.work = { o: { x, y }, t: 0, beat: 0, ms: waterSecs(field ? field.plots.length : 0) * 1000 * (1 - .3 * power('water')), area, field, done };
}
function tickWork(dt) { // 澆水、砍樹、挖礦要花幾秒；走開就會停下來
  const w = me.work; if (!w) return;
  if (w.done) { if ((w.beat -= dt) <= 0) { w.beat = 900; w.hit = performance.now(); SFX.play('water', .6); } if ((w.t += dt) >= w.ms) { me.work = null; w.done(); } return; }
  const wood = w.o.res === 'wood' && w.o.by !== 'weed', sand = w.o.res === 'sand' || w.o.by === 'weed';
  if ((w.beat -= dt) <= 0) { w.beat = wood ? 500 : 620; w.hit = performance.now(); SFX.play(wood ? 'chop' : sand ? 'dig' : 'mine'); }
  if ((w.t += dt) >= w.ms) { me.work = null; SFX.play(wood ? 'treeFall' : sand ? 'pickup' : 'rockBreak'); collect(w.o, w.n, w.tool); }
}
let busy2 = 0; // 連續採集很多次，寵物會累
function collect(o, n, tool) { // tool 是用哪一把，空手就沒有
  const d = RES[o.res], cash = extra('coin', .2, 50 + Math.floor(Math.random() * 11) * 10); n += extra('gather', .2); if (cash) { setCoins(S.coins + cash); setTimeout(() => { float(o.x, o.y - 1.6, L`撿到 ${cash}$`); SFX.play('coin'); }, 500); feel('surprise', true); }
  Object.keys(S.nodes).forEach(k => { if (S.nodes[k] < Date.now()) delete S.nodes[k]; });
  S.nodes[o.tile] = Date.now() + d.back; S.mats[o.res] = (S.mats[o.res] || 0) + n; float(o.x, o.y - 1, `${d.name} +${n}`, !tool && LIFE.PICS.hand); if (tool) wearOut(tool);
  if (RESAT.has(o.tile) && inClaim(o.tile)) refreshLots(); // 在範圍內：馬上變成空地
  bump('gather'); if (++busy2 % 30 === 0) feel('tired', true); if (!S.met) { S.met = true; toast(L('採到材料了！按「合成」看看可以做什麼。')); }
  save();
}
const lockKey = k => `${CRAFT.has('place', k) || has(BREW, k) ? 'goods' : CRAFT.isMat(k) ? 'mats' : 'bag'}:${k}`, locked = k => !!S.lock[lockKey(k)]; // 上鎖的東西不會被賣掉或送出去，要用在合成或任務時會先問
function canLock(key) { const [from, k] = key.split(':'); return !['mats', 'goods'].includes(from) && !(from === 'bag' && (has(EATS, k) || has(FARMED, k))); } // 食物、蛋和牛奶、材料不能鎖，需要就直接扣掉
const catches = () => Object.keys(LIFE.CATCH).filter(k => S.bag[k] > 0).sort((a, b) => LIFE.CATCH[a].price - LIFE.CATCH[b].price); // 包含巨大、黃金和聖光的魚
const anyOf = k => k === 'anyfish' || k.startsWith('kin:'), fits = (k, id) => k === 'anyfish' || 'kin:' + LIFE.sort(id) === k; // 要選魚的材料：任何一種、某一種
const fishLots = k => [...Object.keys(S.bag).filter(q => S.bag[q] > 0 && has(LIFE.CATCH, q) && fits(k, q)).map(q => ({ k: q, n: S.bag[q], name: nameOf(q), price: LIFE.CATCH[q].price, lock: locked(q), odd: fancy(q) })),
  ...S.pets.filter(q => FRY.grown(q) && fits(k, q.k)).map(q => ({ pet: q, n: 1, name: FRY.name(q), price: FRY.price(q), lock: !!q.l, odd: true }))].sort((a, b) => a.price - b.price); // 手上可以用的魚，價值低的在前面。pet 是養大的魚；odd 是用之前一定要問的
const count = (k, open) => fishLots(k).reduce((a, q) => a + (open && q.lock ? 0 : q.n), 0);
const stock = k => anyOf(k) ? count(k) : (CRAFT.isMat(k) ? S.mats[k] : CRAFT.has('tool', k) ? S.tools[k] : lockKey(k).startsWith('goods') ? S.goods[k] : S.bag[k]) || 0;
const free = k => anyOf(k) ? count(k, true) : locked(k) ? 0 : stock(k); // 沒有上鎖的
const lockedUse = cost => Object.keys(cost).filter(k => !anyOf(k) && locked(k) && stock(k)).map(k => [k, cost[k]]); // 照這個配方會用到哪些上鎖的東西：[種類, 幾個]。魚另外選
const lockedFish = cost => Object.keys(cost).filter(anyOf).flatMap(k => { let n = cost[k]; return fishLots(k).sort((a, b) => a.lock - b.lock).filter(q => { const use = n > 0 && q.lock; n -= q.n; return use; }); }); // 沒上鎖的魚不夠用時，會用到哪些上鎖的
const lockText = (cost, odds = []) => { const at = matchOdd(odds), short = [...new Set(odds.filter((t, i) => at[i] < 0))].map(t => [oddName(t), S.special.filter(q => q.l && fitsOdd(q, t)).length]).filter(q => q[1]); return [...lockedUse(cost).map(([k]) => L`${nameOf(k)}鎖著，你有 ${stock(k)} 個`), ...lockedFish(cost).map(q => L`${q.name}鎖著，你有 ${q.n} 個`), ...short.map(([t, n]) => L`${t}鎖著，你有 ${n} 顆`)].join(L('。')); };
const lockTag = text => { const q = el('small', { className: 'held' }); q.innerHTML = LOCK[1]; q.append(el('span', { textContent: text })); return q; }, lockNote = (r, cost, odds) => { const t = lockText(cost || {}, odds); if (t) r.querySelector('.info').append(lockTag(t)); return r; }; // 在一列下面寫出哪些是鎖著的
/* ---------- 特別的魚有重量（公斤） ----------
   S.heft 記手上每一條多重，重的在前面；放進魚缸的，重量跟著那一隻走。S.heavy 記每一種釣過最重的。賣掉、送出去或放進魚缸時，先拿最輕的 */
const fancy = k => has(LIFE.GRAND, k), kg = w => w < 1 ? L`${Math.max(1, Math.round(w * 1000))} 公克` : L`${w < 99.95 ? w.toFixed(1) : Math.round(w)} 公斤`;
const heftOf = k => fancy(k) ? S.heft[k] || [] : [], heftText = (list, most = 5) => list.length ? L`重 ${list.slice(0, most).map(kg).join(L('、'))}${list.length > most ? L('…') : ''}` : '';
const addHeft = (box, k, list) => { box.heft[k] = [...(box.heft[k] || []), ...list].sort((a, b) => b - a); };
function weighAll() { // 每次存檔前對一次數量：魚移動時重量跟著走，少了就從最輕的拿掉，沒有重量的（以前釣的）補上
  new Set([...Object.keys(S.bag).filter(fancy), ...Object.keys(S.heft)]).forEach(k => {
    const a = S.heft[k] || [], na = S.bag[k] || 0;
    a.sort((x, y) => y - x); a.length = Math.min(a.length, na); while (a.length < Math.min(na, 200)) { const w = LIFE.weigh(k); a.push(w); if (S.found[k]) S.heavy[k] = Math.max(S.heavy[k] || 0, w); }
    a.sort((x, y) => y - x); if (a.length) S.heft[k] = a; else delete S.heft[k];
  });
}
/* ---------- 魚缸：空的收在 S.goods，裡面有魚或佈置過的收在 S.kept，拿出來時都還在 ---------- */
const isTank = q => !!(GOODS[q.k || q.item] || {}).tank;
function stowTank(k, q) { if (q.f && q.f.length || q.deco) S.kept.push({ t: 'tank', k, f: q.f || [], ...(q.deco ? { deco: q.deco } : {}) }); else S.goods[k] = (S.goods[k] || 0) + 1; }
const spareTanks = k => [...S.kept.filter(q => q.t === 'tank' && q.k === k), ...Array(S.goods[k] || 0).fill({ k, f: [] })]; // 收著的，有魚的在前面
function useTank(q) { const i = S.kept.indexOf(q); if (i >= 0) S.kept.splice(i, 1); else if (!--S.goods[q.k]) delete S.goods[q.k]; } // 拿出一個
const inTank = q => ({ f: [...q.f], ...(q.deco ? { deco: q.deco } : {}) }), tankNote = q => [q.f.length ? L`裡面有 ${q.f.length} 隻` : '', q.deco ? L('佈置過') : ''].filter(Boolean).join(L('，')); // 收著的魚缸裡有什麼
const swim = f => { const n = new Map(); f.map(FRY.name).forEach(k => n.set(k, (n.get(k) || 0) + 1)); return [...n].map(([k, a]) => k + (a > 1 ? ` × ${a}` : '')).join(L('、')); }; // 缸裡有哪些魚
const nameOf = k => (GOODS[k] || ITEMS[k] || LIFE.ALL[k]).name;
const can = cost => Object.keys(cost).every(k => stock(k) >= cost[k]); // 上鎖的也算，真的要用之前會先問
const pay = cost => Object.keys(cost).forEach(k => { if (anyOf(k)) return; // 魚在 askUse 裡選好，已經拿走了
  const box = CRAFT.isMat(k) ? S.mats : CRAFT.has('tool', k) ? S.tools : lockKey(k).startsWith('goods') ? S.goods : S.bag; box[k] -= cost[k]; if (!box[k] && box !== S.mats) { delete box[k]; if (box === S.tools) delete S.wear[k]; } });
const needText = cost => Object.keys(cost).map(k => `${nameOf(k)} ${cost[k]}`).join(L('、')); // 只寫需要幾個
const boosted = k => (S.boost[k] || 0) > Date.now();

/* ---------- 坐下 ---------- */
const seatAt = (x, y) => ({ x, y: y + .5, fx: x, fy: y + 1.5, hit: [x - .5, y - .7, x + .5, y + 1], verb: L('坐下'), act: () => sit(x, y) });
function sit(x, y) {
  const spot = { x, y: y + 1.5 };
  if (Math.hypot(me.x - spot.x, me.y - spot.y) > .9) return toast(L('這張椅子前面走不過去。'));
  if ([...friends.values()].some(f => f.sit && Math.hypot(f.x - spot.x, f.y - spot.y) < .4)) return toast(L('這裡有人坐了，坐旁邊吧。'));
  const who = VILLAGERS.find(v => v.sit && Math.hypot(v.x - spot.x, v.y - spot.y) < .4); if (who) return toast(L`${who.name}坐在這裡，坐旁邊的位子吧。`);
  Object.assign(me, spot, { dir: 'down', path: [], then: null, sit: spot }); SFX.play('sit'); toast(L('坐下來休息一下。走動就會站起來。'));
}

/* ---------- 牧場的掉落物：關掉遊戲時也會掉，但一樣會隨時間消失 ---------- */
let dropWait = 0;
function tickDrops(dt) {
  for (let i = S.drops.length - 1; i >= 0; i--) if (Math.hypot(S.drops[i].x - me.x, S.drops[i].y - me.y) < .75) pick(S.drops[i]);
  if ((dropWait -= dt) > 0) return; dropWait = 1000;
  const now = Date.now(), had = S.drops.length; let fresh2 = false; S.drops = S.drops.filter(q => q.until > now && q.until < now + LIFE.GONE * 2);
  ANIMALS.forEach((v, i) => {
    const d = LAY[v.kind]; if (!d) return;
    if (!S.lay[i] || S.lay[i] > now + d.every * 2 || S.lay[i] + LIFE.GONE <= now) S.lay[i] = now - LIFE.GONE + Math.random() * d.every; // 第一次來或離開很久：地上的量和平常一樣
    while (S.lay[i] <= now) {
      if (S.lay[i] + LIFE.GONE > now && S.drops.length < 30) {
        const [a, b, w, h] = v.pen, x = Math.max(a + .4, Math.min(a + w - .4, v.x + Math.random() * 3 - 1.5)), y = Math.max(b + .5, Math.min(b + h - .3, v.y + Math.random() * 2 - 1));
        const ok = walkable(Math.floor(x), Math.floor(y)); S.drops.push({ k: d.k, x: ok ? x : v.x, y: ok ? y : v.y, until: S.lay[i] + LIFE.GONE }); fresh2 = true;
      }
      S.lay[i] = Math.max(S.lay[i], now - LIFE.GONE) + d.every * (.7 + Math.random() * .6);
    }
  });
  if (fresh2 || had !== S.drops.length) save();
}
function put(k, n) { // 放進對的地方：材料或背包
  if (k === 'coins') return setCoins(S.coins + n);
  const box = CRAFT.isMat(k) ? S.mats : S.bag; box[k] = (box[k] || 0) + n;
}
function pick(q) { const n = 1 + extra('animal', .2); SFX.play('pickup'); S.drops.splice(S.drops.indexOf(q), 1); put(q.k, n); S.found[q.k] = (S.found[q.k] || 0) + n; float(q.x, q.y - .8, `${nameOf(q.k)} +${n}`); save(); }

/* ---------- 釣魚 ---------- */
/* 魚的脾氣：四種拉浮標的動作，各有自己的「！」深淺變化。浮標沉得越深，「！」越不透明，這時候拉，釣到特別的魚的機率越高。遊戲裡不說明，讓大家自己發現
   tug 拉浮標多久, hold「！」停多久, sink 浮標沉多深 [「！」出現後幾毫秒, 深度 0 到 1]，最深的那一段就是最好的時機 */
const MOODS = {
  hasty: { tug: [1000, 2200], hold: [1000, 1700], sink: [[0, .3], [90, 1], [650, 1], [950, .3]] }, // 急性子：左右急甩。一出現就最深，很快變淡
  slow: { tug: [3200, 5400], hold: [2200, 3000], sink: [[0, .05], [850, 1], [1550, 1], [1950, .3]] }, // 慢郎中：慢慢繞圈。從淡慢慢變深
  sly: { tug: [2300, 4200], hold: [2000, 2800], sink: [[0, 0], [200, .6], [480, .05], [750, 1], [1400, 1], [1750, .3]] }, // 愛試探：動一下停一下。深一下、變淡，第二次才最深
  stubborn: { tug: [2600, 4600], hold: [2500, 3300], sink: [[0, .4], [1150, .4], [1300, 1], [1950, 1], [2250, .3]] }, // 倔脾氣：一直往外拉。停在半深不動，忽然變最深
};
const BEST = 1, SPOT = 2; // 特別的魚的機率：最淡 1 倍，沉到最深時拉 2 倍；在好釣的地點再乘 2 倍
const between = ([a, b]) => a + Math.random() * (b - a);
function sunk(f, u) { const q = f.mood && MOODS[f.mood].sink; if (!q) return 1; for (let i = 1; i < q.length; i++) if (u < q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * (u - q[i - 1][0]) / (q[i][0] - q[i - 1][0]); return q[q.length - 1][1]; }
const isWater = (x, y) => WORLD.at(WORLD.EDGE, Math.floor(x), Math.floor(y), -9) < -.2 && !WORLD.onBridge(Math.floor(x), Math.floor(y));
// 魚先拉著浮標移動一陣子（tug），然後浮標沉下去、出現「！」（bite）。room 是浮標能移動多遠，不會被拉到岸上
function nibble(f) { f.mood = f.practice ? '' : one(Object.keys(MOODS)); f.tug = f.practice ? 3000 : between(MOODS[f.mood].tug); f.bite = performance.now() + (f.practice ? 2500 : (3000 + Math.random() * 6000) * (boosted('fish') ? .5 : 1) * (1 - .2 * power('bite'))) + f.tug; f.seed = Math.random() * 6; f.last = f.practice ? 5000 : between(MOODS[f.mood].hold) + 500 * power('hold'); f.rang = f.felt = false; return f; }
function floatAt(f, dx, dy, t) { // 浮標現在在哪裡；dx, dy 是拋竿的方向
  const u = Math.min(t, f.bite) - f.bite + f.tug; if (!f.tug || !(u > 0)) return { x: f.x, y: f.y, pulled: false };
  const r = Math.min(1, u / (f.mood === 'hasty' ? 200 : 450)) * (f.room === undefined ? .3 : f.room), slow = calm ? 2 : 1, go = (s, o) => ({ x: f.x - dy * s * r + dx * o * r, y: f.y + dx * s * r + dy * o * r, pulled: true });
  if (f.mood === 'hasty') return go(Math.sin(u / 85 / slow / slow + f.seed) * .6 + Math.sin(u / 330 + f.seed) * .45, .3 + .2 * Math.sin(u / 240));
  if (f.mood === 'slow') return go(Math.sin(u / 760 / slow + f.seed) * 1.1, .3 + .3 * Math.cos(u / 760 / slow + f.seed));
  if (f.mood === 'sly') { const n = Math.floor(u / 720), q = Math.min(1, u % 720 / 220), e = q * q * (3 - 2 * q), at = (i, k) => i < 0 ? (k ? .3 : 0) : k ? ART.hash(i, Math.floor(f.seed * 999), 912) * .6 : (i % 2 ? 1 : -1) * (.45 + ART.hash(i, Math.floor(f.seed * 999), 911) * .6), m = k => at(n - 1, k) + (at(n, k) - at(n - 1, k)) * e; return go(m(0), m(1)); }
  if (f.mood === 'stubborn') return go(Math.sin(u / 1300 / slow + f.seed) * .25 + (calm ? 0 : Math.sin(u / 45) * .04), .05 + .55 * Math.min(1, u / 2400)); // 直直往外拉，線一直抖
  const side = Math.sin(u / 430 / slow + f.seed) + (calm ? 0 : Math.sin(u / 170) * .16), out = .3 + .3 * Math.sin(u / 610 / slow + f.seed * 2);
  return { x: f.x - dy * side * r + dx * out * r, y: f.y + dx * side * r + dy * out * r, pulled: true };
}
function floatRoom(f, dx, dy) { return [1, .7, .45, .25].find(r => [-1.16, -.9, -.6, -.3, 0, .3, .6, .9, 1.16].every(a => [0, .2, .4, .6].every(b => isWater(f.x - dy * a * r + dx * b * r, f.y + dx * a * r + dy * b * r)))) || .1; }
const float2 = (p, f, t) => { const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy) || 1; return floatAt(f, dx / d, dy / d, t); };
function newCast(p, more) { // 太靠岸的話，浮標往旁邊寬一點的水面挪一些，魚才拉得動
  const at = q => { const d = Math.hypot(q.x - me.x, q.y - me.y) || 1; return floatRoom(q, (q.x - me.x) / d, (q.y - me.y) / d); }; let best = { ...p, room: at(p) };
  for (let r = .4; r < 1.3 && best.room < .7; r += .4) for (let i = 0; i < 12; i++) { const q = { x: p.x + Math.cos(i * Math.PI / 6) * r, y: p.y + Math.sin(i * Math.PI / 6) * r }; if (isWater(q.x, q.y) && at(q) > best.room) best = { ...p, ...q, room: at(q) }; }
  return nibble({ ...best, ...more });
}
function castPoint(x, y) { // 往點的方向，找離自己 4 格以內的水面
  const d = Math.hypot(x - me.x, y - me.y) || 1;
  for (let r = Math.min(d, 3.8); r > .8; r -= .3) { const a = me.x + (x - me.x) / d * r, b = me.y + (y - me.y) / d * r; if (isWater(a, b)) return { x: a, y: b }; }
  return null;
}
const bestRod = () => ['rod3', 'rod2', 'rod'].find(k => S.tools[k]); // 有好幾支的話，先用最好的
function cast(x, y) {
  if (!bestRod()) return toast(L('有釣竿就能在這裡釣魚。先去綿羊牧場撿羊毛，合成繩子，再做釣竿。'));
  const p = castPoint(x, y); if (!p) return toast(L('離水太遠了，再靠近一點。'));
  me.sit = null; me.path = []; me.then = null; face(p.x - me.x, p.y - me.y); me.fish = newCast(p, { rod: bestRod() }); SFX.play('cast'); const z = WORLD.zoneAt(p.x, p.y); if (has(LIFE.ZONES, z) && z !== 'open' && z !== 'fresh') toast(L`拋到${LIFE.ZONES[z]}了！`); // 怎麼釣只有失敗時才提醒
}
let lost3 = 0; // 魚連續跑掉幾次，越來越難過
function tickFish() { const f = me.fish, t = performance.now(); if (f && !f.felt && t > f.bite - f.tug) { f.felt = true; SFX.play('tug'); } if (f && t > f.bite && !f.rang) { f.rang = true; SFX.play('bite'); } if (f && t > f.bite + f.last) { nibble(f); SFX.play('fail'); feel(['sad', 'down', 'cry'][lost3++ % 3], true); toast(L('魚跑掉了。浮標沉下去、出現「！」的時候，要馬上點一下畫面。')); } }
const lucks = (f, deep) => { const up = {}, spot = WORLD.luckOf(f.x, f.y); Object.keys(LIFE.GRADE).forEach(g => { up[g] = (1 + BEST * deep ** 2) * (spot.includes(g) ? SPOT : 1); }); return up; };
function reel() {
  const f = me.fish, t = performance.now(); me.fish = null;
  if (t < f.bite) { SFX.play('fail'); feel('sulk', true); return toast(f.practice ? L('太早拉了！等「！」出現再點。找阿海可以再練習一次。') : L('太早拉了。魚會先拉著浮標跑，等浮標沉下去、出現「！」再點一下畫面。')); }
  const base = !f.practice && seekOld(WORLD.zoneAt(f.x, f.y)) ? 'ancient' : LIFE.catchFish(WORLD.zoneAt(f.x, f.y), CLOCK.hour(), boosted('lure'), (GOODS[f.rod] || {}).rare, WORLD.waterAt(f.x, f.y)), deep = f.mood ? sunk(f, t - f.bite) : 0, ok = deep > .95, g = f.practice ? '' : LIFE.grade(lucks(f, deep)), k = g ? `${base}_${g}` : base, first = !S.found[base], more = g || f.practice || base === 'ancient' ? 1 : 1 + extra('fish', .1); let w = 0; if (base === 'ancient' && S.tale.tower.ch > 0 && S.tower.old < 2) S.tower.old++; if (g) { weighAll(); w = LIFE.weigh(k); addHeft(S, k, [w]); S.heavy[k] = Math.max(S.heavy[k] || 0, w); S.found[k] = (S.found[k] || 0) + 1; setTimeout(() => SFX.play('sparkle'), 450); }
  S.prize = topFish([...(S.prize || []), { k, w }]); joinPool({ k, w }); topsNew = true; put(k, more); if (!f.practice) wearOut(f.rod); S.found[base] = (S.found[base] || 0) + more; lost3 = 0; if (ok) { const q = float2(me, f, t); me.splash = { x: q.x, y: q.y, t }; SFX.play('splash'); } feel(first ? 'surprise' : g || FISH[base].base >= LIFE.RARE ? 'proud' : 'happy', true); const d = today$(); d.fish = (d.fish || 0) + 1; d.catch = d.catch || {}; d.catch[base] = (d.catch[base] || 0) + 1; TELLERS.forEach(v => { const o = opened(v); if (o && (o.fish || (o.night && CLOCK.night()))) S.tale[v.key].n++; }); SFX.play('reel'); float(me.x, me.y - 1.9, `${nameOf(k)} +${more}`);
  if (f.practice && !S.lesson) { S.lesson = true; put('rope', 1); toast(L`釣到${nameOf(k)}了！阿海送你 1 條繩子，可以拿來做釣竿。`); } else toast(`${L`${first ? L('第一次釣到') : L('釣到')}${nameOf(k)}了！`}${w ? L`重 ${kg(w)}。` : ''}`);
  save();
}
function go(t) { leaveRoom(); me.work = null; me.path = pathTo(me, t.fx, t.fy); me.then = t; }
function gain(k, n, x, y) { S.bag[k] = (S.bag[k] || 0) + n; S.found[k] = (S.found[k] || 0) + n; float(x, y - .6, `${ITEMS[k].name} +${n}`); }
// 田地一次照顧一整塊：收成全部成熟的，或替整塊田澆水
function waterAt(f, t) { // 家人在 t 這個時間幫忙澆過水（可能是你離線的時候）
  f.plots.forEach(p => { if (p && p.at < t) { const all = t - p.at, damp = Math.max(0, Math.min(t, f.wet) - p.at); p.done += damp + (all - damp) / 2; p.at = t; } }); f.wet = Math.max(f.wet, t + WET);
}
// 灑水器：周圍 2 格只要碰到農田或盆栽的一角，就整塊自動澆水。auto 是照現在的位置算出來的
const apart = (a, b) => Math.max(a.x - (b.x + (b.w || 1)), b.x - (a.x + (a.w || 1)), a.y - (b.y + (b.h || 1)), b.y - (a.y + (a.h || 1))) + 1; // 中間隔幾格，1 就是緊鄰（斜的也算）
const wetBeds = q => beds().filter(f => apart(q, f) <= GOODS.sprinkler.water);
function syncWater() {
  const on = new Set(S.things.filter(q => q.k === 'sprinkler').flatMap(wetBeds));
  beds().forEach(f => { if (on.has(f) === !!f.auto && (!f.auto || f.wet > Date.now() + 1e12)) return; if (on.has(f)) f.auto = true; else delete f.auto; waterField(f); }); // 拿走以後，土還會濕一陣子
}
function waterField(f) { f.plots.forEach(p => p && settle(p, f.wet)); f.wet = Date.now() + (f.auto ? 1e13 : WET); }
const wetText = f => f.auto ? L('有灑水器，不用澆水。') : L`土還會濕 ${duration(f.wet - Date.now())}，不用澆水。`;
function usePlot(f, i) { // 採收只收這一格，澆水則是整塊田一起
  const p = f.plots[i], [x, y] = plotAt(f, i);
  if (!p) return sowing() ? sowOne(f, i) : openSeeds(f, i);
  if (ripe(p, f.wet)) return harvest(f, i);
  if (isWet(f.wet)) return openPlant(p, f, x + .5, y + .5);
  startWater(x + .5, y + .5, [f.x, f.y, f.w, f.h], f, () => {
    if (!hasBed(f)) return;
    tickNature(); if (!isWet(f.wet)) waterField(f); hurry(); bump('water'); save(); SFX.play('water'); float(x + .5, y - .5, L('澆水')); const left = timeLeft(p, f.wet); toast(L`${isPot(f) ? L('花盆') : L('整塊田')}澆好水了，可以維持 6 小時。${f.plots[i] !== p ? '' : left > 0 ? L`${plantName(p)}還要 ${duration(left)}。` : L`${plantName(p)}可以採收了。`}`);
  });
}
function harvest(f, i) {
  tickNature(); const p = f.plots[i], [x, y] = plotAt(f, i), mine = { p, x, y, w: 1, wet: f.wet, ...(f.k === 'twinpot' ? { twin: f } : {}) }, mate = partner(mine), said = reap(p, x + .5, y, S.name, twinned(mine) ? MUT.TWIN : 1); if (!said) return; if (mate) cross(mate, x + .5, y);
  f.plots[i] = regrow(p, Date.now()); if (multi(p) && !f.plots[i]) toast(L`${said === true ? '' : said}這株${ITEMS[p.k].name}已經採收 ${ITEMS[p.k].times} 次，採完了，可以重新播種。`); save();
}
const regrow = (p, at) => multi(p) && picksLeft(p) > 1 ? { k: p.k, done: 0, at, old: true, c: (p.c || 0) + 1, ...(p.m ? { m: p.m } : {}) } : null; // 採收後那一格剩什麼：會一直結果的，下一輪重新長一批果實；採收次數用完就空出來
function reap(p, x, y, by = S.name, luck = 1) { // 收下一株的果實：突變的一顆一顆記重量，其他的放進背包
  const d = ITEMS[p.k], odd = oddOnes(p), plain0 = multi(p) ? d.n - odd.length : odd.length ? 0 : d.n, plain2 = plain0 && plain0 + extra('crop', .1), rich = 1 + .3 * power('seeds'), seeds = [], what = has(TREES, p.k) ? L('樹苗') : L('種子');
  if (S.special.length + odd.length > MAX_SPECIAL) { toast(L`特殊作物最多放 ${MAX_SPECIAL} 個，先拿去研究所賣，或從背包拿出來擺在島上吧。`); return false; }
  const kept = odd.map(m => { const g = MUT.weigh(m), first = learn(m); S.special.push({ m, g, ...grower(by) }); logLab({ m, g, b: by }); S.found[p.k] = (S.found[p.k] || 0) + 1; if (first) news(L`湊出新的組合「${MUT.COMBOS[first].name}」！價格變成 ${MUT.COMBOS[first].x} 倍，已經記進成就的「組合」。`); bump('mut'); if (Math.random() < MUT.INHERIT * luck * rich) seeds.push(m); else if (S.guide === 4 && p.k === 'radish' && MUT.types(m).includes('fire')) seeds.push(MUT.only('radish', 'fire')); /* 新手教學一定拿得到種子 */ return L`${MUT.name(m)}（${MUT.kilos(m, g)}）`; });
  if (plain2) { gain(p.k, plain2, x, y); if (Math.random() < MUT.DROP * rich) seeds.push(MUT.roll(p.k)); }
  seeds.forEach(m => { S.mut[m] = (S.mut[m] || 0) + 1; });
  if (odd.length) float(x, y - 1.1, L`突變 +${odd.length}`); if (seeds.length) float(x, y - 1.6, L`突變${what} +${seeds.length}`);
  const said = [kept.length ? L`收成${kept.join(L('、'))}` : '', seeds.length ? L`掉了${seeds.map(m => MUT.name(m)).join(L('、'))}的${what}` : ''].filter(Boolean).join(L('，')) + L('！'); if (kept.length || seeds.length) toast(said);
  SFX.play('harvest'); if (kept.length || seeds.length) setTimeout(() => SFX.play('sparkle'), 380); feel(kept.length ? 'proud' : 'happy', true); today$().harvest++; return kept.length || seeds.length ? said : true;
}

/* ---------- 隔壁配種：兩株相鄰的同一種突變作物都成熟時，採收其中一株，有機率掉混合種子 ---------- */
const growing = () => [...beds().flatMap(f => f.plots.map((p, i) => { const [x, y] = plotAt(f, i); return { p, x, y, w: 1, wet: f.wet, ...(f.k === 'twinpot' ? { twin: f } : {}) }; })), ...S.trees.map(p => ({ p, x: p.x, y: p.y, w: 3, wet: p.wet }))].filter(q => q.p);
const gap = (a, b) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.w), b.y - (a.y + a.w)) + 1; // 中間隔幾格，1 就是緊鄰（斜的也算）
const charms = () => S.things.filter(q => GOODS[q.k].charm).map(q => ({ k: q.k, x: q.x, y: q.y, w: 1 }));
const pairUp = (a, b) => oddOnes(a.p).flatMap(m => oddOnes(b.p).map(n => MUT.mix(m, n))).filter(Boolean); // 兩株可以配出哪些種子
const mature = q => q.p && ripe(q.p, q.wet) && oddOnes(q.p).length > 0;
const twinned = a => !!a.twin && mature(a) && a.twin.plots.every(p => p && p.k === a.p.k && mature({ p, wet: a.wet })); // 配種盆栽裡兩株都是同一種突變作物，而且都熟了
function partner(a, list = growing()) { // 旁邊可以配種的同伴：{ list 可能的種子, odds 機率 }
  if (!mature(a)) return null; const mates = list.filter(b => b.p !== a.p && b.p.k === a.p.k && gap(a, b) <= 1 && mature(b)).map(b => [b, pairUp(a, b)]).filter(q => q[1].length); if (!mates.length) return null;
  const home = a.twin && mates.find(q => q[0].twin === a.twin), [b, seeds] = home || mates[Math.floor(Math.random() * mates.length)], bees = charms().some(q => q.k === 'hive' && (gap(q, a) <= GOODS.hive.charm || gap(q, b) <= GOODS.hive.charm)); return { list: seeds, odds: Math.min(1, MUT.CROSS * (!has(TREES, a.p.k) && ITEMS[a.p.k].rare < MUT.COMMON[0] ? MUT.COMMON[1] : 1) * (bees ? MUT.HIVE : 1) * (home ? MUT.TWIN : 1)) };
}
function cross({ list, odds: n }, x, y) {
  if (Math.random() >= n) return; const id = one(list), what = has(TREES, MUT.parse(id).k) ? L('樹苗') : L('種子'); S.mut[id] = (S.mut[id] || 0) + 1; bump('cross'); float(x, y - 2.1, L`混合${what} +1`); SFX.play('sparkle'); news(L`配種成功！得到${MUT.name(id)}的${what}。`);
}


/* ---------- 環境造成的突變：關掉遊戲的時間，也會照當時的天氣補算 ---------- */
const CAMPFIRE = [WORLD.CAMP[0] + 4.5, WORLD.CAMP[1] + 1.5]; // 洛克的營火
const fires = () => [CAMPFIRE, ...S.things.filter(q => q.k === 'campfire').map(q => [q.x + .5, q.y + .5])];
function ripeAt(p, wet) { const left = Math.max(0, need(p) - p.done), damp = Math.max(0, (wet || 0) - p.at); return p.at + (left <= damp ? left : damp + (left - damp) * 2); }
const skies = new Map();
function skyAt(t) { // 那段時間的天氣
  const n = Math.floor(t / MIN); if (skies.has(n)) return skies.get(n); if (skies.size > 4000) skies.clear();
  const rain = weather(t).kind, list = [CLOCK.night(t) ? 'night' : rain ? '' : 'sun', rain ? 'rain' : '', rain === 'heavy' ? 'storm' : ''].filter(Boolean); skies.set(n, list); return list;
}
const landAt = (x, y) => { const a = Math.floor(x), b = Math.floor(y); return WORLD.at(WORLD.EDGE, a, b, 9) <= 3 ? 'shore' : WORLD.cold(a, b) ? 'snowland' : WORLD.at(WORLD.TYPE, a, b) === 'E' ? 'desert' : 'lawn'; }; // 這個位置算哪一種地形
const skyOver = (t, x, y) => WORLD.cold(x, y) ? skyAt(t).flatMap(k => k === 'rain' ? ['snowfall'] : k === 'storm' ? [] : [k]) : skyAt(t); // 雪地高原不下雨，改成下雪，也不會打雷
const factors = (p, x, y, wet, t, hot, aid = charms()) => [...new Set(aid.filter(q => Math.max(Math.abs(q.x + .5 - x), Math.abs(q.y + .5 - y)) <= (has(TREES, p.k) ? 2 : 1)).map(q => q.k)), ...skyOver(t, x, y), landAt(x, y), ...(t > (wet || 0) ? ['dry'] : []), ...(hot.some(q => Math.hypot(q[0] - x, q[1] - y) <= MUT.NEAR + (has(TREES, p.k) ? 1 : 0)) ? ['fire'] : []), ...(p.f ? [p.f] : [])]; // x、y 是作物的中間
/* ---------- 打雷：每 2 小時裡，只要有下雨就會打 1 次雷，打中自己田裡的一株作物或一棵果樹 ---------- */
const BOLT = { every: 2 * HOUR, fire: .8, back: 24 * HOUR }; // fire：旁邊 1 格以內變成烈焰的機率。back：離線時最多補算多久
let bolt = null; // 正在畫的閃電
function boltTime(n) { // 第 n 個 2 小時裡，打雷的時間；沒下雨就沒有
  for (let i = 0; i < BOLT.every / SPELL; i++) { const s = spell(n * BOLT.every / SPELL + i); if (s) return s.from + (s.to - s.from) * (.3 + .4 * ART.hash(n % 9973, 1, 711)); } return 0;
}
function charge(p, type) { // 加上一種突變；一次結好幾顆的，只有其中一顆會變。回傳新的編號，沒變就空白
  if (!multi(p)) { const id = MUT.add(p.k, p.m || '', type); if (id === (p.m || '')) return ''; p.m = id; return id; }
  const free = fruits(p).map((id, i) => [i, MUT.add(p.k, id, type)]).filter(([i, id]) => id !== p.r[i]); if (!free.length) return ''; const [i, id] = one(free); p.r[i] = id; return id;
}
function boltTo(now, sum) { // 算到 now 為止打過的雷，加進 sum
  if (!S.bolt || S.bolt > now) { S.bolt = now; return; } const from = Math.max(S.bolt, Date.now() - BOLT.back); S.bolt = now;
  for (let n = Math.floor(from / BOLT.every); n <= Math.floor(now / BOLT.every); n++) {
    const t = boltTime(n); if (!t || t <= from || t > now) continue;
    const all = growing().filter(q => q.p.e && q.p.e <= t), sky2 = all.filter(q => !WORLD.cold(q.x + q.w / 2, q.y + q.w / 2)), rods = charms().filter(q => q.k === 'boltrod'), drawn = sky2.filter(q => rods.some(o => gap(o, q) <= 1)), open2 = drawn.length ? drawn : sky2; if (!open2.length) continue; // 有避雷針就先打它旁邊的作物
    const q = one(open2), id = charge(q.p, 'bolt'); let near = 0;
    all.forEach(o => { if (o !== q && gap(o, q) <= 1 && Math.random() < BOLT.fire && charge(o.p, 'fire')) { near++; if (now - t < 20e3) float(o.x + o.w / 2, o.y - .3, L('烈焰！')); } });
    sum.hit++; sum.burnt += near; sum.last = { q, id, near, t };
  }
}
function tellBolt({ hit, burnt, last }, away) {
  if (!last) return; const now = Date.now(); save(); const { q, id, near, t } = last, name = ITEMS[q.p.k].name + (has(TREES, q.p.k) ? L('樹') : '');
  if (now - t < 20e3 && !away) { bolt = { x: q.x + q.w / 2, y: q.y + q.w * .6, t: performance.now() }; flash = bolt.t; SFX.play('thunder', 1, 'nature'); float(bolt.x, q.y - .9, L('轟雷！')); }
  if (away || hit > 1) news(L`你不在的時候，雷打中你的作物 ${hit} 次，還讓旁邊的 ${burnt} 株變成烈焰。去看看吧。`);
  else news(L`打雷了！雷打中你的${name}${id ? L`，${multi(q.p) ? L('一顆') : ''}變成${MUT.name(id)}` : ''}！${near ? L`旁邊有 ${near} 株變成烈焰。` : ''}`);
}
function drawBolt(t) { // 從天上劈下來的閃電
  if (!bolt || t - bolt.t > 520) return; const x = bolt.x * 16 - ox, y = bolt.y * 16 - oy, n = calm ? 0 : Math.floor((t - bolt.t) / 90), top = Math.min(0, y - 40); if (x < -40 || x > low.width + 40 || y < -20) return; let a = x + (ART.hash(n, 0, 712) - .5) * 40, b = top;
  while (b < y) { const c2 = Math.min(y, b + 9 + ART.hash(n, b & 255, 713) * 9), k = (y - c2) / (y - top), d = x + (ART.hash(n, c2 & 255, 714) - .5) * 34 * k, steps = Math.max(1, Math.ceil(c2 - b)); for (let i = 0; i < steps; i++) { const px = Math.round(a + (d - a) * i / steps), py = Math.round(b + i); c.fillStyle = 'rgba(150,130,255,.55)'; c.fillRect(px - 2, py, 6, 1); c.fillStyle = '#fff8c0'; c.fillRect(px, py, 2, 1); } a = d; b = c2; }
  for (let i = 0; i < 10; i++) { const r = 4 + (t - bolt.t) / 40, w = i * Math.PI / 5; c.fillStyle = i % 2 ? '#ffe14a' : '#ffffff'; c.fillRect(Math.round(x + Math.cos(w) * r), Math.round(y + Math.sin(w) * r * .6), 2, 1); }
}
function natureTo(now, quick, hits, moon) { // 算到 now 為止的突變。quick：月靈讓作物長得比較快的時候，突變的機會也跟著多，總共的機會才不會變少。moon：月靈正在用哪一種能量，作物比較容易變成那一種
  const hot = fires(), aid = charms(); let rolled = false;
  const look = (p, wet, x, y) => {
    const many = multi(p); if (many) fruits(p); if (!p.e || p.e > now) { p.e = now; return; }
    const end = Math.min(now, ripeAt(p, wet)), was = many ? p.r : [p.m || ''], ids = [...was], why = was.map(() => '');
    for (let t = p.e; t < end;) {
      const to = Math.min(end, t + 5 * MIN), mid = (t + to) / 2, list = [...factors(p, x, y, wet, mid, hot, aid), ...(moon ? ['moon_' + moon] : [])], part = (to - t) * (mid < (wet || 0) ? 1 : .5) / need(p) * (many ? MUT.FEW : 1), boost = (p.t === 2 ? MUT.ELDER : p.t ? MUT.TONIC : 1) * (mid < (S.boost.mutate || 0) ? MUT.LUCKY : 1) * (1 + .1 * power('mutate')) * quick;
      ids.forEach((id, n) => { const r = MUT.nature(p.k, id, list, part, boost); ids[n] = r[0]; why[n] = r[1] || why[n]; }); t = to;
    }
    if (!many && !p.x && need(p) > MUT.LONG.after && grown(p, wet, now) >= MUT.LONG.after) { p.x = 1; rolled = true; const id = MUT.extra(p.k, ids[0]); if (id !== ids[0]) { ids[0] = id; why[0] = 'long'; } } // 長滿 24 小時，多抽一次。x 記下抽過了
    p.e = now; ids.forEach((id, n) => { if (id !== was[n]) hits.push([p, id, why[n], x, y]); }); if (many) p.r = ids; else if (ids[0]) p.m = ids[0];
  };
  beds().forEach(f => f.plots.forEach((p, i) => { if (p) { const [x, y] = plotAt(f, i); look(p, f.wet, x + .5, y + .5); } })); S.trees.forEach(p => look(p, p.wet, p.x + 1.5, p.y + 1.5)); return rolled;
}
function tickNature(away) {
  if (NET.gone || held) return; const now = Date.now(), hits = [], sum = { hit: 0, burnt: 0, last: null }, worked = moonWork(now, hits, sum); away = away || worked; boltTo(now, sum); tellBolt(sum, away); const rolled = natureTo(now, 1, hits) || worked;
  if (!hits.length) { if (rolled) save(); return; } save(); if (!away) { hits.forEach(([, , , x, y]) => float(x, y - .9, L('突變！'))); SFX.play('sparkle'); }
  if (hits.length > 1 || away) news(L`${away ? L('你不在的時候，') : ''}有 ${hits.length} 個作物突變了！去看看吧。`); else { const [p, id, why] = hits[0]; news(L`因為「${MUT.FACTORS[why].name}」，${multi(p) ? L('一顆') : ''}${ITEMS[p.k].name}變成${MUT.name(id)}了！`); }
}
setInterval(() => tickNature(), 5000);
const single = p => ({ plots: [p], wet: p.wet || 0, tree: p }); // 一棵果樹，當成只有一格的田來施肥
function openPlant(p, f, x, y) { // 還在長的作物或果樹：看時間、環境，也可以加肥料。f 是那塊田，x、y 是作物的中間
  const q = textContent => el('p', { textContent }), odd = oddOnes(p), list = factors(p, x, y, f.wet, Date.now(), fires()).map(k => MUT.FACTORS[k]), mine = Object.keys(BREW).filter(k => S.goods[k]);
  open(plantName(p), ...bedMoves(f), ...(f.tree ? [] : [el('div', { className: 'two' }, ...(f.k !== 'pot' && S.goods.pot ? [button(L('挖進花盆'), () => digUp(p, f), { className: 'owned' })] : []), button(L('清除這株作物'), e => clearPlant(p, f, e.currentTarget), { className: 'owned' }))]), el('img', { src: odd.length ? MUT.icon(odd[0]) : icons[p.k], alt: '', className: 'big' }), q(L`還要 ${duration(timeLeft(p, f.wet))}。${wetText(f)}`), ...(multi(p) ? [q(L`這次會結 ${ITEMS[p.k].n} 顆${odd.length ? L`，其中有${odd.map(m => MUT.name(m)).join(L('、'))}` : ''}。每顆各自突變。${ITEMS[p.k].times ? L`還可以採收 ${picksLeft(p)} 次。` : ''}`)] : []),
    el('h2', { textContent: L('現在的環境') }), q(L`${list.map(d => d.name).join(L('、')) || L('沒有特別的狀況')}${p.t ? L`，加了${BREW[p.t === 2 ? 'elder' : 'tonic'].name}` : ''}${boosted('mutate') ? L('，好運料理的效果中') : ''}。長大的過程中，環境會造成突變，而且可以疊加。`),
    el('h2', { textContent: L('加肥料') }), ...(mine.length ? mine.map(k => row(k, `${nameOf(k)} × ${S.goods[k]}`, BREW[k].note, useBtn(nameOf(k), () => fertilize(k, f, () => openPlant(p, f, x, y))))) : [q(L('還沒有肥料。做一座營火，就能在旁邊調配肥料和生長劑。'))]), ...(f.tree ? [] : bedTools(f)), ...(f.tree || f.k === 'pot' || S.goods.pot ? [] : [el('h2', { textContent: L('換地方種') }), q(L('合成一個「培育花盆」，就能把這株挖起來，帶去沙漠、雪地或水邊。'))]));
}
function clearPlant(p, f, b) { // 只清掉這一株，旁邊的不動
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = L('種子不會還你，確定清除？'); return; }
  const i = f.plots.indexOf(p); if (i < 0 || !hasBed(f)) return close(); f.plots[i] = null; save(); close(); SFX.play('sow'); toast(L`${plantName(p)}清除了，這一格可以重新播種。`);
}
function bedMoves(f) { // 花盆和配種盆栽：搬動和收起來，放在視窗最上面。種著作物的花盆是帶在身上，配種盆栽連作物一起收
  if (!isPot(f)) return []; const p = f.k === 'pot' && f.plots[0], away = () => {
    const i = S.things.indexOf(f); if (i < 0) return; if (f.k === 'twinpot') { if (stashThing(i)) close(); return; } if (f.plots[0] !== p) return;
    tickNature(); S.things.splice(i, 1); if (p) carry(p, f.wet); else S.goods.pot = (S.goods.pot || 0) + 1; refreshLots(); save(); close(); toast(p ? L`${plantName(p)}帶在身上了。從背包點「擺放」，或點空的田地種下去。` : L('花盆收進背包了。'));
  };
  return [el('div', { className: 'two' }, button(L('搬到別的地方'), () => startBuild('item', S.things.indexOf(f)), { className: 'owned' }), button(p ? L('帶在身上') : L('收起來'), away, { className: 'owned' }))];
}
function bedTools(f) { // 盆栽放在哪裡、容易變成什麼
  if (!isPot(f)) return []; const land = MUT.FACTORS[landAt(f.x, f.y)], twin = f.k === 'twinpot';
  return [el('h2', { textContent: twin ? L('這個配種盆栽') : L('這個花盆') }), el('p', { textContent: twin ? L`放在${land.name}，容易變成：${land.easy}。種兩株一樣的突變作物，都成熟後採收其中一株，掉突變種子的機率是 3 倍。` : L`放在${land.name}，容易變成：${land.easy}。` })];
}
function carry(p, wet) { settle(p, wet); delete p.e; S.carry.push({ p, wet: Math.min(wet || 0, Date.now() + WET) }); } // 帶在身上時會繼續長，但不會突變
function digUp(p, f) { // 把田裡的作物挖進花盆
  const i = f.plots.indexOf(p); if (i < 0 || !S.goods.pot || f.k === 'pot' || !hasBed(f)) return; tickNature(); if (!--S.goods.pot) delete S.goods.pot; f.plots[i] = null; carry(p, f.wet); save(); close(); SFX.play('sow');
  toast(L`${plantName(p)}挖進花盆了。從背包點「擺放」，或點空的田地種下去。`);
}
const fed = (k, p) => BREW[k].tonic ? p.t : p.f;
const canFeed = (k, f) => f.plots.filter(p => p && !ripe(p, f.wet) && !fed(k, p)).length;
function fertilize(k, f, back = null) { // 一份用在一整塊田。每株每次生長，肥料一種、生長劑一次
  if (!S.goods[k]) return; const n = canFeed(k, f); if (!n) return toast(f.tree ? L('這棵果樹這一輪已經加過，或已經成熟了。') : isPot(f) ? L('花盆裡的作物已經加過，或已經成熟了。') : BREW[k].tonic ? L('這塊田的作物都加過生長劑，或已經成熟了。') : L('這塊田的作物都施過肥，或已經成熟了。'));
  tickNature(); f.plots.forEach(p => { if (!p || ripe(p, f.wet) || fed(k, p)) return; if (BREW[k].tonic) { p.t = BREW[k].tonic; return; } p.f = k; if (k === 'grow' || k === 'swift') { settle(p, f.wet); p.done += (need(p) - p.done) * (k === 'swift' ? MUT.SWIFT : MUT.FAST); } });
  if (!--S.goods[k]) delete S.goods[k]; save(); if (back && sheet.open) { const top = sheet.scrollTop; back(); sheet.scrollTop = top; } SFX.play('sow'); toast(L`${f.tree ? TREES[f.tree.k].name + L('樹') : n + L(' 株作物')}用了${nameOf(k)}。${BREW[k].note}。`);
}
function useBrew(k) { // 從背包使用：選一塊田
  if (!S.trees.length && !beds().some(f => f.plots.some(Boolean))) return toast(L('田裡還沒有作物，先播種吧。'));
  open(L`${nameOf(k)}要用在哪裡？`, el('p', { textContent: L`${BREW[k].note}。一份可以用在一整塊田、一個花盆，或一棵果樹。` }), ...beds().filter(f => !isPot(f) || f.plots.some(Boolean)).map((f, i) => { const n = canFeed(k, f); return plain(isPot(f) ? L`花盆：${f.plots.filter(Boolean).map(plantName).join(L('、'))}` : L`農田 ${i + 1}`, n ? L`可以用在 ${n} 株作物上` : L('沒有可以用的作物'), button(L('用在這裡'), () => fertilize(k, f, () => S.goods[k] ? useBrew(k) : openBag()), { disabled: !n })); }), ...S.trees.map(p => { const f = single(p); return row(p.k, L`${TREES[p.k].name}樹`, ripe(p, p.wet) ? L('已經成熟了') : L`還要 ${duration(timeLeft(p, p.wet))}`, button(L('用在這裡'), () => fertilize(k, f, () => S.goods[k] ? useBrew(k) : openBag()), { disabled: !canFeed(k, f) })); }));
}

function useTree(p) {
  if (!S.trees.includes(p)) return; const x = p.x + 1, y = p.y + 1;
  const d = TREES[p.k], name = d.name + (p.old ? '' : L('樹'));
  if (ripe(p, p.wet)) {
    tickNature(); const mate = partner({ p, x: p.x, y: p.y, w: 3, wet: p.wet }); const said = reap(p, x + .5, y - .5); if (!said) return; if (mate) cross(mate, x + .5, y - .5); ['r', 'e', 'f', 't'].forEach(k => delete p[k]);
    if (picksLeft(p) < 2) { S.trees.splice(S.trees.indexOf(p), 1); refreshLots(); toast(L`${said === true ? '' : said}這棵${d.name}樹已經採摘 ${d.times} 次，消失了。可以再種新的。`); return save(); }
    Object.assign(p, { done: 0, at: Date.now(), old: true, c: (p.c || 0) + 1 }); return save();
  }
  if (isWet(p.wet)) return openPlant(p, single(p), x + .5, y + .5);
  startWater(x + .5, y + .5, [p.x, p.y, 3, 3], null, () => {
    if (!S.trees.includes(p)) return;
    tickNature(); settle(p, p.wet); p.wet = Date.now() + WET; bump('water'); save(); SFX.play('water'); float(x + .5, y - 1, L('澆水')); const left = timeLeft(p, p.wet); toast(L`澆好水了，可以維持 6 小時。${name}${left > 0 ? L`還要 ${duration(left)}` : L('可以採收了')}。`);
  });
}

/* ---------- 每日任務：每個人每天一個，種類每天輪替，每位每天限解一次 ---------- */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const dayNumber = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function today$() { // 今天做過的事，隔天歸零
  const date = today();
  if (!S.day || S.day.date !== date) S.day = { date, harvest: 0, plant: 0, pet: {}, greet: {} };
  return S.day;
}
function checkPots() { // 故事要用花盆或配種盆栽種東西：種下去就算，之後收成或搬走都沒關係
  TELLERS.forEach(v => { const q = opened(v), st = S.tale[v.key]; if (q && !st.went && (q.pot && S.things.some(o => potty(o.k) && landAt(o.x, o.y) === q.pot[1] && o.plots.some(p => p && p.k === q.pot[0])) || q.twin && S.things.some(o => o.k === 'twinpot' && o.plots.every(p => p && p.k === o.plots[0].k && oddOnes(p).length)))) { st.went = true; save(); toast(L`${v.name}要的作物種好了，去找他聽故事吧。`); } });
}
function keeperTask(v) { // 店員每天的任務：跟店裡有關
  const i = v.folk ? 11 + FOLK.indexOf(v) : 7 + KEEPERS.indexOf(v), n = dayNumber(), q = s => ART.hash(n, i, 200 + s), d = today$(), list = [...v.want, ...(v.does || [])], k = list[Math.floor(q(1) * list.length)];
  if (k === 'plant') return { text: L('今天種下 10 株作物'), have: d.plant, need: 10, pay: 100 };
  if (k === 'fish') return { text: L('今天釣到 2 條魚'), have: d.fish || 0, need: 2, pay: 110 };
  if (k === 'letter') { const all = TELLERS.filter(o => o !== v), o = all[Math.floor(q(2) * all.length)]; return { text: L`幫我把信送給${o.name}`, have: d.greet[o.key] ? 1 : 0, need: 1, pay: 150, to: o.key, mail: true }; }
  if (k === 'harvest') return { text: L('今天收成 12 株作物'), have: d.harvest, need: 12, pay: 120 };
  const part = has(RECIPES.part.items, k), need = has(DISHES, k) ? 1 : CRAFT.isMat(k) ? (k === 'wool' || part ? 2 + Math.floor(q(2) * 2) : 10 + Math.floor(q(2) * 3) * 2) : has(FARMED, k) ? 1 + Math.floor(q(2) * 2) : 2 + Math.floor(q(2) * 3), price = part ? TRADE[k][0] / 2 : CRAFT.isMat(k) ? TRADE[k][1] : (ITEMS[k] || LIFE.ALL[k]).price;
  return { icon: k, text: L`想要 ${need} 個${nameOf(k)}`, have: stock(k), need, pay: Math.round(price * need * 1.6) + 40, give: k };
}
const oddGift = q => Math.round(tradePrice(q) * 1.6) + 60; // 交突變作物的謝禮，越值錢的謝禮越多
const TASKS = ['crop', 'craft', 'harvest', 'greet', 'dish', 'feast', 'place', 'plant', 'catch', 'letter', 'odd', 'room', 'pet'];
function task(v) {
  if (v.store || v.folk) return keeperTask(v);
  const i = VILLAGERS.indexOf(v), n = dayNumber(), type = TASKS[(n + i) % TASKS.length], q = s => ART.hash(n, i, 200 + s), pick = a => a[Math.floor(q(1) * a.length)], d = today$();
  if (type === 'crop' || type === 'feast') {
    const k = pick(type === 'crop' ? ['radish', 'lettuce', 'carrot'] : ['strawberry', 'tomato', 'corn', 'pumpkin']), many = k === 'pumpkin' ? 1 : (type === 'crop' ? 3 : 2) + Math.floor(q(2) * 3);
    return { icon: k, text: L`想要 ${many} 個${ITEMS[k].name}`, have: stock(k), need: many, pay: Math.round(ITEMS[k].price * many * 1.6) + 30, give: k };
  }
  if (type === 'craft') { const k = pick(['plank', 'glass', 'rope', 'ingot']), m = 2 + Math.floor(q(2) * 2); return { icon: k, text: L`想要 ${m} 個${nameOf(k)}`, have: stock(k), need: m, pay: Math.round(TRADE[k][0] * m * .8) + 40, give: k }; }
  if (type === 'dish') { const k = pick(['grillfish', 'omelet', 'stew', 'jampie', 'grillcorn', 'friedshrimp']); return { icon: k, text: L`想吃${nameOf(k)}，在營火上做一份`, have: stock(k), need: 1, pay: Math.round(DISHES[k].price * 1.6) + 60, give: k }; }
  if (type === 'place') { const k = pick(['path', 'sign', 'fence', 'planter', 'sandcastle', 'chair', 'tulipbed', 'wall']); return { icon: k, text: L`今天在島上擺 1 個新的${nameOf(k)}`, have: (d.place || {})[k] || 0, need: 1, pay: 160 }; }
  if (type === 'catch') { const k = pick(['sardine', 'mackerel', 'crucian', 'bream', 'shrimp']); return { icon: k, text: L`今天釣到 1 條${nameOf(k)}`, have: (d.catch || {})[k] || 0, need: 1, pay: 140 }; }
  if (type === 'odd') { const l = oddsFor('any'); return { icon: '', text: L('想要 1 顆突變作物，哪一種都可以'), have: l.length ? 1 : 0, need: 1, pay: l.length ? oddGift(l[0]) : 200, odd: true }; }
  if (type === 'room') return { text: L('今天在自己家裡擺一樣家具，或換一個位置'), have: d.room ? 1 : 0, need: 1, pay: 90 };
  if (type === 'harvest') { const m = 10 + Math.floor(q(2) * 3) * 2; return { text: L`今天收成 ${m} 株作物`, have: d.harvest, need: m, pay: 120 }; }
  if (type === 'plant') { const m = 8 + Math.floor(q(2) * 3) * 4; return { text: L`今天種下 ${m} 株作物`, have: d.plant, need: m, pay: 90 }; }
  if (type === 'pet') return { text: L('摸摸 3 隻不同的動物，牧場、雞舍或野外的都可以'), have: Object.keys(d.pet).length, need: 3, pay: 80 };
  if (type === 'letter') { const o = OTHERS[Math.floor(q(1) * OTHERS.length)]; return { text: L`幫我把信送給${o.name}`, have: d.greet[o.key] ? 1 : 0, need: 1, pay: 150, to: o.key, mail: true }; }
  const o = PEOPLE[(i + 1 + Math.floor(q(1) * (PEOPLE.length - 1))) % PEOPLE.length]; return { text: L`幫我把一個包裹交給${o.name}`, have: d.greet[o.key] ? 1 : 0, need: 1, pay: 100, to: o.key };
}

/* ---------- 村民的一天：依時間和故事，決定去哪裡、做什麼 ---------- */
const WHEN = { field: () => S.fields.length > 0, house: () => !!S.house, sold: () => st$('sell') > 0, axe: () => !!bestTool('axe') || st$('axe') > 0, three: () => VILLAGERS.filter(v => S.tale[v.key].ch > 0).length > 2 }; // 故事裡的 when
const chapter = v => v.tale[S.tale[v.key].ch], heard = (key, n) => S.tale[key].ch >= n;
const doneAt = (key, n) => { const st = S.tale[key]; return st.ch === n && st.done ? CLOCK.dawn(st.done) : 0; }; // 第二部每聽完一章，要等島上下一次天亮，才接得下去
function opensAt(v) { // 這個人的下一章什麼時候開始；條件還沒做到就是 null
  const q = chapter(v), need = q && [...(v.plan ? [] : [['main', 2]]), ...(q.after || [])]; if (!q || S.guide < 6 || q.when && !WHEN[q.when]() || !need.every(([k, n]) => heard(k, n))) return null;
  return Math.max(doneAt(v.key, S.tale[v.key].ch), ...need.map(([k, n]) => doneAt(k, n)));
}
const opened = v => { const t = opensAt(v); return t !== null && t <= Date.now() ? chapter(v) : null; }; // 已經開始的這一章；還沒開始就是 null
const allDone = () => VILLAGERS.every(v => !chapter(v)), early = v => v.tale.filter(q => !q.late).length, othersHeard = () => OTHERS.reduce((a, v) => a + Math.min(S.tale[v.key].ch, early(v)), 0), OTHERS_ALL = OTHERS.reduce((a, v) => a + early(v), 0); // early：出海前要聽完的章節
const mainAt = () => S.light && STORY.MAIN[S.tale.main.ch] ? doneAt('main', S.tale.main.ch) : null, mainNow = () => { const t = mainAt(); return t !== null && t <= Date.now() ? STORY.MAIN[S.tale.main.ch] : null; };
const nextStory = () => { const now = Date.now(), list = [mainAt(), stoneAt(), ...TELLERS.map(opensAt)].filter(t => t > now); return list.length ? Math.min(...list) - now : 0; }; // 再多久會有新的故事；沒有在等過夜的就是 0
function todo(q, st) { // 這一章要做的事：[說明, 現在, 目標, 圖示]
  if (st.paid) return []; const list = Object.entries(q.want || {}).map(([k, n]) => [L`交 ${n} 個${nameOf(k)}`, stock(k), n, k, lockText({ [k]: n })]);
  Object.entries(q.place || {}).forEach(([k, n]) => list.push([L`在島上擺 ${n} 個${nameOf(k)}`, S.things.filter(o => o.k === k).length, n, k]));
  if (q.odd) list.push([L('交 1 顆突變作物，哪一種都可以'), oddsFor('any').length ? 1 : 0, 1, '', oddHint('any')]);
  if (q.letter) list.push([L`把信送給${who(q.letter).name}`, st.went ? 1 : 0, 1]);
  if (q.pot) list.push([L`在${MUT.FACTORS[q.pot[1]].name}用花盆種 1 株${ITEMS[q.pot[0]].name}`, st.went ? 1 : 0, 1, q.pot[0]]); if (q.twin) list.push([L('用配種盆栽種 2 株同一種的突變作物'), st.went ? 1 : 0, 1, 'twinpot']);
  if (q.fish) list.push([L`釣 ${q.fish} 條魚`, st.n, q.fish]); if (q.night) list.push([L('晚上釣 1 條魚'), st.n, q.night]);
  if (q.sea) list.push([L('晚上帶月靈到沙漠北邊的海岸'), st.went ? 1 : 0, 1]);
  if (q.all) list.push([L('聽完大家的故事'), othersHeard(), OTHERS_ALL]);
  if (q.dark) list.push([L('等到島上的晚上'), CLOCK.night() ? 1 : 0, 1]); if (q.sun) list.push([L('等到島上的白天'), CLOCK.night() ? 0 : 1, 1]);
  return list;
}
const todoDone = (q, st) => todo(q, st).every(d => d[1] >= d[2]);
function nextOf(key) { // 這個人（或燈塔 light）現在要說的那一章：主線準備好了就先說主線
  if (key === 'stone') return stoneNow();
  const v = TELLERS.find(o => o.key === key), m = mainNow(), main = m && m.by === key ? { q: m, st: S.tale.main } : null, own = v && opened(v) ? { q: opened(v), st: S.tale[key] } : null;
  return main && (!own || todoDone(m, main.st)) ? main : own;
}
const taleReady = v => { const o = nextOf(v.key); return !!o && todoDone(o.q, o.st); };
const [PW, PE, PS, PN] = WORLD.PIERS, SPOTS = { plaza: [15.5, 12.5], shop: [28.5, 10.5], river: [6.5, 13.5], ranch: [12.5, 24.5], southWood: [42, 34.5], eastWood: [58, -9], northWood: [58, -29], northLake: [28, -30], eastLake: [66, -2], westPier: [PW[0] + 1, PW[1] + 1], eastPier: [PE[0] + PE[2] - 1, PE[1] + 1], southPier: [PS[0] + 1, PS[1] + PS[3] - 1], northPier: [PN[0] + 1, PN[1] + 1], lighthouse: [WORLD.LIGHT[0] + 1.5, WORLD.LIGHT[1] + 3.5] };
SPOTS.cliff = [69, 21.5]; SPOTS.harbor = [84, 45.5]; SPOTS.sheep = [43.5, 28]; SPOTS.coop = [18.5, -6.5]; SPOTS.trade = [22.5, 10.5]; SPOTS.foodShop = [WORLD.FOOD[0], WORLD.FOOD[1] + 1]; SPOTS.matShop = [WORLD.MATS[0], WORLD.MATS[1] + 1]; SPOTS.castle = [WORLD.CASTLE[0], WORLD.CASTLE[1] + 2.5];
const jobSlot = (k, key) => ({ ...JOBS[k], tell: JOBS[k].tell, job: k, key: key + k });
function helpField(v) { // 真的會把乾掉的田澆濕
  if (v.slot.at !== 'yourField') return;
  const f = beds().find(q => q.plots.some(Boolean) && !isWet(q.wet)); if (!f) return;
  waterField(f); save(); float(f.x + f.w / 2, f.y, L('澆水')); toast(L`${v.name}幫你的田澆水了！`);
}
// 島上可以做事的地方：水邊、可以採集的東西、長椅。開始時算一次，所以家人看到的村民都差不多在同一個地方
const NEARBY = (() => {
  const ok = WORLD.reach(), water = [], land = [], on = (x, y) => WORLD.inWorld(x, y) && ok[WORLD.index(x, y)];
  for (let y = Y0; y < Y0 + H; y++) for (let x = X0; x < X0 + W; x++) {
    if (!on(x, y)) continue; if (ART.hash(x, y, 610) < .06) land.push([x + .5, y + .5]);
    if ([[2, 0], [-2, 0], [0, 2]].some(([a, b]) => isWater(x + a + .5, y + b + .5))) water.push([x + .5, y + .5]);
  }
  const sea = water.filter(([x, y]) => WORLD.at(WORLD.COAST, Math.floor(x), Math.floor(y), 9) < 3);
  const nodes = DECOR.filter(o => o.res && o.by !== 'weed').map(o => ({ o, res: o.res, x: o.x, y: Math.ceil(o.y) + .5 })).filter(o => on(Math.floor(o.x), Math.floor(o.y)));
  // 馬拉松路線：從島中央往四面八方看，最靠海又走得到的點連成一圈
  const cx = land.reduce((a, p) => a + p[0], 0) / land.length, cy = land.reduce((a, p) => a + p[1], 0) / land.length, course = [];
  for (let i = 0; i < 48; i++) for (let r = 200; r > 6; r -= .5) { const x = Math.floor(cx + Math.cos(i * Math.PI / 24) * r), y = Math.floor(cy + Math.sin(i * Math.PI / 24) * r); if (on(x, y) && !WORLD.onBridge(x, y) && WORLD.at(WORLD.EDGE, x, y) > .8) { course.push([x + .5, y + .5]); break; } }
  return { course, water, sea, land, nodes, seats: WORLD.BENCHES.flatMap(([x, y]) => [[x + .5, y + 1.5], [x + 1.5, y + 1.5]]) };
})();
const TOOL = { wood: 'chop', stone: 'mine', metal: 'mine', icecrystal: 'mine', sapphire: 'mine', sand: 'dig' }, SPAN = 4 * MIN; // SPAN 多久換一件事
function doingSlot(v, i, n, q) { // 抽一件平常會做的事；n 是第幾段時間，q(k) 是固定的亂數
  const h = CLOCK.hour(), kinds = Object.keys(STORY.DOINGS).filter(k => k !== 'farm' || (h >= 6 && h < 18)), k = q(1) < .25 ? STORY.LIKE[v.key] : kinds[Math.floor(q(2) * kinds.length)], d = STORY.DOINGS[k];
  const from = list => { const three = [3, 4, 5].map(j => list[Math.floor(q(j) * list.length)]), far = p => Math.hypot((p.x || p[0]) - PLAZA.x, (p.y || p[1]) - PLAZA.y); return q(6) < .55 ? three.sort((a, b) => far(a) - far(b))[0] : three[0]; }; // 一半以上選離小鎮近的，比較容易遇到
  const slot = { act: d.act, doing: d.doing, tell: d.tell[Math.floor(q(7) * d.tell.length)], kind: k, key: `d${n}` };
  if (k === 'fish') slot.at = from(NEARBY.water); if (k === 'sea') slot.at = from(NEARBY.sea); if (k === 'sit') slot.at = from(NEARBY.seats);
  if (k === 'farm') { const [x, y, w, h] = one(WORLD.GARDENS); slot.next = () => [x + Math.floor(Math.random() * w) + .5, y + Math.floor(Math.random() * h) + .5]; slot.at = slot.next(); } // 一次照顧一片
  if (k === 'walk') { slot.at = from(NEARBY.land); slot.next = o => { const near = NEARBY.land.filter(p => { const e = Math.hypot(p[0] - o.x, p[1] - o.y); return e > 4 && e < 18; }); return near.length ? one(near) : null; }; }
  if (k === 'gather') { const live = NEARBY.nodes.filter(p => !WORLD.cleared(p.o)), o = from(live), same = live.filter(p => p.res === o.res && Math.hypot(p.x - o.x, p.y - o.y) < 12); slot.at = [o.x, o.y]; slot.act = TOOL[o.res]; slot.doing = L`在收集${RES[o.res].name}`; slot.next = () => { const p = one(same); return [p.x, p.y]; }; }
  return slot;
}
function folkSlot(v) {
  const h = CLOCK.hour(), night = h >= 22 || h < 6, late = h < 6 && v.late, [act, doing, tell] = late || (night ? v.night : v.day), slot = { act, doing, tell, at: v.home, key: 'f' + night + !!late }, around = (a, b, w, d) => () => [a + Math.floor(Math.random() * w) + .5, b + Math.floor(Math.random() * d) + .5];
  if (act === 'nap') return v.place ? { ...slot, at: 'home', bed: true } : slot;
  if (v.id === 'gardener') slot.next = around(WORLD.CASTLE[0] - 6.5, WORLD.CASTLE[1] + 1, 13, 6);
  if (v.id === 'captain') slot.next = around(79, 50, 2, 10);
  if (v.id === 'netter') slot.next = around(84, 46, 4, 1);
  if (v.id === 'drifter') slot.next = around(WORLD.CAMP[0] - 2, WORLD.CAMP[1] + 2, 9, 4);
  if (v.id === 'runner') { const c = NEARBY.course; if (v.lap === undefined) v.lap = Math.floor(Date.now() / 9000) % c.length; slot.run = true; slot.at = c[v.lap]; slot.next = () => c[v.lap = (v.lap + 1) % c.length]; }
  return slot;
}
function waterBy(v) { // 站的地方旁邊最近的水面
  let best = null; for (let i = 0; i < 16; i++) for (let r = 1.2; r < 3.9; r += .4) { const a = i * Math.PI / 8, x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r, d = r + (Math.sin(a) < -.5 ? 1 : 0); if (isWater(x, y) && (!best || d < best.d)) best = { x, y, d }; } return best;
}
function arrive(v) { // 走到了：看海的面向水，釣魚的拋竿，發呆的坐下，要睡覺的進屋
  v.abed = !!(v.slot && v.slot.bed && v.lot);
  v.wait = v.slot && v.slot.run ? (Math.random() < .08 ? 4000 : 0) : 9000 + Math.random() * 9000; v.fish = null; v.sit = false; const act = v.slot && v.slot.act;
  if (act === 'fish' || act === 'sea') {
    const best = waterBy(v);
    if (best) { if (Math.abs(best.x - v.x) > .2) v.face = Math.sign(best.x - v.x); if (act === 'fish') v.fish = { x: v.x + (best.x - v.x) * 1.15, y: v.y + (best.y - v.y) * 1.15, tug: 3000, seed: 1, bite: performance.now() + 6000 + Math.random() * 12000 }; if (v.fish && !isWater(v.fish.x, v.fish.y)) Object.assign(v.fish, { x: best.x, y: best.y }); }
  }
  if (act === 'sit') v.sit = NEARBY.seats.some(([x, y]) => x === v.x && y === v.y) && ![me, ...friends.values()].some(p => p.sit && Math.hypot(p.x - v.x, p.y - v.y) < .4);
}
function planOf(v) {
  if (v.folk) return folkSlot(v);
  const h = CLOCK.hour(), q = opened(v);
  let slot = v.plan[v.plan.length - 1]; for (const p of v.plan) if (h >= p[0]) slot = p;
  const own = slot.o || (slot.o = { at: slot[1], act: slot[2], doing: slot[3], tell: slot[4], key: 'p' + slot[0], bed: slot[1] === 'home' && slot[2] === 'nap' });
  if (own.act === 'nap' && (h >= 22 || h < 6)) return own; // 晚上睡覺
  const i = VILLAGERS.indexOf(v), n = Math.floor(Date.now() / SPAN + i * .37), rnd = k => ART.hash(n, i, 600 + k), r = rnd(0);
  if (v.slot && v.slot.key === 'd' + n) return v.slot; // 這段時間的事還沒做完
  if (r < .15 && q && q.at && h >= 8 && h < 20) return { at: q.at, act: q.act || '', doing: L('在想一件事'), tell: L('我在想一件事。'), key: 't' + S.tale[v.key].ch }; // 為了故事去的地方
  if (r < .25) return own; // 每個人自己的習慣
  if (r < .4 && h >= 8 && h < 18) { const list = Object.keys(JOBS).filter(k => k !== 'water' || S.fields.length); return jobSlot(list[Math.floor(rnd(8) * list.length)], 'j' + n); }
  return doingSlot(v, i, n, rnd);
}
let seen = null;
function placeFor(v, at) { // 找離目的地最近、走得到、沒有別人站的格子
  const i = VILLAGERS.indexOf(v), f = S.fields[0];
  if (v.lot && v.slot && v.slot.bed && seen[WORLD.index(...v.door.map(Math.floor))]) return v.door.slice();
  let [x, y] = at === 'home' ? (v.lot ? [v.door[0], v.lot.y + v.lot.h + .5] : v.home) : at === 'yourHouse' ? (S.house ? [homeSpot().x, S.house.y + HOUSE.dims(S.style).h + .5] : SPOTS.plaza) : at === 'yourField' ? (f ? [f.x + f.w / 2, f.y + f.h + .5] : SPOTS.plaza) : Array.isArray(at) ? at : SPOTS[at];
  if (!Array.isArray(at)) x += ([0, 1.6, -1.6, 3, -3, 1.6, -1.6][i] || 0) * (at === 'home' ? 0 : 1);
  let best = [PLAZA.x, PLAZA.y], bd = 1e9;
  for (let j = -14; j <= 14; j++) for (let k = -14; k <= 14; k++) {
    const a = Math.floor(x) + k, b = Math.floor(y) + j, d = Math.hypot(a + .5 - x, b + .5 - y);
    if (d < bd && WORLD.inWorld(a, b) && seen[WORLD.index(a, b)] && !WORLD.inLot(a, b) && !PEOPLE.some(o => o !== v && o.spot && Math.hypot(o.spot[0] - a - .5, o.spot[1] - b - .5) < 1.2)) { bd = d; best = [a + .5, b + .5]; }
  }
  return best;
}
let planWait = 0;
function planVillagers(dt, now) { // now：直接出現在那裡，不用走過去
  if (!now && (planWait -= dt) > 0) return; planWait = 400;
  for (const v of PEOPLE) {
    const slot = planOf(v); if (v.slot && v.slot.key === slot.key && !now) continue;
    v.slot = slot; v.abed = false; v.target = null; v.fish = null; v.sit = false; v.spot = null; v.spot = placeFor(v, slot.at);
    if (now) { [v.x, v.y] = v.spot; v.path = []; arrive(v); } else { v.path = pathTo(v, ...v.spot); if (!v.path.length) arrive(v); return; } // 一次只算一位，畫面才不會卡
  }
}
// 附近的村民會自言自語，或互相聊天
let chatter = 6000, reply = null;
const fill = text => text.replace(/\{n\}/g, S.name);
const speak = (v, text) => { v.say = { text: fill(text), until: performance.now() + 3600 }; };
const one = list => list[Math.floor(Math.random() * list.length)];
function ambient(dt) {
  if (reply && (reply.t -= dt) < 0) { speak(reply.v, reply.text); reply = null; }
  if ((chatter -= dt) > 0) return; chatter = 9000 + Math.random() * 7000;
  const teller = PEOPLE.concat(KEEPERS).find(v => has(RUMORS, v.key) && Math.hypot(v.x - me.x, v.y - me.y) < 6 && !(v.slot && v.slot.act === 'nap' && !v.path.length)), heard2 = teller && Math.random() < .3 && rumor(teller, true); if (heard2) return speak(teller, heard2);
  const keeper = KEEPERS.find(k => Math.hypot(k.x - me.x, k.y - me.y) < 5.5); if (keeper && Math.random() < .5) return speak(keeper, one(keeper.calls));
  const near = PEOPLE.filter(v => Math.hypot(v.x - me.x, (v.y - me.y) * .8) < 6 && !v.path.length && v.slot && v.slot.act !== 'nap'); if (!near.length) return;
  const a = one(near), b = near.find(o => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 4.5);
  if (b) { const own = STORY.PAIRS[a.key + b.key], back = STORY.PAIRS[b.key + a.key], set = own || back || STORY.PAIRS.any, [p, q] = Math.random() < .3 ? one(STORY.PAIRS.any) : one(set), first = back && !own ? b : a; speak(first, p); reply = { v: first === a ? b : a, text: q, t: 3000 }; }
  else speak(a, one([a.slot.act === 'sit' ? L('……（發呆）') : L`${a.slot.doing.replace(/^正?在/, '')}中……`, ...a.lines.filter(q => q.length < (EN ? 60 : 18)), ...(S.light ? [L('今晚燈塔也會亮喔。')] : [])]));
}

/* ---------- 建造：選小屋、農田和擺設的位置 ---------- */
let build = null; // { kind: 'house' | 'field' | 'item', i, k, x, y, w, h, bad }
const thingLot = q => { const d = GOODS[q.k], w = d.w || 1; return { x: q.x, y: q.y, w, h: 1, item: q.k, m: q.m, t: q.t, ...(q.out ? { out: q.out } : {}), ...(q.on ? { on: q.on } : {}), ...(q.f ? { f: q.f } : {}), ...(q.deco ? { deco: q.deco } : {}), ...(potty(q.k) && q.plots ? { pot: q } : {}), solid: d.flat ? [] : [...Array(w).keys()].filter(i => !(d.open || []).includes(i)).map(i => [i, 0]) }; };
const houseLot = (h, style) => { const d = HOUSE.dims(style), n = d.w - 2; return { x: h.x, y: h.y, w: d.w, h: d.h, door: [d.w >> 1, d.rows], solid: [...Array(n * d.rows).keys()].map(i => [1 + i % n, Math.floor(i / n)]).concat(HOUSE.solid(style)), room: HOUSE.room(style) }; };
const yardFrom = b => b.kind === 'house' ? HOUSE.dims(b.style || S.style).rows : 99; // 房子前院從第幾列開始，前院可以在沙灘上
const treeLot = p => ({ x: p.x, y: p.y, w: 3, h: 3, tree: true, solid: [[1, 1]] });
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const clash = (a, b) => { // 同一個人的房子和擺設：擺設放在房子周圍空著的格子，不算重疊
  if (!overlap(a, b)) return false; const h = a.room ? a : b, q = h === a ? b : a; if (!h.room || !q.item) return true; for (let x = Math.max(q.x, h.x); x < Math.min(q.x + q.w, h.x + h.w); x++) if (!h.room.has((q.y - h.y) * h.w + x - h.x)) return true; return false;
};
const yardHit = () => S.house ? S.things.find(q => clash(houseLot(S.house, S.style), thingLot(q))) : null; // 前院的裝飾壓到哪一個擺設
const myLots = skip => [...(S.house && !(skip && skip.kind === 'house') ? [{ ...houseLot(S.house, S.style), mine: true }] : []), ...S.fields.filter((_, i) => !(skip && skip.kind === 'field' && skip.i === i)), ...S.things.filter((_, i) => !(skip && skip.kind === 'item' && skip.i === i)).map(q => ({ ...thingLot(q), mine: true })), ...S.trees.filter((_, i) => !(skip && skip.kind === 'tree' && skip.i === i)).map(treeLot)];
function allLots(skip) { // 自己的優先；朋友的如果重疊就先不顯示
  const list = [...(shopOpen() ? [shopLot()] : []), ...HOSTS.filter(v => v.lot).map(v => v.lot), ...myLots(skip)];
  friends.forEach(f => [f.house && Object.assign(f.house, houseLot(f.house, f.style)), ...f.fields, ...f.things, ...f.trees].forEach(o => { if (!o) return; o.hidden = !!(o.out && takenBy(o.own, o)) || list.some(q => q === f.house ? clash(o, q) : overlap(o, q)); if (!o.hidden) list.push(o); }));
  return list;
}
const tileBox = t => { const up = RESAT.get(t).tree ? 2 : 0; return { x: t % W + X0, y: Math.floor(t / W) + Y0 - up, w: 1, h: 1 + up }; }; // 樹有三格高，樹頂在範圍內也算
function claims() { // 自己和家人的小屋、農田、盆栽、攤位，周圍多遠算是範圍內
  const out = [], add = (h, style, fields, things) => { if (h) out.push([homeArea(h, style), 0]); fields.forEach(f => out.push([f, 1])); things.forEach(([k, q]) => { if (freely(k)) out.push([q, k === 'stall' ? STALL_REACH : 1]); }); };
  add(S.house, S.style, S.fields, S.things.map(q => [q.k, thingLot(q)])); friends.forEach(f => add(f.house, f.style, f.fields, f.things.map(q => [q.item, q]))); return out;
}
const inClaim = (t, list = claims()) => { const b = tileBox(t); return list.some(([a, n]) => n ? apart(b, a) <= n : overlap(b, a)); };
function syncBare() { // 範圍內採掉的資源變成空地，自己的和家人的範圍都算。那些東西移走了，資源就長回來
  const now = Date.now(); S.bare = cleanBare([...S.bare, ...Object.keys(S.nodes).filter(k => S.nodes[k] > now).map(Number)]); const list = claims(), here = t => inClaim(t, list);
  if (!USER || allHere) S.bare = S.bare.filter(here); // 家人的資料收齊以後，才知道哪些已經不在範圍內
  const all = S.bare.slice(); friends.forEach(f => all.push(...f.bare.filter(here))); WORLD.setBare(all);
}
function refreshLots() {
  syncWater(); placeShop(); placeHomes(); syncBare();
  WORLD.setLots(allLots());
  if (!walkable(Math.floor(me.x), Math.floor(me.y))) Object.assign(me, homeSpot(), { path: [], then: null });
  seen = WORLD.reach();
  PEOPLE.forEach(v => { if (v.slot && (v.abed && (!v.lot || v.x !== v.door[0] || v.y !== v.door[1]) || !walkable(Math.floor(v.x), Math.floor(v.y)) || !v.spot || !seen[WORLD.index(Math.floor(v.spot[0]), Math.floor(v.spot[1])) ])) { v.spot = null; v.spot = placeFor(v, v.slot.at); [v.x, v.y] = v.spot; v.path = []; v.target = null; arrive(v); } });
}
const homeArea = (h = S.house, style = S.style) => { const d = HOUSE.dims(style), { side, back, front } = HOME_REACH; return { x: h.x - side, y: h.y - back, w: d.w + side * 2, h: d.h + back + front }; }; // 從房子佔的地（含前院）往外算
const inside2 = (b, a) => b.x >= a.x && b.y >= a.y && b.x + (b.w || 1) <= a.x + a.w && b.y + (b.h || 1) <= a.y + a.h; // 整個都在框裡
const inReach = b => !!S.house && inside2(b, homeArea()) || beds().some(f => apart(b, f) <= 1) || S.things.some(q => q.k === 'stall' && apart(b, thingLot(q)) <= STALL_REACH); // 小屋周圍、攤位周圍，或緊鄰自己的農田、盆栽
const freely = k => potty(k) || k === 'stall', ranged = b => b.kind === 'item' && !freely(b.k); // 農田、盆栽、攤位和果樹不限地點
/* ---------- 超出範圍的擺設：2 天後變成無主物件，誰先拿到就是誰的 ----------
   魚缸和肥料熔煉爐例外：別人拿不走，2 天後自動收起來，魚也留著。
   out 記開始超出範圍的時間，跟著存檔和 people 傳給家人。拿走時在資料庫的 shop 記一筆 L_…（沿用商店的規則，不用改），
   用交易寫入，兩個人同時拿也只有一個人會成功；主人看到那一筆，就把東西從自己的島上拿掉 */
const LOST = 2 * 24 * 60 * MIN, isSafe = q => isTank(q) || !!(GOODS[q.k || q.item] || {}).safe, isLost = q => !!q.out && !isSafe(q) && NET.serverNow() >= q.out + LOST;
const lostKey = (own, q) => `L_${String(own || 'me').replace(/\W/g, '').slice(0, 11)}_${[q.out, q.x + 500, q.y + 500].map(n => Math.round(n).toString(36)).join('_')}`;
const takenBy = (own, q) => USER && shop ? shop[lostKey(own, q)] : null;
const leftText = ms => { const h = Math.ceil(ms / 36e5); return h > 24 ? L`${Math.floor(h / 24)} 天` + (h % 24 ? ' ' + L`${h % 24} 小時` : '') : duration(ms); };
const thingName = q => q.m ? MUT.name(q.m) : GOODS[q.k].name;
let taking = false;
function tickLost() { // 開始或停止倒數；已經無主的，要拿走才會變回自己的
  if (held || leaving || NET.gone || !S.name || (USER && NET.state !== 'on')) return; const now = NET.serverNow(); let more = 0, less = 0, safe = 0;
  S.things.forEach(q => { if (freely(q.k) || isLost(q)) return; if (inReach(thingLot(q))) { if (q.out) { delete q.out; less++; } } else if (!q.out) { q.out = now; if (isSafe(q)) safe++; else more++; } });
  const late = S.things.filter(q => isSafe(q) && q.out && now >= q.out + LOST && !(build && build.kind === 'item')); if (late.length && !sheet.open) { late.forEach(q => { S.things.splice(S.things.indexOf(q), 1); stowTank(q.k, q); }); refreshLots(); less++; if (late.some(isTank)) news(L('超出範圍的魚缸收起來了，魚都還在裡面。在「建造」可以再擺出來。')); if (!late.every(isTank)) news(L('超出範圍的肥料熔煉爐收起來了。在「建造」可以再擺出來。')); }
  if (more || less || safe) save(); if (safe) news(L`有 ${safe} 個魚缸或熔煉爐不在可以擺放的範圍內。2 天後會自動收起來，別人拿不走。`); if (more) news(L`有 ${more} 個擺設不在可以擺放的範圍內。2 天後會變成無主物件，誰拿到就是誰的。`); dropTaken();
}
function dropTaken() { // 自己的東西被拿走了，不用通知
  if (!USER || !shop || held || leaving || taking) return; const list = S.things.filter(q => q.out && !isSafe(q) && takenBy(NET.id, q)); if (!list.length) return;
  if (build && build.kind === 'item') endBuild(false); if (sheet.open && !inside) close(); tickNature();
  list.forEach(q => { const by = takenBy(NET.id, q); giveBack(q.on); S.things.splice(S.things.indexOf(q), 1); if (by.u === NET.id) keepThing(q); });
  refreshLots(); save();
}
const keepThing = q => { if (q.m) S.special.push(odd(q)); else S.goods[q.k] = (S.goods[q.k] || 0) + 1; };
async function takeLost(own, q) { // own 是主人的帳號，自己的東西就不用寫
  if (taking) return; if (USER && (NET.state !== 'on' || !shop)) return toast(L('連線中，等一下再試。')); const d = GOODS[q.k], name = thingName(q);
  if (q.m && S.special.length >= MAX_SPECIAL) return toast(L`特殊作物最多放 ${MAX_SPECIAL} 個，先拿去研究所賣吧。`);
  if (own && d.max && owns(q.k) >= d.max) return toast(L`${name}每人最多 ${d.max} 個，你已經有了。`);
  if (USER) { taking = true; let ok; try { ok = await NET.grab(lostKey(own || NET.id, q), MUT.tick(), S.name); } catch (e) { ok = null; } taking = false; if (!ok) { dropTaken(); return toast(ok === null ? L('沒有成功，等一下再試。') : L('慢了一步，已經被別人拿走了。')); } }
  if (!own) { const i = S.things.indexOf(q); if (i < 0) return; tickNature(); S.things.splice(i, 1); giveBack(q.on); }
  keepThing(own && q.m && !q.b ? { ...q, b: (friends.get(own) || {}).name } : q); refreshLots(); save(); if (USER) NET.flush(true).catch(() => {}); if (yard && !build) drawShelf(); SFX.play('pickup'); toast(L`拿到${name}了，放在背包裡。`);
}
function drawLost(list) { // 走近 2 格內才顯示：主人的名字和剩餘時間，或無主。建造時只顯示點選的那一個。排在一起的只寫一次。告示牌不顯示倒數
  const far = q => Math.hypot(Math.max(q.x - me.x, 0, me.x - q.x - q.w), Math.max(q.y - me.y, 0, me.y - q.y - 1)), near = q => yard ? !!build && build.kind === 'item' && build.i !== null && build.was && build.was.x === q.x && build.was.y === q.y : far(q) <= 2, put = [], now = NET.serverNow();
  list.filter(q => q.out && near(q) && (q.item !== 'sign' || isLost(q))).sort((a, b) => far(a) - far(b)).forEach(q => {
    const left = q.out + LOST - now, name = q.own ? friends.get(q.own).name : S.name, x = q.x + q.w / 2, y = q.y + 1 - Math.min(3.4, (GOODS[q.item].flat ? 1 : picOf(q.item, q.m).height / 16)) - (q.on ? .8 : 0) - .3;
    if (put.some(p => Math.abs(p[0] - x) < 2.6 && Math.abs(p[1] - y) < 1.3)) return; put.push([x, y]);
    if (left > 0) { label(name, x, y - .5, 13, '#fff3d6', '#5a2f1a'); label(L`剩 ${leftText(left)}`, x, y, 12, '#ffe9a8', '#5a2f1a'); } else if (!isSafe(q)) label(L('無主'), x, y, 13, '#d9f6ff', '#1c3a66');
  });
}
function nearPublic(b) { // 碰到公共的房子、牧場或藍寶石旁邊的空地
  const n = WORLD.ROOMY; if (shopOpen() && overlap(b, { x: shopAt[0] - n, y: shopAt[1] - n, w: 5 + n * 2, h: 4 + n * 2 })) return 'public';
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const r = WORLD.reserved(b.x + x, b.y + y); if (r) return r; } return '';
}
function problem(b, rough) { // 不能蓋的原因；可以蓋就回傳空字串。rough：拖動中先看有沒有重疊，放手才檢查會不會擋路
  const yard = yardFrom(b), own = b.kind === 'item' && b.i >= 0 && b.i !== null && S.things[b.i]; if (own && !stays(b) && isLost(own)) return L('這已經是無主物件了。先收起來，才能重新擺放。'); if (ranged(b) && !stays(b) && !inReach(b)) return S.house ? L`離小屋太遠了。要放在小屋左右 ${HOME_REACH.side} 格、後方 ${HOME_REACH.back} 格、前方 ${HOME_REACH.front} 格內，也可以放在攤位周圍 ${STALL_REACH} 格內，或緊鄰自己的農田、盆栽。` : L('要先蓋小屋，才能在小屋周圍擺東西。緊鄰自己的農田、盆栽也可以。');
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.kind === 'item' ? !WORLD.placeable(b.x + x, b.y + y) : !WORLD.buildable(b.x + x, b.y + y, y >= yard)) return b.kind === 'item' ? L('這裡不能擺東西。') : b.kind === 'tree' ? L('這裡不能種：要 3 × 3 格的草地，離水邊、道路和建築遠一點。') : L('這裡不能蓋：要在草地上，離水邊、道路和建築遠一點。');
  const keep = stays(b) ? '' : nearPublic(b); if (keep) return keep === 'gem' ? L('離藍寶石太近了，旁邊 1 格不能蓋東西。') : L`離公共的房子或牧場太近了，周圍 ${WORLD.ROOMY} 格不能蓋東西。`;
  const lot = b.kind === 'house' ? houseLot(b, b.style || S.style) : b.kind === 'item' ? thingLot(b) : b.kind === 'tree' ? treeLot(b) : { ...b, solid: [] };
  const others = allLots(b), mine = b.kind === 'item' || b.kind === 'house' ? others.filter(o => b.kind === 'item' ? o.mine && o.room : o.mine && o.item) : [], hit = others.find(o => mine.includes(o) ? clash(lot, o) : overlap(b, o)); if (hit) return mine.includes(hit) && hit.room ? L('這裡是房子、前院裝飾或門前的路，不能放。旁邊空著的格子可以。') : L('和其他房子、農田、果樹或擺設重疊了。');
  if (rough || b.kind === 'item' && !lot.solid.length) return '';
  WORLD.setLots(allLots()); const before = WORLD.reach();
  WORLD.setLots([...others, lot]); const seen = WORLD.reach(), ok = (x, y) => seen[WORLD.index(x, y)];
  const good = ok(27, 9) && before.count - seen.count < b.w * b.h + 20 && ok(...(before[WORLD.index(Math.floor(me.x), Math.floor(me.y))] && b.kind === 'item' && !within(Math.floor(me.x), Math.floor(me.y), [b.x, b.y, b.w, b.h]) ? [Math.floor(me.x), Math.floor(me.y)] : [15, 12])) && [...others, lot].every(o => o.item ? true : o.tree ? ok(o.x + 1, o.y + 2) || (o !== lot && !before[WORLD.index(o.x + 1, o.y + 2)]) : o.door ? ok(o.x + o.door[0], o.y + o.door[1]) : ok(o.x, o.y));
  WORLD.setLots(allLots());
  return good ? '' : L('放在這裡會把路擋住。');
}
/* 建造模式：周圍變淡，只有自己的東西維持原色，點了就能搬。yard.once 是只放一樣就結束（從背包或那樣東西的視窗進來的） */
let yard = null; // { once, cam 畫面中心, pts 手指, drag, pinch }
let shelfTab = 'home';
const lotName2 = b => b.kind === 'house' ? L('小屋') : b.kind === 'field' ? L('農田') : b.kind === 'tree' ? L`${TREES[b.k].name}樹` : b.m ? MUT.name(b.m) : GOODS[b.k].name;
const stays = b => !!b.was && b.was.x === b.x && b.was.y === b.y; // 選到了，還沒有移動
function enterYard(once) {
  leaveRoom(true); if (sheet.open) close(); if (!$('chatbar').hidden) chatOpen(false); me.path = []; me.then = null; me.fish = me.work = null; keys.clear(); freeStick(); yard = { once: !!once, cam: { x: me.x, y: me.y }, pts: new Map(), drag: null, pinch: 0 }; document.body.classList.add('building'); canvas.focus();
}
function closeYard() { build = null; yard = null; document.body.classList.remove('building'); $('buildbar').hidden = $('yardbar').hidden = true; canvas.focus(); }
function doneBuild() { if (!yard || yard.once) return closeYard(); build = null; $('buildbar').hidden = true; drawShelf(); canvas.focus(); }
const yardLow = () => ($('buildbar').hidden ? $('yardbar').hidden ? 0 : $('yardbar').offsetHeight : $('buildbar').offsetHeight) + 12; // 下面的工具列擋住多高
function seeBuild(always) { // 選到的東西被擋住或在畫面外，才移動畫面
  const b = build, [x, y] = toScreen(b.x + b.w / 2, b.y + b.h / 2), low2 = yardLow(); if (!always && x > 30 && x < vw - 30 && y > 90 && y < vh - low2 - 30) return;
  yard.cam = { x: b.x + b.w / 2, y: b.y + b.h / 2 + low2 / 2 / scale };
}
const calmRaze = () => { const m = $('buildRaze'); delete m.dataset.sure; m.textContent = L('拆除'); };
function moveBuild(x, y, rough) {
  const b = build; b.x = x; b.y = y; calmRaze(); b.bad = problem(b, rough); const name = lotName2(b), cost = b.make ? needText(GOODS[b.k].cost) + (GOODS[b.k].coins ? L('、') + L`${GOODS[b.k].coins} 島幣` : '') : b.kind === 'field' && !b.was && !b.kept ? needText(fieldCost()) + (fieldCoins(b.w) ? L('、') + L`${fieldCoins(b.w)} 島幣` : '') : '';
  $('buildText').textContent = b.bad || (stays(b) ? L`${name}：拖到新的位置` : b.was ? L`${name}：放在這裡嗎？` : b.kind === 'house' ? L('點地面選房子的位置') : b.kind === 'field' ? L('點地面選農田的位置') : b.kind === 'tree' ? L`點草地選${name}的位置（3 × 3 格）` : L`點地面選${name}的位置`) + (cost ? L`。需要${cost}` : b.kind === 'item' && b.i === null && !b.m && b.c === undefined && !b.kept ? L`（還有 ${S.goods[b.k]} 個）` : '') + (potty(b.k) ? L`。這裡是${MUT.FACTORS[landAt(x, y)].name}，容易變成：${MUT.FACTORS[landAt(x, y)].easy}` : b.kind === 'item' && GOODS[b.k].water ? L('。') + Cap(reachText(b)) : b.kind === 'item' && GOODS[b.k].charm ? L('。黃色框是有效範圍') : '');
  $('buildOk').disabled = !!b.bad;
}
function startBuild(kind, i, size, sp, bagged, kept) { // kept：S.kept 裡要擺出來的那一個；bagged：第幾個帶在身上的花盆； size：新農田的 [寬, 高]，或擺設的種類，或小屋換大小後的樣子；sp：第幾個特殊作物
  const old = kind === 'house' ? S.house : kind === 'field' ? S.fields[i] : kind === 'tree' ? S.trees[i] : S.things[i], k = kind === 'item' || kind === 'tree' ? (old ? old.k : size) : '';
  const [w, h] = kind === 'house' ? [HOUSE.dims(size || S.style).w, HOUSE.dims(size || S.style).h] : kind === 'tree' ? [3, 3] : kind === 'item' ? [GOODS[k].w || 1, 1] : old ? [old.w, old.h] : size;
  if (!yard) enterYard(true); else if (sheet.open) close(); const at = yard.once ? me : { x: yard.cam.x, y: yard.cam.y - yardLow() / 2 / scale };
  build = { kind, ...(kind === 'house' && size ? { style: size } : {}), i: kind === 'item' && !old ? null : i, k, w, h, x: 0, y: 0, sp, c: bagged, kept, m: kind === 'item' ? (old ? old.m : sp !== undefined ? S.special[sp].m : undefined) : kind === 'tree' ? (old ? old.m : sp) : undefined, was: old ? { x: old.x, y: old.y } : null };
  build.make = kind === 'item' && !old && sp === undefined && bagged === undefined && !kept && !(S.goods[k] > 0);
  const more = !old ? '' : kind === 'house' && size ? '' : k === 'pot' && old.plots[0] ? L('帶在身上') : L('收起來');
  $('yardbar').hidden = true; $('buildbar').hidden = false; $('buildMore').hidden = !more; delete $('buildMore').dataset.sure; $('buildMore').textContent = more; calmRaze(); $('buildRaze').hidden = !more || !Object.keys(razeGain(build)).length; $('buildOk').textContent = kind === 'item' ? L('放在這裡') : kind === 'tree' ? L('種在這裡') : L('蓋在這裡'); if (old || kept || kind === 'house' && S.packed) $('buildOk').textContent = L('放在這裡'); $('buildNo').textContent = L('取消');
  moveBuild(old ? old.x : Math.floor(at.x) - (w >> 1), old ? old.y : Math.floor(at.y) - (h >> 1) + (kind === 'item' && yard.once ? 1 : 0)); if (!old && ranged(build) && S.house && !inReach(build) && !beds().some(f => apart(build, f) <= 8)) { const d = HOUSE.dims(S.style); moveBuild(S.house.x + (d.w >> 1) - (w >> 1), S.house.y + d.h + 1); }
  if (!old && k === 'sprinkler') { const far = f => Math.hypot(f.x + f.w / 2 - at.x, f.y + f.h / 2 - at.y), spot2 = beds().sort((a, b) => isPot(a) - isPot(b) || far(a) - far(b)).slice(0, 6).map(besideBed).find(Boolean); if (spot2) moveBuild(spot2[1], spot2[2]); } // 先放在最近的田旁邊，不用自己找
  seeBuild(yard.once); canvas.focus();
}
/* ---------- 建造模式下面的抽屜：分類、可以放的東西 ---------- */
const canMake = k => { const d = GOODS[k]; return !d.shop && !d.old && !(d.max && owns(k) >= d.max); };
function makeOne(k) { const d = GOODS[k]; pay(d.cost); if (d.coins) setCoins(S.coins - d.coins); S.goods[k] = (S.goods[k] || 0) + (d.n || 1); bump('craft'); }
function placeNew(k) { // 背包裡有就直接擺；沒有的話，材料夠就先選位置，按「放在這裡」才會用掉材料
  if (S.things.length >= MAX_THINGS) return toast(L`最多擺 ${MAX_THINGS} 個，先收一些起來吧。`); const d = GOODS[k];
  if (!(S.goods[k] > 0)) { if (!canMake(k)) return toast(d.max && owns(k) >= d.max ? L`${d.name}最多 ${d.max} 個，都已經擺出來了。` : d.at === 'sea' ? L`${d.name}在水族研究所買得到。` : d.at === 'stone' ? L`${d.name}在獅身人面像小店買得到。` : d.shop ? L`${d.name}在燈塔商店買得到。` : L`沒有${d.name}了。`); return askUse(L`做${d.name}`, d.cost, d.coins, [], take => { startBuild('item', null, k); build.take = take; }); } // take：選好的魚，放下去的時候才拿走
  startBuild('item', null, k);
}
const shelfTabs = () => [['home', L('房子和田')], ...Object.entries(CRAFT.SHELVES).filter(([id, q]) => id !== 'old' || q[1].some(k => S.goods[k] > 0 || S.things.some(o => o.k === k))).map(([id, [name]]) => [id, name])];
let homePic = ['', '']; const homeIcon = () => { const key = JSON.stringify(S.style); if (homePic[0] !== key) { const d = HOUSE.dims(S.style), cv = document.createElement('canvas'); cv.width = d.w * 16; cv.height = d.top + HOUSE.YARD; HOUSE.paint(cv.getContext('2d'), S.style, 0, -1); homePic = [key, cv.toDataURL()]; } return homePic[1]; };
const asNow = q => ({ ...q.p, at: Date.now(), wet: 0 }); // 收起來的果樹不會長，時間停在收起來的時候
const treeIcon = k => icons['tree_' + k] || (icons['tree_' + k] = ART.fruitTree(3, k, k).toDataURL());
function plotIcon(w, h) { // 三種農田用一樣的比例畫，看得出大小
  const id = 'plot' + w; if (icons[id]) return icons[id]; const cv = document.createElement('canvas'), g = cv.getContext('2d'), x = (144 - w * 16) / 2, y = 96 - h * 16 - 8; cv.width = 144; cv.height = 96;
  g.drawImage(ART.plotBase(w, h), x - 8, y - 8); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.drawImage(ART.soil(false), x + i * 16, y + j * 16); return icons[id] = cv.toDataURL();
}
function tilesOf(tab) { // 一頁裡的東西：{ name, pic, sub 狀態, note 說明, ok 資源夠不夠, verb, act }
  const twins = S.kept.filter(q => q.t === 'twin').map(q => ({ name: GOODS.twinpot.name, pic: icons.twinpot, ok: true, sub: L('種著作物'), verb: L('擺放'), note: q.plots.filter(Boolean).map(plantName).join(L('、')), act: () => S.things.length >= MAX_THINGS ? toast(L`最多擺 ${MAX_THINGS} 個，先收一些起來吧。`) : startBuild('item', null, 'twinpot', undefined, undefined, q) }));
  const tanks = S.kept.filter(q => q.t === 'tank').map(q => ({ name: GOODS[q.k].name, pic: icons[q.k], ok: true, sub: tankNote(q), verb: L('擺放'), note: q.f.length ? swim(q.f) : '', act: () => S.things.length >= MAX_THINGS ? toast(L`最多擺 ${MAX_THINGS} 個，先收一些起來吧。`) : startBuild('item', null, q.k, undefined, undefined, q) }));
  if (tab !== 'home') return (tab === 'charm' ? twins : tab === 'view' ? tanks : []).concat((tab === 'charm' ? S.carry : []).map((q, n) => ({ name: plantName(q.p), pic: icons.pot, ok: true, sub: L('帶在身上'), verb: L('擺放'), note: ripe(q.p, q.wet) ? L('已經成熟了') : L`還要 ${duration(timeLeft(q.p, q.wet))}`, act: () => S.things.length >= MAX_THINGS ? toast(L`最多擺 ${MAX_THINGS} 個，先收一些起來吧。`) : startBuild('item', null, 'pot', undefined, n) }))).concat(CRAFT.SHELVES[tab][1].filter(k => tab !== 'old' && (!GOODS[k].later || shopOpen()) || S.goods[k] > 0).map(k => { const d = GOODS[k], n = S.goods[k] || 0, make = canMake(k), ok = n > 0 || make && enough(d.cost, d.coins);
    return { k, name: d.name, pic: icons[k], ok, sub: n ? L`有 ${n} 個` : ok ? L('可以製作') : make ? L('材料不夠') : d.shop ? soldAt(d) : L('已經擺了'), verb: n ? L('擺放') : make ? L('製作') : '', note: [n ? L`有 ${n} 個` : '', make ? L`${d.n ? L`一次做 ${d.n} 個，` : ''}需要${needText(d.cost)}${d.coins ? L('、') + L`${d.coins} 島幣` : ''}` : n ? '' : d.shop ? soldAt(d) : L('已經擺了'), d.note].filter(Boolean).join(L('。')), cost: !n && make ? d.cost : null, act: () => placeNew(k) }; }));
  const list = [S.house ? { name: L('房子外觀'), pic: homeIcon(), ok: true, sub: L('屋頂和裝飾'), verb: L('打開'), note: L('換大小、牆面、屋頂和裝飾。要搬家的話，直接點島上的房子。'), act: () => openDecor() } : { name: L('蓋房子'), pic: homeIcon(), ok: true, sub: L('免費'), verb: L('蓋房子'), note: L('選一個喜歡的地方蓋房子'), act: () => startBuild('house') }]; if (S.packed) Object.assign(list[0], { name: L('小屋'), sub: L('收起來了'), verb: L('擺放') });
  const away = q => S.kept.filter(o => o.t === 'field' && o.w === q[1]);
  SIZES.forEach(q => { const n = away(q).length; if (n) list.push({ name: L`${q[0]}農田`, pic: plotIcon(q[1], q[2]), ok: true, sub: L`收起來 ${n} 塊`, verb: L('擺放'), note: L('以前收起來的，擺出來不用材料和島幣'), act: () => S.fields.length >= MAX_FIELDS ? toast(L`最多 ${MAX_FIELDS} 塊，不能再蓋了。`) : startBuild('field', S.fields.length, [q[1], q[2]], undefined, undefined, away(q)[0]) }); });
  S.kept.filter(q => q.t === 'tree').forEach(q => { const p = asNow(q), left = need(p) - p.done; list.push({ name: plantName(p), pic: treeIcon(p.k), ok: true, sub: L`還可以採收 ${picksLeft(p)} 次`, verb: L('擺放'), note: `${left > 0 ? L`還要 ${duration(left)}` : L('可以採收了')}${L('。')}${L`還可以採收 ${picksLeft(p)} 次`}`, act: () => S.trees.length >= MAX_TREES ? toast(L`最多種 ${MAX_TREES} 棵果樹，先收回幾棵吧。`) : startBuild('tree', S.trees.length, p.k, p.m, undefined, q) }); });
  const full = S.fields.length >= MAX_FIELDS; SIZES.forEach(([name, w, h]) => { const coins = fieldCoins(w), ok = !full && enough(fieldCost(), coins); list.push({ name: L`${name}農田`, pic: plotIcon(w, h), ok, sub: full ? L('蓋滿了') : ok ? L('可以蓋') : L('資源不夠'), verb: L('建造'), note: full ? L`最多 ${MAX_FIELDS} 塊，不能再蓋了。` : L`${w} × ${h}，可以種 ${w * h} 株。需要${needText(fieldCost()) + (coins ? L('、') + L`${coins} 島幣` : '')}`, act: () => { if (full) return toast(L`最多 ${MAX_FIELDS} 塊，不能再蓋了。`); if (!lacking(L`蓋${name}農田`, fieldCost(), coins)) startBuild('field', S.fields.length, [w, h]); } }); });
  Object.keys(TREES).filter(k => S.seeds[k] > 0).forEach(k => { const t = TREES[k]; list.push({ name: L`${t.name}樹苗`, pic: icons['seed_' + k], ok: true, sub: L`有 ${S.seeds[k]} 個`, verb: L('種植'), note: L`${duration(t.grow)}長大，之後每 ${duration(t.again)}收 ${t.n} 個，可以採收 ${t.times} 次`, act: () => plantTree(k) }); });
  return list;
}
function drawShelf() { // 抽屜：上面一排是分類，下面一排是東西，都可以左右滑
  const tabs = shelfTabs(); if (!tabs.some(q => q[0] === shelfTab)) shelfTab = 'home'; $('yardbar').hidden = false;
  const goods = $('yardGoods'), left = goods.dataset.tab === shelfTab ? goods.scrollLeft : 0, at = $('yardTabs').scrollLeft; goods.dataset.tab = shelfTab;
  $('yardTabs').replaceChildren(...tabs.map(([id, name]) => { const b = button(name, () => { shelfTab = id; drawShelf(); }, { className: 'chip' }); b.setAttribute('aria-pressed', id === shelfTab); return b; })); $('yardTabs').scrollLeft = at;
  goods.replaceChildren(...tilesOf(shelfTab).map(q => { const b = el('button', { type: 'button', className: 'tile' + (q.ok ? '' : ' poor'), onclick: q.act }, el('img', { src: q.pic, alt: '' }), el('b', { textContent: q.name }), el('small', { textContent: q.sub })); return b; })); goods.scrollLeft = left;
  const on = $('yardTabs').querySelector('[aria-pressed=true]'), box = $('yardTabs'); if (on && (on.offsetLeft < box.scrollLeft || on.offsetLeft + on.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollLeft = on.offsetLeft - 20;
}
function openShelf(tab) { // 展開：一次看全部，有材料和說明
  if (typeof tab === 'string') shelfTab = tab; const same = sheet.open && $('sheetTitle').textContent === L('建造') && sheet.dataset.tab === shelfTab, top = same ? sheet.scrollTop : 0; sheet.dataset.tab = shelfTab;
  const tabs = el('div', { className: 'quick' }, ...shelfTabs().map(([id, name]) => { const b = button(name, () => openShelf(id), { className: 'chip' }); b.setAttribute('aria-pressed', id === shelfTab); return b; }));
  const rows = tilesOf(shelfTab).map(q => { const b = q.verb ? tone(button(q.verb, q.act), q.ok) : ''; if (b) b.setAttribute('aria-label', `${q.verb}${EN ? ' ' : ''}${q.name}`); return lockNote(plain(q.name, q.note, b, el('img', { src: q.pic, alt: '' })), q.cost); });
  const sweep = (title, sub, test, far, said) => plain(title, sub, button(L('收回'), e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = L('確定收回？'); return; }
    const mine = q => test(q) && !isLost(q) && Math.hypot(Math.max(q.x - yard.cam.x, 0, yard.cam.x - q.x - (GOODS[q.k].w || 1)), q.y + .5 - yard.cam.y) < far, list = S.things.filter(mine); list.forEach(q => { S.goods[q.k] = (S.goods[q.k] || 0) + 1; }); S.things = S.things.filter(q => !mine(q)); refreshLots(); save(); close(); toast(list.length ? L`收回 ${list.length} 個${said}，放進背包了。` : L`畫面中間沒有${said}。`); }, { className: 'owned' }));
  if (shelfTab === 'floor' && S.things.some(q => GOODS[q.k].flat)) rows.push(sweep(L('收回地板'), L('收起畫面中間 3 格內的地板'), q => !!GOODS[q.k].flat, 3, L('地板')));
  if (shelfTab === 'old') rows.push(el('p', { textContent: L('這些建材改成房子外觀的零件了，在「房子外觀」的「白石城堡」裡。以前做好的還可以擺。') }), sweep(L('收回以前的建材'), L('收起畫面中間 4 格內的牆、窗和屋頂'), q => !!GOODS[q.k].old, 4, L('建材')));
  open(L('建造'), tabs, ...rows); showStock(); sheet.scrollTop = top;
}
function openBuild(tab) { if (typeof tab === 'string') shelfTab = tab; if (!yard) enterYard(false); drawShelf(); }
for (const id of ['yardTabs', 'yardGoods']) $(id).addEventListener('wheel', e => { if (!e.deltaX) { e.preventDefault(); $(id).scrollLeft += e.deltaY; } }, { passive: false }); // 滑鼠滾輪也能左右移
/* ---------- 點島上自己的東西 ---------- */
function mineAt(x, y) { // 先看腳下佔的格子，再看圖案；前面的優先，石板最後
  const list = [], add = (kind, i, o, w, h, up, last) => list.push({ kind, i, x: o.x, y: o.y, w, h, up, last });
  if (S.house) { const d = HOUSE.dims(S.style); add('house', undefined, S.house, d.w, d.h, 3); } S.fields.forEach((f, i) => add('field', i, f, f.w, f.h, 0)); S.trees.forEach((p, i) => add('tree', i, p, 3, 3, 1.2)); S.things.forEach((q, i) => add('item', i, q, GOODS[q.k].w || 1, 1, GOODS[q.k].flat ? 0 : Math.max(0, picOf(q.k, q.m).height / 16 - 1), GOODS[q.k].flat));
  if (S.house) { const d = HOUSE.dims(S.style), at = q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h, put = at({ ...S.house, w: d.w, h: d.h }) && list.filter(q => q.kind === 'item' && at(q)).sort((a, b) => !!a.last - !!b.last)[0]; if (put) return put; } // 放在房子旁邊空格裡的
  const inBox = up => list.filter(q => x >= q.x && x < q.x + q.w && y >= q.y - (up ? q.up : 0) && y < q.y + q.h).sort((a, b) => !!a.last - !!b.last || b.y + b.h - a.y - a.h)[0], a = inBox(), b = inBox(true); return a && !a.last ? a : b || a || null;
}
function edgeRoll(dt) { // 拖著東西靠近畫面邊緣，畫面會跟著移動
  const g = yard.drag, p = g && !g.pan && g.moved && build && yard.pts.get(g.id); if (!p) return; const m = 46, low2 = vh - yardLow(), dx = p.x < m ? -1 : p.x > vw - m ? 1 : 0, dy = p.y < m + 30 ? -1 : p.y > low2 - m ? 1 : 0; if (!dx && !dy) return;
  yard.cam = { x: yard.cam.x + dx * dt * .009, y: yard.cam.y + dy * dt * .009 }; const x = Math.round((p.x - vw / 2) / scale + yard.cam.x + g.dx), y = Math.round((p.y - vh / 2) / scale + yard.cam.y + g.dy); if (x !== build.x || y !== build.y) moveBuild(x, y, true);
}
function yardTap(x, y) {
  const b = build, hit = !b || stays(b) ? mineAt(x, y) : null; if (hit && !(b && hit.kind === b.kind && (hit.kind === 'house' || hit.i === b.i)) && !(b && yard.once)) { SFX.play('pickup'); return startBuild(hit.kind, hit.i); }
  if (b) moveBuild(Math.floor(x) - (b.w >> 1), Math.floor(y) - (b.h >> 1));
}
function stashThing(i) { // 收起來：東西回背包，上面的作物也一起。不能收就說原因
  const q = S.things[i]; if (!q) return false; const name = q.m ? MUT.name(q.m) : GOODS[q.k].name;
  if (q.k === 'stall' && (stallNote() || Object.keys(shelf()).length)) { toast(L('先把東西都收回，才能收攤')); return false; }
  if (isLost(q)) { takeLost(null, q); return true; } tickNature(); S.things.splice(i, 1); const p = q.k === 'pot' && q.plots[0];
  if (q.k === 'twinpot' && q.plots.some(Boolean)) { q.plots.forEach(o => { if (o) { settle(o, q.wet); delete o.e; } }); S.kept.push({ t: 'twin', wet: q.wet, plots: q.plots }); refreshLots(); save(); SFX.play('pickup'); toast(L`${name}和作物一起收起來了，在「建造」可以再擺出來。`); return true; }
  if (isTank(q)) stowTank(q.k, q); else if (p) carry(p, q.wet); else if (q.m) S.special.push(odd(q)); else { giveBack(q.on); S.goods[q.k] = (S.goods[q.k] || 0) + 1; }
  refreshLots(); save(); SFX.play('pickup'); toast(p ? L`${plantName(p)}帶在身上了。從背包點「擺放」，或點空的田地種下去。` : isTank(q) && q.f.length ? L`${name}和魚一起收起來了，在「建造」或「佈置」可以再擺出來。` : L`${name}收進背包了。`); return true;
}
/* ---------- 農田要先清空才能搬或收：熟的收進背包，其他的消失 ---------- */
function emptyField(f) {
  for (let i = 0; i < f.plots.length; i++) { const p = f.plots[i]; if (!p || !ripe(p, f.wet)) continue; harvest(f, i); if (f.plots[i] === p) return false; } // 背包滿了，這一株收不下
  f.plots.fill(null); save(); return true;
}
function askField(f, verb, title, tail, act, spare) {
  const all = f.plots.filter(Boolean), a = all.filter(p => ripe(p, f.wet)).length, b = all.length - a, run = go2 => () => { if (!emptyField(f)) return close(); close(); go2(); };
  open(title, el('p', { textContent: all.length ? L`這塊田有 ${a} 株可以採收，${b} 株還沒成熟。` : L('這塊田是空的。') }), ...(all.length ? [el('p', { className: 'warn', textContent: (a ? L('可以採收的會先收進背包。') : '') + (b ? L`還沒成熟的 ${b} 株會消失，種子不會還。` : '') + (all.some(multi) ? L('會重複結果的作物也會消失。') : '') })] : []), ...(tail ? [el('p', { textContent: tail })] : []),
    button(verb, run(act), { className: 'wide' }), ...(spare && all.length ? [button(L('只清空作物'), run(spare), { className: 'wide owned' })] : []), button(L('取消'), close, { className: 'wide owned' }));
}
function stashed(name) { refreshLots(); save(); SFX.play('pickup'); toast(L`${name}收起來了，在「建造」可以再擺出來。`); build = null; doneBuild(); }
function buildMore() { // 選到的東西，中間那顆按鈕：收起來。花盆裡有作物就帶在身上
  const b = build; if (!b || !b.was) return; const name = lotName2(b);
  if (b.kind === 'item') { if (stashThing(b.i)) { build = null; doneBuild(); } return; }
  if (b.kind === 'house') { // 樣子和家具都留著。旁邊的擺設會變成在範圍外，先說清楚
    const m = $('buildMore'), home = S.house, on = S.things.filter(q => !freely(q.k) && !isSafe(q) && inReach(thingLot(q))); S.house = null; const n = on.filter(q => !inReach(thingLot(q))).length; S.house = home;
    if (n && !m.dataset.sure) { m.dataset.sure = 1; m.textContent = L('確定？'); $('buildText').textContent = L`收起小屋後，旁邊有 ${n} 個擺設會不在範圍內，2 天後變成無主物件。`; return; }
    delete m.dataset.sure; S.house = null; S.packed = true; return stashed(name);
  }
  if (b.kind === 'tree') { tickNature(); const [q] = S.trees.splice(b.i, 1); settle(q, q.wet); const { x, y, wet, e, ...p } = q; S.kept.push({ t: 'tree', p, left: Math.max(0, (wet || 0) - Date.now()) }); return stashed(name); }
  const f = S.fields[b.i], put = () => { S.fields.splice(S.fields.indexOf(f), 1); S.kept.push({ t: 'field', w: f.w, h: f.h }); stashed(name); }; if (!f.plots.some(Boolean)) return put();
  askField(f, L('收起來'), L('收起農田'), '', put, () => { toast(L('這塊田清空了，可以重新播種。')); build = null; doneBuild(); });
}
// 每塊田都要木頭和石頭；除了第一塊小田，還要付島幣
const ownFields = () => S.fields.length + S.kept.filter(q => q.t === 'field').length; // 收起來的也算，不會因為收起來就變便宜
const fieldStep = () => Math.max(0, ownFields() + 1 - 3); // 第 4 塊是 1，第 5 塊是 2，依此類推
const fieldCoins = w => !ownFields() && w === SIZES[0][1] ? 0 : SIZES.find(q => q[1] === w)[3] * (fieldStep() * 2 || 1);
const fieldCost = (step = fieldStep()) => Object.fromEntries(Object.entries(FIELD_COST).map(([k, n]) => [k, n * (step * 10 || 1)]));
/* ---------- 拆除：東西消失，退還 70% 的建材。島幣不退 ---------- */
const RAZE = .7;
function razeGain(b) { // 拆掉可以拿回什麼；不能拆就是空的
  if (!b.was) return {}; if (b.kind === 'field') return Object.fromEntries(Object.entries(fieldCost(Math.max(0, ownFields() - 3))).map(([k, n]) => [k, Math.round(n * RAZE)])); // 照最後蓋的那一塊算
  const q = b.kind === 'item' && S.things[b.i], d = q && GOODS[q.k]; if (!q || q.m || d.tank || d.safe || isLost(q) || (q.plots && q.plots.some(Boolean))) return {};
  return Object.fromEntries(Object.entries(d.cost || {}).filter(([k]) => CRAFT.isMat(k)).map(([k, n]) => [k, n / (d.n || 1)]).filter(q => q[1] >= 1).map(([k, n]) => [k, Math.round(n * RAZE)]));
}
function raze() {
  const b = build, got = b && razeGain(b); if (!got || !Object.keys(got).length) return; const name = lotName2(b), back = L`會拿回${needText(got)}。`, m = $('buildRaze');
  const done = () => { Object.entries(got).forEach(([k, n]) => { S.mats[k] = (S.mats[k] || 0) + n; }); refreshLots(); save(); SFX.play('rockBreak'); toast(L`${name}拆掉了，拿回${needText(got)}。`); build = null; doneBuild(); };
  if (b.kind === 'field') { const f = S.fields[b.i], go2 = () => { S.fields.splice(S.fields.indexOf(f), 1); done(); }; if (f.plots.some(Boolean)) return askField(f, L('拆除'), L('拆除農田'), back, go2); if (m.dataset.sure) return go2(); }
  else if (b.k === 'stall' && (stallNote() || Object.keys(shelf()).length)) return toast(L('先把東西都收回，才能收攤'));
  else if (m.dataset.sure) { const q = S.things[b.i]; tickNature(); S.things.splice(b.i, 1); giveBack(q.on); return done(); }
  m.dataset.sure = 1; m.textContent = L('確定拆除？'); $('buildText').textContent = L`拆掉${name}，${back}`;
}
function endBuild(ok) {
  const b = build; if (!b || (ok && b.bad)) return; if (ok && stays(b)) ok = false; // 沒有移動
  const plot = ok && b.kind === 'field' && b.was && S.fields[b.i]; if (plot && plot.plots.some(Boolean)) return askField(plot, plot.plots.some(p => p && ripe(p, plot.wet)) ? L('採收並移動') : L('清空並移動'), L('農田裡還有作物'), '', () => endBuild(true));
  if (ok && b.make && !(S.goods[b.k] > 0)) { if (!canMake(b.k) || lacking(L`做${GOODS[b.k].name}`, GOODS[b.k].cost, GOODS[b.k].coins) || b.take && !b.take()) return; makeOne(b.k); }
  if (ok) tickNature(); // 先照原本的位置算完環境
  if (ok && b.c !== undefined) { const [q] = S.carry.splice(b.c, 1); if (q) S.things.push({ k: 'pot', x: b.x, y: b.y, w: 1, h: 1, wet: q.wet, plots: [q.p] }); build = null; refreshLots(); save(); ok = false; SFX.play('place'); if (q) toast(L`${plantName(q.p)}放好了。這裡是${MUT.FACTORS[landAt(b.x, b.y)].name}，容易變成：${MUT.FACTORS[landAt(b.x, b.y)].easy}。`); }
  else if (ok && b.kind === 'item' && b.kept) { const i = S.kept.indexOf(b.kept); if (i >= 0) { S.kept.splice(i, 1); S.things.push(isTank(b) ? { k: b.k, x: b.x, y: b.y, ...inTank(b.kept) } : { k: b.k, x: b.x, y: b.y, w: 2, h: 1, wet: b.kept.wet, plots: b.kept.plots }); } build = null; refreshLots(); save(); ok = false; SFX.play('place'); toast(L`${GOODS[b.k].name}擺好了。`); }
  else if (ok && b.kind === 'item' && b.i === null && b.m) { const [q] = S.special.splice(b.sp, 1); S.things.push({ k: 'crop', x: b.x, y: b.y, ...q }); build = null; refreshLots(); save(); ok = false; SFX.play('place'); toast(L`擺好${MUT.name(q.m)}了！`); }
  else if (ok && b.kind === 'item' && b.i === null) { // 新的擺設：還有剩就繼續放
    S.things.push({ k: b.k, x: b.x, y: b.y, ...(b.k === 'sign' ? { t: '' } : isTank(b) ? { f: [] } : potty(b.k) ? POTS[b.k]({}) : {}) }); const d = today$(); d.place = d.place || {}; d.place[b.k] = (d.place[b.k] || 0) + 1; SFX.play('place'); if (!--S.goods[b.k]) delete S.goods[b.k]; build = null; refreshLots(); save(); if (b.k === 'sprinkler') toast(L`灑水器擺好了，${reachText(b)}。`);
    if (b.k === 'sign') { doneBuild(); return editSign(S.things[S.things.length - 1]); }
    const left = S.goods[b.k] > 0, again = left || b.make && [...CRAFT.SHELVES.fence[1], ...CRAFT.SHELVES.floor[1], 'baliwall', 'bamboofence'].includes(b.k) && canMake(b.k) && enough(GOODS[b.k].cost, GOODS[b.k].coins); // 圍牆和地板可以一路做下去
    if (again && S.things.length < MAX_THINGS) { build = { ...b, make: !left }; $('buildNo').textContent = L('不放了'); moveBuild(b.x + b.w, b.y); return seeBuild(); }
    ok = false;
  }
  doneBuild();
  if (!ok) return; SFX.play(b.kind === 'item' ? 'place' : b.kind === 'tree' ? 'sow' : 'build');
  if (b.kept) { const i = S.kept.indexOf(b.kept); if (i < 0) return; S.kept.splice(i, 1); }
  if (b.kind === 'house') { const first = !S.house, packed = S.packed; S.packed = false; if (b.style) S.style = b.style; refit(); S.house = { x: b.x, y: b.y }; refreshLots(); Object.assign(me, homeSpot(), { dir: 'down' }); toast(first && !packed ? L('小屋蓋好了！') : L('搬家完成！')); }
  else if (b.kind === 'tree') {
    const p = S.trees[b.i], name = TREES[b.k].name;
    if (p) { p.x = b.x; p.y = b.y; } else if (b.kept) S.trees.push({ ...b.kept.p, x: b.x, y: b.y, at: Date.now(), wet: Date.now() + b.kept.left }); else { if (!(b.m ? S.mut[b.m] : S.seeds[b.k]) || S.trees.length >= MAX_TREES) return; if (!b.m) useSeed(b.k); else if (!--S.mut[b.m]) delete S.mut[b.m]; bump('plant'); S.trees.push({ k: b.k, ...(b.m ? { m: b.m } : {}), done: 0, at: Date.now(), x: b.x, y: b.y }); today$().plant++; }
    if (Math.floor(me.x) === b.x + 1 && Math.floor(me.y) === b.y + 1) me.y = b.y + 2.5; // 站在樹幹的位置就讓到前面
    refreshLots(); toast(p || b.kept ? L`${name}樹搬好了。` : L`種下${name}樹了！記得點一下澆水，長得快一倍。`);
  }
  else if (b.kind === 'item') { Object.assign(S.things[b.i], { x: b.x, y: b.y }); refreshLots(); if (b.k === 'sprinkler') toast(L`灑水器擺好了，${reachText(b)}。`); }
  else {
    const f = S.fields[b.i];
    if (f) { f.x = b.x; f.y = b.y; } else if (b.kept) S.fields.push({ x: b.x, y: b.y, w: b.w, h: b.h, wet: 0, plots: Array(b.w * b.h).fill(null) }); else { const coins = fieldCoins(b.w), cost = fieldCost(); if (lacking(L('蓋農田'), cost, coins)) return; pay(cost); setCoins(S.coins - coins); S.fields.push({ x: b.x, y: b.y, w: b.w, h: b.h, wet: 0, plots: Array(b.w * b.h).fill(null) }); }
    refreshLots(); toast(f || b.kept ? L('農田搬好了。') : L('農田蓋好了！點空的田地播種；種子在園藝店買。'));
  }
  save(); if (yard && !build) S.guide < 6 && b.kind !== 'item' ? closeYard() : drawShelf(); // 新手教學：蓋好就回到平常的畫面，才會接著說故事
}
$('buildOk').onclick = () => endBuild(true); $('buildNo').onclick = () => endBuild(false); $('buildMore').onclick = buildMore; $('buildRaze').onclick = raze;
$('yardDone').onclick = closeYard; $('yardAll').onclick = () => openShelf();

/* ---------- 一起玩的家人 ---------- */
const friends = new Map(), chatLog = []; // friends: 帳號 → { name, shirt…, x, y, house, fields, on 在不在線上, work 正在做的委託, seen 上次在線 }
let helloTimer, told = '';
function announce(now) { // 名字、外型、房子或田有變的時候才傳
  if (!USER || !S.name) return; clearTimeout(helloTimer);
  helloTimer = setTimeout(() => { const same = JSON.stringify([S.name, cleanLook(S), S.house, S.style, S.fields, S.things, S.trees, S.bare, S.took, S.inner, S.lab, S.prize, S.pools, S.tower.c, S.tower.n, S.tower.slots.map(q => [q.k, Math.ceil(q.e)]), deedCount()], (k, v) => k === 'e' ? undefined : v); if (same !== told && NET.send('person', hello())) told = same; }, now === true ? 0 : 1500);
}
const odds = p => multi(p) && fruits(p).some(Boolean) ? { r: p.r } : {};
function sharedLab(size) { // 傳給家人的圖鑑紀錄，從貴的開始。資料庫一筆最多 6 萬字，真的放不下時才少傳。自己看的也是這一份，總數和排行才會跟家人一樣
  const list = [...S.lab].sort((a, b) => b.p - a.p), n = list.findIndex(q => (size += JSON.stringify(packLab([q])).length) > 58000); return n < 0 ? list : list.slice(0, n);
}
function hello() {
  const d = helloBase(); d.lab = packLab(sharedLab(JSON.stringify(d).length)); return d;
}
const packBed = (f, now) => ({ wet: Math.max(0, Math.min(WET, f.wet - now)), plots: f.plots.map(p => p ? { k: p.k, done: Math.round(grown(p, f.wet)), ...(p.old ? { old: true } : {}), ...(p.c ? { c: p.c } : {}), ...(p.m ? { m: p.m } : {}), ...odds(p) } : 0) });
function helloBase() { // 傳給朋友的資料：名字、外型、小屋和農田。時間用「還剩多久」，兩邊時鐘不同也沒關係
  const now = Date.now();
  return { gift: 1, alt: 1, ...(S.tower.c >= 0 ? { pet: { c: S.tower.c, n: S.tower.n, slots: S.tower.slots.map(q => ({ k: q.k, e: +q.e.toFixed(2) })), turn: S.tower.turn } } : {}), prize: S.prize || [], pools: S.pools || {}, name: S.name, was: S.was, ...cleanLook(S), x: me.x, y: me.y, house: S.house, style: S.style, inner: S.inner, deed: deedCount(), fields: S.fields.map(f => ({ x: f.x, y: f.y, w: f.w, h: f.h, auto: !!f.auto, ...packBed(f, now) })), things: S.things.map(q => potty(q.k) ? { k: q.k, x: q.x, y: q.y, ...(q.auto ? { auto: true } : {}), ...packBed(q, now) } : q), took: S.took, bare: S.bare, trees: S.trees.map(p => ({ k: p.k, x: p.x, y: p.y, done: Math.round(grown(p, p.wet)), wet: Math.max(0, Math.min(WET, (p.wet || 0) - now)), ...(p.old ? { old: true } : {}), ...(p.c ? { c: p.c } : {}), ...(p.m ? { m: p.m } : {}), ...odds(p) })) };
}
const online = new Set(), places = new Map(); let jobs = {};
function meet(id, d, t = Date.now()) { // 別人傳來的資料一律檢查過才用；t 是他存這份資料的時間
  if (!d || typeof d !== 'object' || (!friends.has(id) && friends.size >= MAX_PEOPLE)) return;
  const now = Math.min(Date.now(), num(t, 0, 1e15, Date.now())), old = friends.get(id), f = old || { phase: 0, dir: 'down', on: online.has(id) };
  Object.assign(f, { seen: now, saved: now, gone: new Set(), took: cleanTook(d.took), gift: d.gift === 1, alt: d.alt === 1, name: plainText(d.name || '', 10) || L('島民'), ...cleanLook(d), style: HOUSE.clean(d.style), house: spot(d.house) ? { x: d.house.x, y: d.house.y } : null });
  f.pet = d.pet && typeof d.pet === 'object' && int(d.pet.c, 0, 15, -1) >= 0 ? { c: d.pet.c, n: plainText(d.pet.n || '', 10), ...(Array.isArray(d.pet.slots) ? { moon: MOON.clean(d.pet) } : {}) } : null; f.task = null;
  f.deed = int(d.deed, 0, 9999, 0); f.inner = d.inner && typeof d.inner === 'object' ? ROOM.clean(d.inner) : null; if (f.inner) f.inner.items = ROOM.split(f.inner.items, ROOM.dims(f.style.size))[0];
  f.prize = cleanPrize(d.prize); f.pools = cleanPools(d.pools); f.was = cleanWas(d.was); f.lab = cleanLab(d.lab, MAX_LAB); museum = null; topsNew = true; const book = JSON.stringify([f.name, f.was, d.lab]); if (f.book !== book) { f.book = book; freshLab(); }
  f.fields = (Array.isArray(d.fields) ? d.fields.slice(0, MAX_FIELDS) : []).map(q => { const n = cleanField(q); if (n) { n.wet = n.auto ? Date.now() + WET : now + num(q.wet, 0, WET, 0); n.plots.forEach(p => { if (p) p.at = now; }); } return n; }).filter(Boolean);
  f.things = (Array.isArray(d.things) ? d.things.slice(0, MAX_THINGS) : []).map(cleanThing).filter(Boolean).map(q => { if (potty(q.k)) { q.wet = q.auto ? Date.now() + WET : now + Math.min(WET, q.wet); q.plots.forEach(p => { if (p) p.at = now; }); } return { ...thingLot(q), own: id, raw: q }; });
  f.bare = cleanBare(d.bare);
  f.trees = (Array.isArray(d.trees) ? d.trees.slice(0, MAX_TREES) : []).map(q => { const n = spot(q) ? cleanTree(q) : null; return n && { ...n, at: now, wet: now + num(q.wet, 0, WET, 0), ...treeLot(n) }; }).filter(Boolean);
  if (!old) { f.x = f.tx = num(d.x, X0, X0 + W, PLAZA.x); f.y = f.ty = num(d.y, Y0, Y0 + H, PLAZA.y); friends.set(id, f); place(id, places.get(id)); if (!f.on) { f.x = f.tx; f.y = f.ty; } if (f.on && greeted) toast(L`${f.name}來了！`); }
  applyTook(); station(id); refreshLots(); updateOnline();
  if (!f.warned && [f.house, ...f.fields].some(o => o && o.hidden)) { f.warned = true; setTimeout(() => toast(L`${f.name}有房子或農田跟你的重疊，搬開後才看得到。`), 3400); }
}
function place(id, d) { // 家人的位置
  if (!d || typeof d !== 'object') return; places.set(id, d); const f = friends.get(id); if (!f) return;
  const room = f.on && typeof d.in === 'string' && d.in.length < 129 ? d.in : '', rx = num(d.rx, 0, 40, 0), ry = num(d.ry, 0, 2000, 0); if (room && f.inn !== room) f.room = { x: rx, y: ry, phase: 0 }; f.inn = room; if (room) Object.assign(f.room, { tx: rx, ty: ry, sit: d.rs === true, dir: ['up', 'down', 'left', 'right'].includes(d.rd) ? d.rd : 'down' });
  const [mk, mn] = Array.isArray(d.pm) ? d.pm : []; if (f.on && int(mk, 0, TOWER.MOODS.length - 1, -1) >= 0 && int(mn, 0, 99, -1) >= 0) { if (f.pm !== undefined && f.pm !== mn) f.feel = { k: mk, until: performance.now() + 2800 }; f.pm = mn; }
  f.tx = num(d.x, X0, X0 + W, f.x); f.ty = num(d.y, Y0, Y0 + H, f.y); if (['up', 'down', 'left', 'right'].includes(d.dir)) f.tdir = d.dir; if (f.roam && !f.on) return; f.sit = f.on && d.sit === true;
  const [a, b] = Array.isArray(d.fish) ? d.fish : []; f.fish = f.on && num(a, f.tx - 5, f.tx + 5, null) !== null && num(b, f.ty - 5, f.ty + 5, null) !== null ? { x: a, y: b } : null; station(id);
}
const jobOf = id => { const j = has(jobs, id) ? jobs[id] : null; return j && typeof j === 'object' && has(HIRE, j.res) && num(j.start, 0, 1e15, 0) ? j : null; };
/* ---------- 離線採集：下線以後，角色自己在島上慢慢採集。每 20 分鐘做一件事、拿到 n 個，最多算 24 小時。島上的晚上不採集，在家門口睡覺 ---------- */
const AWAY = { every: 20 * MIN, n: 2, max: 24 * HOUR };
const CHORES = { wood: [22, 'chop', L('砍樹')], stone: [22, 'mine', L('敲石頭')], metal: [8, 'mine', L('採金屬')], egg: [12, 'basket', L('撿雞蛋')], milk: [10, 'basket', L('收牛奶')], wool: [10, 'shear', L('收羊毛')], fish: [16, '', L('釣魚')] }; // [機率 %, 手上的工具, 說明]
const seedOf = id => [...String(id || '')].reduce((a, q) => (a * 31 + q.charCodeAt(0)) % 9973, 7);
const choreAt = (seed, n) => { if (CLOCK.night((n + .5) * AWAY.every)) return 'rest'; let r = ART.hash(seed, n % 9973, 740) * 100; for (const k in CHORES) if ((r -= CHORES[k][0]) < 0) return k; return 'wood'; }; // 家人看到角色在做什麼，本人就會拿到什麼
function choreSpots(k, seed, n) { // 這 20 分鐘在哪幾個地方做
  const near = (list, r, at) => { const o = list[Math.floor(ART.hash(seed, n % 9973, 741) * list.length)]; return list.filter(p => Math.hypot(at(p)[0] - at(o)[0], at(p)[1] - at(o)[1]) < r).map(at); };
  if (k === 'fish') return near(NEARBY.water, 7, p => p);
  if (has(TOOL, k)) return near(NEARBY.nodes.filter(p => p.res === k && !WORLD.cleared(p.o)), 12, p => [p.x, p.y]);
  const [x, y, w, h] = ANIMALS.find(v => LAY[v.kind] && LAY[v.kind].k === k).pen; return Array.from({ length: 6 }, (_, i) => [x + .6 + ART.hash(seed, i, 742) * (w - 1.2), y + .6 + ART.hash(seed, i, 743) * (h - 1.2)]);
}
const choreText = id => { const k = choreAt(seedOf(id), Math.floor(NET.serverNow() / AWAY.every)); return k === 'rest' ? (friends.get(id) || {}).house ? L('家裡睡覺，天亮再採集') : L('休息，天亮再採集') : CHORES[k][2]; };
function bedSpot(f, seed) { // 晚上睡在自己家的床上；沒有床就待在房間裡
  const items = f.inner ? f.inner.items : [], q = items.find(o => ROOM.def(o).bed), room = ROOM.dims(f.style.size), at = (x, y, sit) => ({ x, y, tx: x, ty: y, phase: 0, dir: 'down', sit });
  if (q) return at(q.x + .5, q.y + .5, true);
  const free = []; for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) if (!ROOM.solid(room, items, x, y)) free.push([x, y]);
  const [x, y] = free[seed % (free.length || 1)] || [room.door - .5, room.h - 1]; return at(x + .5, y + .5, false);
}
function wander(id, f, dt) { // 離線的家人四處走動、採集。接了委託就只採委託的東西，每 5 分鐘換一區，晚上也不休息
  const r = f.roam, now = NET.serverNow(), n = Math.floor(now / (r.job ? 5 * MIN : AWAY.every)), seed = seedOf(id);
  if (r.n !== n) { r.n = n; r.k = r.job ? r.res : choreAt(seed, n); r.m = -1; r.home = f.house ? [f.house.x + HOUSE.dims(f.style).w / 2, f.house.y + HOUSE.dims(f.style).rows + .5] : [PLAZA.x + seed % 9 - 4, PLAZA.y + 1];
    r.list = r.job ? [...choreSpots(r.k, seed, n), ...(has(TOOL, r.k) ? [] : [r.home])] : r.k !== 'rest' ? choreSpots(r.k, seed, n) : [r.home]; } // 雞舍和牧場只有一處，所以委託時偶爾會走回家門口
  if (r.k === 'rest' && f.house) { if (!f.abed || f.inn !== id || r.inner !== f.inner) { r.inner = f.inner; f.room = bedSpot(f, seed); f.inn = id; f.abed = true; f.fish = null; f.work = null; f.phase = 0; r.path = []; r.go = false; [f.x, f.y] = r.list[0]; } return; }
  if (f.abed) { f.abed = false; f.inn = ''; } // 天亮了，從家門口出發
  const m = Math.floor(now / (r.k === 'rest' ? AWAY.every : r.k === 'fish' ? 150e3 : 40e3));
  if (r.m !== m) {
    r.m = m; f.fish = null; f.work = null; const p = r.list[Math.floor(ART.hash(seed, m % 9973, 744) * r.list.length)]; r.idle = p === r.home;
    if (r.path) r.path = pathTo(f, ...p); else { const way = pathTo(PLAZA, ...p), at = way[way.length - 1] || PLAZA; f.x = at.x; f.y = at.y; r.path = []; } r.go = true; // 第一次看到就已經在那裡了
  }
  if (r.path.length) { const p = r.path[0], a = p.x - f.x, b = p.y - f.y; if (Math.abs(a) + Math.abs(b) > .01) f.dir = Math.abs(a) > Math.abs(b) ? (a < 0 ? 'left' : 'right') : (b < 0 ? 'up' : 'down'); f.phase += dt * .007; if (step(f, p.x, p.y, dt * .003)) r.path.shift(); return; }
  f.phase = 0; if (!r.go) return; r.go = false; f.dir = has(TOOL, r.k) ? 'up' : 'down'; if (r.idle) return;
  if (r.k !== 'fish') { f.work = has(TOOL, r.k) ? TOOL[r.k] : CHORES[r.k][1]; return; }
  const w = waterBy(f); if (w) { const a = w.x - f.x, b = w.y - f.y; f.fish = { x: w.x, y: w.y }; f.dir = Math.abs(a) > Math.abs(b) ? (a < 0 ? 'left' : 'right') : (b < 0 ? 'up' : 'down'); }
}
/* ---------- 月靈的工作：玩家不在線上才做，一次一件，每小時換下一種能量（moon.js）。回來的時候一次補算 ---------- */
const moonSpots = Object.keys(LIFE.ZONES);
function moonWork(now, hits, sum) { // S.tower.seen 是上次還在線上的時間。沒工作就回傳 false
  const T = S.tower, from = T.seen; T.seen = now; if (T.c < 0 || !S.name || !from || now - from < MOON.GAP || !MOON.rest(T)) return false;
  const got = {}, give = (k, n) => { got[k] = (got[k] || 0) + n; }, whole = (k, n) => { const v = (T.part[k] || 0) + n, w = Math.floor(v + 1e-6); T.part[k] = Math.max(0, v - w); return w; }; let sped = false;
  const all = () => [...beds().map(f => [f, f.plots.filter(Boolean)]), ...S.trees.map(p => [p, [p]])].filter(q => q[1].length), to = (t, quick, k) => { boltTo(t, sum); natureTo(t, quick, hits, k); };
  MOON.run(T, (now - from) / HOUR, (k, h, at, fresh) => {
    const d = MOON.JOBS[k], t0 = from + at * HOUR, t1 = Math.min(now, t0 + h * HOUR); for (const o in d.res || {}) { const n = whole(o, d.res[o] * h); if (n) give(o, n); }
    if (d.fish) { if (fresh || !moonSpots.includes(T.zone)) T.zone = one(moonSpots.filter(z => z !== T.zone)); for (let n = whole('fish', d.fish * h), i = 0; i < n; i++) { let f = 'ancient'; while (f === 'ancient') f = LIFE.catchFish(T.zone, CLOCK.hour(t0 + (t1 - t0) * (i + .5) / n), false, 1, Math.random() < .5 ? 'river' : 'lake'); give(f, 1); } } // 一般的釣竿，不會釣到古腔棘魚，也沒有特別的魚
    to(t0, 1); if (!d.grow) return to(t1, 1, k); for (let t = t0; t < t1 - 1;) { const t2 = Math.min(t1, t + 10 * MIN), more = all().flatMap(([f, list]) => list.filter(p => p.at <= t && grown(p, f.wet, t) < need(p)).map(p => [p, (grown(p, f.wet, t2) - grown(p, f.wet, t)) * d.grow])); to(t2, 1 + d.grow, k); more.forEach(([p, n]) => { p.done += n; sped = true; }); t = t2; }
  });
  Object.entries(got).forEach(([k, n]) => { put(k, n); if (has(FISH, k)) S.found[k] = (S.found[k] || 0) + n; });
  if (!haul) haul = { ms: 0, got: {} }; const m = haul.moon || (haul.moon = { got: {} }); Object.entries(got).forEach(([k, n]) => { m.got[k] = (m.got[k] || 0) + n; }); m.sped = m.sped || sped; return true;
}
let haul = null; // 離線時採集到、還沒給玩家看的東西
function tickAway() { // 上線時補算離線採集；玩的時候每分鐘記下時間
  if (!S.name || held || NET.gone || (USER && NET.state !== 'on')) return;
  const now = Date.now(), from = S.here; S.here = now; if (!from || from > now || now - from < AWAY.every) return;
  const start = Math.max(from, now - AWAY.max), seed = seedOf(USER), got = {};
  for (let n = Math.ceil(start / AWAY.every); (n + 1) * AWAY.every <= now; n++) {
    let k = choreAt(seed, n); if (k === 'rest') continue; if (k === 'fish') k = LIFE.catchFish(ART.hash(seed, n % 9973, 745) < .6 ? 'open' : 'fresh', CLOCK.hour(n * AWAY.every), false, 1, ART.hash(seed, n % 9973, 747) < .5 ? 'river' : 'lake'); got[k] = (got[k] || 0) + AWAY.n;
  }
  const list = Object.entries(got); if (!list.length) return; list.forEach(([k, n]) => { put(k, n); if (has(FARMED, k) || has(FISH, k)) S.found[k] = (S.found[k] || 0) + n; }); save();
  if (!haul) haul = { ms: 0, got: {} }; haul.ms += now - from; list.forEach(([k, n]) => { haul.got[k] = (haul.got[k] || 0) + n; });
}
function showHaul() {
  if (!haul || !S.name || sheet.open || yard || mooning || me.fish || me.work || !chatBar.hidden || lackBox.open) return; const { ms, got, moon: m } = haul, list = Object.entries(got).sort((a, b) => b[1] - a[1]), cost = k => has(FISH, k) ? FISH[k].price : 0, most = m ? Object.entries(m.got).sort((a, b) => cost(a[0]) - cost(b[0])) : []; haul = null;
  const extra2 = !m ? [] : [...(list.length ? [el('h2', { textContent: petName() })] : []), ...(most.length ? [el('p', { textContent: L`${petName()}帶回 ${most.reduce((a, q) => a + q[1], 0)} 個東西，都放進背包了。` })] : []), ...(m.sped ? [el('p', { textContent: L`${petName()}讓你的作物長得比較快。` })] : []), ...(most.length ? [el('div', { className: 'moongot' }, ...most.map(([k, n]) => el('div', {}, el('img', { src: icons[k], alt: '' }), el('b', { textContent: `× ${n}` }), el('small', { textContent: nameOf(k) }))))] : [])];
  if (m && !list.length && extra2.length === 0) return; if (!list.length) { open(L('你不在的時候'), ...extra2, button(L('知道了'), close, { className: 'wide' })); return SFX.play('done'); }
  open(L('你不在的時候'), el('p', { textContent: L`你離開了 ${duration(ms)}，角色白天在島上慢慢採集，一共拿到 ${list.reduce((a, q) => a + q[1], 0)} 個東西，都放進背包了。${ms > AWAY.max ? L('最多算 24 小時。') : ''}` }), ...list.map(([k, n]) => row(k, `${nameOf(k)} +${n}`, L`現在有 ${stock(k)} 個`)), ...extra2, button(L('知道了'), close, { className: 'wide' })); SFX.play('done');
}
setInterval(showHaul, 1000); let hereSaved = 0;
setInterval(() => { tickAway(); if (Date.now() - hereSaved > 3 * MIN && S.name) { hereSaved = Date.now(); save(); } }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden || leaving) return; tickAway(); save(); if (USER && NET.state === 'on') NET.flush(); });
function station(id) { // 不在線上的家人：四處採集；接了委託就採委託的東西
  const f = friends.get(id); if (!f || f.on) return; f.inn = ''; f.abed = false; const j = jobOf(id), job = j ? String(j.id) : ''; if (f.roam && f.roam.job === job) return;
  f.sit = false; f.fish = null; f.work = null; f.roam = { n: -1, job, res: j && j.res, path: f.roam ? [] : undefined }; // 本來就在島上走，就從原地走過去
}
let accountName = '', greeted = false; // 剛連上時一次出現很多人，不用一個一個通知
const stuck = text => { open(L('連線中'), el('p', { textContent: text }), button(L('再試一次'), reload, { className: 'wide' }), button(L('登出'), signOut, { className: 'wide owned' })); sheet.dataset.stay = '1'; }; // 沒有進度可以玩，先停在這裡
const reload = () => { leaving = true; location.reload(); };
/* 兩份進度誰比較舊：採收、釣魚這些次數只會增加，所以次數少的、少了房子或田地的就是舊的 */
const tally = d => Object.values((d && d.stat) || {}).reduce((a, n) => a + (Number.isFinite(n) ? n : 0), 0), plotsOf = d => Array.isArray(d && d.fields) ? d.fields.filter(Boolean).length : 0;
const behind = (a, b) => (!a.house && !!b.house) || plotsOf(a) < plotsOf(b) || tally(a) < tally(b);
const parsed = raw => { try { const d = JSON.parse(raw); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
const oldSave = () => { try { return parsed(localStorage.getItem(KEY + '-backup')); } catch (e) { return null; } };
function keepOld(raw) { const d = parsed(raw), had = oldSave(); if (d && !(had && behind(d, had))) localStorage.setItem(KEY + '-backup', raw); } // 換掉的那一份留著。已經留了更完整的，就不要蓋掉
const sumUp = d => L`${d.house ? L('有房子') : L('沒有房子')}，${plotsOf(d)} 塊田，${int(d.coins, 0, 1e15, 0)} 島幣`;
const pickSave = (cloud, mine) => new Promise(ok => { // 兩份進度對不上：讓玩家自己選，不要替他決定
  const pick = v => { open(L('連線中'), el('p', { textContent: L('正在回到望月島，請稍等一下…') })); ok(v); };
  open(L('要用哪一份進度？'), el('p', { textContent: L('這台裝置和雲端的進度不一樣。請選你要繼續玩的那一份，另一份會留在這台裝置當備份。') }), plain(L('這台裝置的進度'), sumUp(mine), button(L('用這份'), () => pick('mine'))), plain(L('雲端的進度'), sumUp(cloud), button(L('用這份'), () => pick('cloud')))); sheet.dataset.stay = '1';
});
function openOld() { // 設定裡的「找回舊進度」
  const d = oldSave(); if (!d) return;
  open(L('找回舊進度'), el('p', { textContent: L('這台裝置留著一份比較完整的舊進度。換回去以後，現在的進度會改成備份。') }), plain(L('現在的進度'), sumUp(S), button(L('繼續用'), close, { className: 'owned' })), plain(L('舊進度'), sumUp(d), button(L('換回這份'), () => {
    try { const now = JSON.stringify(S), raw = localStorage.getItem(KEY + '-backup'); localStorage.setItem(KEY, raw); localStorage.setItem(KEY + '-backup', now); } catch (e) { return toast(L('這個瀏覽器存不了資料，沒有換成功。')); } reload(); })));
}
const handlers = {
  data: () => JSON.stringify(S), account(name) { accountName = name; }, state: () => updateOnline(),
  async cloud(c, same) { // 進島前：這台裝置的進度和雲端的進度，用哪一份
    const took = !!c && peek('sessionStorage', TOOK) === `${USER}@${c.t}`; if (!c || typeof c.d !== 'string' || !held && took) { held = false; return true; }
    const far = parsed(c.d); if (!held && far && (same ? behind(S, far) : behind(far, S))) { if (await pickSave(far, S) === 'mine') { try { keepOld(c.d); } catch (e) { /* 放不下就算了 */ } return true; } } else if (!held && same) return true;
    try { const mine = localStorage.getItem(KEY); if (mine === c.d && !held) return true; const d = JSON.parse(c.d); if (!d || typeof d !== 'object') throw new Error('bad'); if (mine) keepOld(mine); localStorage.setItem(KEY, c.d); sessionStorage.setItem(TOOK, `${USER}@${c.t}`); if (sessionStorage.getItem(TOOK) !== `${USER}@${c.t}`) throw new Error('store'); } catch (e) { held = true; stuck(L('雲端的進度讀不出來，或這個瀏覽器存不了資料。雲端的進度沒有被更動。')); return false; }
    reload(); return false;
  },
  signedOut() { forget(); if (held) return reload(); openLogin(L('請再登入一次。')); }, noMember() { openJoin(); if (!held) delete sheet.dataset.stay; },
  kicked() { me.path = []; keys.clear(); freeStick(); open(L('換到別的地方玩了'), el('p', { textContent: L('這個帳號剛剛在另一台裝置或另一個分頁登入，所以這裡先停下來。進度都有存好。') }), button(L('改回這裡玩'), reload, { className: 'wide' })); sheet.dataset.stay = '1'; },
  stale: reload, fail(text) { updateOnline(); if (held) return stuck(text); if (waiting()) { if (S.name) close(); else openLook(); } toast(L`${text}進度先存在這台裝置。`); },
  greet() { delete sheet.dataset.stay; if (waiting()) { if (S.name) close(); else openLook(); } told = ''; sent = ''; tickAway(); announce(true); updateOnline(); if (!greeted) setTimeout(() => { greeted = true; }, 2500); },
  person(id, q) { if (!q || typeof q.d !== 'string' || q.d.length > 60000) return; try { meet(id, JSON.parse(q.d), NET.toLocal(q.t)); } catch (e) { /* 壞掉的資料不理它 */ } },
  pos: place, everyone() { allHere = topsNew = true; refreshLots(); },
  online(list) {
    const now = new Set(list); friends.forEach((f, id) => { if (f.on === now.has(id)) return; f.on = now.has(id); f.work = f.fish = f.roam = null; if (f.on) { place(id, places.get(id)); f.x = f.tx; f.y = f.ty; if (greeted) toast(L`${f.name}來了！`); } else { station(id); f.seen = Date.now(); if (greeted) toast(L`${f.name}離線了。`); } });
    online.clear(); now.forEach(id => online.add(id)); updateOnline();
  },
  shop: gotShop, stalls: gotStalls,
  jobs(all) { jobs = all && typeof all === 'object' ? all : {}; friends.forEach((_, id) => station(id)); checkJobs(); },
  chat(m, mine, old) {
    const text = plainText(m.text || '', 40), name = plainText(m.name || '', 10) || L('島民'); if (!text) return; addChat(mine ? S.name : name, text); if (mine || old) return;
    const f = friends.get(m.u); if (f) f.say = { text, until: performance.now() + 6000 }; if (!netOpen() && chatBar.hidden) toast(L`${name}：${text}`);
  },
  stopped: j => news(L`你回來了，${plainText(j.byName || '', 10) || L('家人')}請你做的採集就停下來了。`),
  mail,
};
const newsList = []; let newsTimer = 0;
function news(text) { newsList.push(text); if (!newsTimer) { const next = () => { const q = newsList.shift(); newsTimer = 0; if (q) { toast(q); newsTimer = setTimeout(next, 3400); } }; newsTimer = setTimeout(next, 600); } } // 一則一則顯示，才看得完
const waitGifts = new Map(); setInterval(() => { if (NET.state === 'on' && waitGifts.size && S.special.length < MAX_SPECIAL) { const [id, m] = [...waitGifts][0]; mail(id, m); waitGifts.delete(id); } }, 3000);
function mail(id, m) { // 別人寄來的東西。got 記下收過的，斷線重來也不會重複拿
  const name = plainText(m.name || '', 10) || L('家人'), at = num(NET.toLocal(m.t), 0, 1e15, 0), key = `${id}@${m.t}`, done = () => NET.take(id).catch(() => {});
  if (typeof m.t !== 'number') return; if (S.got.includes(key)) return done();
  const gift = m.k === 'water' && m.n >= 1e6 ? readLot({ id, d: m.d, p: 1 }) : null;
  if (gift && gift.c === 'sp' && S.special.length >= MAX_SPECIAL) { if (!waitGifts.has(id)) news(L`${name}送你${lotText(gift)}，可是特殊作物放滿了。先賣掉或擺出來，就會收到。`); waitGifts.set(id, m); return; } // 放不下就先留在信箱
  S.got.push(key); if (S.got.length > 80) S.got.shift();
  if (m.k === 'wave') { if (Date.now() - at < 30e3) { const f = friends.get(m.from); if (f) f.heart = performance.now() + 1800; toast(L`${name}跟你揮揮手！`); } }
  if (m.k === 'water' && m.n >= 1e6) { if (gift) { if (!gift.b) gift.b = plainText(m.name || '', 10); lotGive(gift); SFX.play('done'); news(L`${name}送你${lotText(gift)}！放在背包裡。`); } }
  else if (m.k === 'water' && m.n >= 1000) { // 偷摘
    const q = S.fields[int(m.f, 0, MAX_FIELDS, -1)], i = int(m.i, 0, 39, -1), p = q && q.plots[i];
    if (p && p.k === m.c && grown(p, q.wet) >= need(p) - MIN) { tickNature(); q.plots[i] = regrow(p, Math.min(at, Date.now())); SFX.play('harvest'); news(L`${name}偷摘了你的一株${plantName(p)}！`); }
  } else if (m.k === 'water') { const q = S.fields[int(m.n, 0, MAX_FIELDS, -1)]; if (q && !(q.wet >= at) && Date.now() - at < 30 * 24 * HOUR) { waterAt(q, Math.min(at, Date.now())); news(L`${name}幫你的田澆水了！`); } }
  if (m.k === 'pay') { const n = int(m.got, 1, int(m.n, 1, 1000, 1), int(m.n, 1, 1000, 0)); setCoins(S.coins + n); SFX.play('coin'); news(L`你不在的時候，幫${name}採集${has(HIRE, m.res) ? nameOf(m.res) : L('材料')}，賺到 ${n}$！`); }
  if (m.k === 'refund') { const n = int(m.n, 1, 1000, 0); setCoins(S.coins + n); news(L`${name}上線了，委託停止，${n}$ 退還給你。`); }
  if (m.k === 'goods' && has(HIRE, m.res)) { const n = int(m.n, 1, 60, 0) * int(m.x, 1, 18, 1); if (n) { put(m.res, n); if (has(FARMED, m.res)) S.found[m.res] = (S.found[m.res] || 0) + n; SFX.play('done'); const back = int(m.back, 1, 1000, 0); if (back) setCoins(S.coins + back); news(back ? L`${name}提早上線，做了 ${int(m.h, 1, 3, 1)} 小時。${nameOf(m.res)} +${n}，退還 ${back}$。` : L`${name}幫你採好了，${nameOf(m.res)} +${n}！`); } }
  save(); done();
}

/* ---------- 攤位：每人一攤，賣自己的東西 ----------
   貨物 lot：{ id, d, p 整份的價錢, t, by 誰買走, name }，d 是 { c 從哪裡拿的, k 種類, n 幾個, g 特殊作物的重量 }。
   登入的人放在資料庫的 stalls，沒登入就放在 S.stall。上架時東西先從背包拿走，賣掉或收回時才結算，所以離線也能賣 */
const SLOTS = Array.from({ length: 20 }, (_, i) => 's' + i); // 只有家人能買，村民不會買
const BOXES = { bag: L('作物、食物和漁獲'), sp: L('特殊作物'), goods: L('做好的物品'), mats: L('材料'), seeds: L('種子'), mut: L('突變種子') };
let stalls = {}, stallsBad = false, stallBusy = false; const settled = new Set(); // stallsBad：資料庫還沒有攤位的規則
const okLot = { bag: inBag, mats: CRAFT.isMat, goods: k => (CRAFT.has('place', k) || has(BREW, k)) && !GOODS[k].max, seeds: k => has(ITEMS, k), mut: k => !!MUT.parse(k), sp: k => !!MUT.parse(k) };
const packed = q => q.w && q.w.length <= 25 ? { w: q.w } : {}; // 資料庫一筆最多 300 個字，太多條就不帶重量
function readLot(q) { // 別人寫的資料，檢查過才用
  if (!q || typeof q !== 'object' || typeof q.id !== 'string' || typeof q.d !== 'string' || !int(q.p, 1, 1e6)) return null;
  try { const d = JSON.parse(q.d); if (!d || !has(okLot, d.c) || typeof d.k !== 'string' || !okLot[d.c](d.k) || !int(d.n, 1, 99) || (d.c === 'sp' && (d.n !== 1 || !num(d.g, .1, 5, 0)))) return null; return { ...q, name: plainText(q.name || '', 10), c: d.c, k: d.c === 'sp' || d.c === 'mut' ? MUT.fix(d.k) : d.k, n: d.n, g: d.g, b: grower(d.b).b, ...(fancy(d.k) && Array.isArray(d.w) && d.w.length === d.n && d.w.every(w => num(w, .001, 1e4, 0)) ? { w: d.w } : {}) }; } catch (e) { return null; }
}
const shelf = id => { const o = {}, all = id ? stalls[id] : USER ? stalls[NET.id] : S.stall; SLOTS.forEach(s => { const q = readLot(all && all[s]); if (q) o[s] = q; }); return o; };
const forSale = id => Object.entries(shelf(id)).filter(([, q]) => !q.by);
const lotName = ({ c: from, k }) => from === 'sp' ? MUT.name(k) : from === 'mut' ? MUT.name(k) + (has(TREES, MUT.parse(k).k) ? L('樹苗') : L('種子')) : from === 'seeds' ? ITEMS[k].name + (has(TREES, k) ? L('樹苗') : L('種子')) : nameOf(k);
const lotText = q => q.c === 'sp' ? L`${lotName(q)}（${MUT.kilos(q.k, q.g)}）` : `${lotName(q)} × ${q.n}${q.w && q.w.length ? L`（${heftText(q.w, 3)}）` : ''}`;
const lotIcon = ({ c: from, k }) => from === 'sp' || from === 'mut' ? 'm:' + k : from === 'seeds' ? 'seed_' + k : k;
const lotPic = ({ c: from, k }) => from === 'sp' || from === 'mut' ? MUT.pic(k) : from === 'seeds' ? LIFE.PICS['seed_' + k] : has(ITEMS, k) ? ART.produce(k) : LIFE.PICS[k] || PICS[k];
function worth({ c: from, k, g }) { // 一個大約值多少，當作訂價的參考
  if (from === 'sp') return MUT.value(k, g); if (from === 'mut') return MUT.value(k, 1); if (from === 'seeds') return ITEMS[k].cost * .5;
  if (k === 'anyfish') return 5; if (anyOf(k)) return FISH[k.slice(4)].price; if (has(ITEMS, k)) return ITEMS[k].price; if (has(TRADE, k)) return TRADE[k][1]; if (k === 'icecrystal') return 15; if (k === 'sapphire') return 200;
  const d = LIFE.ALL[k] || GOODS[k]; return d.price || (typeof d.cost === 'number' ? d.cost * .5 : Object.entries(d.cost || {}).reduce((a, [q, n]) => a + n * worth({ k: q }), d.coins || 0));
}
const guide = q => Math.max(1, Math.min(1e6, Math.round(worth(q) * q.n))); // 訂價時先填的參考價
function lotTake(q) { const { c: from, k, n, g, b } = q; // 從背包拿出來，拿不出來就回傳 false
  if (from === 'sp') { const i = S.special.findIndex(q => q.m === k && q.g === g && q.b === b && !q.l); if (i < 0) return false; S.special.splice(i, 1); return true; }
  if (!(S[from][k] >= n)) return false; if (fancy(k)) { weighAll(); q.w = heftOf(k).splice(-n); } if (!(S[from][k] -= n)) delete S[from][k]; return true;
}
function lotGive({ c: from, k, n, g, b, w }, to = S) { if (w && to === S) weighAll(); if (from === 'sp') to.special.push(odd({ m: k, g, b })); else if (w) { addHeft(to, k, w); to[from][k] = (to[from][k] || 0) + n; } else to[from][k] = (to[from][k] || 0) + n; }
const hasStall = () => S.things.some(q => q.k === 'stall');
function stallNote() { return !USER ? '' : stallsBad ? L('資料庫還沒有更新攤位的規則，要先更新才能上架。') : NET.state !== 'on' ? L('連線中，等一下再試。') : ''; }
function settleLot(slot, q) { // 被買走或收回的貨：拿錢或拿回東西。S.got 記下結算過的，斷線重來也不會拿兩次
  const key = 's:' + q.id;
  if (!S.got.includes(key)) {
    S.got.push(key); if (S.got.length > 80) S.got.shift();
    if (q.by === 'me' || q.by === NET.id) lotGive(q); else { setCoins(S.coins + q.p); bump('stall'); SFX.play('coin'); news(L`${q.name || L('家人')}買了你攤位的${lotText(q)}，賺到 ${q.p}$！`); }
    save();
  }
  if (USER) { if (!settled.has(q.id)) { settled.add(q.id); NET.clear(slot).catch(() => settled.delete(q.id)); } } else { delete S.stall[slot]; save(); }
}
const pending = new Set(); // 自己正在送出的結算：伺服器還沒答應前，不能先拿東西
async function claimOwn(slot, q, by, name) { // 攤主自己結算：把貨收回
  if (!USER) { settleLot(slot, { ...q, by: 'me', name }); return true; }
  pending.add(q.id); try { await NET.claim(NET.id, slot, q, by, name); } catch (e) { return false; } finally { pending.delete(q.id); }
  settleLot(slot, { ...q, by, name }); return true;
}
function gotStalls(all) { // 資料庫的攤位有變化
  stallsBad = !all; stalls = all && typeof all === 'object' ? all : {}; if (held) return;
  Object.entries(shelf()).forEach(([slot, q]) => { if (q.by && !pending.has(q.id)) settleLot(slot, q); });
  redoStall();
}
let stallView = null; const redoStall = () => { if (sheet.open && stallView && $('sheetTitle').textContent === stallView[0]) stallView[1](); };
function openMyStall() {
  const thing = S.things.findIndex(q => q.k === 'stall'), all = shelf(), note = stallNote(), top = sheet.open && $('sheetTitle').textContent === L('我的攤位') ? sheet.scrollTop : 0; stallView = [L('我的攤位'), openMyStall];
  const used = SLOTS.filter(slot => all[slot]), empty = SLOTS.find(slot => !all[slot]), rows = used.map(slot => {
    const q = all[slot];
    if (q.by) return row(lotIcon(q), lotText(q), L('結算中…'));
    const b = button(L('收回'), async () => { b.disabled = true; const ok = await claimOwn(slot, q, NET.id || 'me', S.name); toast(ok ? L`${lotText(q)}收回背包了。` : L('沒有收回，可能剛好有人買走了。')); openMyStall(); }, { className: 'owned', disabled: !!note }); b.setAttribute('aria-label', L`收回${lotName(q)}`);
    return row(lotIcon(q), lotText(q), L`賣 ${q.p}$`, b);
  });
  const full = Object.keys(all).length > 0;
  open(L('我的攤位'), ...(note ? [el('p', { className: 'warn', textContent: note })] : []), el('p', { textContent: USER ? L('家人點你的攤位就能買。你不在線上的時候，也會繼續賣。賣掉的錢會自動收進來。') : L('攤位的東西只有家人能買。要先登入，家人才看得到你的攤位。') }), el('h2', { textContent: L`正在賣 ${used.length} / ${SLOTS.length}` }), ...(empty ? [button(L('上架新的東西'), () => openStock(empty), { className: 'wide', disabled: !!note })] : []), ...rows,
    el('h2', { textContent: L('這個攤位') }), button(L('搬到別的地方'), () => startBuild('item', thing), { className: 'wide owned' }),
    button(full ? L('先把東西都收回，才能收攤') : L('收攤'), () => { S.things.splice(thing, 1); S.goods.stall = 1; refreshLots(); save(); close(); toast(L('攤位收進背包了。')); }, { className: 'wide owned', disabled: full || !!note })); sheet.scrollTop = top;
}
function openStock(slot) { // 選要賣的東西
  stallView = null; const parts = lotRows(L('賣'), q => openPrice(slot, q), () => openStock(slot), k => has(LIFE.CATCH, k) && oddFish({ k }));
  open(L('要賣什麼？'), ...(anySpecial() ? [ONLY_SEA()] : []), ...(parts.length ? parts : [el('p', { textContent: L('背包裡沒有可以賣的東西。') })]), button(L('回到攤位'), openMyStall, { className: 'wide owned' }));
}
function lotRows(verb, act, again, skip = () => false) { // 背包裡可以拿給別人的東西。上鎖的也看得到，解鎖後才能選
  const parts = []; Object.entries(BOXES).forEach(([from, label]) => {
    const list = from === 'sp' ? S.special.map(q => ({ c: 'sp', k: q.m, g: q.g, b: q.b, n: 1, of: q })) : Object.keys(S[from]).filter(k => S[from][k] > 0 && okLot[from](k) && !(from === 'bag' && skip(k))).map(k => ({ c: from, k, n: Math.min(99, S[from][k]) }));
    if (list.length) parts.push(el('h2', { textContent: label }), ...list.map(({ of, ...q }) => { const on = of ? !!of.l : !!S.lock[`${from}:${q.k}`], b = on ? null : button(L`${verb}這個`, () => act(q)); if (b) b.setAttribute('aria-label', `${verb}${EN ? ' ' : ''}${lotName(q)}`); const r = row(lotIcon(q), of ? lotName(q) : `${lotName(q)} × ${S[from][q.k]}`, on ? L('上鎖了') : of ? MUT.kilos(q.k, q.g) : heftText(heftOf(q.k)), b); return of ? lockOdd(of, r, again) : from === 'goods' ? r : lockRow(`${from}:${q.k}`, r, lotName(q), again); }));
  });
  return parts;
}
/* ---------- 送東西給家人：在線上馬上收到，離線的人下次登入會收到 ---------- */
function openFriend(id) { // 點在線上的家人
  const f = friends.get(id); if (!f) return; if (!f.on) return openHire(id);
  open(f.name, el('div', { className: 'grid two' }, button(L('送東西'), () => openGive(id)), button(L('揮揮手'), () => { close(); f.heart = performance.now() + 1800; NET.send('wave', { to: id, name: S.name }); bump('help'); save(); toast(L`你跟${f.name}揮揮手。`); }), button(L('打字聊天'), () => { close(); chatOpen(true); }, { className: 'owned' })));
}
function openGive(id) {
  const f = friends.get(id); if (!f) return; stallView = null; const p = textContent => el('p', { textContent });
  if (NET.state !== 'on') return toast(L('連線中，等一下再試。'));
  if (!f.gift) return open(L`送東西給${f.name}`, p(L`${f.name}的遊戲還是舊版本，收不到東西。等${f.name}重新整理，或下次登入以後，就能送了。`));
  const parts = lotRows(L('送'), q => openGiveOne(id, q), () => openGive(id));
  open(L`送東西給${f.name}`, p(f.on ? L`送出後，${f.name}會馬上收到。` : L`${f.name}離線中，下次登入就會收到。`), ...(parts.length ? parts : [p(L('背包裡沒有可以送的東西。'))]));
}
function openGiveOne(id, item) { // 決定送幾個
  const f = friends.get(id); if (!f) return; const count = el('input', { id: 'giveN', type: 'number', inputMode: 'numeric', step: 1, min: 1, max: item.n, value: 1 }), msg = el('p', { className: 'warn' }), one1 = item.c === 'sp'; msg.setAttribute('role', 'alert');
  if (/_alt$/.test(item.k) && !f.alt) return toast(L`${f.name}還沒有更新遊戲，更新後才收得到${nameOf(item.k)}。`); const go2 = button(L('送出'), null, { type: 'submit', className: 'wide' }), all = button(L('全部'), () => { count.value = item.n; }, { className: 'owned' }); let sending = false;
  open(L`送東西給${f.name}`, row(lotIcon(item), lotName(item), one1 ? MUT.kilos(item.k, item.g) : L`你有 ${item.n === 99 ? L('99 個以上') : item.n + L(' 個')}`), el('form', { noValidate: true, onsubmit: async e => {
    e.preventDefault(); if (sending) return; const n = one1 ? 1 : int(+count.value, 1, item.n); if (!n) { msg.textContent = L`數量要是 1 到 ${item.n}。`; return; }
    if (NET.state !== 'on') { msg.textContent = L('連線中，等一下再試。'); return; } const q = { ...item, n }; if (!lotTake(q)) return openGive(id);
    sending = true; go2.disabled = true; go2.textContent = L('送出中…');
    try { await NET.give(id, JSON.stringify({ c: q.c, k: q.k, n, ...(one1 ? { g: q.g, b: q.b || S.name } : packed(q)) }), S.name); } catch (e2) { lotGive(q); save(); sending = false; go2.disabled = false; go2.textContent = L('送出'); msg.textContent = L('沒有送出，東西還在背包裡。請再試一次。'); return; }
    save(); SFX.play('done'); toast(f.on ? L`送給${f.name}${lotText(q)}了！` : L`送出${lotText(q)}了！${f.name}下次登入會收到。`); if (sheet.open && go2.isConnected) openGive(id);
  } }, ...(one1 ? [] : [el('label', { className: 'field', htmlFor: 'giveN', textContent: L`要送幾個（最多 ${item.n} 個）` }), el('div', { className: 'say' }, count, all)]), msg, go2), button(L('選別的東西'), () => openGive(id), { className: 'wide owned' }));
}
function openPrice(slot, item) { // 決定幾個、賣多少
  const field = (id, text, props) => { const q = el('input', { id, type: 'number', inputMode: 'numeric', step: 1, required: true, ...props }); return [q, el('label', { className: 'field', htmlFor: id, textContent: text })]; };
  const [count, a] = field('lotN', L`數量（最多 ${item.n} 個）`, { min: 1, max: item.n, value: 1 }), [price, b] = field('lotP', L('整份賣多少島幣'), { min: 1, max: 1e6 }), tip = el('p'), msg = el('p', { className: 'warn' }); msg.setAttribute('role', 'alert');
  const lot = () => ({ ...item, n: int(+count.value, 1, item.n, 1) }), hint = reset => { const most = guide(lot()); if (reset) price.value = most; tip.textContent = L`參考價是 ${most}$，可以自己改。`; };
  count.oninput = () => hint(true); hint(true); const go2 = button(L('上架'), null, { type: 'submit', className: 'wide' }); let sending = false;
  open(L('訂價'), row(lotIcon(item), lotName(item), item.c === 'sp' ? MUT.kilos(item.k, item.g) : L`你有 ${item.n === 99 ? L('99 個以上') : item.n + L(' 個')}`), el('form', { noValidate: true, onsubmit: async e => {
    e.preventDefault(); if (sending) return; const n = int(+count.value, 1, item.n), p = int(+price.value, 1, 1e6), note = stallNote();
    if (!n) { msg.textContent = L`數量要是 1 到 ${item.n}。`; return; } if (!p) { msg.textContent = L('價錢要是 1 到 1000000 的整數。'); return; } if (note) { msg.textContent = note; return; }
    const q = { ...item, n }; if (shelf()[slot]) return openMyStall(); if (!lotTake(q)) return openStock(slot); const d = JSON.stringify({ c: q.c, k: q.k, n, ...(q.c === 'sp' ? { g: q.g, b: q.b || S.name } : packed(q)) });
    sending = true; go2.disabled = true; go2.textContent = L('上架中…');
    try { if (USER) await NET.shelve(slot, d, p); else S.stall[slot] = { id: Math.random().toString(36).slice(2), d, p, t: Date.now() }; } catch (e2) { lotGive(q); save(); sending = false; go2.disabled = false; go2.textContent = L('上架'); msg.textContent = SLOTS.indexOf(slot) > 5 && /permission/i.test(`${e2 && e2.code} ${e2 && e2.message}`) ? L('沒有上架成功，東西還在背包裡。資料庫的規則還沒更新，現在最多只能放 6 份。') : L('沒有上架成功，東西還在背包裡。請再試一次。'); return; }
    save(); SFX.play('place'); toast(L`${lotText(q)}上架了！`); openMyStall();
  } }, ...(item.c === 'sp' ? [] : [a, count]), b, price, tip, msg, go2), button(L('選別的東西'), () => openStock(slot), { className: 'wide owned' }));
}
function openStall(id) { // 逛家人的攤位
  const f = friends.get(id); if (!f) return; const title = L`${f.name}的攤位`, list = forSale(id), top = sheet.open && $('sheetTitle').textContent === title ? sheet.scrollTop : 0; stallView = [title, () => openStall(id)];
  let busy = false;
  const buy = async (slot, q, b) => {
    if (busy || S.coins < q.p) return; if (NET.state !== 'on') return toast(L('連線中，等一下再試。')); if (q.c === 'sp' && S.special.length >= MAX_SPECIAL) return toast(L`特殊作物最多放 ${MAX_SPECIAL} 個，先賣掉一些吧。`);
    if (q.c === 'sp' && !q.b) q.b = f.name; busy = true; b.disabled = true; b.textContent = L('購買中…'); stallView = null; setCoins(S.coins - q.p); const after = JSON.parse(JSON.stringify(S)); lotGive(q, after); let ok = true;
    try { await NET.claim(id, slot, q, NET.id, S.name, JSON.stringify(after)); } catch (e) { ok = false; }
    if (ok) { lotGive(q); SFX.play('buy'); toast(L`買到${lotText(q)}了！`); } else { setCoins(S.coins + q.p); toast(L('沒有買到，可能剛好賣掉了。島幣沒有扣。')); }
    save(); if (sheet.open && $('sheetTitle').textContent === title) openStall(id);
  };
  open(title, el('p', { textContent: L`你有 ${S.coins}$（島幣）` }), ...(list.length ? list.map(([slot, q]) => { const b = button(L`買 ${q.p}$`, () => buy(slot, q, b), { disabled: S.coins < q.p }); b.setAttribute('aria-label', L`買${lotText(q)}，${q.p} 島幣`); return row(lotIcon(q), lotText(q), S.coins < q.p ? L`還差 ${q.p - S.coins}$` : '', b); }) : [el('p', { textContent: L('現在沒有東西在賣，晚點再來看看。') })])); sheet.scrollTop = top;
}
/* ---------- 每人限量的物品：攤位和灑水器 ---------- */
const owns = k => (S.goods[k] || 0) + S.things.filter(q => q.k === k).length + (k === 'pot' ? S.carry.length : k === 'twinpot' ? S.kept.filter(q => q.t === 'twin').length : GOODS[k].tank ? [...S.kept, ...S.inner.items].filter(q => q.k === k).length + S.things.filter(q => q.on && q.on.t === k).length : 0);
function besideBed(f) { // 田旁邊可以擺灑水器的空地，盡量靠近左上角
  const spots = []; for (let y = f.y - 1; y <= f.y + f.h; y++) for (let x = f.x - 1; x <= f.x + f.w; x++) if (apart({ x, y }, f) === 1) spots.push([Math.hypot(x - f.x + 1, y - f.y), x, y]);
  return spots.sort((a, b) => a[0] - b[0]).find(([, x, y]) => !problem({ kind: 'item', i: null, k: 'sprinkler', x, y, w: 1, h: 1 }));
}
function plantSprinkler(f) { const at = besideBed(f); if (at) S.things.push({ k: 'sprinkler', x: at[1], y: at[2] }); return !!at; } // 以前裝在田上的灑水器：改擺在田旁邊
function reachText(q) { const list = wetBeds(q), a = list.filter(f => !isPot(f)).length, b = list.length - a; return list.length ? L`澆得到 ${a} 塊農田、${b} 個盆栽` : L('這裡澆不到農田或盆栽'); }
function keepLimits() { // 舊存檔可能有好幾組灑水器：留一組，多的換回材料
  const on = S.fields.filter(f => f.auto).sort((a, b) => b.plots.filter(Boolean).length - a.plots.filter(Boolean).length), out = q => q.k === 'sprinkler'; let extra = 0;
  if (on.length && !S.things.some(out)) { extra = on.length - 1 + (S.goods.sprinkler || 0); const put = plantSprinkler(on[0]); if (put) delete S.goods.sprinkler; else S.goods.sprinkler = 1; setTimeout(() => news(put ? L('灑水器改成可以擺放的物品，已經幫你擺在原本那塊田的旁邊。') : L('灑水器改成可以擺放的物品，已經放進背包。請擺在農田或盆栽旁邊。')), 1500); }
  const keep = S.things.some(out) ? 0 : 1; if (S.goods.sprinkler > keep) { extra += S.goods.sprinkler - keep; if (keep) S.goods.sprinkler = 1; else delete S.goods.sprinkler; }
  if (S.goods.stall) { if (hasStall()) delete S.goods.stall; else S.goods.stall = 1; } const at = S.things.findIndex(q => q.k === 'stall'); S.things = S.things.filter((q, i) => q.k !== 'stall' || i === at);
  if (USER) Object.keys(S.stall).forEach(s => { const q = readLot(S.stall[s]); if (q) lotGive(q); delete S.stall[s]; }); // 沒登入時上架的東西，帶進帳號後先放回背包
  if (extra) { Object.entries(GOODS.sprinkler.cost).forEach(([k, n]) => { S.mats[k] = (S.mats[k] || 0) + n * extra; }); setTimeout(() => news(L`灑水器改成每人限 1 組，多的 ${extra} 組已經換回材料。`), 1500); }
}

/* ---------- 請離線的家人幫忙採集 ---------- */
const HIRE = { wood: 45, stone: 45, sand: 45, metal: 20, egg: 12, milk: 7, wool: 10 }, SHIFTS = { 60: 300, 180: 900 }; let shift = 60; // HIRE：每 1 小時拿到幾個；SHIFTS：[幾分鐘]: 工錢；shift 現在選的時間
const wages = (res, mins) => ({ n: HIRE[res], x: mins / 60 }); // 資料庫一次最多記 60 個，所以分成 n 個乘 x 次
let settling = false;
async function checkJobs() { // 自己委託的時間到了，就去收材料
  if (NET.state !== 'on' || settling) return; settling = true;
  try { for (const id of Object.keys(jobs)) { const j = jobOf(id); if (j && j.by === NET.id && NET.ended(j)) await NET.settle(id, j); } } catch (e) { /* 下次再試 */ } settling = false;
}
setInterval(checkJobs, 10000);
const jobText = j => L`正在幫${j.by === NET.id ? L('你') : plainText(j.byName || '', 10) || L('家人')}採集${nameOf(j.res)}，還要 ${duration(Math.max(1000, j.start + NET.jobTime(j) - NET.serverNow()))}`;
function openHire(id, note) {
  const f = friends.get(id); if (!f) return; const p = textContent => el('p', { textContent }), j = jobOf(id);
  if (f.on) return openFriend(id); const gift = button(L`送東西給${f.name}`, () => openGive(id), { className: 'wide' });
  if (NET.state !== 'on') return toast(L('連線中，等一下再試。'));
  if (j && NET.ended(j)) { NET.settle(id, j).then(() => openHire(id)).catch(() => toast(L('沒有成功，等一下再試。'))); return; }
  if (j) return open(f.name, p(L`${f.name}離線中，${jobText(j)}。`), p(L('提早上線的話，委託會停止。每滿 1 小時就算 1 小時的工錢和材料，其他工錢退還。')), gift);
  let busy = false;
  const ask = async (res, b) => {
    const { n, x } = wages(res, shift), mins = shift, pay = SHIFTS[mins]; if (busy || S.coins < pay) return; busy = true; b.textContent = L('委託中…');
    try { await NET.hire(id, { res, n, x, mins, pay, name: f.name, byName: S.name }, JSON.stringify({ ...S, coins: S.coins - pay })); setCoins(Math.max(0, S.coins - pay)); save(); SFX.play('coin'); close(); toast(L`${f.name}去採集${nameOf(res)}了，${mins / 60} 小時後會收到 ${n * x} 個。`); }
    catch (e) { busy = false; openHire(id, f.on ? '' : has(RES, res) || jobOf(id) ? L('沒有委託成功，島幣沒有扣。可能有人先委託了，請再試一次。') : L('沒有委託成功，島幣沒有扣。雞蛋、牛奶和羊毛要先更新資料庫的規則才能委託。')); }
  };
  open(f.name, ...(note ? [p(note)] : []), gift, el('h2', { textContent: L('請人幫忙採集') }), p(L`${f.name}離線中，上次在 ${duration(Math.max(MIN, Date.now() - f.seen))}前。付工錢，角色就會去採集。你有 ${S.coins}$。`),
    el('div', { className: 'tabs' }, ...Object.entries(SHIFTS).map(([m, pay]) => { const b = button(L`${m / 60} 小時（${pay}$）`, () => { shift = +m; openHire(id, note); }); b.setAttribute('aria-pressed', shift === +m); return b; })),
    ...Object.keys(HIRE).map(res => { const { n, x } = wages(res, shift), pay = SHIFTS[shift], b = button(L('委託'), () => ask(res, b), { disabled: S.coins < pay }); b.setAttribute('aria-label', L`付 ${pay}$ 請${f.name}採集${nameOf(res)}`); return row(res, L`${nameOf(res)} ${n * x} 個`, '', b); }),
    p(L`${f.name}下次登入會收到工錢。提早上線的話，每滿 1 小時就算 1 小時的工錢和材料，其他工錢退還給你。`));
}
function helpWater(id, n) {
  const f = friends.get(id), q = f && f.fields[n]; if (!q) return;
  if (isWet(q.wet)) return toast(L`這是${f.name}的田，土還是濕的。`);
  if (NET.state !== 'on') return toast(L('連線中，等一下再試。'));
  startWater(Math.max(q.x + .5, Math.min(q.x + q.w - .5, me.x)), Math.max(q.y + .5, Math.min(q.y + q.h - .5, me.y)), [q.x, q.y, q.w, q.h], q, () => {
    const now = f.fields[n]; if (!now || now.x !== q.x || now.y !== q.y) return; if (isWet(now.wet)) return toast(L`這是${f.name}的田，土還是濕的。`);
    if (!NET.send('water', { to: id, f: n, name: S.name })) return toast(L('連線中，等一下再試。')); waterField(now); bump('help'); save(); SFX.play('water'); float(me.x, me.y - 1.6, L('澆水')); toast(L`你幫${f.name}的田澆水了！`);
  });
}
/* 偷摘：每天每位家人可以偷 1 株，選田、隨機挑一株成熟的。對方那邊收到信才會真的少一株；
   took 會跟著 people 傳給大家，所以對方離線時，全家看到的那一格也是空的，不會重複被偷 */
const stealDay = () => { const t = NET.serverNow(); return Math.floor((t - new Date(t).getTimezoneOffset() * MIN) / 864e5); };
const ripeSpots = q => q.plots.map((p, i) => p && ripe(p, q.wet) ? i : -1).filter(i => i >= 0);
const tookToday = id => S.took.some(q => q.o === id && q.day === stealDay());
let stealing = false;
function familyField(id, n) { // 點家人的田
  const f = friends.get(id), q = f && f.fields[n]; if (!q) return; const list = ripeSpots(q); if (!list.length) return helpWater(id, n);
  const done = tookToday(id), wet = isWet(q.wet);
  open(L`${f.name}的田`, el('p', { textContent: L`這塊田有 ${list.length} 株可以採收。每天可以偷摘每位家人 1 株，摘到哪一株看運氣。${f.name}會收到通知。` }),
    button(done ? L('今天已經偷摘過了') : L('偷摘 1 株'), () => { close(); steal(id, n); }, { className: 'wide', disabled: done }),
    button(wet ? L('土還是濕的，不用澆水') : L('幫忙澆水'), () => { close(); helpWater(id, n); }, { className: 'wide owned', disabled: wet }));
}
function familyPot(id, x, y, i = 0) { // 點家人的花盆：只能看裡面種了什麼
  const f = friends.get(id), t = f && f.things.find(o => o.pot && o.x === x && o.y === y); if (!t) return; const { wet } = t.pot, p = t.pot.plots[i]; if (!p) return toast(L`這是${f.name}的花盆，裡面還沒有種東西。`);
  const q = textContent => el('p', { textContent }), odd = oddOnes(p), land = MUT.FACTORS[landAt(x, y)], n = ITEMS[p.k].n;
  open(plantName(p), el('img', { src: odd.length ? MUT.icon(odd[0]) : icons[p.k], alt: '', className: 'big' }), q(L`這是${f.name}種的。${ripe(p, wet) ? L('已經成熟了。') : L`還要 ${duration(timeLeft(p, wet))}成熟。`}${isWet(wet) ? L`土還會濕 ${duration(wet - Date.now())}。` : L('土是乾的，長得比較慢。')}`),
    el('h2', { textContent: L('突變') }), ...(odd.length ? odd.map(m => row('m:' + m, MUT.name(m), MUT.traits(m).map(t => MUT.TRAITS[t].name).join(L('、')))) : [q(L('目前沒有突變。'))]), ...(multi(p) ? [q(L`這次會結 ${n} 顆，還可以採收 ${picksLeft(p)} 次。`)] : []),
    el('h2', { textContent: L('放的地方') }), q(L`放在${land.name}，容易變成：${land.easy}。`));
}
async function steal(id, n) {
  if (stealing) return; if (NET.state !== 'on') return toast(L('連線中，等一下再試。')); if (tookToday(id)) return toast(L('今天已經偷摘過了，明天再來。'));
  const f = friends.get(id), q = f && f.fields[n], list = q ? ripeSpots(q) : []; if (!list.length) return toast(L('現在沒有可以採收的作物。'));
  const i = one(list), p = q.plots[i], [x, y] = plotAt(q, i), day = stealDay(), at = NET.serverNow(); if (S.special.length + oddOnes(p).length > MAX_SPECIAL) return toast(L`特殊作物最多放 ${MAX_SPECIAL} 個，先拿去研究所賣吧。`);
  stealing = true;
  try { await NET.steal(id, { day, f: n, i, c: p.k, name: S.name }); } catch (e) { return toast(L('沒有成功，等一下再試。')); } finally { stealing = false; }
  S.took.push({ o: id, f: n, i, c: p.k, at, day }); if (S.took.length > 60) S.took.shift(); applyTook();
  const told2 = reap(p, x + .5, y, f.name); bump('steal'); save(); const text = L`你從${f.name}的田偷摘了一株${plantName(p)}！`; if (typeof told2 === 'string') setTimeout(() => toast(text), 3400); else toast(text);
}
function applyTook() { // 家人的田：拿掉被偷摘、但主人還不知道的那幾株
  [S.took, ...[...friends.values()].map(f => f.took || [])].forEach(list => list.forEach(t => {
    const f = friends.get(t.o), at = NET.toLocal(t.at), key = `${t.f}|${t.i}|${t.at}`; if (!f || f.gone.has(key) || at <= f.saved) return; f.gone.add(key);
    const q = f.fields[t.f], p = q && q.plots[t.i]; if (p && p.k === t.c) q.plots[t.i] = regrow(p, at);
  }));
}
let saidAt = 0;
function say(text) { text = plainText(text, 40); if (!text) return true; if (NET.state !== 'on') { toast(L('連線中，等一下再送。')); return false; } if (Date.now() - saidAt < 600) return false; saidAt = Date.now(); NET.send('chat', { text, name: S.name }); me.say = { text, until: performance.now() + 6000 }; return true; }
const chatBar = $('chatbar');
function chatLast() { $('chatlast').replaceChildren(...chatLog.slice(-3).map(([name, text]) => el('p', {}, el('b', { textContent: name + L('：') }), text))); }
function chatOpen(on) { // 左下角的對話按鈕：直接打字，不用打開家人視窗
  if (on && !USER) return openNet(L('登入後就能跟家人打字聊天。')); if (on && (yard || sheet.open)) return;
  chatBar.hidden = !on; document.body.classList.toggle('chatting', on); if (!on) return canvas.focus({ preventScroll: true });
  keys.clear(); freeStick(); hold = false; chatLast(); liftChat(); $('chatInput').focus({ preventScroll: true });
}
function liftChat() { const v = window.visualViewport; if (v && !chatBar.hidden) chatBar.style.setProperty('--kb', `${Math.max(0, Math.round(innerHeight - v.height - v.offsetTop))}px`); } // 手機鍵盤彈出時，把打字的地方推到鍵盤上面
if (window.visualViewport) for (const type of ['resize', 'scroll']) visualViewport.addEventListener(type, liftChat);
$('btnChat').onclick = () => chatOpen(true); $('chatNo').onclick = () => chatOpen(false);
$('chatform').onsubmit = e => { e.preventDefault(); const q = $('chatInput'); if (say(q.value)) { q.value = ''; chatOpen(false); } };
chatBar.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape' && !e.isComposing) chatOpen(false); });
addEventListener('pointerdown', e => { if (!chatBar.hidden && e.target === canvas) { e.stopPropagation(); chatOpen(false); } }, true); // 點遊戲畫面就收起來
function addChat(name, text) { chatLog.push([name, text]); if (chatLog.length > 40) chatLog.shift(); if (!chatBar.hidden) chatLast(); const box = $('chat'); if (box) { const none = $('nochat'); if (none) none.remove(); box.append(el('p', {}, el('b', { textContent: name + L('：') }), text)); box.scrollTop = box.scrollHeight; } }
function updateOnline() {
  const b = $('online'), here = [...friends.values()].filter(f => f.on); b.hidden = !USER; b.textContent = NET.state === 'on' ? L`${here.length + 1} 人在線` : NET.state === 'connecting' ? L('連線中…') : L('沒有連線');
  const list = $('people'); if (!list) return;
  const line = (name, sub, b) => el('div', { className: 'who' }, el('div', { className: 'info' }, el('b', { textContent: name }), el('small', { textContent: sub })), ...(b ? [b] : []));
  list.replaceChildren(line(S.name + L('（你）'), NET.state === 'on' ? L('在線上') : L('連線中')), ...[...friends].sort((a, c) => c[1].on - a[1].on).map(([id, f]) => { const j = jobOf(id), b2 = button(f.on ? L('送東西') : L('互動'), () => f.on ? openGive(id) : openHire(id), { className: 'owned' }); b2.setAttribute('aria-label', f.on ? L`送東西給${f.name}` : L`和${f.name}互動`); return line(f.name, f.on ? L('在線上') : j ? jobText(j) : L`離線，角色在${choreText(id)}`, b2); }));
}
let sent = '', sentAt = 0;
function updateFriends(dt, t) {
  friends.forEach((f, id) => {
    if (f.roam) return wander(id, f, dt);
    if (f.inn) { const p = f.room, far = Math.hypot(p.tx - p.x, p.ty - p.y); if (p.sit || far > 5) { p.x = p.tx; p.y = p.ty; p.phase = 0; } else if (far > .02) { step(p, p.tx, p.ty, dt * .0046 * Math.max(1, far * 1.6)); p.phase += dt * .009; } else p.phase = 0; }
    const d = Math.hypot(f.tx - f.x, f.ty - f.y);
    if (d > 7) { f.x = f.tx; f.y = f.ty; } else if (d > .02) { step(f, f.tx, f.ty, dt * .0052 * Math.max(1, d * 1.6)); f.phase += dt * .009; } else f.phase = 0;
    if (f.tdir) f.dir = f.tdir;
  });
  if (NET.state !== 'on' || t - sentAt < 250) return;
  const isSit = !!sitting(me), hook = me.fish ? [+me.fish.x.toFixed(2), +me.fish.y.toFixed(2)] : 0, room = inside ? { in: inside.key, rx: +ro.x.toFixed(2), ry: +ro.y.toFixed(2), rd: ro.dir, rs: ro.sit } : null, now = `${me.x.toFixed(2)},${me.y.toFixed(2)},${me.dir},${isSit},${hook},${JSON.stringify(room)},${feeling.n}`; if (now !== sent) { sent = now; sentAt = t; NET.send('pos', { x: +me.x.toFixed(2), y: +me.y.toFixed(2), dir: me.dir, sit: isSit, fish: hook, ...(S.tower.c >= 0 ? { pm: [feeling.k, feeling.n] } : {}), ...room }); }
}

/* ---------- 視窗 ---------- */
let starting = !S.name, met = false; // 第一次玩；met：已經問過要不要登入
const sheet = $('sheet'), body = $('sheetBody');
function el(tag, props = {}, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
/* ---------- 視窗上方的資源數量，還有資源不夠時跳出來的視窗 ---------- */
const BASIC = [...Object.keys({ ...RES, ...CRAFT.EXTRA }), ...Object.keys(RECIPES.part.items)], lackBox = $('lack'); let stockKeys = null;
const brief = n => n >= 1e5 ? L`${Math.floor(n / 1e4)}萬` : String(n);
function refreshStock() {
  const box = $('stock'); box.hidden = !stockKeys; if (!stockKeys) return box.replaceChildren();
  const chip = (pic, name, n) => { const d = el('div', {}, pic, el('b', { textContent: brief(n) }), el('small', { textContent: name })); d.title = `${name} ${n}`; return d; };
  box.replaceChildren(chip(el('i'), L('島幣'), S.coins), ...stockKeys.map(k => chip(el('img', { src: icons[k], alt: '' }), k === 'anyfish' ? L('漁獲') : nameOf(k), stock(k))));
}
function showStock(keys = BASIC) { stockKeys = keys; refreshStock(); }
const source = k => has(BREW, k) ? L('在營火旁邊調配') : anyOf(k) ? L('到水邊釣魚') : (RES[k] || CRAFT.EXTRA[k]) ? L`來自${(RES[k] || CRAFT.EXTRA[k]).from}` : CRAFT.isMat(k) ? L('在「合成」的加工材料裡做') : has(FARMED, k) ? L('到牧場或雞舍撿，食物店也有賣') : has(FISH, k) ? L('到水邊釣魚') : has(TREES, k) ? L('種果樹收成') : L('種田收成');
function lacking(name, cost = {}, coins = 0, more = []) { // more：突變作物 [圖, 名稱, 需要, 有]
  more = more.filter(q => q[3] < q[2]); // 夠的話回傳 false；不夠就跳出視窗，寫出缺什麼
  const miss = Object.keys(cost).filter(k => stock(k) < cost[k]), poor = S.coins < coins; if (!miss.length && !poor && !more.length) return false;
  const line = (pic, title, need, have, tip) => el('div', { className: 'row' }, pic, el('div', { className: 'info' }, el('b', { textContent: title }), el('small', { textContent: L`需要 ${need}，你有 ${have}${tip ? L`。${tip}` : ''}` })), el('b', { className: 'need', textContent: L`還差 ${need - have}` }));
  $('lackBody').replaceChildren(el('p', { textContent: L`${name}還缺少：` }), ...miss.map(k => line(el('img', { src: icons[k], alt: '' }), nameOf(k), cost[k], stock(k), stock(k) > free(k) ? L`其中 ${stock(k) - free(k)} 個鎖著` : source(k))), ...more.map(q => line(el('img', { src: q[0], alt: '' }), ...q.slice(1), L('種田或種果樹時突變出來'))), ...(poor ? [line(el('i', { className: 'coin' }), L('島幣'), coins, S.coins, '')] : []));
  lackShow(L('資源不夠'), L('知道了')); SFX.play('fail'); return true;
}
function lackShow(title, no, yes, act) { $('lackTitle').textContent = title; const a = $('lackYes'), b = $('lackOk'); a.hidden = !yes; a.onclick = null; if (yes) { a.textContent = yes; a.onclick = () => { lackBox.close(); act(); }; } b.textContent = no; b.classList.toggle('owned', no === L('先不要')); if (!lackBox.open) lackBox.showModal(); lackBox.scrollTop = 0; }
const oddLack = (odds, at = matchOdd(odds, true)) => [...new Set(odds)].map(t => [oddPic(t), oddName(t), odds.filter(q => q === t).length, odds.filter((q, i) => q === t && at[i] >= 0).length]); // 突變作物：[圖, 名稱, 需要, 有]，上鎖的也算
const oddUse = odds => !odds.length || matchOdd(odds).includes(-1) ? '' : L('可以自己選要用哪些作物');
const useAll = (name, cost, coins, odds, go) => askUse(name, cost, coins, odds, take => { if (take()) go(); });
function askUse(name, cost = {}, coins = 0, odds = [], ready) { // 材料夠才往下。會用到上鎖的就先問；魚和突變作物有得選就讓玩家選。最後把 take 交給 ready，叫 take() 才會真的拿走選好的魚和作物
  const no = () => lacking(name, cost, coins, oddLack(odds)); if (no()) return;
  const end = (fish, list) => ready(() => {
    if (no() || list.some(q => !S.special.includes(q)) || fish.some(([q, n]) => q.pet ? !S.pets.includes(q.pet) : !(S.bag[q.k] >= n))) return false;
    list.forEach(q => S.special.splice(S.special.indexOf(q), 1)); fish.forEach(([q, n]) => { if (q.pet) S.pets.splice(S.pets.indexOf(q.pet), 1); else if (!(S.bag[q.k] -= n)) delete S.bag[q.k]; }); return true;
  });
  const next = () => { if (!no()) chooseFish(cost, fish => { if (odds.length) chooseOdds(odds, list => end(fish, list)); else end(fish, []); }); };
  const use = lockedUse(cost); if (!use.length) return next();
  $('lackBody').replaceChildren(...use.map(([k, n]) => { const r = row(k, nameOf(k), L`會用掉 ${n} 個，還剩 ${stock(k) - n} 個`); r.querySelector('.info').append(lockTag(L('鎖著'))); return r; }), el('p', { textContent: L('剩下的會繼續鎖著。') })); lackShow(L('要用鎖著的東西嗎？'), L('先不要'), L('用這些'), next);
}
function chooseFish(cost, done) { // 沒上鎖的普通魚夠用，就直接扣，便宜的先用。不夠、要用到特別的或上鎖的，才跳出來讓玩家自己點。回傳 [[哪一份, 幾條]]
  const auto = [], ask = []; Object.keys(cost).filter(anyOf).forEach(k => { const lots = fishLots(k), base = lots.filter(q => !q.lock && !q.odd); let n = cost[k]; if (base.reduce((a, q) => a + q.n, 0) < n) return ask.push([k, n, lots]); base.forEach(q => { const a = Math.min(q.n, n); if (a) auto.push([q, a]); n -= a; }); });
  if (!ask.length) return done(auto); const pick = new Map(), need = ask.reduce((a, q) => a + q[1], 0), one1 = need === 1, end = () => { lackBox.close(); done([...auto, ...pick]); };
  const show = () => { const top = lackBox.scrollTop, sum = lots => lots.reduce((a, q) => a + (pick.get(q) || 0), 0), left = need - ask.reduce((a, q) => a + sum(q[2]), 0);
    const list = ask.flatMap(([k, n, lots]) => { const full = sum(lots) >= n;
      return [...(ask.length > 1 ? [el('h2', { textContent: L`${nameOf(k)}，選了 ${sum(lots)} / ${n}` })] : []), ...lots.map(q => { const a = pick.get(q) || 0, b = button(one1 ? L('用這條') : a ? L`選了 ${a} 條` : L('選'), () => { pick.set(q, a + 1); if (one1) return end(); SFX.play('pickup'); show(); }, { disabled: full || a >= q.n, className: a || one1 ? '' : 'owned' }); b.setAttribute('aria-label', `${b.textContent}${EN ? ' ' : ''}${q.name}`);
        const w = q.pet ? q.pet.w ? L`重 ${kg(FRY.mass(q.pet))}` : '' : heftText(heftOf(q.k), 3), r = row(q.pet ? FRY.icon(q.pet) : q.k, q.name, [L`有 ${q.n} 條`, w].filter(Boolean).join(L('，')), b); if (q.lock) r.querySelector('.info').append(lockTag(L('鎖著'))); return r; })]; });
    $('lackBody').replaceChildren(...(one1 ? [] : [el('p', { textContent: L('便宜的排在前面。點錯了，按「重新選」。') }), el('div', { className: 'two' }, button(L('重新選'), () => { pick.clear(); show(); }, { className: 'owned', disabled: !pick.size }), button(left ? L`還要選 ${left} 條` : L('用這些'), end, { disabled: left > 0 }))]), ...list); lackBox.scrollTop = top; };
  show(); lackShow(one1 ? L('要用哪一條魚？') : L('要用哪幾條魚？'), L('先不要'));
}
const oddRow = (q, b, more) => { const r = row('m:' + q.m, MUT.name(q.m), MUT.kilos(q.m, q.g), b); if (more) r.querySelector('.info').append(el('small', { textContent: more })); if (q.l) r.querySelector('.info').append(lockTag(L('鎖著'))); return r; };
const oddSort = list => list.sort((a, b) => tradePrice(a) - tradePrice(b)); // 價值低的在前面
function chooseOdds(odds, done) { // 選要用哪幾顆突變作物，全部自己點，不先幫忙選
  const one1 = odds.length === 1, slot = odds.map(() => null), kinds = [...new Set(odds)];
  const draw2 = () => { const top = lackBox.scrollTop, left = slot.filter(q => !q).length;
    const list = kinds.flatMap(t => { const at = odds.map((q, i) => i).filter(i => odds[i] === t), mine = at.filter(i => slot[i]).length, full = mine === at.length;
      return [el('h2', { textContent: one1 ? oddName(t) : L`${oddName(t)}，選了 ${mine} / ${at.length}` }), ...oddSort(S.special.filter(q => fitsOdd(q, t))).map(q => { const i = slot.indexOf(q), here = at.includes(i);
        const b = button(one1 ? L('用這顆') : here ? L('選了') : L('選'), () => { if (one1) { lackBox.close(); return done([q]); } if (here) slot[i] = null; else { const to = at.length === 1 ? at[0] : at.find(a => !slot[a]); if (to === undefined) return; if (i >= 0) slot[i] = null; slot[to] = q; } SFX.play('pickup'); draw2(); }, { disabled: !one1 && !here && full && at.length > 1, className: here ? '' : 'owned' });
        if (one1) b.className = ''; else b.setAttribute('aria-pressed', here); b.setAttribute('aria-label', `${b.textContent}${EN ? ' ' : ''}${MUT.name(q.m)}${L('，')}${MUT.kilos(q.m, q.g)}`); return oddRow(q, b, i >= 0 && !here ? L('已經選在另一項') : ''); })]; });
    $('lackBody').replaceChildren(...(one1 ? [] : [el('p', { textContent: L('價值低的排在前面。點錯了，再點一次就會取消。') }), button(left ? L`還要選 ${left} 顆` : L('用這些'), () => { lackBox.close(); done([...slot]); }, { className: 'wide pickgo', disabled: left > 0 })]), ...list); lackBox.scrollTop = top; };
  draw2(); lackShow(one1 ? L('要用哪一顆？') : L('要用哪幾顆？'), L('先不要'));
}
const enough = (cost = {}, coins = 0) => can(cost) && S.coins >= coins, tone = (b, ok) => { b.classList.toggle('short', !ok); return b; }; // 不夠的按鈕顏色比較淡，還是可以按
$('lackOk').onclick = () => lackBox.close(); lackBox.addEventListener('click', e => { if (e.target === lackBox) lackBox.close(); });
let backTo = null; // 這一頁按「關閉」要回到哪裡；空的就是關掉視窗
function open(title, ...kids) { backTo = null; endAsk(); if (sheet.dataset.tank) { delete sheet.dataset.tank; $('sheetClose').textContent = L('關閉'); } showStock(null); if (!$('chatbar').hidden) chatOpen(false); $('sheetTitle').textContent = title; body.replaceChildren(...kids); keys.clear(); freeStick(); me.fish = null; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const close = () => sheet.close();
function row(k, title, sub, btn) { return el('div', { className: 'row' }, el('img', { src: k.startsWith('data:') ? k : k.startsWith('m:') ? MUT.icon(k.slice(2)) : icons[k], alt: '' }), el('div', { className: 'info' }, el('b', { textContent: title }), el('small', { textContent: Cap(sub) })), ...(btn ? [btn] : [])); }

const harvestText = d => d.again ? L`之後每 ${duration(d.again)}再收 ${d.n} 個，可以採收 ${d.times} 次` : L`收成 1 次，${d.n} 個`;
const walkShop = () => { close(); go({ x: 28, y: 8.5, fx: 27.5, fy: 9.5, act: () => openShop('buy') }); };
const toShop = () => button(L('走去園藝店買'), walkShop, { className: 'wide' });
function useSeed(k, n = 1) { if (!(S.seeds[k] -= n)) delete S.seeds[k]; }
function plantBack(q, f, i) { // 帶在身上的花盆：作物種回田裡，花盆收回背包。突變、進度和採收次數都不變
  const n = S.carry.indexOf(q); if (n < 0 || !hasBed(f) || f.plots[i]) return close(); tickNature(); S.carry.splice(n, 1); settle(q.p, q.wet); f.plots[i] = q.p; S.goods.pot = (S.goods.pot || 0) + 1;
  save(); close(); SFX.play('sow'); toast(L`${plantName(q.p)}種好了，花盆收回背包。` + (isWet(f.wet) || ripe(q.p, f.wet) ? '' : L('記得點一下澆水。')));
}
/* 拿著種子：選好一種以後，點一格種一株，種完或按「不種了」才放下。sow 是 { c: 'seeds' 一般 或 'mut' 突變, k } */
let sow = null; const sowing = () => !!sow && S[sow.c][sow.k] > 0;
function holdSeed(c, k) { sow = k ? { c, k } : null; drawSow(); }
function drawSow() {
  if (sow && !sowing()) sow = null; const box = $('sowbar'), text = sow ? `${lotName(sow)}\u00a0×\u00a0${S[sow.c][sow.k]}` : ''; box.hidden = !sow; document.body.classList.toggle('sowing', !!sow); if (!sow || box.dataset.now === text) return;
  box.dataset.now = text; const pic = lotIcon(sow); $('sowText').replaceChildren(el('img', { src: pic.startsWith('m:') ? MUT.icon(pic.slice(2)) : icons[pic], alt: '' }), text);
}
setInterval(drawSow, 500); $('sowNo').onclick = () => { holdSeed(); canvas.focus(); }; $('sowSwap').onclick = () => openSeeds();
function sowOne(f, i) { // 把手上的種子種在這一格
  if (!sowing() || !hasBed(f) || f.plots[i]) return; const { c, k } = sow, kind = c === 'mut' ? MUT.parse(k).k : k, [x, y] = plotAt(f, i), name = lotName(sow);
  f.plots[i] = { k: kind, done: 0, at: Date.now(), ...(c === 'mut' ? { m: k } : {}) }; if (!--S[c][k]) delete S[c][k]; today$().plant++; bump('plant'); save(); SFX.play('sow'); float(x + .5, y - .3, L('種下'));
  if (!sowing()) toast(L`${name}種完了。` + (isWet(f.wet) ? '' : L('記得點一下澆水。'))); else if (!isWet(f.wet) && !sow.told) { sow.told = 1; toast(L('記得點一下澆水，長得快一倍。')); } drawSow();
}
function openSeeds(f, i) { // f、i 是點到的空格，選好就先種在那裡；從「換種子」打開的沒有
  const have = Object.keys(CROPS).filter(k => S.seeds[k] > 0);
  const odd = Object.keys(S.mut).filter(id => has(CROPS, MUT.parse(id).k));
  const potted = !f || f.k === 'pot' ? [] : S.carry, tops = f ? bedMoves(f) : [], tails = f ? bedTools(f) : [], take = (c, k) => { holdSeed(c, k); close(); if (f) sowOne(f, i); };
  if (!have.length && !odd.length && !potted.length) return open(L('要種什麼？'), ...tops, el('p', { textContent: L('你沒有種子了。園藝店有賣種子，買回來就能種。') }), toShop(), ...tails);
  const list = [], sift = (node, k, t = []) => { list.push({ node, k, t }); return node; };
  const rows = have.map(k => {
    const d = CROPS[k], b = button(L('選這種'), () => take('seeds', k));
    b.setAttribute('aria-label', L`種${d.name}`);
    return sift(row('seed_' + k, L`${d.name}種子 × ${S.seeds[k]}`, L`${duration(d.grow)}，${harvestText(d)}`, b), k);
  });
  const special = odd.map(id => {
    const { k } = MUT.parse(id), b = button(L('選這種'), () => take('mut', id));
    b.setAttribute('aria-label', L`種${MUT.name(id)}`);
    return sift(row('m:' + id, L`${MUT.name(id)}種子 × ${S.mut[id]}`, L`${duration(CROPS[k].grow)}，${CROPS[k].again ? L`可以採收 ${CROPS[k].times} 次，每次結 ${CROPS[k].n} 顆，第一顆是這種突變` : L('收成 1 次')}`, b), k, MUT.types(id));
  });
  const moved = potted.map(q => { const name = plantName(q.p), one = oddOnes(q.p), b = button(L('種下'), () => plantBack(q, f, i)); b.setAttribute('aria-label', L`種${name}`); return sift(row(one.length ? 'm:' + one[0] : q.p.k, name, ripe(q.p, q.wet) ? L('已經成熟了') : L`還要 ${duration(timeLeft(q.p, q.wet))}`, b), q.p.k, [...new Set(one.flatMap(MUT.types))]); });
  const h0 = el('h2', { textContent: L('帶在身上的花盆') }), h1 = el('h2', { textContent: L('突變種子') }), h2 = el('h2', { textContent: L('一般種子') }), nothing = el('p', { textContent: L('沒有符合的種子。'), hidden: true }), shown = rows2 => rows2.some(r => !r.hidden);
  if (!list.some(q => siftFits(sifts.seeds, q))) sifts.seeds = ['', '']; // 篩選會一直留著，那一種種完了才重來
  const { bar, run } = siftBar('seeds', list, (on, n) => { h0.hidden = !shown(moved); h1.hidden = !shown(special); h2.hidden = !special.length && !moved.length || !shown(rows); nothing.hidden = n > 0; });
  open(L('要種什麼？'), ...tops, el('p', { textContent: L('選好以後，點一格空地種一株。') + (EN ? ' ' : '') + (!f ? '' : isWet(f.wet) ? wetText(f) : L('土是乾的。澆水一次可以維持 6 小時；土乾的時候，成長時間會變兩倍。')) }), ...(list.length > 1 ? [bar] : []), nothing, h0, ...moved, h1, ...special, h2, ...rows, toShop(), ...tails); run();
}
function plantTree(k, m) { if (S.trees.length >= MAX_TREES) return toast(L`最多種 ${MAX_TREES} 棵果樹，先收回幾棵吧。`); startBuild('tree', S.trees.length, k, m); }
const owned = () => Object.keys(ITEMS).filter(k => S.bag[k] > 0);

/* ---------- 園藝店、食物店、材料店：都分成「買」和「賣」兩頁 ---------- */
// 每 30 分鐘補貨一次；S.bought 記下這次補貨後買走的數量
const bought = () => { const b = MUT.block(); if (S.bought.b !== b) S.bought = { b, n: {} }; return S.bought.n; };
// 登入以後，存貨是全島共用的：shop 是資料庫裡大家買走的數量。null 是資料庫還沒有商店的規則，先各算各的
let shop = {}, shopBusy = false; const shared = () => !!USER && !!shop;
// 資料庫的規則只認得 5 分鐘一段（MUT.tick），所以一次補貨分成 6 段記，再加起來
const slotKey = (key, t) => `${key}_${t % MUT.SLOTS}`, soldIn = (key, t) => { const q = shop[slotKey(key, t)]; return q && q.b === t ? int(q.n, 0, 1e4, 0) : 0; }, soldAll = key => { let n = 0; for (let i = 0, t = MUT.block() * MUT.SLOTS; i < MUT.SLOTS; i++) n += soldIn(key, t + i); return n; };
async function takeStock(key, n, cost) { // 從存貨拿走 n 個；沒拿到就說明原因，回傳 false
  if (shopBusy) return false; if (MUT.block() !== storeBlock) { storeAgain(); toast(L('剛剛補貨了，再選一次吧。')); return false; }
  if (!cost) return true; if (!shared()) { bought()[key] = (bought()[key] || 0) + n; return true; }
  if (NET.state !== 'on') { toast(L('連線中，等一下再試。')); return false; } shopBusy = true; let ok = true; const t = MUT.tick();
  try { await NET.buy(slotKey(key, t), t, soldIn(key, t), n); } catch (e) { ok = false; } shopBusy = false;
  if (ok && S.coins >= cost) return true; if (sheet.open && $('restock')) storeAgain(); toast(L('沒有買到，剛好有人先買了。存貨更新了，再選一次。')); return false;
}
const stockOf = (key, r) => Math.max(0, MUT.stock(key, r) - (shared() ? soldAll(key) : bought()[key] || 0));
let lostSeen = '', soldSeen = ''; setInterval(tickLost, 2000);
function gotShop(all) { shop = all && typeof all === 'object' ? all : null; const seen2 = Object.keys(shop || {}).filter(k => k.startsWith('L_')).join(); if (seen2 !== lostSeen) { lostSeen = seen2; dropTaken(); refreshLots(); } const sold = Object.entries(shop || {}).filter(([k]) => !k.startsWith('L_')).map(([k, q]) => `${k}:${q.b}:${q.n}`).join(), same = sold === soldSeen; soldSeen = sold; if (!same && sheet.open && $('restock') && storeAgain && !shopBusy) storeAgain(); } // 有人買了東西，正在看的貨架馬上更新；數字沒變就不重畫
const restockText = () => { const s = Math.ceil(((MUT.block() + 1) * MUT.RESTOCK - NET.serverNow()) / 1000); return L`下次補貨：${Math.floor(s / 60)} 分 ${String(s % 60).padStart(2, '0')} 秒`; };
let storeAgain = null, storeBlock = 0;
setInterval(() => { const p = $('restock'); if (!sheet.open || !p) return; if (MUT.block() !== storeBlock && storeAgain) { storeAgain(); toast(L('補貨了！')); } else p.textContent = restockText(); }, 1000);
// buy: [{ key, pic, name, rare, sub, cost, left 存貨, own, add(n) }]，sell: [{ pic, name, price, n, take(n) }]
const chatTab = title => button(L('聊天'), () => talk(KEEPERS.find(k => k.store === title)));
function openStore(title, tab, words, again, buy, sell, sellAll) {
  const same = sheet.open && $('sheetTitle').textContent === title && sheet.dataset.tab === tab, top = same ? sheet.scrollTop : 0;
  const tabs = title === storeOf('snowlab') ? labTabs('snowlab', 'buy') : !words ? el('div', { className: 'tabs', hidden: true }) : !words.length ? el('div', { className: 'tabs' }, ...[[L('買入'), again], [L('燈塔'), openLight]].map(([t, act], i) => { const b = button(t, () => act()); b.setAttribute('aria-pressed', !i); return b; })) : el('div', { className: 'tabs' }, ...['buy', 'sell'].map((q, i) => { const b = button(words[i], () => again(q)); b.setAttribute('aria-pressed', q === tab); return b; }), chatTab(title));
  const spend = async (d, n) => {
    if (!await takeStock(d.key, n, d.cost * n)) return;
    setCoins(S.coins - d.cost * n); d.add(n); if (d.pic.startsWith('seed_')) bump('seed'); save(); if (sheet.open && $('restock')) storeAgain(); SFX.play('buy'); toast(L`買了 ${n} 個${d.name}。`);
  };
  const cash = list => { bump('sell', list.length); const got = list.reduce((a, [d, n]) => a + d.price * n, 0); list.forEach(([d, n]) => d.take(n)); setCoins(S.coins + got); save(); again('sell'); SFX.play('coin'); toast(L`賣出，得到 ${got}$。`); };
  storeAgain = () => again(tab); storeBlock = MUT.block();
  const rows = tab === 'buy' ? [...buy.filter(d => d.left), ...buy.filter(d => !d.left)].map(d => {
    const many = Math.min(10, d.left), b = (d.cost && many > 1 ? [1, many] : [1]).map(n => { const q = button(!d.left ? L('等補貨') : d.cost ? L`買 ${n} 個 ${d.cost * n}$` : L('免費 1 個'), () => spend(d, n), { disabled: !d.left || S.coins < d.cost * n }); if (d.left && d.cost) q.lot = d.cost * n; q.setAttribute('aria-label', d.left ? L`買 ${n} 個${d.name}，${d.cost * n} 島幣` : L`${d.name}，等補貨`); return q; });
    const r = row(d.pic, d.name, d.sub, el('div', { className: 'pair' }, ...b)), info = r.querySelector('.info');
    if (d.rare !== undefined) { const t = el('span', { className: 'rare', textContent: RARITY[d.rare].name }); t.style.background = RARITY[d.rare].col; info.firstChild.append(' ', t); }
    info.append(el('small', { className: 'stock', textContent: (d.left ? L`存貨 ${d.left} 個` : L('目前沒有貨')) + (d.own ? L`，你有 ${d.own} 個` : '') })); if (!d.left) r.classList.add('sold'); return r;
  }) : sell.length ? sell.map(d => {
    const hold = r => d.pet ? lockPet(d.pet, r, () => again('sell')) : d.key ? lockRow(d.key, r, d.name, () => again('sell')) : r; if (d.lock) return hold(row(d.pic, `${d.name} × ${d.n}`, L('上鎖了，要賣的話先解鎖')));
    const b = (d.n > 1 ? [1, d.n] : [1]).map(n => { const q = button(n === 1 ? L`賣 1 個 ${d.price}$` : L`全賣 ${d.price * n}$`, () => cash([[d, n]]), n === 1 && d.n > 1 ? { className: 'owned' } : {}); q.setAttribute('aria-label', L`賣 ${n} 個${d.name}，${d.price * n} 島幣`); return q; });
    return hold(row(d.pic, `${d.name} × ${d.n}`, d.sub || '', el('div', { className: 'pair' }, ...b)));
  }) : [el('p', { textContent: L('現在沒有東西可以賣。') })];
  sell = sell.filter(d => !d.lock && !d.pet); const all = tab === 'sell' && sellAll && sell.length > 1 ? [button(L`全部賣掉，得到 ${sell.reduce((a, d) => a + d.price * d.n, 0)}$`, () => cash(sell.map(d => [d, d.n])), { className: 'wide' })] : [];
  sheet.dataset.tab = tab; open(title, tabs, el('p', { id: 'purse', textContent: L`你有 ${S.coins}$（島幣）` }), ...(tab === 'buy' ? [el('p', { id: 'restock', textContent: restockText() })] : []), ...rows, ...all); sheet.scrollTop = top;
}
const boxItem = (k, price) => { const box = CRAFT.isMat(k) ? S.mats : S.bag; return { pic: k, name: nameOf(k), price: dearer(price), sub: heftText(heftOf(k)), n: box[k] || 0, key: lockKey(k), lock: locked(k), take: n => { if (!(box[k] -= n)) delete box[k]; } }; };
const oddFish = q => FRY.traits(q).length > 0, ONLY_SEA = () => el('p', { textContent: L('特別大、顏色不同或有其他特性的魚，只有水族研究所的海豹館長收。') }); // 有詞條的魚（釣到的和養大的）只能賣給館長
const petLots = (pay2, odd2 = false) => S.pets.filter(q => oddFish(q) === odd2).map(q => ({ pic: FRY.icon(q), name: FRY.name(q), price: Math.max(1, dearer(pay2(q))), sub: fishText(q), n: 1, pet: q, lock: !!q.l, take: () => { const i = S.pets.indexOf(q); if (i >= 0) S.pets.splice(i, 1); } })); // 養大的魚，一隻一隻賣，「全部賣掉」不會賣到
const storeOf = id => KEEPERS.find(k => k.id === id).store;
function seedLot(k, d, free, key = k, r = RARITY[d.rare]) { // 架上的一種種子。key 是存貨的名字，兩間店分開算
  return { key, pic: 'seed_' + k, name: d.name + (has(TREES, k) ? L('樹苗') : L('種子')), rare: d.rare, sub: L`${duration(d.grow)}長大，${d.times ? L`可以採收 ${d.times} 次` : L('收成 1 次')}`, cost: free ? 0 : d.cost, left: free ? 1 : stockOf(key, r), own: S.seeds[k], add: n => { S.seeds[k] = (S.seeds[k] || 0) + n; } };
}
const coldStock = d => ({ ...RARITY[d.rare], odds: Math.min(1, RARITY[d.rare].odds * (d.rare > 2 ? 2 : 1)) }); // 寒帶作物研究所：傳說以上的進貨機率是園藝店的 2 倍
function openCold() { // 寒帶作物研究所的種子：稀有到神聖
  const buy = Object.entries(ITEMS).filter(([, d]) => d.rare > 1 && d.rare < 6).sort((a, b) => a[1].rare - b[1].rare).map(([k, d]) => seedLot(k, d, false, 'c_' + k, coldStock(d)));
  openStore(storeOf('snowlab'), 'buy', [], openCold, buy, [], false);
  $('restock').after(el('p', { textContent: L('這裡賣稀有到神聖的種子。傳說的種子，進貨機率是園藝店的 2 倍；神話和神聖的，園藝店沒有賣。') }));
}
const inShop = k => ITEMS[k].rare < 4 && !has(ART.RARE, k); // 園藝店最高賣到傳說；燈塔開店時加的 10 種也不賣
function openShop(tab = owned().length ? 'sell' : 'buy') {
  const broke = !Object.keys(S.seeds).length && S.coins < CROPS.radish.cost; // 沒錢又沒種子時送一包，永遠不會卡關
  const buy = Object.entries(ITEMS).filter(([k]) => inShop(k)).sort((a, b) => a[1].rare - b[1].rare).map(([k, d]) => seedLot(k, d, broke && k === 'radish'));
  openStore(L('園藝店'), tab, [L('買入'), L('賣出')], openShop, buy, owned().map(k => boxItem(k, ITEMS[k].price)), true);
  if (tab === 'sell' && S.special.length) body.querySelector('.tabs').after(el('p', { textContent: L('突變作物這裡不收，拿到隔壁的蔬果研究所，價錢好很多。') }), button(L('去蔬果研究所賣'), () => seek(KEEPERS.find(k => k.id === 'trade')), { className: 'wide owned' }));
}
function openFood(tab = 'buy') {
  const buy = Object.entries(MEALS).map(([k, d]) => ({ key: 'f_' + k, pic: k, name: d.name, sub: L`${d.boost.map(b => LIFE.BOOST[b]).join(L('、'))}，${d.mins} 分鐘`, cost: d.cost, left: stockOf('f_' + k, { odds: 1, lo: 2, hi: 5 }), own: S.bag[k], add: n => put(k, n) })).concat(Object.entries(FARMED).map(([k, d]) => ({ key: 'f_' + k, pic: k, name: d.name, sub: L('做料理和生長劑的材料'), cost: d.cost, left: stockOf('f_' + k, { odds: 1, lo: 4, hi: 8 }), own: S.bag[k], add: n => put(k, n) })));
  openStore(L('食物店'), tab, [L('買入'), L('賣出')], openFood, buy, Object.keys({ ...FARMED, ...LIFE.CATCH, ...DISHES }).filter(k => S.bag[k] > 0 && !(has(LIFE.CATCH, k) && oddFish({ k }))).map(k => boxItem(k, LIFE.ALL[k].price)).concat(petLots(FRY.price)), true);
  if (tab === 'sell' && anySpecial()) body.querySelector('.tabs').after(ONLY_SEA());
}
function openMats(tab = 'buy') {
  const buy = Object.entries(TRADE).map(([k, [cost]]) => ({ key: 'm_' + k, pic: k, name: nameOf(k), sub: '', cost, left: stockOf('m_' + k, cost > 40 ? { odds: .8, lo: 2, hi: 5 } : cost > 10 ? { odds: 1, lo: 4, hi: 10 } : { odds: 1, lo: 15, hi: 30 }), own: S.mats[k], add: n => put(k, n) }));
  openStore(L('材料店'), tab, [L('買入'), L('賣出')], openMats, buy, Object.keys(TRADE).filter(k => S.mats[k] > 0).map(k => boxItem(k, TRADE[k][1])));
}

/* ---------- 漁市場：漁獲比食物店多兩成，每天有一種收兩倍 ---------- */
const catchOfDay = () => { const list = Object.keys(FISH).filter(k => FISH[k].base <= 90); return list[Math.floor(ART.hash(dayNumber(), 9, 511) * list.length)]; };
const fishPay = k => Math.round(LIFE.CATCH[k].price * ((LIFE.CATCH[k].of || k) === catchOfDay() ? 2 : 1.2));
function openFishery(tab = 'sell') {
  const buy = [...Object.entries(LIFE.SNACKS).map(([k, d]) => ({ key: 's_' + k, pic: k, name: d.name, sub: L`${d.boost.map(b => LIFE.BOOST[b]).join(L('、'))}，${d.mins} 分鐘`, cost: d.cost, left: stockOf('s_' + k, { odds: 1, lo: 2, hi: 5 }), own: S.bag[k], add: n => put(k, n) })), { key: 's_rope', pic: 'rope', name: nameOf('rope'), sub: L('做釣竿要用'), cost: TRADE.rope[0], left: stockOf('s_rope', { odds: 1, lo: 2, hi: 6 }), own: S.mats.rope, add: n => put('rope', n) }];
  openStore(L('漁市場'), tab, [L('買入'), L('賣出')], openFishery, buy, catches().reverse().filter(k => !oddFish({ k })).map(k => boxItem(k, fishPay(k))).concat(petLots(petPay)), true);
  if (tab === 'sell') body.querySelector('.tabs').after(el('p', { textContent: L`今天${FISH[catchOfDay()].name}收兩倍的價錢，其他漁獲比食物店多兩成。` }), ...(anySpecial() ? [ONLY_SEA()] : []));
}
const petPay = q => FRY.price(q) * (LIFE.sort(q.k) === catchOfDay() ? 2 : 1.2), anySpecial = () => S.pets.some(oddFish) || catches().some(k => oddFish({ k }));
function openSeaSell() { // 水族研究所收有詞條的魚，價錢跟漁市場的算法一樣
  openStore(L('賣魚給館長'), 'sell', null, openSeaSell, [], catches().reverse().filter(k => oddFish({ k })).map(k => boxItem(k, fishPay(k))).concat(petLots(petPay, true)), true);
  body.querySelector('.tabs').after(el('p', { textContent: L`館長只收特別大、顏色不同或有其他特性的魚。今天${FISH[catchOfDay()].name}收兩倍的價錢。` })); body.append(button(L('返回'), openCurator, { className: 'wide owned' }));
}

/* ---------- 店員：點商店先選買入、賣出或聊天 ---------- */
const STORES = { snowlab: { buy: () => openCold(), sell: () => openTrade('snowlab'), visit: () => enterLab(), notes: [L('稀有到神聖的種子'), L('突變作物')] }, garden: { buy: () => openShop('buy'), sell: () => openShop('sell'), notes: [L('種子和樹苗'), L('收成的作物')] }, food: { buy: () => openFood('buy'), sell: () => openFood('sell'), notes: [L('食物、雞蛋和牛奶'), L('雞蛋、牛奶和魚')] }, mats: { buy: () => openMats('buy'), sell: () => openMats('sell'), notes: [L('木頭、羊毛等材料'), L('用不到的材料')] }, fish: { buy: () => openFishery('buy'), sell: () => openFishery('sell'), notes: [L('海苔飯糰和繩子'), L('一般的漁獲，比食物店多兩成')] }, trade: { sell: () => openTrade('trade'), book: () => openLab('trade'), notes: ['', L('突變作物')] } };
const STONE = { key: 'stone', name: L('石爺爺'), kind: 'turtle', x: WORLD.LIGHT[0] + 3.7, y: WORLD.LIGHT[1] + 2.4 }; // 第二部結束後，先坐在燈塔門口，天亮以後搬到金字塔旁邊開店
const portrait = v => el('img', { src: ART.bust(v.kind, 0).toDataURL(), alt: '', className: 'keeper' });
const saying = (v, text) => el('div', { className: 'saying' }, portrait(v), el('p', { className: 'tale' }, el('b', { textContent: v.name }), el('br'), text));
const openMenu = id => { SFX.play('door'); talk(KEEPERS.find(k => k.id === id)); };
/* ---------- 對話：點人先看到打招呼，故事、今天的任務和新鮮事要點進去看 ---------- */
function talk(v, text) { // 沒有給 text 就是剛走過來打招呼
  if (text === undefined) {
    const st = S.tale[v.key], day = today$(), post = TELLERS.find(o => { const q = opened(o); return q && q.letter === v.key && !S.tale[o.key].went; }), from = !day.greet[v.key] && TELLERS.find(o => S.asked[o.key] !== today() && task(o).to === v.key); day.greet[v.key] = 1; if (st.met !== today()) { st.met = today(); st.bond++; } save();
    if (from) toast(task(from).mail ? L`你把${from.name}的信交給${v.name}了。回去跟${from.name}說一聲。` : L`你把${from.name}的包裹交給${v.name}了。回去跟${from.name}說一聲。`);
    if (post) { S.tale[post.key].went = true; save(); SFX.play('done'); toast(L`信送到了。回去找${post.name}聽故事吧。`); } // 故事裡要送的信，收信的人會回一句話
    text = post ? fill(chapter(post).reply) : recall(v) || fill(v.id === 'fish' && anySpecial() ? v.hello[2] : one(v.hello)) + (v.plan ? (EN ? ' ' : '') + greeting(v) : '');
  }
  v.said = text; SFX.voice(v.key, text);
  const pick = (name, sub, act, more) => { const b = button('', act, more); b.append(el('b', { textContent: name }), ...(sub ? [el('small', { textContent: sub })] : [])); return b; };
  const s = v.store && STORES[v.id], o = nextOf(v.key), ready = taleReady(v), past = S.tale[v.key].ch > 0 || STORY.MAIN.some((q, i) => q.by === v.key && heard('main', i + 1)), done = S.asked[v.key] === today(), t = done ? null : task(v);
  const story = pick(L('故事'), ready ? L('有新的一章') : o ? L('有事想拜託你') : past ? L('看聽過的故事') : L('待續'), () => openTale(v), { disabled: !o && !past, className: ready ? 'dot' : '' });
  open(v.store || v.name, saying(v, text), el('div', { className: 'choices menu' },
    ...(s ? [...(s.buy ? [pick(L('買入'), s.notes[0], s.buy)] : []), pick(L('賣出'), s.notes[1], s.sell), ...(s.book ? [pick(L('圖鑑'), L('種出過的突變作物和排名'), s.book)] : []), ...(s.visit && !inside ? [pick(L('參觀突變作物'), L`展出 ${bestLab().length} 種`, s.visit)] : [])] : []),
    story, pick(L('今天的任務'), done ? L('完成了') : t.have >= t.need ? L('可以交了') : L('還沒完成'), () => openAsk(v), { className: 'owned' }),
    pick(L('有什麼新鮮事？'), '', () => talk(v, fill(newsOf(v))), { className: 'owned' }), ...(v.teach ? [pick(L('教我釣魚'), '', () => teach(v, 0), { className: 'owned' })] : [])));
}
const goBack = v => button(L`回到${v.name}`, () => talk(v, v.said || fill(one(v.hello))), { className: 'wide owned' });
function islandNews(v) { // 現在島上的事，會看當下的狀況
  const o = one(VILLAGERS.filter(q => q !== v)), out = [];
  if (!o.path.length && o.slot) out.push(L`${o.name}${placeName(o)}。你可以去看看。`);
  if (!trader.away && trader.stop) out.push(L`旅行商人在${trader.stop}。天黑就走了。`);
  out.push(sky.kind ? L('外面在下雨。今天不用急著出門。') : CLOCK.night() ? L`再 ${duration(CLOCK.left())}天亮。` : L`再 ${duration(CLOCK.left())}天黑。`, L`漁市場今天收${FISH[catchOfDay()].name}，付兩倍的錢。`, L`研究所今天要「${MUT.TYPES[wanted()]}」的作物，多付一半。`);
  const [, d] = Object.entries(ITEMS).filter(([k, d]) => inShop(k) && stockOf(k, RARITY[d.rare])).sort((a, b) => b[1].rare - a[1].rare)[0] || []; if (d) out.push(L`園藝店現在最稀有的種子是${d.name}。`);
  return one(out);
}
// 魚群的消息：阿速、阿海和漁港的人會說現在哪裡有魚群（好釣的地點），只說看到的樣子，不說會釣到什麼。SHORES 是岸邊的地名，用最近的那一個
const SHORES = [[L('西邊的長堤'), -18, 11], [L('燈塔附近的海邊'), WORLD.LIGHT[0], -2], [L('東邊的長堤'), 104, 13], [L('南邊的碼頭'), 4, 50], [L('北邊的碼頭'), 19, -106], [L('漁港'), 84, 54], [L('漁港的碼頭東邊'), 97, 50], [L('水族研究所旁邊'), 124, 42], [L('小河邊'), 10, 16], [L('小河邊'), 21, 30],
  [L('玫瑰平原的湖'), 176, 4], [L('北方森林的湖'), 46, -92], [L('小鎮東邊的湖'), 66, -2], [L('雞舍北邊的湖'), 28, -30], [L('漁港北邊的湖'), 74, 27], [L('沙漠的綠洲'), 88, -44], [L('沙漠西邊的湖'), 44, -54], [L('沙漠西邊的湖'), 36, -64],
  [L('玫瑰平原南邊的海邊'), 142, 8], [L('玫瑰平原南邊的海邊'), 162, 23], [L('玫瑰平原南邊的海邊'), 188, 14], [L('玫瑰平原東邊的海邊'), 205, -12], [L('玫瑰平原東邊的海邊'), 193, -4], [L('漁港北邊的海邊'), 88, 27], [L('玫瑰平原東邊的海邊'), 207, -42], [L('玫瑰平原北邊的海邊'), 148, -64], [L('玫瑰平原北邊的海邊'), 168, -71], [L('玫瑰平原北邊的海邊'), 192, -61], [L('玫瑰平原西邊的海邊'), 134, -36],
  [L('沙漠北邊的海邊'), 84, -74], [L('沙漠北邊的海邊'), 108, -74], [L('沙漠東邊的海邊'), 126, -58], [L('沙漠南邊的海邊'), 122, -24], [L('沙漠南邊的海邊'), 106, -15], [L('雪地高原西邊的海邊'), -48, -64], [L('雪地高原西邊的海邊'), -46, -82], [L('雪地高原南邊的海邊'), -32, -47],
  [L('北方森林的海邊'), 32, -108], [L('北方森林的海邊'), 54, -119], [L('北方森林的海邊'), 74, -104], [L('西北邊的海邊'), -14, -32], [L('西北邊的海邊'), -12, -16], [L('西南邊的海邊'), -12, 30], [L('南邊的沙灘'), 30, 56], [L('南邊的沙灘'), 50, 52], [L('南邊的沙灘'), 66, 46]];
const shoreName = (x, y) => SHORES.reduce((a, b) => Math.hypot(b[1] - x, b[2] - y) < Math.hypot(a[1] - x, a[2] - y) ? b : a)[0];
const RUMORS = {
  阿速: p => L`呼、呼……我剛才跑過${p}。水裡有魚群！`, 阿海: p => L`小聲點。現在${p}有魚群。`, 老錨: p => L`嗬，${p}有魚群。水的顏色不一樣。`, 蛤蜊婆婆: p => L`聽說${p}來了一群魚。`, 阿鮮: p => L`早上回來的漁船說，${p}有魚群。`,
};
const SIGNS = { big: L('有一條影子特別大。'), alt: L('影子有顏色，每條都不一樣。'), gold: L('水裡好像有東西閃了一下。'), holy: L('影子白白的，晚上看得更清楚。') };
const schools = () => { const now = Date.now(); return WORLD.luckSpots(now).filter(q => now - q.from > 2 * MIN && q.to - now > 5 * MIN); }; // 剛出現和快消失的不說，免得走過去已經沒有了
function rumor(v, short) { // short：頭上的對話框，說短一點。現在沒有魚群就回傳 ''
  const q = one(schools()); if (!q || !has(RUMORS, v.key)) return ''; const p = shoreName(q.x, q.y); if (short) return L`${p}有魚群！`;
  return [RUMORS[v.key](p), SIGNS[q.k], ...(q.to - Date.now() < 25 * MIN ? [L('快散了，要去就趕快。')] : [])].join(EN ? ' ' : '');
}
const newsOf = v => { if (Math.random() < .5) { const r = rumor(v); if (r) return r; } if (Math.random() < .3) return islandNews(v); const list = [...v.tips, ...(heard('main', STORY.MAIN.length) && STORY.LATER[v.key] || [])].filter(q => q !== v.tip); return v.tip = one(list); };
function openAsk(v) { // 今天的任務
  if (S.asked[v.key] === today()) return open(v.name, saying(v, L('今天的事做完了。謝謝你。明天再來。')), goBack(v));
  const t = task(v), ok = t.have >= t.need, many = t.odd && t.have > 0, note = t.give ? lockText({ [t.give]: t.need }) : '', info = many ? L`你有 ${oddsFor('any').length} 顆可以選，謝禮看你交哪一顆` : L`進度 ${Math.min(t.have, t.need)} / ${t.need}，謝禮 ${t.pay} 島幣`;
  const b = button(ok ? (many ? L('選一顆送出') : t.give || t.odd ? L('送出') : L('完成任務')) : L('還沒完成'), () => {
    const now = task(v); if (S.asked[v.key] === today() || now.have < now.need) return openAsk(v);
    const end = gift => { S.asked[v.key] = today(); bump('task'); setCoins(S.coins + gift); save(); toast(L`${v.name}送你 ${gift} 島幣。`); SFX.play('done'); talk(v, L('太好了，謝謝你！')); };
    if (now.odd) return pickOdd('any', (take, q) => { if (S.asked[v.key] === today()) return openAsk(v); take(); end(oddGift(q)); }, () => openAsk(v), q => L`謝禮 ${oddGift(q)} 島幣`);
    if (now.give) useAll(now.text, { [now.give]: now.need }, 0, [], () => { pay({ [now.give]: now.need }); end(now.pay); }); else end(now.pay);
  }, { className: 'wide', disabled: !ok });
  open(v.name, el('h2', { textContent: L('今天的任務') }), (r => { if (note) r.querySelector('.info').append(lockTag(note)); return r; })(t.icon ? row(t.icon, t.text, info) : plain(t.text, info)), b, goBack(v));
}
/* ---------- 故事：每個人的章節 ---------- */
const who = key => key === 'light' ? null : key === 'stone' ? STONE : TELLERS.find(v => v.key === key), quote = (v, text) => v ? saying(v, text) : el('p', { className: 'tale', textContent: text });
const todoRow = ([text, have, need, icon, hint]) => { const sub = L`進度 ${Math.min(have, need)} / ${need}` + (hint ? L('，') + hint : ''); return icon ? row(icon, text, sub) : plain(text, sub); };
function tellKids(key, back) { // 現在這一章要做的事和「開始」按鈕
  const v = who(key), o = nextOf(key); if (!o) return []; const { q, st } = o, list = todo(q, st), ok = todoDone(q, st), hand = !st.paid && (q.want || q.odd);
  const b = button(!ok ? L('還沒準備好') : hand ? L('交出去，聽故事') : L('聽故事'), () => {
    if (!todoDone(q, st)) return back(); const go2 = take => { if (!todoDone(q, st)) return back(); if (hand) { if (q.want) pay(q.want); if (q.odd) take(); st.paid = true; save(); } tell(key, o, 0); }; const next = () => hand && q.odd ? pickOdd('any', go2, back) : go2(); if (hand && q.want) useAll(v.name, q.want, 0, [], next); else next(); // paid：中途關掉視窗，也不用再交一次
  }, { className: 'wide', disabled: !ok });
  return [quote(v, fill(q.ask || L('坐下來。我有話想說。'))), ...list.map(todoRow), ...(q.letter && !st.went ? [button(L`去找${who(q.letter).name}`, () => seek(who(q.letter)), { className: 'wide owned' })] : []), b];
}
function openTale(v) {
  const o = nextOf(v.key), again = () => openTale(v); if (o && todoDone(o.q, o.st) && !todo(o.q, o.st).length) return tell(v.key, o, 0);
  const st = S.tale[v.key], mine = STORY.MAIN.map((q, i) => [q, S.tale.main.p[i], i < S.tale.main.ch]).filter(([q, , ok]) => ok && q.by === v.key), past = [...v.tale.slice(0, st.ch).map((q, i) => [q, st.p[i]]), ...mine];
  open(L`${v.name}的故事`, ...tellKids(v.key, again), ...(past.length ? [el('h2', { textContent: L('聽過的故事') }), ...past.map(([q, p]) => plain(q.t, '', button(L('再看一次'), () => reread(v, q, p, again), { className: 'owned' })))] : []), ...(!o && chapter(v) ? [el('p', { textContent: L('待續') })] : []), goBack(v));
}
const turnOf = id => (S.tale.main.c || {})[id];
function askTurn(v, title, t, done) { // 主線裡的小選擇。選過就記下來，中途關掉再聽也不用重選
  const now = a => open(title, ...lines(t.see), el('p', { className: 'read mine', textContent: L`你選：「${a[0]}」` }), el('p', { className: 'read', textContent: a[1] }), okay(done, L('繼續'))), c = turnOf(t.id); if (c) return now(t.pick[c[0]]);
  open(title, ...lines(t.see), el('div', { className: 'choices' }, ...t.pick.map((a, n) => button(a[0], () => { if (!turnOf(t.id)) { (S.tale.main.c = S.tale.main.c || {})[t.id] = [n, Date.now(), 0]; save(); } now(t.pick[turnOf(t.id)[0]]); }))));
}
function reread(v, q, p, back) { // 整章一次看完
  const a = q.pick && (q.pick[p] || q.pick[0]), line = textContent => el('p', { className: 'read', textContent }), m = q.mind, n = m ? S.tale[v.key].m : -1, mine = m && m.pick[n], t = q.turn, c = t && turnOf(t.id), all = q.say.map(x => line(fill(x)));
  const side = !t ? [] : [...t.see.map(line), ...(c ? [el('p', { className: 'read mine', textContent: L`你選：「${t.pick[c[0]][0]}」` }), line(t.pick[c[0]][1])] : [button(L('選一個'), () => askTurn(v, q.t, t, () => reread(v, q, p, back)), { className: 'wide' })])], last = t && t.at >= all.length; if (t && !last) all.splice(t.at, 0, ...side);
  open(q.t, ...(q.sea ? [line(q.sea)] : []), ...all, ...(a ? [el('p', { className: 'read mine', textContent: L`你說：「${a[0]}」` }), line(a[1])] : []), ...(last ? side : []), ...(m ? [line(m.see), line(m.ask), ...(n < 0 ? [button(L('回答'), () => askMind(v, q, () => reread(v, q, p, back)), { className: 'wide' })] : [el('p', { className: 'read mine', textContent: L`你說：「${mine ? mine[0] : HUSH()}」` }), ...(mine && mine[3] ? [line(mine[3])] : []), line(mine ? mine[1] : L('好。'))])] : []), button(L('回到上一頁'), back, { className: 'wide owned' }));
}
const HUSH = () => L('我先不說。');
function askMind(v, q, done) { // 村民反過來問玩家。done(回應, 畫面)
  const m = q.mind, st = S.tale[v.key], say = n => { st.m = n; st.mt = Date.now(); st.me = n > 2; save(); const a = m.pick[n]; done(a ? a[1] : L('好。'), a && a[3]); };
  SFX.voice(v.key, m.ask); open(v.name, el('p', { className: 'read', textContent: m.see }), saying(v, m.ask), el('div', { className: 'choices' }, ...m.pick.map((a, n) => button(a[0], () => say(n))), button(HUSH(), () => say(3), { className: 'owned' })));
}
function recall(v) { // 島上過了一晚以後，輕輕提起一次那個回答。選了先不說就不會再提
  if (v.slot && v.slot.act === 'nap') return ''; const t = STORY.TURNS.find(o => { const c = o.by === v.key && turnOf(o.id); return c && !c[2] && Date.now() >= CLOCK.dawn(c[1]); }); if (t) { const c = turnOf(t.id); c[2] = 1; save(); return t.pick[c[0]][2]; }
  const st = S.tale[v.key], q = v.tale.find(o => o.mind), a = q && q.mind.pick[st.m]; if (!a || st.me || Date.now() < CLOCK.dawn(st.mt)) return '';
  st.me = true; save(); return a[2];
}
const waiting2 = () => TELLERS.filter(v => nextOf(v.key)).map(v => v.key); // 有下一章的人
function tell(key, o, i, past) { // 一句一句播放劇情，最後選一個回答。past：這一句前面的小選擇已經選過了
  const tn = o.q.turn; if (tn && !past && tn.at === i) return askTurn(who(key), key === 'light' ? L('燈塔') : who(key).name, tn, () => tell(key, o, i, true));
  const v = who(key), { q, st } = o, text = fill(q.say[i]), end = i === q.say.length - 1, title = v ? v.name : L('燈塔');
  const finish = (pick, answer, scene) => {
    const before = waiting2(); st.p[st.ch] = pick; st.ch++; st.went = st.paid = false; st.n = 0; st.done = q.by || !v.plan ? Date.now() : 0; if (key === 'stone' && st.ch === 1) S.tower.t0 = Date.now(); if (q.gift) giveGift(q.gift); save(); planWait = 0; SFX.play(v && v.plan && allDone() && !S.light ? 'build' : 'done');
    const now = waiting2().filter(k => k === key || !before.includes(k)).map(k => who(k).name), more = v && nextOf(key);
    open(title, ...(scene ? [el('p', { className: 'read', textContent: scene })] : []), ...(answer ? [quote(v, fill(answer))] : []), ...(q.gift ? [el('h2', { textContent: L('收到的謝禮') }), ...giftRows(q.gift)] : []), ...(more && more.q.ask ? [el('p', { textContent: L`${v.name}還說：「${fill(more.q.ask)}」` })] : []),
      ...(now.length ? [el('p', { textContent: L`有話想跟你說的人：${now.join(L('、'))}。` })] : []), ...(v && v.plan && allDone() && !S.light ? [el('p', { textContent: L('七個人都說完了。西邊海岸的燈塔建好了，去看看吧。') })] : []), ...(st.done && nextStory() ? [el('p', { textContent: L('接下來的故事，要等島上天亮。') })] : []), ...(key === 'light' && heard('main', STORY.MAIN.length) ? [el('p', { textContent: L('第二部的故事說完了。石爺爺說，天亮以後他要去沙漠一趟。') })] : []), button(L('我知道了'), close, { className: 'wide' }));
  };
  const actions = !end ? [button(L('繼續'), () => tell(key, o, i + 1))] : q.pick ? q.pick.map(([t, a], n) => button(t, () => tn && tn.at >= q.say.length ? open(title, quote(v, fill(a)), okay(() => askTurn(v, title, tn, () => finish(n, '')), L('繼續'))) : finish(n, a))) : q.mind && st.m < 0 ? [button(L('繼續'), () => askMind(v, q, (a, scene) => finish(0, a, scene)))] : [button(L('點點頭'), () => finish(0, ''))];
  if (v) SFX.voice(v.key, text); open(title, quote(v, text), el('div', { className: 'choices' }, ...actions));
}
/* ---------- 阿海的釣魚課 ---------- */
function teach(v, i) {
  const last = i === STORY.LESSON.length - 1; SFX.voice(v.key, STORY.LESSON[i]);
  open(L`釣魚課 ${i + 1} / ${STORY.LESSON.length}`, saying(v, STORY.LESSON[i]), el('div', { className: 'choices' }, button(last ? L('開始練習') : L('繼續'), () => last ? practice() : teach(v, i + 1)), ...(last ? [button(L('再聽一次'), () => teach(v, 0), { className: 'owned' })] : [])));
}
function practice() { // 用阿海的竿子，沒有釣竿也能練習，拉竿的時間也比較長
  close(); let p = null; for (let i = 0; i < 16 && !p; i++) { const a = Math.PI / 2 + i * Math.PI / 8; p = castPoint(me.x + Math.cos(a) * 3, me.y + Math.sin(a) * 3); }
  if (!p) return toast(L('離水太遠了，走到長堤上再找阿海練習。'));
  me.sit = null; me.path = []; me.then = null; face(p.x - me.x, p.y - me.y); me.fish = newCast(p, { practice: true }); SFX.play('cast'); toast(L('竿子拋出去了，看著浮標。出現「！」就點一下畫面。'));
}

/* ---------- 蔬果研究所和寒帶作物研究所：只收突變作物，價錢一樣，共用一本圖鑑。種出來採收時就會記，不用賣掉 ---------- */
const wanted = () => { const list = Object.keys(MUT.TYPES).filter(t => t !== 'bolt'); return list[Math.floor(ART.hash(dayNumber(), 7, 510) * list.length)]; }; // 每天有一種突變比較值錢
const tradePrice = q => { return Math.round(MUT.value(q.m, q.g) * (MUT.types(q.m).includes(wanted()) ? 1.5 : 1)); };
const placeSpecial = i => S.things.length >= MAX_THINGS ? toast(L`最多擺 ${MAX_THINGS} 個，先收一些起來吧。`) : startBuild('item', null, 'crop', i);
const labTabs = (id, now) => { const tab = (name, act, on) => { const b = button(name, act); b.setAttribute('aria-pressed', on); return b; }; return el('div', { className: 'tabs' }, ...(id === 'snowlab' ? [tab(L('買入'), openCold, now === 'buy')] : []), tab(L('賣出'), () => openTrade(id), now === 'sell'), ...(id === 'trade' ? [tab(L('圖鑑'), () => openLab(id), now === 'book')] : inside ? [] : [tab(L('參觀'), () => enterLab())]), chatTab(storeOf(id))); };
function logLab(q, n = 1) { // 種出來就記進圖鑑。n 是 0 的時候只更新最高價，不多算一個
  topsNew = true; const b = q.b || S.name, p = tradePrice(q); let o = S.lab.find(r => r.m === q.m && r.b === b); if (!o) S.lab.push(o = { m: q.m, b, n: 0, p: -1, g: q.g }); o.n += n; if (p > o.p) { o.p = p; o.g = q.g; }
  museum = null; if (S.lab.length > MAX_LAB) S.lab.splice(S.lab.reduce((a, r, i) => r !== o && r.p < S.lab[a].p ? i : a, S.lab[0] === o ? 1 : 0), 1); // 放滿了，拿掉最便宜的
}
const soldLab = q => { const b = q.b || S.name, f = [...friends.values()].find(f => (f.was || []).includes(b)), now = f ? f.name : b; logLab(q, labBook().some(o => o.m === q.m && (o.b === b || o.b === now)) ? 0 : 1); }; // 賣掉的時候：採收時已經算過了，當天價錢比較高才更新
function firstLab() { // 以前賣掉才會記，把手上和擺出來的突變作物補進去，只有一次
  if (S.labbed || held) return; S.labbed = true; [...S.special, ...S.things, ...S.things.map(q => q.on), ...S.style.parts, ...S.inner.items, ...(USER ? [] : Object.values(shelf()).filter(q => q.c === 'sp').map(q => ({ m: q.k, g: q.g, b: q.b })))].forEach(q => { if (q && q.m && q.g) logLab(q); });
}
function openTrade(id = 'trade') {
  const title = storeOf(id), top = sheet.open && $('sheetTitle').textContent === title && sheet.dataset.tab === 'sell' ? sheet.scrollTop : 0, list = S.special.map((q, i) => ({ q, i, p: dearer(tradePrice(q)) })).sort((a, b) => b.p - a.p), loose = list.filter(d => !d.q.l), sum = loose.reduce((a, d) => a + d.p, 0);
  const all = button(L`全部賣掉，得到 ${sum}$`, () => { if (!all.dataset.sure) { all.dataset.sure = 1; all.textContent = L`確定賣掉 ${loose.length} 個？再按一次`; return; } loose.forEach(d => soldLab(d.q)); S.special = S.special.filter(q => q.l); bump('sell'); bump('lab'); setCoins(S.coins + sum); save(); openTrade(id); SFX.play('coin'); toast(L`全部賣出，得到 ${sum}$。`); }, { className: 'wide owned' });
  sheet.dataset.tab = 'sell'; open(title, labTabs(id, 'sell'), el('p', { textContent: L('這裡只收突變作物。越重越值錢，迷你的則是越輕越好。從第 2 種突變開始，每多一種，價錢就翻一倍。') }), el('p', { textContent: L`今天「${MUT.TYPES[wanted()]}」的作物，價錢多一半。` }),
    ...(list.length ? list.map(({ q, i, p }) => { const r = row('m:' + q.m, MUT.name(q.m), MUT.kilos(q.m, q.g), q.l ? null : button(L`賣 ${p}$`, () => { soldLab(q); bump('lab'); S.special.splice(i, 1); setCoins(S.coins + p); bump('sell'); save(); openTrade(id); SFX.play('coin'); toast(L`賣掉${MUT.name(q.m)}，得到 ${p}$。`); })); r.querySelector('.info').append(el('small', { textContent: L`種植者：${q.b || S.name}` + (q.l ? L('。上鎖了') : '') })); return lockOdd(q, r, () => openTrade(id)); }) : [el('p', { textContent: L('你還沒有突變作物。天氣、營火和肥料都會讓作物在長大時突變，收成時也可能掉出突變種子。') })]), ...(loose.length > 1 ? [all] : []));
  sheet.scrollTop = top;
}
function labBook() { // 全家種出過的突變作物，同一種、同一個人種的合在一起
  const all = new Map(), people = [S, ...friends.values()], now = new Map(people.flatMap(f => (f.was || []).map(q => [q, f.name]))); people.forEach(f => now.delete(f.name)); // 改過名字的人，以前種的也算在新名字
  [sharedLab(S.lab.length < 100 ? 0 : JSON.stringify(helloBase()).length), ...[...friends.values()].map(f => f.lab || [])].forEach(list => list.forEach(q => {
    const b = now.get(q.b) || q.b, key = q.m + '\n' + b, o = all.get(key); if (!o) all.set(key, { ...q, b }); else { o.n += q.n; if (q.p > o.p) { o.p = q.p; o.g = q.g; } } }));
  return [...all.values()].sort((a, b) => b.p - a.p || (a.b < b.b ? -1 : a.b > b.b ? 1 : 0));
}
function labRank() { // 每個人在圖鑑裡佔有幾種：同一種突變，收購價最高的那一顆是誰種的，就算誰的
  const out = new Map([S, ...friends.values()].map(q => [q.name, { name: q.name, top: 0, kinds: 0, n: 0 }])), of = b => { if (!out.has(b)) out.set(b, { name: b, top: 0, kinds: 0, n: 0 }); return out.get(b); };
  labBook().forEach(q => { const o = of(q.b); o.kinds++; o.n += q.n; }); bestLab().forEach(q => of(q.b).top++);
  const list = [...out.values()].sort((a, b) => b.top - a.top || b.kinds - a.kinds || b.n - a.n); list.forEach((q, i) => { const p = list[i - 1]; q.rank = p && p.top === q.top && p.kinds === q.kinds && p.n === q.n ? p.rank : i + 1; }); return list;
}
let labAt = null, labTimer = 0; // 圖鑑正開著的那一頁
function freshLab() { clearTimeout(labTimer); labTimer = setTimeout(() => { if (sheet.open && $('labBook')) openLab(...labAt); }, 300); } // 家人有新紀錄，開著的圖鑑跟著更新
function openLab(id = 'trade', who = '', show = 30) { // 圖鑑：收到哪些突變作物、數值，還有是誰種的
  const title = storeOf(id), same = sheet.open && $('sheetTitle').textContent === title && sheet.dataset.tab === 'book' + who, top = same ? sheet.scrollTop : 0, all = labBook(), list = who ? all.filter(q => q.b === who) : all, names = [...new Set(all.map(q => q.b))];
  const total = bestLab().length, pick = (name, b) => { const q = button(name, () => openLab(id, b)); q.setAttribute('aria-pressed', b === who); return q; };
  labAt = [id, who, show]; sheet.dataset.tab = 'book' + who; open(title, labTabs(id, 'book'), el('p', { id: 'labBook', textContent: all.length ? L`一共種出 ${new Set(list.map(q => q.m)).size} 種突變作物，總共 ${list.reduce((a, q) => a + q.n, 0)} 個。採收時就會記在這裡，不用賣掉，家人種的也算。` : L('還沒有種出突變作物。採收以後，就會記在這裡。') }),
    ...(all.length && !who ? [el('h2', { textContent: L('排名') }), el('p', { textContent: L('同一種突變作物，收購價最高的那一顆是誰種的，那一種就由誰佔有。') }),
      ...labRank().map(q => { const r = plain(`${q.rank}. ` + (q.name === S.name ? L`${q.name || L('島民')}（你）` : q.name || L('島民')), L`佔有 ${q.top} 種，圖鑑的 ${Math.round(q.top / total * 100)}%`); r.querySelector('.info').append(el('small', { textContent: q.n ? L`種出過 ${q.kinds} 種，一共 ${q.n} 個` : L('還沒有種出突變作物') })); return r; })] : []),
    ...(names.length > 1 ? [el('h2', { textContent: L('看誰種的') }), el('div', { className: 'quick picks' }, pick(L('全部'), ''), ...names.map(n => pick(n || L('島民'), n)))] : []),
    ...list.slice(0, show).map(q => { const r = row('m:' + q.m, MUT.name(q.m), L`種植者：${q.b || L('島民')}`); r.querySelector('.info').append(el('small', { textContent: L`重 ${MUT.kilos(q.m, q.g)}，最高收購價 ${q.p}$` }), el('small', { textContent: L`${L`${MUT.traits(q.m).length} 種突變`}，${L`種出過 ${q.n} 個`}` })); return r; }),
    ...(list.length > show ? [button(L`再看 ${Math.min(30, list.length - show)} 個`, () => openLab(id, who, show + 30), { className: 'wide owned' })] : []));
  sheet.scrollTop = top;
}
/* 吃了食物的效果：畫面左邊的小圖示和剩下的時間（時:分） */
let boostsNow = '';
function showBoosts() {
  const list = Object.keys(LIFE.BOOST).filter(boosted).map(k => { const m = Math.ceil((S.boost[k] - Date.now()) / MIN); return [k, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`]; }), now = list.join(); if (now === boostsNow) return; boostsNow = now;
  $('boosts').replaceChildren(...list.map(([k, time]) => { const b = el('button', { type: 'button', title: LIFE.BOOST[k], onclick: () => { toast(L`${LIFE.BOOST[k]}：還有 ${duration(S.boost[k] - Date.now())}`); canvas.focus(); } }, el('img', { src: icons['up_' + k], alt: '' }), el('span', { textContent: time })); b.setAttribute('aria-label', L`${LIFE.BOOST[k]}：還有 ${duration(S.boost[k] - Date.now())}`); return b; }));
}
setInterval(showBoosts, 1000);
function eat(k) { tickNature(); const d = EATS[k], mins = Math.round(d.mins * (1 + .25 * power('meal'))), longer = d.boost.every(b => (S.boost[b] || 0) >= Date.now() + mins * MIN); // 重複的效果不疊加，只算最高的，時間留最久的
  if (!(--S.bag[k])) delete S.bag[k]; d.boost.forEach(b => { S.boost[b] = Math.max(S.boost[b] || 0, Date.now() + mins * MIN); }); save(); close(); showBoosts(); me.heart = performance.now() + 1600; toast(longer ? L`吃了${d.name}。同樣的效果已經有了，不會疊加，時間也沒有變長。` : L`吃了${d.name}！${d.boost.map(b => LIFE.BOOST[b]).join(L('、'))}，維持 ${mins} 分鐘。`); }

/* ---------- 旅行商人：牽著駱駝在島上走，每個白天來一次，待在同一個地方，天黑就離開 ----------
   地點用時間算，家人看到的都一樣；貨是每個人各自隨機抽的，記在 S.trade：{ n 哪一個白天, list 突變種子, got 買走的 } */
const STOPS = [[L('沙漠綠洲'), 88, -37.5], [L('小鎮的聖誕樹廣場'), 14, 13.5], [L('金字塔前面'), 104, -46], [L('城堡前面'), 166.5, -40], [L('北邊的長堤旁'), 22, -94], [L('綿羊牧場旁'), 51, 23], [L('沙漠的岩石拱門'), 77, -44], [L('漁港'), 84, 45], [L('大湖旁邊'), 62, 6], [L('西邊的長堤旁'), -8, 11.5], [L('雞舍旁'), 17, -6]];
const TRADER_SAYS = { hello: [L('{n}！你來得正好，駱駝剛把貨放下來。'), L('遠方來的種子，{n}，過來看看。'), L('風把我吹來這裡，也把好種子吹來了。')], calls: [L('突變種子，只有這幾顆！'), L('走過路過，看看種子。'), L('駱駝說牠餓了。')],
  tales: [L('我走過七座沙漠。最後一座最小，就是這座島上的，可是只有這裡有人請我喝蘿蔔湯。'), L('牠叫「慢慢」。我取名字的時候，牠剛好走得很慢。後來一直都很慢。'), L('種子不會說話，可是搖一搖，聲音不一樣的，就是會突變的。……好啦，其實我是用猜的。'), L('我每天只選一個地方擺攤，天黑就收。不是客人不好，是慢慢怕黑。'), L('蔬果研究所的老闆跟我買過一顆彩虹種子，種出來以後，整整一個禮拜沒睡覺。')] };
const trader = { id: 'trader', key: '沙沙', name: L('沙沙'), kind: 'trader', x: 0, y: 0, path: [], trail: [], wait: 3000, face: 1, phase: 0 }, pack = { kind: 'packcamel', x: 0, y: 0, face: 1, phase: 0 };
const trip = () => CLOCK.night() ? 0 : Math.floor(Math.round((Date.now() + CLOCK.left()) / 36e5) / CLOCK.LEN), /* 白天的編號，同一個白天都一樣；晚上是 0 */ stopOf = n => { const i = q => Math.floor(ART.hash(q, 3, 813) * STOPS.length), a = i(n); return STOPS[a === i(n - 1) ? (a + 1) % STOPS.length : a]; };
function tickTrader(dt) {
  const n = trip(), v = trader, inside = (x, y) => walkable(Math.floor(x), Math.floor(y)), jump = () => { [v.x, v.y] = v.spot; v.path = []; v.trail = []; pack.x = v.x - 1.8; pack.y = v.y; if (!inside(pack.x, pack.y) && inside(v.x + 1.8, v.y)) pack.x = v.x + 1.8; pack.face = Math.sign(v.x - pack.x); };
  v.away = !n; if (v.away) { v.turn = 0; v.path = []; v.say = null; return; }
  if (v.turn !== n) {
    const first = v.turn === undefined, [name, x, y] = stopOf(n); v.turn = n; v.stop = name; v.spot = placeFor(v, [x, y]);
    jump();
    if (S.name) setTimeout(() => news(L`旅行商人${v.name}牽著駱駝到了${name}，帶來新的突變種子。`), first ? 14000 : 0);
  }
  if (!inside(v.x, v.y)) { v.spot = placeFor(v, v.spot); jump(); }
  const d = Math.hypot(v.x - me.x, v.y - me.y);
  if (d < 1.7 || (me.then && me.then.villager === v)) { v.phase = 0; if (Math.abs(me.x - v.x) > .1) v.face = Math.sign(me.x - v.x); }
  else if (v.path.length) {
    const p = v.path[0]; if (!inside(p.x, p.y)) v.path = []; else { if (Math.abs(p.x - v.x) > .1) v.face = Math.sign(p.x - v.x); v.phase += dt * .009; const l = v.trail[v.trail.length - 1]; if (!l || Math.hypot(l[0] - v.x, l[1] - v.y) > .3) v.trail.push([v.x, v.y]); if (step(v, p.x, p.y, dt * .0026)) v.path.shift(); if (!v.path.length) { v.phase = 0; v.wait = 6000 + Math.random() * 9000; } }
  } else if ((v.wait -= dt) < 0) { v.wait = 2000; const x = Math.floor(v.spot[0] + Math.random() * 9 - 4), y = Math.floor(v.spot[1] + Math.random() * 5 - 2); if (WORLD.inWorld(x, y) && seen[WORLD.index(x, y)] && !WORLD.inLot(x, y)) { const p = pathTo(v, x + .5, y + .5); if (p.length < 12) v.path = p; } }
  if (v.trail.length && Math.hypot(v.x - pack.x, v.y - pack.y) > 1.8) { const [x, y] = v.trail[0]; if (Math.abs(x - pack.x) > .1) pack.face = Math.sign(x - pack.x); pack.phase += dt * .008; if (step(pack, x, y, dt * .0029)) v.trail.shift(); } else pack.phase = 0; // 駱駝跟著他走過的路
  if (d < 6 && !v.path.length && !(v.say && v.say.until > performance.now()) && Math.random() < dt / 12000) speak(v, one(TRADER_SAYS.calls));
}
function drawTrader(things) {
  if (trader.away) return; const t = performance.now(), v = trader;
  things.push([pack.y + .35, () => { shadow(pack.x, pack.y + .3, 13, 3); stamp(ART.beast('packcamel', pack.face < 0, Math.floor(pack.phase) % 2), pack.x, pack.y + .4); if (pack.heart > t) stamp(P.heart, pack.x, pack.y - 2.3); }]);
  things.push([v.y + .35, () => {
    shadow(v.x, v.y + .3, 6, 2); const a = [Math.round(v.x * 16) - ox, Math.round((v.y - .4) * 16) - oy], b = [Math.round((pack.x + pack.face * 1.1) * 16) - ox, Math.round((pack.y - 1.65) * 16) - oy], m = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 1);
    if (m < 60) { c.fillStyle = '#6b3a20'; for (let i = 0; i <= m; i++) c.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / m), Math.round(a[1] + (b[1] - a[1]) * i / m + Math.sin(Math.PI * i / m) * 4), 1, 1); } // 牽著的繩子
    stamp(ART.beast('trader', v.face < 0, Math.floor(v.phase) % 2), v.x, v.y + .4);
    if (S.trade.n !== trip() && !(v.say && v.say.until > t)) mark(P.coin, v.x, v.y - 1.45);
  }]);
}
function cleanTrade(d) { // 讀存檔時就會用到，所以要寫成 function
  const list = d && Array.isArray(d.list) ? d.list.filter(id => typeof id === 'string' && MUT.parse(id)).slice(0, 5) : []; return list.length ? { n: int(d.n, 0, 1e9, 0), list, got: Array.isArray(d.got) ? d.got.filter(i => int(i, 0, 4, -1) >= 0) : [] } : { n: 0, list: [], got: [] }; }
const seedWorth = id => { const { s } = MUT.parse(id), w = s ? MUT.SIZE[s].w : [1, 1]; return MUT.value(id, (w[0] + w[1]) / 2); }; // 種出來的那一顆大約值多少
function seedCost(id) { const d = ITEMS[MUT.parse(id).k], v = (d.was ? seedWorth(id) / (d.price * d.n) * d.was : Math.round(seedWorth(id) * (d.base || d.price) / d.price) * (d.again ? 3 : .6)) + d.cost, step = v < 100 ? 5 : v < 1000 ? 10 : v < 1e4 ? 100 : 1000; return Math.ceil(v / step) * step; } // 收一次的賣六成；會一直結果的用調整前的果實價錢算，種子不會跟著變貴
function tradeStock() { // 今天的貨：5 種不同的作物，越稀有的越少見，每樣只有 1 個
  if (S.trade.n === trip()) return S.trade; const pool = Object.keys(ITEMS), list = [], weight = k => ITEMS[k].rare > 7 ? 0 : has(ART.RARE, k) ? .22 : [10, 9, 8, 6, 4, 2.5, 1, .4][ITEMS[k].rare]; // 燈塔的 10 種非常少見：大約一週遇到 1 次
  while (list.length < 5) { let r = Math.random() * pool.reduce((a, k) => a + weight(k), 0), i = 0; while (i < pool.length - 1 && (r -= weight(pool[i])) > 0) i++; list.push(MUT.roll(pool.splice(i, 1)[0])); }
  S.trade = { n: trip(), list: list.sort((a, b) => seedCost(a) - seedCost(b)), got: [] }; save(); return S.trade;
}
const seedPay = id => Math.max(1, Math.floor(seedCost(id) * .2)); // 沙沙收突變種子的價錢：他賣的兩成
function openTrader(text, tab = 'buy') {
  if (!trip()) { if (sheet.open) close(); return toast(L`天黑了，${trader.name}回去休息了。天亮後會再來。`); }
  const q = tradeStock(), n = q.n, top = sheet.open && $('sheetTitle').textContent === L('旅行商人') && sheet.dataset.tab === 'trader' + tab ? sheet.scrollTop : 0, tabs = el('div', { className: 'tabs' }, ...[['buy', L('買入')], ['sell', L('賣出')]].map(([k, t]) => { const b = button(t, () => openTrader(text, k)); b.setAttribute('aria-pressed', k === tab); return b; })); sheet.dataset.tab = 'trader' + tab; if (!text) { text = fill(one(TRADER_SAYS.hello)); SFX.voice(trader.key, text); }
  const buy = i => { if (n !== trip()) { openTrader(L('新的一天，這是新的一批種子。')); return; } const id = q.list[i], cost = seedCost(id); if (q.got.includes(i) || S.coins < cost) return; q.got.push(i); setCoins(S.coins - cost); S.mut[id] = (S.mut[id] || 0) + 1; save(); SFX.play('buy'); openTrader(L('好眼光！記得澆水。')); toast(L`買了${MUT.name(id)}${has(TREES, MUT.parse(id).k) ? L('樹苗') : L('種子')}，放進背包了。`); };
  if (tab === 'sell') {
    const sell = (id, m) => { if (!trip()) return openTrader(); if (!(S.mut[id] >= m) || S.lock['mut:' + id]) return; const got = seedPay(id) * m; if (!(S.mut[id] -= m)) delete S.mut[id]; setCoins(S.coins + got); save(); SFX.play('coin'); openTrader(L('這顆種子，我會帶去很遠的地方。'), 'sell'); toast(L`賣出，得到 ${got}$。`); };
    const rows = Object.keys(S.mut).sort((a, b) => seedPay(b) - seedPay(a)).map(id => { const name = MUT.name(id) + (has(TREES, MUT.parse(id).k) ? L('樹苗') : L('種子')), m = S.mut[id], on = !!S.lock['mut:' + id], pair = (m > 1 ? [1, m] : [1]).map(a => { const b = button(a === 1 ? L`賣 1 個 ${seedPay(id)}$` : L`全賣 ${seedPay(id) * a}$`, () => sell(id, a), a === 1 && m > 1 ? { className: 'owned' } : {}); b.setAttribute('aria-label', L`賣 ${a} 個${name}，${seedPay(id) * a} 島幣`); return b; });
      return lockRow('mut:' + id, row('m:' + id, `${name} × ${m}`, on ? L('上鎖了，要賣的話先解鎖') : '', on ? null : el('div', { className: 'pair' }, ...pair)), name, () => openTrader(text, 'sell')); });
    open(L('旅行商人'), tabs, saying(trader, text), el('p', { textContent: L`你有 ${S.coins}$。突變種子都收，價錢是他賣的兩成。` }), ...(rows.length ? rows : [el('p', { textContent: L('你沒有突變種子。') })])); sheet.scrollTop = top; return;
  }
  open(L('旅行商人'), tabs, saying(trader, text), el('p', { textContent: L`你有 ${S.coins}$。每樣只有 1 個，${duration(CLOCK.left())}後天黑，他就會離開。下一個白天會帶新的種子來。` }),
    ...q.list.map((id, i) => { const k = MUT.parse(id).k, d = ITEMS[k], tree = has(TREES, k), cost = seedCost(id), sold = q.got.includes(i), name = MUT.name(id) + (tree ? L('樹苗') : L('種子')), b = button(sold ? L('賣完了') : L`買 ${cost}$`, () => buy(i), { disabled: sold || S.coins < cost }); b.setAttribute('aria-label', sold ? L`${name}，賣完了` : L`買${name}，${cost} 島幣`);
      const r = row('m:' + id, name, L`${duration(d.grow)}長大，${d.again ? L`${d.times ? L`可以採收 ${d.times} 次，` : ''}每次有 1 顆是這種突變，大約值 ${seedWorth(id)}$` : L`大約值 ${seedWorth(id)}$`}`, b); if (sold) r.classList.add('sold'); return r; }),
    button(L('聊聊旅行的事'), () => { trader.told = ((trader.told === undefined ? -1 : trader.told) + 1) % TRADER_SAYS.tales.length; const say = TRADER_SAYS.tales[trader.told]; SFX.voice(trader.key, say); openTrader(say); }, { className: 'wide owned' })); sheet.scrollTop = top;
}

/* ---------- 城堡：每天想要一樣東西，價錢比較好 ---------- */
function castleOrder() {
  const n = dayNumber(), pool = [['egg', 4], ['milk', 3], ['strawberry', 6], ['corn', 4], ['pumpkin', 2], ['tomato', 5], ['sardine', 3], ['crucian', 3], ['bream', 1], ['cake', 1], ['soup', 2]], [k, need] = pool[Math.floor(ART.hash(n, 99, 400) * pool.length)];
  return { k, need, pay: Math.round((has(MEALS, k) ? MEALS[k].cost : (ITEMS[k] || LIFE.ALL[k]).price) * need * 1.8) + 80 };
}
function openCastle() {
  const q = castleOrder(), n = stock(q.k), done = S.castle === today();
  open(L('城堡廚房'), el('p', { textContent: L('廚師胡椒：「歡迎！今天的菜單已經想好了，只差一樣東西。」') }), el('h2', { textContent: L('城堡廚房今天想要') }),
    done ? el('p', { textContent: L('今天的東西已經收到了，謝謝你！明天廚房會想要別的。') })
      : lockNote(row(q.k, L`${nameOf(q.k)} ${q.need} 個`, L`你有 ${n} 個，謝禮 ${q.pay} 島幣`, button(L('送出'), () => useAll(L('城堡廚房'), { [q.k]: q.need }, 0, [], () => { if (S.castle === today()) return openCastle(); if (!(S.bag[q.k] -= q.need)) delete S.bag[q.k]; S.castle = today(); setCoins(S.coins + q.pay); save(); openCastle(); toast(L`城堡送你 ${q.pay} 島幣。`); }), { disabled: n < q.need })), { [q.k]: q.need }));
}
function greeting(v) { // 看時間、進度和周圍的情況，挑一句適合的話
  const h = CLOCK.hour(), st = S.tale[v.key], out = [];
  if (v.slot && v.slot.act === 'nap') out.push(v.slot.tell);
  else {
    out.push(...v.lines, h < 11 ? L('早安，今天有什麼打算？') : h < 17 ? L('下午的風好舒服。') : L('天快黑了，回家的路上小心。'));
    const ready = S.fields.flatMap(f => f.plots.filter(p => p && ripe(p, f.wet))), dry = S.fields.some(f => f.plots.some(Boolean) && !isWet(f.wet));
    if (ready.length) out.push(L`我經過你的田，${CROPS[ready[0].k].name}已經熟了喔。`, L`你的${CROPS[ready[0].k].name}長得真好。`);
    if (dry) out.push(L('你有一塊田的土乾了，記得去澆水。'));
    if (S.style.parts.length > 9) out.push(L('你的房子佈置得好漂亮，我每次經過都會多看兩眼。'));
    if (S.things.length > 4) out.push(L('你在島上擺了好多東西，越來越熱鬧了。'));
    if (bestTool('axe') && !bestTool('pick')) out.push(L('有斧頭了，下一個就做十字鎬吧，可以採金屬。'));
    const pal = [...friends.values()].find(f => f.on); if (pal) out.push(L`今天${pal.name}也在島上，真開心。`);
    if (st.bond > 5) out.push(L('跟你聊天，好像變成我每天的習慣了。'));
    if (S.light) out.push(...STORY.FINALE.lines, ...STORY.FINALE.lines);
  }
  const list = out.filter(q => q !== v.last); return fill(v.last = one(list.length ? list : out));
}
const placeName = v => v.path.length && !v.folk ? L('正要去下一個地方') : v.slot ? v.slot.doing : L('在散步');
const seedy = k => { const id = k.startsWith('m:') ? k.slice(2) : k.slice(5), kind = k.startsWith('m:') ? MUT.parse(id).k : id; return [kind, (k.startsWith('m:') ? MUT.name(id) : ITEMS[id].name) + (has(TREES, kind) ? L('樹苗') : L('種子'))]; };
const HOLY_SEED = 'm:' + MUT.only('pumpkin', 'holy'), giftName = k => k === 'coins' ? L('島幣') : /^(m:|seed_)/.test(k) ? seedy(k)[1] : nameOf(k), giftText = g => Object.entries(g).map(([k, n]) => `${giftName(k)} ${n}`).join(L('、'));
function giveGift(g) { Object.entries(g).forEach(([k, n]) => { if (k === 'm:holy') k = HOLY_SEED; if (k.startsWith('seed_')) S.seeds[k.slice(5)] = (S.seeds[k.slice(5)] || 0) + n; else if (k.startsWith('m:')) S.mut[k.slice(2)] = (S.mut[k.slice(2)] || 0) + n; else if (has(BREW, k) || CRAFT.has('place', k)) S.goods[k] = (S.goods[k] || 0) + n; else put(k, n); }); } // 故事的謝禮
const giftRows = g => Object.entries(g).map(([k, n]) => [k === 'm:holy' ? HOLY_SEED : k, n]).map(([k, n]) => row(k, `${giftName(k)} × ${n}`, '')); // 一樣一行，有圖
const OLD_GIFTS = ['呱呱:3', '栗子:3', '雪球:3', '小橘:3', '阿布:3', '楓糖:3']; // 以前就有謝禮的章節，只補沒給過的
function backPay() { // 以前就聽過的章節，補發新增的謝禮，只有一次
  if (S.gifted || held) return; S.gifted = 1; const got = {}; let n = 0;
  const add = (g, old) => { n++; Object.entries(g).forEach(([k, m]) => { if (!old || !['coins', 'stone', 'plank', 'ingot', 'sand'].includes(k)) got[k] = (got[k] || 0) + m; }); };
  TELLERS.forEach(v => v.tale.slice(0, S.tale[v.key].ch).forEach((q, i) => add(q.gift, OLD_GIFTS.includes(`${v.key}:${i}`)))); STORY.MAIN.slice(0, S.tale.main.ch).forEach((q, i) => { if (i < 4) add(q.gift); else { const { coins, ...rest } = q.gift; add({ coins: coins - 3000, ...rest }); } });
  if (!n) return; giveGift(got); save(); const show = () => { if (sheet.open || busy() || starting) return setTimeout(show, 3000); SFX.play('done'); open(L('補發的謝禮'), el('p', { textContent: L`故事現在每一章都有謝禮。你已經聽過 ${n} 章，這些是補給你的，都放進背包了。` }), ...giftRows(got), button(L('我知道了'), close, { className: 'wide' })); }; setTimeout(show, 3000);
}
const LAMP_GIFT = { twinpot: 1 };
function lampPay() { // 以前就點亮燈塔的人，補送配種盆栽，只有一次
  if (!S.light || S.potted || held) return; S.potted = true; giveGift(LAMP_GIFT); save();
  const show = () => { if (sheet.open || busy() || starting) return setTimeout(show, 3000); SFX.play('done'); open(L('點亮燈塔的謝禮'), el('p', { textContent: L('現在完成第一部故事會送配種盆栽。你已經點亮燈塔了，這是補給你的，放進背包了。') }), ...giftRows(LAMP_GIFT), button(L('我知道了'), close, { className: 'wide' })); }; setTimeout(show, 3000);
}
function openLight() {
  const F = STORY.FINALE, p = textContent => el('p', { textContent }), home = heard('main', STORY.MAIN.length);
  if (S.light) return open(L('燈塔'), p(shopOpen() ? STORY.TOWER.away : home ? F.home : F.after), ...tellKids('light', openLight), button(L('燈塔商店'), () => openTower(), { className: 'wide' }), button(L('再看一次點燈那天'), () => finale(0), { className: 'wide owned' }));
  if (!allDone()) return open(L('燈塔'), p(F.wait), ...VILLAGERS.map(v => plain(v.name, S.tale[v.key].ch ? L`聽過 ${S.tale[v.key].ch} / ${v.tale.length} 章` : L('待續'))));
  open(L('燈塔'), p(F.ready), button(L('點亮燈塔'), () => { S.light = true; S.potted = true; giveGift(LAMP_GIFT); save(); SFX.play('sparkle'); finale(0, openTower, LAMP_GIFT); }, { className: 'wide' }));
}
/* 燈塔商店：聽完第一部的人才能買。神話以上的種子常常有貨，還有配種盆栽和肥料熔煉爐 */
const TOWER_SEEDS = { 4: { odds: .9, lo: 1, hi: 3 }, 5: { odds: 1, lo: 1, hi: 2 }, 6: { odds: .9, lo: 1, hi: 1 }, 7: { odds: .5, lo: 1, hi: 1 } };
function smelterRow() { // 肥料熔煉爐：要交材料和島幣，不限存貨，每人 1 座
  const d = GOODS.smelter, full = owns('smelter') >= d.max, b = button(full ? L('買滿了') : L`買 ${d.shop}$`, () => {
    if (owns('smelter') >= d.max) return; useAll(L`買${d.name}`, d.cost, d.shop, d.odd, () => { pay(d.cost); setCoins(S.coins - d.shop); S.goods.smelter = (S.goods.smelter || 0) + 1; save(); SFX.play('buy'); openTower(); toast(L`買了${d.name}！在「建造」可以擺出來。`); });
  }, { disabled: full }); if (!full) tone(b, enough(d.cost, d.shop) && !matchOdd(d.odd, true).includes(-1)); b.setAttribute('aria-label', full ? L('買滿了') : L`買${d.name}，${d.shop} 島幣`);
  const r = row('smelter', d.name, d.note + (full ? '' : L`。需要${[needText(d.cost), ...oddLack(d.odd).map(q => `${q[1]} ${q[2]}`)].join(L('、'))}` + (oddUse(d.odd) ? L('。') + oddUse(d.odd) : '')), b); return full ? r : lockNote(r, d.cost, d.odd);
}
const GEM = 24000, GEMS = { odds: 1, lo: 15, hi: 15, exact: true }, gemLeft = () => stockOf('l_sapphire', GEMS); // 燈塔的藍寶石一顆賣多少，每次進貨幾顆
function gemRow() { // 買了只改數字，不重畫整頁，畫面才不會跳
  const name = nameOf('sapphire'), r = row('sapphire', name, '', el('div', { className: 'pair' }, ...[1, 5].map(() => {
    const b = button('', async () => { const n = b.n; if (lacking(L`買${name}`, {}, GEM * n) || !await takeStock('l_sapphire', n, GEM * n)) return; setCoins(S.coins - GEM * n); S.mats.sapphire = stock('sapphire') + n; save(); SFX.play('buy'); if (sheet.open && $('gemrow')) towerPaid(); toast(L`買了 ${n} 個${name}。`); }); return b;
  }))); r.id = 'gemrow'; r.querySelector('small').className = 'stock'; return r;
}
function paintGem() { // 剩不到 5 個的時候，第二個按鈕就是剩下的全部
  const r = $('gemrow'), left = gemLeft(), own = stock('sapphire'), name = nameOf('sapphire'); r.classList.toggle('sold', !left); r.querySelector('small').textContent = (left ? L`存貨 ${left} 個` : L('目前沒有貨')) + (own ? L`，你有 ${own} 個` : '');
  r.querySelectorAll('button').forEach((b, i) => { const n = b.n = i ? Math.min(5, left) : 1; b.hidden = i > 0 && left < 2; b.disabled = !left; b.textContent = left ? L`買 ${n} 個 ${GEM * n}$` : L('等補貨'); b.setAttribute('aria-label', left ? L`買 ${n} 個${name}，${GEM * n} 島幣` : L`${name}，等補貨`); tone(b, !left || S.coins >= GEM * n); });
}
function toolRow(k, again) { // 店裡賣的工具：交材料、突變作物和島幣，一種一把
  const d = GOODS[k], own = !!S.tools[k], b = button(own ? L('已經有了') : L`買 ${d.shop}$`, () => {
    if (S.tools[k]) return; useAll(L`買${d.name}`, d.cost, d.shop, d.odd, () => { pay(d.cost); setCoins(S.coins - d.shop); S.tools[k] = 1; save(); SFX.play('buy'); again(); toast(L`買了${d.name}！`); });
  }, { disabled: own }); if (!own) tone(b, enough(d.cost, d.shop) && !matchOdd(d.odd, true).includes(-1)); b.setAttribute('aria-label', own ? L`${d.name}，已經有了` : L`買${d.name}，${d.shop} 島幣`);
  const r = row(k, d.name, d.note + (own ? '' : L`。需要${[needText(d.cost), ...oddLack(d.odd).map(q => `${q[1]} ${q[2]}`)].join(L('、'))}` + (oddUse(d.odd) ? L('。') + oddUse(d.odd) : '')), b); return own ? worn(k, r) : lockNote(r, d.cost, d.odd);
}
const toolsAt = at => Object.keys(RECIPES.tool.items).filter(k => GOODS[k].at === at), towerRows = () => [smelterRow(), ...toolsAt('light').map(k => toolRow(k, openTower))]; let towerList = [];
function towerPaid() { // 錢和藍寶石變了：只換有變的地方
  const top = sheet.scrollTop; towerList = towerRows().map((r, i) => { const old = towerList[i]; if (old.isEqualNode(r)) return old; old.replaceWith(r); return r; });
  $('purse').textContent = L`你有 ${S.coins}$（島幣）`; body.querySelectorAll('.pair button').forEach(b => { if (b.lot) b.disabled = S.coins < b.lot; }); paintGem(); sheet.scrollTop = top;
}
function openTower() {
  if (!S.light) return openLight(); const top = sheet.open && $('gemrow') ? sheet.scrollTop : 0, item = (k, cost, r, sub, box, max) => { const left = stockOf('l_' + k, r); return { key: 'l_' + k, pic: k, name: nameOf(k), sub, cost, left: max ? Math.min(left, Math.max(0, max - owns(k))) : left, own: box === S.bag ? S.bag[k] : max ? owns(k) : S.goods[k], add: n => { box[k] = (box[k] || 0) + n; } }; };
  const buy = [item('twinpot', GOODS.twinpot.shop, { odds: 1, lo: 1, hi: 2 }, GOODS.twinpot.note, S.goods, GOODS.twinpot.max),
    item('lanternpot', 3000, { odds: 1, lo: 1, hi: 3 }, L`${EATS.lanternpot.boost.map(b => LIFE.BOOST[b]).join(L('、'))}，${EATS.lanternpot.mins} 分鐘`, S.bag), ...Object.entries(ITEMS).filter(([, d]) => d.rare > 3 && d.rare < 8).sort((a, b) => a[1].rare - b[1].rare || a[1].cost - b[1].cost).map(([k, d]) => seedLot(k, d, false, 'l_' + k, TOWER_SEEDS[d.rare]))];
  openStore(L('燈塔商店'), 'buy', [], openTower, buy, [], false);
  $('restock').after(el('p', { textContent: L('這裡有賣神話、稜彩、超凡的種子，還有藍寶石。') }), ...(towerList = towerRows())); body.append(gemRow()); paintGem(); sheet.scrollTop = top; // 全部放好才捲回原來的位置
}
function finale(i, back = close, gift = null) { // gift：第一次點燈的謝禮
  const F = STORY.FINALE, end = i === F.say.length - 1; open(L('燈塔'), el('p', { className: 'tale', textContent: fill(F.say[i]) }), ...(gift ? [el('h2', { textContent: L('收到的謝禮') }), ...giftRows(gift)] : []), el('div', { className: 'choices' }, button(end ? L('回到島上') : L('繼續'), () => end ? back() : finale(i + 1, back)))); }

/* ---------- 第三部：石爺爺的店和金字塔 ----------
   S.tower 記走到哪裡。每個房間的選擇（picks）只放在這台裝置，不存進雲端，光球有顏色以後就刪掉 */
const SLAB = { ancient: 1, sapphire: 13 }, SHOP_AT = [[109, -52], [94, -52]]; let shopAt = SHOP_AT[0];
const shopOpen = () => heard('main', STORY.MAIN.length) && doneAt('main', STORY.MAIN.length) <= Date.now(); // 第二部說完，等到天亮
const shopLot = () => ({ x: shopAt[0], y: shopAt[1], w: 5, h: 4, door: [2, 3], solid: [...Array(15).keys()].map(i => [i % 5, Math.floor(i / 5)]) }), shopDoor = () => [shopAt[0] + 2.5, shopAt[1] + 3.5];
const builtLots = () => [...myLots(), ...[...friends.values()].flatMap(f => [f.house && houseLot(f.house, f.style), ...f.fields, ...f.things, ...f.trees].filter(Boolean))]; // 大家蓋的東西
const AROUND = []; for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) AROUND.push([x, y]); AROUND.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
function placeHomes() { // 村民的家：想蓋的地方有人用了，就往旁邊找最近的空地。每個人算出來都一樣，不會動到玩家的東西
  const all = builtLots(), put = [], rest = [];
  const free = (x, y, d) => { const b = { x, y, w: d.w, h: d.h }; if (all.some(o => overlap(b, o)) || put.some(o => overlap({ x: x - 1, y: y - 1, w: d.w + 2, h: d.h + 2 }, o))) return false; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (!WORLD.buildable(x + i, y + j, j >= d.rows) || WORLD.reserved(x + i, y + j)) return false; return true; };
  const settle = (v, s) => { const { style, at } = v.place, d = HOUSE.dims(style); v.lot = s ? houseLot({ x: at[0] + s[0], y: at[1] + s[1] }, style) : null; v.door = s ? [v.lot.x + d.w / 2, v.lot.y + d.rows + .5] : null; if (s) put.push(v.lot); }; // 附近全滿了就先不蓋
  HOSTS.forEach(v => { if (free(...v.place.at, HOUSE.dims(v.place.style))) settle(v, [0, 0]); else rest.push(v); }); // 原本的位置能用的先蓋，不會被鄰居擠走
  rest.forEach(v => { const [x, y] = v.place.at, d = HOUSE.dims(v.place.style); settle(v, AROUND.find(([a, b]) => free(x + a, y + b, d))); });
}
function placeShop() { // 東邊有人蓋東西了，就開在金字塔的西邊
  if (!shopOpen()) return; const all = builtLots();
  shopAt = SHOP_AT.find(([x, y]) => !all.some(o => overlap({ x, y, w: 5, h: 4 }, o))) || SHOP_AT[0];
}
function stoneAt() { // 石爺爺的下一章什麼時候開始；條件還沒做到就是 null
  const st = S.tale.tower, q = STORY.TOWER.tale[st.ch], T = S.tower; if (!q || !heard('main', STORY.MAIN.length)) return null; if (!st.ch) return doneAt('main', STORY.MAIN.length); if (T.fl < q.floor) return null;
  const next = CLOCK.dawn(T.at); return q.floor === 1 ? next : q.floor === 2 ? Math.min(next, CLOCK.dawn(CLOCK.dawn(T.t0) + 1000)) : 0; // 每一層隔一個天亮。前面花比較久的話，第三天可以走完後面兩層
}
const stoneNow = () => { const t = stoneAt(); return t !== null && t <= Date.now() ? { q: STORY.TOWER.tale[S.tale.tower.ch], st: S.tale.tower } : null; };
const seekOld = zone => zone === 'ruin' && S.tale.tower.ch > 0 && S.tower.old < 2 && Math.random() < .02; // 石爺爺說要古腔棘魚以後，在海底遺跡有 2% 會釣到，釣到兩條就回到原本的機率
const NORTH = [99.5, -75.5], seaDue = () => { const o = stoneNow(); return !!o && !!o.q.sea && !o.st.went; }; // 沙漠北邊的海岸
function checkSea() { // 晚上帶光球走到北邊的海岸
  if (me.y > -71 || Math.abs(me.x - NORTH[0]) > 8 || S.tower.c < 0 || me.fish || !CLOCK.night() || !seaDue()) return; const { q, st } = stoneNow();
  me.path = []; me.then = null; st.went = true; save(); SFX.play('sparkle'); open(q.t, ...lines([q.sea]), okay());
}
const towerShut = () => S.tower.fl > 0 && S.tower.fl < 3 && S.tale.tower.ch <= S.tower.fl; // 下一層還不能走
const lines = list => list.map(t => el('p', { className: 'read', textContent: fill(t) })), okay = (act = close, text = L('我知道了')) => button(text, act, { className: 'wide' });
const petName = () => S.tower.n || L('光球'), orbPic = (n = S.tower.c) => el('img', { src: TOWER.orb(n).toDataURL(), alt: '', className: 'big' });
const goTo = (name, [x, y], act) => button(name, () => { leaveRoom(); close(); go({ x, y: y - 1, fx: x, fy: y, act }); }, { className: 'owned' }), pyramidDoor = () => [WORLD.PYRAMID[0], WORLD.PYRAMID[1] + .5];
const slabNeed = () => ({ i: matchOdd(['holy'], true)[0] });
function towerNow() { // 任務頁：第三部現在要做的事
  if (!shopOpen()) return []; const o = stoneNow(), T = S.tower, out = [];
  if (o) out.push(plain(STONE.name, todoDone(o.q, o.st) ? L('有話想跟你說') : L`還沒做到：${todo(o.q, o.st).map(d => `${d[0]} ${Math.min(d[1], d[2])}/${d[2]}`).join(L('、'))}`, seaDue() ? goTo(L('去海邊'), NORTH) : goTo(L('去找'), shopDoor(), () => openStone())));
  if (S.tale.tower.ch && !T.tab) { const { i } = slabNeed(); out.push(plain(L('合成古遺跡印記'), [...Object.entries(SLAB).map(([k, n]) => `${nameOf(k)} ${Math.min(stock(k), n)}/${n}`), `${oddName('holy')} ${i >= 0 ? 1 : 0}/1`].join(L('、')), goTo(L('去找'), shopDoor(), () => openStone()))); }
  if (T.tab && T.fl < 3 && !towerShut()) out.push(plain(L`金字塔第 ${T.fl === 2 && T.rm > 3 ? 4 : T.fl + 1} 層`, T.rm > 3 ? L('最後一層') : T.rm ? L`走過 ${T.rm} 個房間` : L('還沒走進去'), goTo(L('去找'), pyramidDoor(), openPyramid)));
  return out;
}
function openStone(text) { // 獅身人面像小店
  text = text || one(STORY.TOWER.shop); SFX.voice('波波', text); const o = stoneNow(), ready = o && todoDone(o.q, o.st), T = S.tower;
  const pick = (name, sub, act, more) => { const b = button('', act, more); b.append(el('b', { textContent: name }), el('small', { textContent: sub })); return b; };
  open(L('獅身人面像小店'), saying(STONE, text), el('div', { className: 'choices menu' },
    pick(L('故事'), ready ? L('有新的一章') : o ? L('有事想拜託你') : S.tale.tower.ch ? L('看聽過的故事') : L('待續'), openStoneTale, { disabled: !o && !S.tale.tower.ch, className: ready ? 'dot' : '' }),
    pick(L('夢幻果實種子'), L('五種別的店沒有的果實'), openDreams), pick(L('魚缸'), L('中型和大型'), () => openTankShop(['tankM', 'tankL'], openStone)), pick(L('合金工具'), L('鎬、斧和鏟'), openAlloy),
    pick(L('合成古遺跡印記'), T.tab ? L('已經做好了') : S.tale.tower.ch ? L('可以打開金字塔的門') : L('先聽石爺爺說故事'), openSlab, { disabled: T.tab || !S.tale.tower.ch })));
}
function openAlloy() { // 石爺爺賣的合金工具
  const top = sheet.open && $('sheetTitle').textContent === L('合金工具') ? sheet.scrollTop : 0;
  open(L('合金工具'), ...toolsAt('stone').map(k => toolRow(k, openAlloy)), button(L`回到${STONE.name}`, () => openStone(), { className: 'wide owned' })); showStock(); sheet.scrollTop = top;
}
function openDreams() { // 夢幻果實的種子，全島共用存貨
  openStore(L('夢幻果實種子'), 'buy', null, openDreams, Object.entries(ITEMS).filter(([, d]) => d.rare === 8).sort((a, b) => a[1].cost - b[1].cost).map(([k, d]) => seedLot(k, d, false, 'z_' + k)), [], false);
  $('restock').after(el('p', { textContent: L('這五種果實，別的店沒有賣。要種三天以上才會熟。') })); body.append(button(L`回到${STONE.name}`, () => openStone(), { className: 'wide owned' }));
}
function openStoneTale() {
  const o = stoneNow(), st = S.tale.tower; if (o && todoDone(o.q, o.st) && !todo(o.q, o.st).length) return tell('stone', o, 0);
  const past = STORY.TOWER.tale.slice(0, st.ch); open(L`${STONE.name}的故事`, ...tellKids('stone', openStoneTale), ...(past.length ? [el('h2', { textContent: L('聽過的故事') }), ...past.map((q, i) => plain(q.t, '', button(L('再看一次'), () => reread(STONE, q, st.p[i], openStoneTale), { className: 'owned' })))] : []), button(L`回到${STONE.name}`, () => openStone(), { className: 'wide owned' }));
}
function openSlab() { // 用三樣東西合成古遺跡印記
  const { i } = slabNeed(), T = S.tower; if (T.tab) return openStone();
  const b = button(L('合成'), () => {
    if (T.tab) return; useAll(L('合成古遺跡印記'), SLAB, 0, ['holy'], () => { pay(SLAB); T.tab = true; save(); SFX.play('sparkle');
    open(L('古遺跡印記'), el('img', { src: TOWER.seal.toDataURL(), alt: '', className: 'big' }), ...lines(STORY.TOWER.slab), okay(() => { close(); toast(L('古遺跡印記做好了。可以打開旁邊的金字塔。')); })); });
  }, { className: 'wide' }); tone(b, enough(SLAB) && i >= 0);
  open(L('古遺跡印記'), el('img', { src: TOWER.seal.toDataURL(), alt: '', className: 'big' }), el('p', { textContent: L('石爺爺教你怎麼合成。要準備三樣東西。') }), ...Object.entries(SLAB).map(([k, n]) => todoRow([`${nameOf(k)} ${n}`, stock(k), n, k, lockText({ [k]: n })])), row(oddPic('holy'), `${oddName('holy')} 1`, oddHint('holy') || L('哪一種作物都可以，要有聖光')), el('p', { textContent: L('古腔棘魚住在北邊的外海，很深的地方，這段時間比較常釣到。藍寶石要用十字鎬去挖，挖完要隔一天才會再長。') }), b, button(L`回到${STONE.name}`, () => openStone(), { className: 'wide owned' }));
}

/* ---------- 走進金字塔 ---------- */
let tw = null; const orbAt = { x: 0, y: 0, at: 0, still: 0, goal: null };
const PICKS = KEY + '-tower', picks = () => { try { const a = JSON.parse(localStorage.getItem(PICKS)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
function record(i, v) { const a = picks(); a[i] = v; try { localStorage.setItem(PICKS, JSON.stringify(a)); } catch (e) { /* 少記一筆沒關係 */ } }
const turnBy = k => STORY.TURNS.filter(t => t.axis === k && turnOf(t.id)).map(t => turnOf(t.id)[0]);
const sidesOf = k => { const a = picks(); return [...[0, 1, 2].map(f => a[f * 4 + k]).filter(v => v === 0 || v === 1), ...told5().filter(v => v >> 1 === k).map(v => v & 1), ...turnBy(k)]; }; // 這件事，每一次偏哪一邊：三個房間，再加上阿努比斯的問題和第二部的小選擇
function leaning() { // 比較多次的那一邊；一樣多的話，先看第二部的選擇，再看回答阿努比斯的那一次；換了裝置少了紀錄，就用名字決定
  const odd2 = [...S.name].reduce((n, ch) => n + ch.charCodeAt(0), 0); return [0, 1, 2, 3].map(k => { const got = sidesOf(k), sum = got.reduce((n, v) => n + v, 0), said = [...told5().filter(v => v >> 1 === k), ...turnBy(k)].pop(); return sum * 2 !== got.length ? +(sum * 2 > got.length) : said !== undefined ? said & 1 : (odd2 >> k) & 1; });
}
function openPyramid() {
  const T = S.tower, title = L('金字塔'), p = textContent => el('p', { textContent });
  if (!T.tab) return open(title, p(L('門關得很緊。門上有一個圓圓的洞，邊緣很整齊。')), ...(shopOpen() ? [p(L('石爺爺的店就在旁邊。他也許知道這是什麼。'))] : []), okay());
  if (towerShut()) { const w = stoneAt() - Date.now(); return open(title, p(w > 0 ? L`沙子還沒退下去。要等島上天亮，大約再 ${duration(w)}。` : L('沙子退下去了。下面很暗。先去石爺爺的店，他有東西要給你。')), okay()); }
  if (!T.fl && !T.rm && !picks().length) return open(title, el('img', { src: TOWER.seal.toDataURL(), alt: '', className: 'big' }), ...lines(STORY.TOWER.enter), okay(() => enterTower(), L('走進去'))); enterTower();
}
const roomNo = () => S.tower.fl > 2 ? 13 : S.tower.fl * 4 + S.tower.rm;
function enterTower(quiet) {
  if (sheet.open) close(); const i = roomNo(); if (!tw || tw.i !== i) tw = TOWER.begin(i); const r = TOWER.ROOMS[i]; if (r.kind === 'ask') tw.done = told5().length > 4;
  inside = { key: '#tower', id: '', hall: false, tower: true, at: performance.now() }; showTower(); stepIn(i > 12 ? r.name : L`第 ${Math.floor(i / 4) + 1} 層　${r.name}`); Object.assign(orbAt, { x: ro.x + .9, y: ro.y - 1.4 }); if (quiet !== true && S.tower.fl < 3) sayRoom();
}
const showTower = () => { inside.room = TOWER.room(tw, TOWER_ACTS); }, sayRoom = () => { const r = TOWER.ROOMS[tw.i]; open(r.name, el('p', { className: 'read', textContent: r.say }), okay(close, L('好'))); };
function solved(text) { const first = !tw.done; tw.done = true; showTower(); if (first) SFX.play('done'); if (text) toast(text); }
function nextRoom() { // 往前走：記下這個房間，到下一間
  const T = S.tower, i = tw.i; if (TOWER.ROOMS[i].kind === 'hall') return; if (TOWER.ROOMS[i].kind !== 'ask') record(i, tw.val); T.rm++;
  if (T.rm > 3 && T.fl < 2) { const n = T.fl++; T.rm = 0; T.at = Date.now(); tw = null; save(); leaveRoom(); SFX.play('sparkle'); return open(L`金字塔第 ${n + 1} 層走完了`, ...lines([STORY.TOWER.floors[n]].flat()), okay()); }
  save(); enterTower();
}
const TOWER_ACTS = {
  ask: () => { // 先走到天平前面再說話，人才不會被天平擋住
    const { room } = inside, p = ro.y < 6.2 ? ROOM.path(room, room.items, ro, 12, 6.6) : []; if (!p.length) return TOWER_ACTS.talk(); ro.path = p; ro.then = { rect: [10, 5, 4, 1], act: TOWER_ACTS.talk };
  },
  talk: () => tw.done ? asking(L('沒有人問過我，門是為誰關的。'), L('你可以往前走了。小聲一點，他們在睡。')) : told5().length ? askNext() : asking(L('你來了。外面的沙子換過很多次，我一直坐在這裡。'), L('有一個晚上，月亮少了一塊。很多光跟著掉下來。它們睡在這扇門後面。'), L('它們聽不見腳步聲。它們只聽得見心。'), L('讓我考驗你的心。哪一句先碰到你，就選它。')),
  scale: () => askBox(L('天平'), el('p', { className: 'read', textContent: L('一邊放著羽毛，另一邊放著一顆小小的光。兩邊一樣重。') }), okay()),
  door: () => tw.done ? nextRoom() : sayRoom(), stairs: n => { tw.val = n; nextRoom(); },
  loose: n => { const q = tw.loose[n]; tw.loose.splice(n, 1); if (tw.hand !== null) tw.loose.push([tw.hand, q[1], q[2]]); tw.hand = q[0]; SFX.play('pickup'); showTower(); },
  slot: n => { const was = tw.slot[n]; if (tw.hand === null && was === null) return toast(L('先拿一個過來。')); tw.slot[n] = tw.hand; tw.hand = was; SFX.play('place'); showTower(); full(); },
  match: n => { const r = TOWER.ROOMS[tw.i], ok = r.tiles ? TOWER.STARS.includes(n) : !!r.items[n][3], need = r.tiles ? TOWER.STARS.length : r.items.filter(q => q[3]).length; if (tw.got.includes(n) || tw.done) return toast(tw.done ? L('門已經開了。') : L('這顆已經亮了。')); if (tw.val < 0) tw.val = tw.saw ? 0 : 1; if (!ok) return toast(r.tiles ? L('這顆星閃了一下，又暗了。') : L('這一塊放不進去。你把它放回地上。')); tw.got.push(n); SFX.play('place'); if (tw.got.length >= need) solved(L('都對了。門開了。')); else { showTower(); toast(r.tiles ? L('亮了一顆。') : L('剛剛好。')); } },
  clue: () => { const r = TOWER.ROOMS[tw.i]; tw.saw = true; open(r.tiles ? L('星圖') : L('石碑'), el('img', { src: ROOM.icon(r.clue[0]), alt: '', className: 'big' }), el('p', { className: 'read', textContent: r.read }), okay()); },
  care: n => { if (tw.done) return toast(L('這裡已經亮了，門開著。')); tw.pick = tw.val = n; solved(''); open(TOWER.ROOMS[tw.i].name, el('p', { className: 'read', textContent: TOWER.ROOMS[tw.i].did[n] }), okay()); },
  wake: () => S.tower.fl > 2 ? toast(L('羊毛還是暖的。小光點們睡得很好。')) : open(TOWER.ROOMS[13].name, ...lines(STORY.TOWER.wake), okay(wakeOrb, L('看看它'))),
};
const told5 = () => picks().slice(12, 17).filter(v => int(v, 0, 7, -1) >= 0); // 阿努比斯聽過的答案：哪一件事 × 2 + 偏哪一邊
const endAsk = () => { delete sheet.dataset.ask; document.body.classList.remove('asking'); };
const askBox = (title, ...kids) => { open(title, ...kids); sheet.dataset.ask = 'on'; document.body.classList.add('asking'); }; // 跟阿努比斯說話用的矮框：不擋住他，後面也不變暗
sheet.addEventListener('close', endAsk);
const asking = (...say) => { const last = say.length < 2; askBox(L('阿努比斯'), ...lines(say.slice(0, 1)), last ? tw.done ? okay() : okay(askNext, L('把心放上去')) : okay(() => asking(...say.slice(1)), L('繼續'))); }; // 一次說一句
function askNext() { // 問下一題。問什麼看前面的答案
  const a = told5(), n = a.length; if (n > 4) { solved(''); return asking(L('我聽完了。你的心很輕，跟這根羽毛一樣輕。'), L('你可以往前走了。小聲一點，他們在睡。')); }
  const axis = n < 4 ? TOWER.ASK_AXIS[n] : TOWER.ASK_AXIS.map(k => { const g = sidesOf(k), s = g.reduce((x, v) => x + v, 0); return [Math.abs(s * 2 - g.length), k]; }).sort((x, y) => x[0] - y[0])[0][1], q = TOWER.ASKS[n][n < 4 ? n && a[n - 1] & 1 : axis];
  askBox(L`第 ${n + 1} 個問題`, el('p', { className: 'read', textContent: q[0] }), el('div', { className: 'choices' }, ...q.slice(1).map(([text, v]) => button(text, () => { if (told5().length !== n) return; record(12 + n, axis * 2 + v); if (told5().length === n) { tw.done = true; } SFX.play('pickup'); askNext(); }))));
}
function full() { if (tw.slot.includes(null)) return; tw.val = TOWER.tidy(TOWER.ROOMS[tw.i].t, tw.slot) ? 0 : 1; if (!tw.done) solved(L('都放好了。門開了。還想換位置也可以。')); }
function openOrb() { // 找光球幫忙：兩種幫法，還有提示。幫法和自己動手一樣算，提示不算
  if (!inside || !inside.tower) return; const r = TOWER.ROOMS[tw.i], T = S.tower, first = i => () => { close(); help(i); }, acts = TOWER.HELPS[r.kind];
  open(T.c >= 0 ? petName() : L('光球'), orbPic(T.c), el('p', { textContent: tw.done || r.kind === 'hall' ? L('光球在你旁邊轉了一圈。') : L('光球靠過來，等你說話。') }), el('div', { className: 'choices' }, ...(acts && !tw.done ? acts.map((t, i) => button(t, first(i))) : []), ...(tw.done ? [] : [button(L('給我一點提示'), () => open(L('提示'), el('p', { className: 'read', textContent: r.hint }), okay()), { className: 'owned' })])));
}
function help(n) {
  const r = TOWER.ROOMS[tw.i], A = TOWER_ACTS; SFX.play('sparkle');
  if (r.kind === 'stairs') return A.stairs(n); if (r.kind === 'care') return A.care(n);
  if (r.kind === 'match') { if (!n) return A.clue(); if (tw.val < 0) tw.val = tw.saw ? 0 : 1; const all = r.tiles ? TOWER.STARS : r.items.map((q, i) => q[3] ? i : -1).filter(i => i >= 0); return A.match(all.find(i => !tw.got.includes(i))); }
  const all = [...tw.slot, ...tw.loose.map(q => q[0]), tw.hand].filter(t => t !== null); all.sort((a, b) => a - b); if (n) do { for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } } while (TOWER.tidy(r.t, all));
  tw.slot = all; tw.loose = []; tw.hand = null; full(); showTower();
}
function wakeOrb() { // 光球有了顏色
  const T = S.tower; if (T.fl < 3) { const v = leaning(); Object.assign(T, { fl: 3, rm: 0, at: Date.now(), c: TOWER.colorOf(v) }); save(); announce(); try { localStorage.removeItem(PICKS); } catch (e) { /* 沒關係 */ } SFX.play('sparkle');
    return nameOrb([el('p', { className: 'read', textContent: L`它變成${TOWER.COLORS[T.c]}的光球。` }), ...lines(v.map((n, k) => TOWER.WORDS4[k][n]))], L('給牠取個名字')); }
}
function nameOrb(more, title) {
  const input = el('input', { type: 'text', id: 'petname', maxLength: 10, value: S.tower.n, autocomplete: 'off' });
  open(title, orbPic(), ...more, el('form', { onsubmit: e => { e.preventDefault(); const n = plainText(input.value, 10); if (!n) return toast(L('先輸入名字。')); S.tower.n = n; save(); announce(); close(); SFX.play('done'); toast(L`牠叫「${n}」。牠會跟著你走。`); } }, el('label', { className: 'field', htmlFor: 'petname', textContent: L('名字') }), input, el('button', { type: 'submit', className: 'wide', textContent: L('就叫這個名字') })));
}
let pats = []; const patted = () => { const t = Date.now(); pats = pats.filter(q => t - q < 8000).concat(t); return pats.length > 7 ? 'dizzy' : pats.length > 5 ? one(['laugh', 'naughty']) : isNight() && Math.random() < .3 ? 'yawn' : one(['love', 'love', 'shy', 'wink', 'laugh', 'proud']); }; // 摸太多下會頭暈
/* ---------- 月靈的狀態列：點月靈就從畫面下面出現。左邊三個圓瓶是能量，點了拉出能餵的作物；右邊的狀態會跳出視窗 ---------- */
let mooning = null; // { ring 打開第幾個圓瓶（-1 沒有）, pick 拿著哪一種作物, eat 正在吃, drag 正在拖, hearts }
const moonBar = $('moonbar'), moonFood = $('moonFood'), moonLevel = [0, 0, 0], energy = k => MOON.JOBS[k].name, typed = k => S.tower.slots.find(q => q.k === k), moonLow = () => mooning ? moonBar.offsetHeight : 0;
const moonText = e => e <= 0 ? L('空的') : e > MOON.CAP - .5 ? L('滿了') : e > 12 ? L('還有很多') : e > 5 ? L('還有一些') : L('快沒了'), moonAdd = (k, e) => e >= MOON.CAP ? L`${energy(k)}一次裝滿` : e >= 9 ? L`${energy(k)}加很多` : e >= 4 ? L`${energy(k)}加一些` : L`${energy(k)}加一點`;
const EAT = { color: L('你現在沒有顏色特別的作物'), shape: L('你現在沒有形狀或大小特別的作物'), ice: L('你現在沒有寒冰作物'), fire: L('你現在沒有烈焰作物'), silver: L('你現在沒有銀色作物'), gold: L('你現在沒有金色作物'), bolt: L('你現在沒有轟雷作物') };
function moonFoods(k) { // 這種能量能吃的作物，便宜的在前面。同一種疊在一起，鎖著的另外放
  const all = new Map(); S.special.forEach(q => { const key = q.m + (q.l ? '#' : ''), o = all.get(key); if (o) o.n++; else if (MOON.charge(q.m).o[k]) all.set(key, { key, m: q.m, lock: !!q.l, n: 1 }); }); return [...all.values()].sort((a, b) => MUT.value(a.m, 1) - MUT.value(b.m, 1));
}
function moonPlan(id) { // good 是能裝進去的，why 是會浪費的
  const { o, skip } = MOON.charge(id), ks = Object.keys(o), good = ks.filter(k => typed(k) && typed(k).e <= MOON.CAP - .5), full = ks.filter(k => typed(k) && !good.includes(k)), none = ks.filter(k => !typed(k)), names = list => list.map(energy).join(L('、'));
  return { o, good, why: [full.length && L`${names(full)}已經滿了`, none.length && L`沒有裝${names(none)}的圓瓶`, skip.length && L`${petName()}還太小，吸收不了${skip.join(L('、'))}`].filter(Boolean) };
}
const moonBottle = i => { const cv = el('canvas', { width: MOON.FW, height: MOON.FH, className: 'bottle' }); cv.dataset.i = i; MOON.flask(cv, S.tower.slots[i].k, moonLevel[i], calm ? 0 : performance.now() / 1000); return cv; };
const moonWords = (b, ...more) => el('div', { className: 'info' }, el('b', { textContent: b }), ...more.filter(Boolean).map(q => typeof q === 'string' ? el('small', { textContent: q }) : q)), moonBad = textContent => el('small', { className: 'no', textContent });
function moonShow(on) {
  if (on && (!has2() || me.fish || me.work || yard || fix || inside && inside.tower)) return; if (!on && !mooning) return;
  if (mooning && mooning.drag) $('moonGhost').hidden = true; mooning = on ? { ring: -1, pick: '', eat: null, drag: null, hearts: [], key: '' } : null; moonBar.hidden = !on; document.body.classList.toggle('mooning', on); keys.clear(); freeStick();
  if (on) { const p = inside ? ro : me; p.path = []; p.then = null; if (!p.sit) p.dir = 'right'; if (!menu.hidden) openMain(false); $('moonbar').setAttribute('aria-label', petName()); feel('happy', true); S.tower.slots.forEach((q, i) => { moonLevel[i] = q.e; }); moonDraw(); }
}
function moonDraw() {
  if (!mooning) return; const M = mooning, slots = S.tower.slots;
  $('moonRings').replaceChildren(...slots.map((q, i) => { const b = button('', () => { SFX.play('click'); M.pick = ''; M.ring = M.ring === i ? -1 : i; moonDraw(); $('moonRings').children[i].focus({ preventScroll: true }); }, { className: 'ring' }); b.setAttribute('aria-label', L`${energy(q.k)}能量，${moonText(q.e)}`); b.setAttribute('aria-pressed', M.ring === i); b.append(moonBottle(i), el('span', { textContent: energy(q.k) })); return b; }));
  const old = moonFood.querySelector('.shelf'), same = M.key === M.ring, left = old && same ? old.scrollLeft : 0; M.key = M.ring; moonFood.hidden = M.ring < 0; if (M.ring < 0) return moonFood.replaceChildren();
  const k = slots[M.ring].k, list = moonFoods(k); let top;
  if (M.eat) top = [moonWords(L`${petName()}正在吃…`)];
  else if (M.pick) { const { o, good, why } = moonPlan(M.pick), yes = good.includes(k); top = [moonWords(MUT.name(M.pick), yes ? good.map(q => moonAdd(q, o[q])).join(L('，')) : '', ...why.map(q => moonBad(yes ? L`${q}，這部分會浪費。` : q + L('。')))), ...(yes ? [button(why.length ? L('還是餵') : L('餵牠'), () => moonFeed(M.pick))] : [])]; }
  else top = [moonWords(L`${energy(k)}能量：${moonText(slots[M.ring].e)}`, list.length ? L`點一個作物，或拖到${petName()}身上` : EAT[k])];
  const shelf = el('div', { className: 'shelf' }, ...list.map(q => { const on = !q.lock && M.pick === q.m, b = button('', () => { if (b.dragged) { b.dragged = false; return; } moonTake(q); }, { className: 'food' + (q.lock ? ' lock' : '') }); b.setAttribute('aria-pressed', on); b.append(el('img', { src: MUT.icon(q.m), alt: '', draggable: false }), el('span', { textContent: MUT.name(q.m) }), el('small', { textContent: `× ${q.n}` })); if (q.lock) b.append(el('i', { textContent: L('鎖著') })); else moonGrab(b, q.m); return b; }));
  moonFood.replaceChildren(el('div', { className: 'moontell' }, ...top), ...(list.length ? [shelf] : [])); shelf.scrollLeft = left; if (!same) { moonFood.classList.remove('up'); void moonFood.offsetWidth; moonFood.classList.add('up'); }
}
function moonTake(q) { const M = mooning; if (!M || M.eat) return; if (q.lock) return toast(L('這個鎖著。先到背包解鎖，才能餵。')); M.pick = M.pick === q.m ? '' : q.m; SFX.play('pickup'); if (M.pick) feel(moonPlan(q.m).good.length ? 'curious' : 'sulk', true); moonDraw(); }
const overMoon = (x, y, more = 0) => { const [sx, sy] = toScreen(orbAt.x, orbAt.y); return Math.hypot(x - sx, y - sy) < Math.max(34, scale * .9) + more; };
function moonGrab(b, m) { // 拖曳：手指往上拉就拿起來，左右滑還是捲動
  let from = null, M = null; const ghost = $('moonGhost');
  b.onpointerdown = e => { if (e.button || !mooning || mooning.eat) return; M = mooning; from = [e.clientX, e.clientY]; b.dragged = false; if (e.pointerType === 'mouse') b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (!from || M !== mooning) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!M.drag && (e.pointerType === 'mouse' ? Math.hypot(dx, dy) > 8 : dy < -10 && -dy > Math.abs(dx))) { b.setPointerCapture(e.pointerId); b.dragged = true; M.drag = { x: 0, y: 0 }; M.pick = m; ghost.src = MUT.icon(m); ghost.hidden = false; feel('curious', true); SFX.play('pickup'); } if (M.drag) { M.drag.x = e.clientX; M.drag.y = e.clientY; ghost.style.transform = `translate(${e.clientX - 32}px,${e.clientY - 44}px)`; } };
  b.onpointerup = b.onpointercancel = e => { from = null; if (!M || M !== mooning || !M.drag) return; const { x, y } = M.drag, hit = e.type === 'pointerup' && overMoon(x, y, 20), q = moonPlan(m); M.drag = null; ghost.hidden = true; if (hit && q.good.includes(S.tower.slots[M.ring].k) && !q.why.length) return moonFeed(m, [x, y]); if (hit) feel('sulk', true); moonDraw(); }; // 會浪費的話先停下來，看清楚再決定
}
function moonFeed(m, from) { // 吃掉一顆，先吃最輕的。一吃就存好，動畫只是給人看的
  const M = mooning, { o, good } = moonPlan(m), i = S.special.reduce((a, q, n) => q.m === m && !q.l && (a < 0 || q.g < S.special[a].g) ? n : a, -1); if (!M || M.eat || !good.length || i < 0) return;
  S.special.splice(i, 1); good.forEach(k => { const q = typed(k); q.e = Math.min(MOON.CAP, q.e + o[k]); }); save(); announce(); const p = inside ? ro : me, a = from || toScreen(p.x, p.y - 2.4);
  M.eat = { m, t: performance.now(), from: [(a[0] - vw / 2) / scale + cam.x, (a[1] - vh / 2) / scale + cam.y], good, bites: 0, done: false }; M.pick = ''; feeling.until = 0; SFX.play('pickup'); moonDraw();
}
function moonTap(x, y) { // 點月靈是摸摸牠，手上拿著作物就餵牠；點別的地方就收起來
  const M = mooning; if (Math.hypot(x - orbAt.x, y - orbAt.y) > Math.max(.9, 34 / scale)) return moonShow(false); if (M.eat) return;
  if (M.pick) { const q = moonPlan(M.pick); if (q.good.includes(S.tower.slots[M.ring].k) && !q.why.length) return moonFeed(M.pick); return feel('sulk', true); }
  feel(patted(), true); SFX.play('sparkle'); const t = performance.now(); for (let i = 0; i < 3; i++) M.hearts.push({ t: t + i * 180, x: (i - 1) * .55 });
}
function drawMoon(t) { // 拿著的作物、吃東西、愛心，畫在最上面
  const M = mooning, k = scale / 16, p = inside ? ro : me, pic = (im, x, y, size) => { const z = size * k / Math.max(im.width, im.height); main.drawImage(im, Math.round(x - im.width * z / 2), Math.round(y - im.height * z / 2), im.width * z, im.height * z); }, [mx, my] = toScreen(orbAt.x, orbAt.y); main.imageSmoothingEnabled = false;
  if (M.pick && !M.drag && !M.eat) { const [x, y] = toScreen(p.x, p.y - 2.5); pic(MUT.pic(M.pick), x, y + (calm ? 0 : Math.sin(t / 250) * k), 18); }
  const e = M.eat; if (e) { // 飛過去 → 一口一口咬 → 發光
    const u = (t - e.t) / 1000, bites = u < .55 ? 0 : Math.min(4, Math.floor((u - .55) / .38) + 1); if (bites > e.bites) { e.bites = bites; SFX.play('munch'); }
    if (!e.done) { const h = Math.max(0, Math.min(1, u / .5)), q = 1 - (1 - h) * (1 - h), a = toScreen(...e.from), x = a[0] + (mx - 9 * k - a[0]) * q, y = a[1] + (my + 2 * k - a[1]) * q - Math.sin(h * Math.PI) * 12 * k, im = MUT.pic(e.m), z = 18 * k / Math.max(im.width, im.height), keep = 1 - e.bites / 4; if (keep > 0) main.drawImage(im, 0, 0, Math.max(1, Math.round(im.width * keep)), im.height, x - im.width * z / 2, y - im.height * z / 2, im.width * z * keep, im.height * z); }
    if (u > 2.1 && !e.done) { e.done = true; SFX.play('sparkle'); feel('happy', true); toast(L('真好吃！')); }
    if (e.done) { const v = Math.min(1, (u - 2.1) / .6); main.globalCompositeOperation = 'lighter'; e.good.forEach((q, i) => { const R = (14 + v * 26 + i * 6) * k, g = main.createRadialGradient(mx, my, 0, mx, my, R), c2 = MOON.JOBS[q].c; g.addColorStop(0, c2); g.addColorStop(1, c2 + '00'); main.globalAlpha = .7 * (1 - v); main.fillStyle = g; main.fillRect(mx - R, my - R, R * 2, R * 2); }); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; if (v >= 1) { M.eat = null; moonDraw(); } }
  }
  M.hearts = M.hearts.filter(q => t - q.t < 1200); M.hearts.forEach(q => { const u = (t - q.t) / 1000; if (u < 0) return; main.globalAlpha = Math.min(1, 2.4 - u * 2); pic(P.heart, mx + q.x * scale, my - (8 + u * 20) * k, 9); main.globalAlpha = 1; });
}
let moonTick = 0; function moonFlasks(t, dt) { // 水面慢慢升上來、輕輕晃
  const e = mooning && mooning.eat; S.tower.slots.forEach((q, i) => { if (!(e && !e.done && e.good.includes(q.k))) moonLevel[i] += (q.e - moonLevel[i]) * (1 - Math.exp(-dt * .003)); }); if (t - moonTick < 110) return; moonTick = t;
  document.querySelectorAll('.bottle').forEach(cv => MOON.flask(cv, S.tower.slots[cv.dataset.i].k, moonLevel[cv.dataset.i], calm ? 0 : t / 1000));
}
function openMoon() { // 月靈的狀態
  const T = S.tower; open(petName(), el('div', { className: 'moontell' }, el('img', { src: TOWER.orb(T.c).toDataURL(), alt: '', className: 'moonpic' }), moonWords(L('第一階'), ...TOWER.powers(T).map(q => q[1]))), el('p', { textContent: L`習慣：${TOWER.HABITS[T.c].text}` }), el('p', { textContent: L`你不在線上的時候，${petName()}會輪流用下面的能量去工作，一小時換一種。` }),
    ...T.slots.map((q, i) => { const b = button(L('更換'), () => swapMoon(i)); b.setAttribute('aria-label', L`更換${energy(q.k)}`); return el('div', { className: 'moontell line' }, moonBottle(i), moonWords(energy(q.k), moonText(q.e)), b); }), button(L('改名字'), () => nameOrb([], L('改名字')), { className: 'wide owned' }));
}
function swapMoon(i, to) { // 換一種能量。還沒用完的會消失，要先問
  const q = S.tower.slots[i], go = k => { q.k = k; q.e = 0; moonLevel[i] = 0; if (mooning) { mooning.pick = ''; moonDraw(); } save(); announce(); SFX.play('done'); openMoon(); };
  if (to) { open(L('更換能量'), moonWords(L`把${energy(q.k)}換成${energy(to)}？`, moonBad(L`${energy(q.k)}能量還沒用完，換掉就會消失。`)), el('div', { className: 'moontwo' }, button(L('不要'), () => swapMoon(i), { className: 'owned' }), button(L('換掉'), () => go(to)))); backTo = () => swapMoon(i); return; }
  open(L('更換能量'), moonWords(L`${energy(q.k)}要換成哪一種？`), el('div', { className: 'moonkinds' }, ...MOON.KINDS.map(k => { const used = !!typed(k), b = button('', () => q.e > 0 ? swapMoon(i, k) : go(k), { disabled: used }); b.append(el('img', { src: TOWER.orb(MOON.JOBS[k].orb).toDataURL(), alt: '' }), el('b', { textContent: energy(k) }), ...(used ? [el('small', { textContent: L('使用中') })] : [])); return b; })), button(L('返回'), () => openMoon(), { className: 'wide owned' })); backTo = () => openMoon();
}
$('moonState').onclick = () => { if (mooning && !mooning.eat) openMoon(); }; $('moonNo').onclick = () => { SFX.play('click'); moonShow(false); };
const openPet = () => { SFX.play('pickup'); moonShow(true); };
/* ---------- 家人離線時，他的月靈在島上工作 ---------- */
function moonTask(f, id, t) { // 現在在哪裡做什麼。每 40 秒換一個地方，每小時換一區
  const m = f.pet && f.pet.moon; if (f.on || !m) return null; const now = Date.now(), n = Math.floor(now / 40e3); if (f.task && f.task.n === n) return f.task.k ? f.task : null;
  const k = MOON.jobAt(m, Math.max(0, now - f.seen) / HOUR), seed = seedOf(id) + 31, hour = Math.floor(now / HOUR), d = MOON.JOBS[k] || {}, res = Object.keys(d.res || {})[0]; let list = [];
  if (d.fish) list = choreSpots('fish', seed, hour); else if (res) { const all = NEARBY.nodes.filter(p => p.res === res && !WORLD.cleared(p.o)), o = all[Math.floor(ART.hash(seed, hour % 9973, 751) * all.length)]; list = o ? all.filter(p => Math.hypot(p.x - o.x, p.y - o.y) < 10).map(p => [p.x + .8, p.y - .9]) : []; } else if (k) list = [...f.fields.filter(q => q && !q.hidden), ...f.trees.filter(q => !q.hidden).map(q => ({ x: q.x, y: q.y, w: 3, h: 3 }))].map((q, i) => [q.x + .5 + ART.hash(seed + i, n % 9973, 752) * (q.w - 1), q.y + ART.hash(seed + i, n % 9973, 753) * (q.h - 1)]);
  const at = list.length ? list[Math.floor(ART.hash(seed, n % 9973, 754) * list.length)] : null, task = f.task = { n, k: at ? k : '', at, fish: null, show: null }; if (!at) return null;
  if (d.fish) { const w = waterBy({ x: at[0], y: at[1] }); if (w) task.fish = { x: at[0] + (w.x - at[0]) * 1.15, y: at[1] + (w.y - at[1]) * 1.15, tug: 3000, seed: 1, bite: t + 6000 + Math.random() * 6000 }; if (task.fish && !isWater(task.fish.x, task.fish.y)) Object.assign(task.fish, { x: w.x, y: w.y }); }
  return task;
}
const moonMove = (q, t) => { const u = calm ? 0 : t / 1000, d = MOON.JOBS[q.k], b = Math.abs(Math.sin(u * 4)); return d.fish ? [q.at[0], q.at[1] - .6 + Math.sin(u * 1.9) * .08] : d.res ? [q.at[0] - b * .3, q.at[1] - (1 - b) * .5] : [q.at[0], q.at[1] - .4 - Math.abs(Math.sin(u * 5)) * .4]; };
function drawMoonRod(f, id, t) { // 月靈釣魚，動作跟村民一樣
  const q = moonTask(f, id, t), o = f.orb; if (!q || !q.fish || !o || Math.hypot(o.x - q.at[0], o.y - q.at[1]) > 1.6) return; const e = q.fish; if (t > e.bite + 900) { q.show = { k: LIFE.catchFish(WORLD.zoneAt(e.x, e.y), CLOCK.hour(), false, 1, WORLD.waterAt(e.x, e.y)), until: t + 2600 }; e.bite = t + 9000 + Math.random() * 9000; }
  drawRod({ x: o.x, y: o.y + .3 }, e, t); if (q.show && q.show.until > t) stamp(LIFE.mini(q.show.k), o.x, o.y - .8);
}
const orbShown = () => !!inside && inside.tower ? !(tw.i === 2 && !tw.done) : S.tower.c >= 0; // 第三間：燈亮以前，光球躲在角落
/* ---------- 寵物：習慣、表情和能力 ---------- */
const has2 = () => S.tower.c >= 0, power = k => TOWER.powers(S.tower).filter(q => q[0] === k).length, extra = (k, p, n = 1) => Math.random() < p * power(k) ? n : 0; // 有幾階給了這種能力；有時候多幾個
const dearer = p => Math.round(p * (1 + .05 * power('sell'))); // 賣給商店的價錢
const wetSide = () => { for (const r of [2, 3.5]) for (let a = 0; a < 8; a++) { const x = me.x + Math.cos(a * .785) * r, y = me.y + Math.sin(a * .785) * r; if (isWater(x, y)) return WORLD.zoneAt(x, y) === 'fresh' ? 'fresh' : 'sea'; } return ''; }, close2 = (list, r) => list.some(q => Math.hypot(q.x - me.x, q.y - me.y) < r);
const LIKES = { // 在喜歡的地方會開心、會唱歌
  fire: () => !inside && close2([{ x: CAMPFIRE[0], y: CAMPFIRE[1] }, ...S.things.filter(q => q.k === 'campfire')], 5), people: () => !inside && close2(VILLAGERS, 4), desert: () => !inside && WORLD.desert(me.x, me.y) > 0, crops: () => !inside && beds().some(f => f.plots.some(Boolean) && apart({ x: Math.floor(me.x), y: Math.floor(me.y) }, f) < 4), animals: () => !inside && close2(ANIMALS, 5),
  fresh: () => !inside && wetSide() === 'fresh', snow: () => !inside && WORLD.cold(me.x, me.y), sea: () => !inside && wetSide() === 'sea', night: () => isNight(), rain: () => !inside && sky.v > 0, family: () => inside ? mates().length > 0 : close2([...friends.values()].filter(f => f.on && !f.inn), 6), home: () => inside ? !inside.id && myRoom() : !!S.house && close2([S.house], 6), shops: () => !inside && close2(KEEPERS, 5), lamps: () => !inside && close2(LAMPS, 4), indoors: () => !!inside, fishing: () => !!me.fish,
};
const feelNo = Object.fromEntries(TOWER.MOODS.map(([k], i) => [k, i])); let feeling = { k: 0, until: 0, n: 0 }, feelWait = 8000;
function feel(k, soon) { // 冒出一個表情符號，家人也看得到。soon：剛剛發生的事，不用等上一個消失
  const t = performance.now(); if (!has2() || inside && inside.tower || (!soon && feeling.until > t)) return; feeling = { k: feelNo[k], until: t + 2800, n: (feeling.n + 1) % 100 }; feelWait = 16000 + Math.random() * 14000;
}
setInterval(() => { // 沒事的時候，隔一陣子看看四周
  if (!has2() || document.hidden || sheet.open || inside && inside.tower || !S.name) return; if (performance.now() - flash < 1500 && !inside) return feel('scared', true); if ((feelWait -= 1000) > 0) return;
  const still = performance.now() - myPet.still; if (LIKES[TOWER.HABITS[S.tower.c].like]()) return feel(one(['sing', 'happy', 'laugh'])); if (!inside && WORLD.cold(me.x, me.y) && Math.random() < .6) return feel('cold'); if (!me.fish && still > 60e3 && Math.random() < .5) return feel(isNight() ? 'sleepy' : one(['bored', 'sulk', 'naughty'])); if (isNight() && Math.random() < .5) return feel(one(['sleepy', 'yawn']));
  feel(!inside && close2([...VILLAGERS, ...ANIMALS, ...[...friends.values()].filter(f => !f.inn)], 4) ? 'curious' : one(['happy', 'curious', 'sing', 'wink', 'naughty']));
}, 1000);
const myPet = orbAt;
function drawPet(o, p, c, f, t, seed = 0) { // o 記牠飄到哪裡，p 是主人，f 是正在冒的表情。站著不動一陣子會做小動作
  const h = TOWER.HABITS[c], s = p.dir === 'left' ? 1 : p.dir === 'right' ? -1 : -1, u = t / 1000 + seed, dt = Math.min(100, t - (o.at || 0)); if (p.x !== o.px || p.y !== o.py) { o.px = p.x; o.py = p.y; o.still = t; }
  let [a, b] = calm ? [s * .8, -1.1] : c < 0 ? [s * .8, -1.1 + Math.sin(u * 1.4) * .08] : h.go(u, s, p, isNight()); if (!calm && c >= 0 && t - o.still > 5000 && u % 8 < 1.6) { const q = TOWER.POSE[c % 4](u); a += q[0]; b += q[1]; }
  const goal = o.goal || [p.x + a, p.y + b], k = Math.min(1, dt * (h && h.slow ? .0013 : .008)); if (Math.hypot(goal[0] - o.x, goal[1] - o.y) > 7 || !(o.x > -1e9)) { o.x = goal[0]; o.y = goal[1]; } o.x += (goal[0] - o.x) * k; o.y += (goal[1] - o.y) * k; o.at = t;
  const [sx, sy] = toScreen(o.x, o.y), r = scale * 1.3; if (sx < -r || sy < -r || sx > vw + r || sy > vh + r) return; const im = TOWER.orb(c), z = scale / 16 * .55, c2 = TOWER.glow(c), lit = calm ? .9 : .54 + .46 * Math.sin(t / 900 + seed), g = (inside ? .3 : isNight() ? .34 : .1) * lit; // 跟螢火蟲一樣慢慢亮、慢慢暗
  main.globalCompositeOperation = 'lighter'; const gr = main.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, c2(g)); gr.addColorStop(1, c2(0)); main.fillStyle = gr; main.fillRect(sx - r, sy - r, r * 2, r * 2); main.globalCompositeOperation = 'source-over'; main.imageSmoothingEnabled = false; main.globalAlpha = lit; main.drawImage(im, sx - 13 * z, sy - 13 * z, 26 * z, 26 * z); main.globalAlpha = 1;
  if (f && f.until > t) { // 表情小小的，有一點透明。圖先放大再縮小，線條才不會斷掉
    const q = TOWER.moodBig(f.k), v = Math.max(1.4, scale / 16 * .6) * .35, up = calm ? 1 : Math.min(1, (f.until - t) / 200, (t - f.until + 2800) / 200), w = q.width / 4 * v, h2 = q.height / 4 * v * up; main.globalAlpha = .8; main.imageSmoothingEnabled = true; main.imageSmoothingQuality = 'high'; main.drawImage(q, sx - w / 2, sy - 7 * z - h2, w, h2); main.imageSmoothingEnabled = false; main.globalAlpha = 1;
  }
}
function drawOrb(t) { // 自己的光球，畫在最上面，晚上會照亮四周
  if (!orbShown()) return; const p = inside ? ro : me; orbAt.goal = mooning ? [p.x + (mooning.pick || mooning.eat ? 1.5 : 1.9), p.y - .9 - (calm ? 0 : mooning.pick && !mooning.eat ? Math.abs(Math.sin(t / 170)) * .25 : Math.sin(t / 530) * .12)] : inside && inside.tower && tw.i === 13 && S.tower.fl < 3 && ro.y < 6 ? [7, 2.6] : null; drawPet(orbAt, p, S.tower.c, feeling, t); if (mooning) drawMoon(t);
}
function drawPets(t) { // 家人的光球：不在線上、在島上走動的也有
  if (inside) { if (!inside.tower) mates().forEach(({ id, f, p }) => { if (f.pet && !moonTask(f, id, t)) drawPet(f.orb || (f.orb = {}), p, f.pet.c, f.feel, t, seedOf(id) % 60); }); return; }
  friends.forEach((f, id) => { const q = moonTask(f, id, t); if (q) { const o = f.orb || (f.orb = {}); o.goal = moonMove(q, t); return drawPet(o, f, f.pet.c, null, t, seedOf(id) % 60); } if (f.orb) f.orb.goal = null; if (f.pet && !f.inn && !f.abed && Math.abs(f.x - cam.x) < 40 && Math.abs(f.y - cam.y) < 40) drawPet(f.orb || (f.orb = {}), f, f.pet.c, f.feel, t, seedOf(id) % 60); });
}
let shopWas = false; setInterval(() => { const on = shopOpen(); if (on !== shopWas) { shopWas = on; if (on) refreshLots(); } }, 5000); // 天亮，店開了

/* ---------- 序章：新玩家上岸後的六個步驟。S.guide 是做完幾步，6 就是全部做完 ---------- */
const GUIDE = STORY.GUIDE, GOALS = [
  () => [[L('走路'), Math.floor(roamed), 15]],
  () => [[L('小屋'), S.house ? 1 : 0, 1]],
  () => [[L('木頭'), stock('wood'), 10, 'wood'], [L('石頭'), stock('stone'), 5, 'stone']],
  () => [[L('農田'), S.fields.length, 1]],
  () => { const got = S.found.radish || 0, up = beds().filter(f => f.plots.some(p => p && p.k === 'radish')); return [[L('播種'), got + up.reduce((a, f) => a + f.plots.filter(p => p && p.k === 'radish').length, 0), 2], [L('澆水'), got > 1 || up.some(f => isWet(f.wet)) ? 1 : 0, 1], [L('採收'), got, 2], [L('烈焰蘿蔔'), hotRadish() ? 1 : 0, 1]]; },
  () => [[L('打開地圖'), st$('map') ? 1 : 0, 1], [L('賣蘿蔔'), soldCrop() ? 1 : 0, 1], ...(hotRadish() ? [[L('賣烈焰蘿蔔'), st$('lab') ? 1 : 0, 1]] : []), [L('買種子'), st$('seed') ? 1 : 0, 1]],
];
const hotRadish = () => !!S.dex['radish|fire'], soldCrop = () => st$('sell') > st$('lab'); // 種出過烈焰蘿蔔；在研究所以外賣過東西
let roamed = 0, lastSpot = null, pages = [];
const goalNow = () => S.guide < 6 ? GOALS[S.guide]() : null;
function hurry() { // 第一批蘿蔔澆水後 1 分鐘就熟，其中一株會變成烈焰蘿蔔
  if (S.guide !== 4) return; const all = beds().flatMap(f => f.plots.map((p, i) => ({ p, f, i })).filter(q => q.p && q.p.k === 'radish')), wet = all.filter(q => isWet(q.f.wet));
  if (!hotRadish() && wet.length && all.length + (S.found.radish || 0) > 1 && !all.some(q => q.p.m && MUT.types(q.p.m).includes('fire'))) { const { p, f, i } = wet[wet.length - 1], [x, y] = plotAt(f, i); p.m = MUT.add('radish', p.m || '', 'fire'); float(x + .5, y - .9, L('突變！')); SFX.play('sparkle'); news(L('有一株蘿蔔突變了，變成烈焰蘿蔔！')); save(); }
  S.fields.forEach(f => { if (isWet(f.wet)) f.plots.forEach(p => { if (p && p.k === 'radish' && timeLeft(p, f.wet) > MIN) { settle(p, f.wet); p.done = CROPS.radish.grow - MIN; } }); });
}
function guidePage(i) { // 做完第 i 步的故事，和下一步要做什麼。i 是 -1 就是剛上岸
  const next = GUIDE.steps[i + 1], say = i < 0 ? GUIDE.intro : GUIDE.steps[i].say;
  open(L('序章　上岸'), ...say.map(t => el('p', { className: 'read', textContent: fill(t) })), ...(next ? [el('h2', { textContent: L`第 ${i + 2} 步　${next.t}` }), el('p', { textContent: next.how })] : [el('p', { textContent: L('接下來的故事在島上的人身上。畫面左邊的卷軸圖示是「任務」，會寫誰有話想說。') })]), button(L('我知道了'), close, { className: 'wide' }));
}
function tickGuide() {
  const box = $('goal'); if (!box) return; const on = S.guide < 6 && !!S.name && S.fixed && !starting && !held;
  if (on) {
    if (lastSpot && !inside) roamed += Math.min(3, Math.hypot(me.x - lastSpot[0], me.y - lastSpot[1])); lastSpot = [me.x, me.y]; hurry();
    while (S.guide < 6 && GOALS[S.guide]().every(d => d[1] >= d[2])) { pages.push(S.guide++); save(); }
  }
  if (pages.length && !busy() && !inside) { const n = pages.shift(); SFX.play('done'); guidePage(n); }
  const list = on ? goalNow() : null; box.hidden = !list || !!yard || !!fix; const look = !!list && S.guide === 5 && (!st$('map') || !soldCrop() || (hotRadish() && !st$('lab'))); ['btnMap', 'btnMenu', 'mMap'].forEach(id => $(id).classList.toggle('hint', look)); document.body.classList.toggle('guiding', !box.hidden); if (!list) return;
  const text = `${S.guide + 1}/6 ${GUIDE.steps[S.guide].t}`, each = list.map(d => `${d[0]} ${Math.min(d[1], d[2])}/${d[2]}`), sub = each.join(); if (box.dataset.now !== text + sub) { box.dataset.now = text + sub; box.replaceChildren(el('b', { textContent: text }), el('small', {}, ...each.flatMap(q => [el('span', { textContent: q }), ' ']))); }
}
setInterval(tickGuide, 400); $('goal').onclick = () => openTasks();

/* ---------- 任務頁：現在要做的事、聽過的故事、今天的任務。從左邊的卷軸圖示打開 ---------- */
const DOORS = { garden: [27.5, 9.5], trade: [22.5, 9.5], food: [WORLD.FOOD[0], WORLD.FOOD[1] + .5], mats: [WORLD.MATS[0], WORLD.MATS[1] + .5], fish: [WORLD.FISHERY[0], WORLD.FISHERY[1] + .5], snowlab: [WORLD.IGLOO[0], WORLD.IGLOO[1] + .5] };
function seek(v) { // 走去找這個人
  leaveRoom(); close(); if (v.store) { const [x, y] = DOORS[v.id]; return go({ x, y: y - 1, fx: x, fy: y, act: () => openMenu(v.id) }); }
  if (v.abed) return go({ x: v.door[0], y: v.door[1] - 1, fx: v.door[0], fy: v.door[1], act: () => enterHome(v) }); // 在家睡覺：走到門口就進去
  go({ x: v.x, y: v.y, fx: v.x + (v.x > me.x ? -1 : 1), fy: v.y, villager: v, act: () => { if (v.abed && v.door) enterHome(v); else if (Math.hypot(v.x - me.x, v.y - me.y) < 3) talk(v); else toast(L`${v.name}已經走開了。`); } });
}
const seekBtn = v => { const b = button(L('去找'), () => seek(v), { className: 'owned' }); b.setAttribute('aria-label', L`去找${v.name}`); return b; };
const goLight = () => { leaveRoom(); close(); const [x, y] = WORLD.LIGHT; go({ x: x + 1.5, y: y + 1.5, fx: x + 1.5, fy: y + 2.5, act: openLight }); };
function openTasks(tab = 'now') {
  const p = textContent => el('p', { textContent }), h = textContent => el('h2', { textContent }), tabs = el('div', { className: 'tabs' }, ...[['now', L('進行中')], ['book', L('故事')], ['day', L('今天的任務')]].map(([k, t]) => { const b = button(t, () => openTasks(k)); b.setAttribute('aria-pressed', k === tab); return b; }));
  const list = q => q.map(d => `${d[0]} ${Math.min(d[1], d[2])}/${d[2]}`).join(L('、')), kids = [], light = (title, sub) => plain(title, sub, button(L('去燈塔'), goLight, { className: 'owned' }));
  if (tab === 'now') {
    if (S.guide < 6) kids.push(h(L('序章　上岸')), ...GUIDE.steps.map((q, i) => { const r = plain(`${i + 1}. ${q.t}`, i < S.guide ? L('完成了') : i === S.guide ? `${q.how}${EN ? ' ' : ''}${L`進度：${list(goalNow())}`}` : ''); if (i > S.guide) r.classList.add('sold'); return r; }));
    else {
      const m = mainNow(), all = TELLERS.map(v => [v, nextOf(v.key)]).filter(q => q[1]).sort((a, b) => taleReady(b[0]) - taleReady(a[0])), lamp = nextOf('light');
      if (allDone() && !S.light) kids.push(light(L('點亮燈塔'), L('燈塔建好了，去把燈點亮。')));
      if (m && m.all && !todoDone(m, S.tale.main)) kids.push(plain(L('準備出海'), L`聽完大家的故事 ${othersHeard()} / ${OTHERS_ALL}`)); if (lamp) kids.push(light(L('燈塔'), list(todo(lamp.q, lamp.st))));
      kids.push(...all.filter(([, o]) => !(o.q === m && m.all && !todoDone(m, o.st))).map(([v, o]) => plain(v.name, taleReady(v) ? L('有話想跟你說') : L`還沒做到：${list(todo(o.q, o.st))}`, seekBtn(o.q.letter && !o.st.went ? who(o.q.letter) : v))));
      kids.push(...towerNow()); const wait = nextStory(); if (wait) kids.push(p(L`等島上天亮，會有新的故事。大約再 ${duration(wait)}。`));
      if (!kids.length) kids.push(p(heard('tower', STORY.TOWER.tale.length) ? L('故事都聽完了。今天的任務還是每天都有。') : L('現在沒有進行中的故事。去島上走走，做一點沒做過的事。')));
    }
  } else if (tab === 'book') {
    const read = (title, sub, act) => plain(title, sub, button(L('看'), act, { className: 'owned' })), wait = title => plain(title, L('待續')), shelf2 = v => { const st = S.tale[v.key]; return st.ch ? read(v.name, L`聽過 ${st.ch} / ${v.tale.length} 章`, () => openBook(v.name, v, v.tale, st)) : wait(v.name); };
    kids.push(h(L('序章')), S.guide ? read(L('上岸'), L`完成 ${S.guide} / 6 步`, () => open(L('序章　上岸'), ...GUIDE.intro.concat(GUIDE.steps.slice(0, S.guide).flatMap(q => q.say)).map(t => el('p', { className: 'read', textContent: fill(t) })), button(L('回到上一頁'), () => openTasks('book'), { className: 'wide owned' }))) : wait(L('上岸')));
    if (S.guide < 6 && !allDone() && !VILLAGERS.some(v => S.tale[v.key].ch)) kids.push(h(L('第一部')), p(L('待續'))); else kids.push(h(L('第一部　不亮的燈塔')), ...VILLAGERS.map(shelf2), S.light ? read(L('點燈'), '', () => finale(0, () => openTasks('book'))) : wait(L('點燈')));
    if (!S.light) kids.push(h(L('第二部')), p(L('待續'))); else { const st = S.tale.main; kids.push(h(L('第二部　回來的船')), st.ch ? read(L('主線'), L`聽過 ${st.ch} / ${STORY.MAIN.length} 章`, () => openBook(L('主線'), null, STORY.MAIN, st)) : wait(L('主線')), ...OTHERS.map(shelf2)); }
    const top = S.tale.tower; if (shopOpen()) kids.push(h(L('第三部　沙下的塔')), top.ch ? read(STONE.name, L`聽過 ${top.ch} / ${STORY.TOWER.tale.length} 章`, () => openBook(STONE.name, STONE, STORY.TOWER.tale, top)) : wait(STONE.name)); else kids.push(h(L('第三部')), p(L('待續')));
  } else {
    const left = TELLERS.filter(v => S.asked[v.key] !== today()); kids.push(p(L`今天完成了 ${TELLERS.length - left.length} / ${TELLERS.length} 個。每人每天一個，隔天會換新的。`), ...left.map(v => { const t = task(v); return plain(v.name, L`${t.text}，進度 ${Math.min(t.have, t.need)} / ${t.need}`, seekBtn(t.to && !t.have ? who(t.to) : v)); }));
  }
  open(L('任務'), tabs, ...kids);
}
function openBook(title, v, tale, st) { // 一個人（或主線）聽過的章節
  const again = () => openBook(title, v, tale, st);
  open(title, ...tale.slice(0, st.ch).map((q, i) => plain(`${i + 1}. ${q.t}`, '', button(L('看'), () => reread(v, q, st.p[i], again), { className: 'owned' }))), ...(st.ch < tale.length ? [el('p', { textContent: L('待續') })] : []), button(L('回到上一頁'), () => openTasks('book'), { className: 'wide owned' }));
}

/* ---------- 合成 ---------- */
function potRow() { // 花盆也能在這裡先做好幾個放背包，就可以直接挖田裡的作物
  const d = GOODS.pot, n = S.goods.pot || 0, full = owns('pot') >= d.max, b = button(full ? L`最多 ${d.max} 個` : L('製作'), () => { if (!canMake('pot') || lacking(L`做${d.name}`, d.cost)) return; makeOne('pot'); save(); openCraft(); SFX.play('craft'); toast(L`做好${d.name}了！放在背包裡。`); }, { disabled: full });
  if (!full) tone(b, enough(d.cost)); b.setAttribute('aria-label', full ? L`最多 ${d.max} 個` : L`製作${d.name}`); return row('pot', d.name, L`需要${needText(d.cost)}` + L`。${d.note}` + (n ? L`。背包裡有 ${n} 個` : ''), b);
}
function openCraft() { // 工具、花盆和加工材料。擺設和灑水器在「建造」裡
  const top = sheet.open && $('sheetTitle').textContent === L('合成') ? sheet.scrollTop : 0;
  const parts = [el('p', { textContent: L('擺設和灑水器在「建造」裡做。料理、肥料和生長劑要到營火旁邊做。') })];
  ['tool', 'part'].forEach(group => { const { label, items } = RECIPES[group]; if (group === 'part') parts.push(el('h2', { textContent: L('花盆') }), potRow());
    parts.push(el('h2', { textContent: label }));
    Object.entries(items).filter(([, d]) => !d.at).forEach(([k, d]) => {
      const own = group === 'tool' && S.tools[k], n = (group === 'part' && S.mats[k]) || 0, odds = d.odd || [];
      const make = button(own ? L('已經有了') : L('製作'), () => { if (group === 'tool' && S.tools[k]) return; useAll(L`做${d.name}`, d.cost, d.coins, odds, () => { pay(d.cost); if (d.coins) setCoins(S.coins - d.coins); const box = group === 'tool' ? S.tools : S.mats; box[k] = (box[k] || 0) + 1; bump('craft'); if (k === 'axe') bump('axe'); save(); openCraft(); SFX.play('craft'); toast(L`做好${d.name}了！`); }); }, { disabled: !!own }); if (!own) tone(make, enough(d.cost, d.coins) && !matchOdd(odds, true).includes(-1));
      make.setAttribute('aria-label', L`製作${d.name}`);
      parts.push(row(k, d.name, own ? d.note : L`需要${[needText(d.cost), ...oddLack(odds).map(q => `${q[1]} ${q[2]}`)].join(L('、'))}` + (oddUse(odds) ? L('。') + oddUse(odds) : '') + (d.note ? L`。${d.note}` : '') + (n ? L`。背包裡有 ${n} 個` : ''), make)); if (own) worn(k, parts[parts.length - 1]); else lockNote(parts[parts.length - 1], d.cost, odds);
    });
  });
  open(L('合成'), ...parts, button(L('去建造'), () => { close(); openBuild(); }, { className: 'wide owned' })); showStock(); sheet.scrollTop = top;
}
const fireName = () => inside ? L('爐台') : L('營火');
function openFire(q, i, tab = 'cook') { // 營火：料理和調配。q、i 是自己擺的那一座，洛克或家人的就沒有
  const again = sheet.open && $('sheetTitle').textContent === fireName() && sheet.dataset.tab === tab, top = again ? sheet.scrollTop : 0, cooking = tab === 'cook';
  const tabs = el('div', { className: 'tabs' }, ...[['cook', L('料理')], ['brew', L('肥料')]].map(([k, t]) => { const b = button(t, () => openFire(q, i, k)); b.setAttribute('aria-pressed', k === tab); return b; }));
  const rows = Object.entries(cooking ? DISHES : BREW).filter(([, d]) => !d.forge).map(([k, d]) => {
    const box = cooking ? S.bag : S.goods, b = button(L('製作'), () => useAll(L`做${d.name}`, d.cost, 0, [], () => { pay(d.cost); box[k] = (box[k] || 0) + 1; bump(cooking ? 'cook' : 'brew'); if (cooking) S.found[k] = (S.found[k] || 0) + 1; save(); openFire(q, i, tab); SFX.play(cooking ? 'sizzle' : 'craft'); toast(L`做好${d.name}了！放在背包裡。`); })); tone(b, can(d.cost)); b.setAttribute('aria-label', L`製作${d.name}`);
    return lockNote(row(k, d.name + (box[k] ? ` × ${box[k]}` : ''), L`需要${needText(d.cost)}。${cooking ? L`${d.boost.map(o => LIFE.BOOST[o]).join(L('、'))}，${d.mins} 分鐘。賣價 ${d.price}$` : d.note}`, b), d.cost);
  });
  sheet.dataset.tab = tab; open(fireName(), tabs, el('p', { textContent: cooking ? L('吃了有幫助，也可以拿去食物店賣。') : L('一份可以用在一整塊田，或一棵果樹。從背包點「使用」，或點還在長的作物。') }), ...rows,
    ...(q ? [el('h2', { textContent: L('這座營火') }), button(L('搬到別的地方'), () => startBuild('item', i), { className: 'wide owned' }), button(L('收起來'), () => { tickNature(); S.things.splice(i, 1); S.goods.campfire = (S.goods.campfire || 0) + 1; refreshLots(); save(); close(); toast(L('營火收進背包了。')); }, { className: 'wide owned' })] : []));
  showStock([...new Set(Object.values(cooking ? DISHES : BREW).filter(d => !d.forge).flatMap(d => Object.keys(d.cost)))].filter(k => stock(k) > 0 || has(RES, k))); sheet.scrollTop = top; // 這一頁用得到、而且手上有的
}
function openSmelter(q, i) { // 肥料熔煉爐：只有主人能用。高級肥料只能在這裡做
  const top = sheet.open && $('sheetTitle').textContent === GOODS.smelter.name ? sheet.scrollTop : 0, list = Object.entries(BREW).filter(([, d]) => d.forge);
  const rows = list.map(([k, d]) => { const n = S.goods[k] || 0, b = tone(button(L('製作'), () => useAll(L`做${d.name}`, d.cost, 0, [], () => { pay(d.cost); S.goods[k] = (S.goods[k] || 0) + 1; bump('brew'); save(); openSmelter(q, i); SFX.play('sizzle'); toast(L`做好${d.name}了！放在背包裡。`); })), can(d.cost)); b.setAttribute('aria-label', L`製作${d.name}`); return lockNote(row(k, d.name + (n ? ` × ${n}` : ''), L`需要${needText(d.cost)}。${d.note}`, b), d.cost); });
  open(GOODS.smelter.name, el('div', { className: 'two' }, button(L('搬到別的地方'), () => startBuild('item', S.things.indexOf(q)), { className: 'owned' }), button(L('收起來'), () => { if (stashThing(S.things.indexOf(q))) close(); }, { className: 'owned' })), el('p', { textContent: L('每種肥料用的魚都不一樣。做好的肥料，一份可以用在一整塊田，或一棵果樹。') }), ...rows);
  showStock([...new Set(list.flatMap(([, d]) => Object.keys(d.cost)))]); sheet.scrollTop = top;
}
function editSign(q) {
  const input = el('input', { type: 'text', maxLength: 20, value: q.t || '', autocomplete: 'off', placeholder: L('例如：歡迎來我的農場') }); input.setAttribute('aria-label', L('告示牌上的字'));
  open(L('告示牌'), el('p', { textContent: L('想寫什麼？最多 20 個字。一起玩的家人也看得到。') }), el('form', { onsubmit: e => { e.preventDefault(); q.t = plainText(input.value, 20); save(); close(); toast(q.t ? L('寫好了！') : L('告示牌是空白的，點一下可以再寫。')); } }, input, button(L('寫好了'), null, { type: 'submit', className: 'wide' })));
}
/* ---------- 作物展示台：島上和房間裡共用。on 是台上的作物 ---------- */
const giveBack = on => { if (!on) return; if (on.t) stowTank(on.t, on); else if (on.m) S.special.push(odd(on)); else S.bag[on.i] = (S.bag[on.i] || 0) + 1; }; // 作物收回背包
const cropName = on => on.t ? GOODS[on.t].name : on.m ? MUT.name(on.m) : ITEMS[on.i].name, cropPic = on => on.t ? PICS[on.t] : on.m ? MUT.pic(on.m) : ART.produce(on.i);
const showText = on => on.t ? [cropName(on), on.f.length ? L`裡面有 ${on.f.length} 隻` : L('還沒有魚')] : on.m ? [cropName(on), ...(on.b ? [L`種植者：${on.b}`] : []), L`重 ${MUT.kilos(on.m, on.g)}，研究所收購價 ${tradePrice(on)}$`] : [cropName(on)]; // 走近時顯示的字
function openStand(name, on, mine, note, more = []) { // mine：自己的展示台才有 { put 放上去, take 取下來 }
  if (on) return open(name, el('img', { src: on.t ? icons[on.t] : on.m ? MUT.icon(on.m) : icons[on.i], alt: '', className: 'big' }), el('p', {}, el('b', { textContent: cropName(on) })), ...showText(on).slice(1).map(textContent => el('p', { textContent })), ...(note ? [el('p', { textContent: note })] : []), ...(mine ? [button(L('取下作物'), () => { mine.take(); save(); close(); SFX.play('pickup'); toast(L`${cropName(on)}收進背包了。`); }, { className: 'wide' })] : []), ...more);
  const put = (key, title, sub, q, take) => { const b = button(L('放上去'), () => { if (mine.put(q) === false) return; take(); save(); close(); SFX.play('place'); toast(L`${cropName(q)}放上展示台了。`); }); b.setAttribute('aria-label', L`把${cropName(q)}放上去`); return row(key, title, sub, b); };
  const list = [...spareTanks('tankS').filter((q, i, all) => q.f.length || q.deco || i === all.findIndex(o => !o.f.length && !o.deco)).map(q => put('tankS', GOODS.tankS.name, q.f.length ? swim(q.f) : [L('還沒有魚'), tankNote(q)].filter(Boolean).join(L('，')), { t: 'tankS', ...inTank(q) }, () => useTank(q))), ...S.special.map(q => put('m:' + q.m, MUT.name(q.m), MUT.kilos(q.m, q.g), { ...odd(q), ...grower(q.b || S.name) }, () => S.special.splice(S.special.indexOf(q), 1))), ...owned().map(k => put(k, `${ITEMS[k].name} × ${S.bag[k]}`, '', { i: k }, () => { if (!--S.bag[k]) delete S.bag[k]; }))];
  open(name, el('p', { textContent: L('選一顆作物或小型魚缸放上去，隨時可以取下來。作物不會壞掉。') }), ...(list.length ? list : [el('p', { textContent: L('背包裡還沒有作物，先去收成吧。') })]), ...more);
}
function openThing(q, i) {
  const moves = () => { const n = S.things.indexOf(q), b = (text, act) => button(text, act, { className: 'owned' }); return el('div', { className: 'two' }, b(L('搬到別的地方'), () => startBuild('item', n)), q.on ? b(L('取下魚缸'), () => { giveBack(q.on); delete q.on; refreshLots(); save(); close(); SFX.play('pickup'); toast(L('魚缸收起來了，在「建造」或「佈置」可以再擺出來。')); }) : b(L('收起來'), () => { if (stashThing(n)) close(); })); };
  if (isTank(q)) return openTank(q.k, q, moves); if (q.on && q.on.t) return openTank(q.on.t, q.on, moves);
  if (GOODS[q.k].stand) return openStand(GOODS[q.k].name, q.on, { put: on => { q.on = on; refreshLots(); }, take: () => { giveBack(q.on); delete q.on; refreshLots(); } }, '', [button(L('搬到別的地方'), () => startBuild('item', S.things.indexOf(q)), { className: 'wide owned' }), button(L('收起來'), () => { giveBack(q.on); S.things.splice(S.things.indexOf(q), 1); S.goods[q.k] = (S.goods[q.k] || 0) + 1; refreshLots(); save(); close(); toast(L`${GOODS[q.k].name}收進背包了。`); }, { className: 'wide owned' })]);
  if (q.k === 'sign') return open(L('告示牌'), el('p', { className: 'tale', textContent: q.t || L('（還沒有寫字）') }), button(L('改寫'), () => editSign(q), { className: 'wide' }), button(L('搬到別的地方'), () => startBuild('item', i), { className: 'wide owned' }), button(L('收起來'), () => { S.things.splice(i, 1); S.goods.sign = (S.goods.sign || 0) + 1; refreshLots(); save(); close(); toast(L('告示牌收進背包了。')); }, { className: 'wide owned' }));
  if (q.k === 'campfire') return openFire(q, i); if (q.k === 'smelter') return openSmelter(q, i);
  if (q.m) return open(MUT.name(q.m), el('img', { src: MUT.icon(q.m), alt: '', className: 'big' }), el('p', { textContent: L`重 ${MUT.kilos(q.m, q.g)}，研究所收購價 ${dearer(tradePrice(q))}$` + (MUT.combo(q.m) ? L`。組合「${MUT.COMBOS[MUT.combo(q.m)].name}」，價格 ${MUT.COMBOS[MUT.combo(q.m)].x} 倍` : '') + (q.b ? L`。種植者：${q.b}` : '') }), button(L('搬到別的地方'), () => startBuild('item', i), { className: 'wide' }), button(L('收起來'), () => { S.things.splice(i, 1); S.special.push(odd(q)); refreshLots(); save(); close(); toast(L`${MUT.name(q.m)}收進背包了。`); }, { className: 'wide owned' }));
  const d = GOODS[q.k];
  const free = d.seat ? (d.seats || [...Array(d.w || 1).keys()]).map(n => q.x + n + .5).find(x => ![...friends.values()].some(f => f.sit && Math.hypot(f.x - x, f.y - q.y - 1.5) < .4)) : undefined;
  const by = d.charm ? growing().filter(o => gap(o, { x: q.x, y: q.y, w: 1 }) <= +d.charm).length : 0;
  open(d.name, ...(d.water ? [el('img', { src: icons[q.k], alt: '', className: 'big' }), el('p', { textContent: `${d.note}${L('。')}${Cap(reachText(q))}${L('。')}` })] : []), ...(d.charm ? [el('img', { src: icons[q.k], alt: '', className: 'big' }), el('p', { textContent: L`${d.note}。現在旁邊有 ${by} 株你的作物。同一種道具放再多個，效果都一樣；不同種的可以一起用。` })] : []), ...(free === undefined ? [] : [button(L('坐下'), () => { close(); go(seatAt(free, q.y)); }, { className: 'wide' })]), button(L('搬到別的地方'), () => startBuild('item', i), { className: 'wide' }), button(L('收起來'), () => { tickNature(); S.things.splice(i, 1); S.goods[q.k] = (S.goods[q.k] || 0) + 1; refreshLots(); save(); close(); toast(L`${d.name}收進背包了。`); }, { className: 'wide owned' }));
}
const plain = (title, sub, btn, pic) => el('div', { className: 'row' }, ...(pic ? [pic] : []), el('div', { className: 'info' }, el('b', { textContent: Cap(title) }), ...(sub ? [el('small', { textContent: Cap(sub) })] : [])), ...(btn ? [btn] : []));
const button = (textContent, onclick, more) => el('button', { type: 'button', textContent, onclick, ...more });
function goIndoors() { if (!myRoom()) enterRoom(); openFurnish(); }
function homeTabs(outside) { // 佈置的兩頁：房間裡、房子外觀
  const tab = (name, act, on) => { const b = button(name, act); b.setAttribute('aria-pressed', on); return b; };
  return el('div', { className: 'tabs' }, tab(L('房間裡'), goIndoors, !outside), tab(L('房子外觀'), () => openDecor(), outside));
}
/* ---------- 佈置小屋：點房子上的東西拖著走，下面可以買新的 ---------- */
const deco = { sel: -1, tab: 'home', boxes: [], drag: null };
function bySet(rows) { // rows：[風格, 那一行]。一頁裡有好幾種風格時，分開列、加上標題
  const sets = Object.keys(HOUSE.SETS).filter(id => rows.some(q => q[0] === id)); return sets.length < 2 ? rows.map(q => q[1]) : sets.flatMap(id => [el('h2', { textContent: HOUSE.SETS[id] }), ...rows.filter(q => q[0] === id).map(q => q[1])]);
}
const wallSwatch = k => icons['wall:' + k] = icons['wall:' + k] || ART.tools.sprite(24, 24, () => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) ART.tools.R(x, y, 1, 1, HOUSE.tex(k, x, y)); }).toDataURL();
const partName = q => q.k === 'crop' ? (q.m ? MUT.name(q.m) : ITEMS[q.i].name) : HOUSE.PARTS[q.k].name;
function keepHouse() { refreshLots(); save(); }
function paintDecor() {
  const cv = $('stage'); if (!cv) return; const d = HOUSE.dims(S.style), W = d.w * 16, H = d.top + HOUSE.YARD, dpr = window.devicePixelRatio || 1, side = innerWidth >= 600, room = cv.closest('.decor').clientWidth;
  const k = Math.max(1, Math.floor(Math.min(((side ? room * .55 : room) - 6) * dpr / W, innerHeight * (side ? .66 : .46) * dpr / H, 4 * dpr)));
  if (cv.width !== W * k || cv.height !== H * k) { cv.width = W * k; cv.height = H * k; cv.style.width = W * k / dpr + 'px'; cv.style.height = H * k / dpr + 'px'; }
  const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; deco.boxes = HOUSE.paint(g, S.style, 0, deco.sel);
}
function hitPart(x, y) { // 點到哪個零件：從最上面找起，點到透明的地方不算；手指點得不準，旁邊 2 個像素也算
  for (const near of [0, 2]) for (const b of [...deco.boxes].reverse()) {
    const a = Math.floor(x - b.x), c2 = Math.floor(y - b.y); if (a < -near || c2 < -near || a >= b.im.width + near || c2 >= b.im.height + near) continue;
    const d = b.im.getContext('2d').getImageData(a - near, c2 - near, near * 2 + 1, near * 2 + 1).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return b.i;
  }
  return -1;
}
function showTools() { // 手機上選了零件，下面的按鈕要看得到
  const a = $('decoTools').getBoundingClientRect(), b = sheet.getBoundingClientRect(), over = a.bottom + 10 - b.bottom; if (over > 0) sheet.scrollBy({ top: Math.min(over, $('stage').getBoundingClientRect().top - Math.max(...[...sheet.querySelectorAll('.sheet-head, #stock')].map(q => q.getBoundingClientRect().bottom)) - 4), behavior: calm ? 'auto' : 'smooth' });
}
function selectPart(i) { deco.sel = i; paintDecor(); decoTools(); }
function partBack(q, x, y) { // 前院那裡已經放了擺設，就退回原本的位置
  const o = yardHit(); if (!o) return; q.x = x; q.y = y; toast(L`這裡已經放了${o.m ? MUT.name(o.m) : GOODS[o.k].name}。`);
}
function nudge(dx, dy) { const q = S.style.parts[deco.sel]; if (!q) return; const { x, y } = q; q.x += dx; q.y += dy; HOUSE.hold(q, S.style); partBack(q, x, y); paintDecor(); keepHouse(); }
function stashPart(i) { // 收起來：作物回背包，零件放回倉庫
  const [q] = S.style.parts.splice(i, 1); if (!q) return; if (q.k !== 'crop') S.decor[q.k] = (S.decor[q.k] || 0) + 1; else if (q.m) S.special.push(odd(q)); else S.bag[q.i] = (S.bag[q.i] || 0) + 1;
}
function addPart(q) { // 擺一個新的到房子上，並且選起來
  const n = S.style.parts.filter(o => o.k === q.k).length, d = q.k === 'crop' ? null : HOUSE.PARTS[q.k];
  S.style.parts.push(HOUSE.hold({ ...q, ...(d && d.tint ? { c: HOUSE.firstOf(q.k) } : {}), ...HOUSE.spot(q.k, S.style, n) }, S.style)); deco.sel = S.style.parts.length - 1;
  if (yardHit()) { // 剛買來的位置有擺設，就找前院的空位。都滿了就收進倉庫
    const p = S.style.parts[deco.sel], w = HOUSE.dims(S.style).w, spots = (p.y > HOUSE.GROUND ? [p.y, 14, 30] : [p.y]).flatMap(y => [...Array(w).keys()].map(i => [(i - (w >> 1)) * 16, y])).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y));
    if (!spots.some(([x, y]) => { p.x = x; p.y = y; HOUSE.hold(p, S.style); return !yardHit(); })) { stashPart(deco.sel); deco.sel = -1; keepHouse(); openDecor(); return toast(L`前院沒有空位了，${partName(p)}先收起來。`); }
  }
  keepHouse(); SFX.play('place'); openDecor(); sheet.scrollTop = 0; toast(L`擺上${partName(q)}了，拖到喜歡的位置吧。`);
}
const roomLeft = () => S.style.parts.length < HOUSE.MAX || (toast(L`一間房子最多擺 ${HOUSE.MAX} 個，先收一些起來吧。`), false);
function decoTools() { // 選到的零件可以做什麼
  const box = $('decoTools'); if (!box) return; const list = S.style.parts, i = deco.sel, q = list[i], act = (text, name, f, more) => { const b = button(text, f, { className: 'owned', ...more }); b.setAttribute('aria-label', name); return b; };
  const next = act(L('選下一個'), L('選下一個'), () => selectPart((i + 1) % list.length), { disabled: !list.length });
  if (!q) return box.replaceChildren(el('p', { textContent: L('點房子上的東西，就能拖到喜歡的位置。') }), next);
  const swap = to => { list.splice(i, 1); list.splice(to, 0, q); deco.sel = to; paintDecor(); decoTools(); keepHouse(); };
  const hint = el('p', { textContent: '' }), tell = text => { hint.textContent = text; }; hint.setAttribute('role', 'status');
  const tint = q.k !== 'crop' && HOUSE.PARTS[q.k].tint, colors = !tint ? [] : Object.entries(HOUSE.COLORS[tint].items).map(([id, d]) => {
    const key = `${tint}:${id}`, own = !d.cost || S.owned[key] || id === HOUSE.firstOf(q.k), use = () => { q.c = id; paintDecor(); decoTools(); keepHouse(); };
    const b = button(own ? '' : `${d.cost}$`, () => { if (own) return use(); if (lacking(L`換成${d.name}`, d.need, d.cost)) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = L('買？'); tell(L`${d.name}要 ${d.cost}$，還要${needText(d.need)}。再按一次就買。`); return; } setCoins(S.coins - d.cost); pay(d.need); S.owned[key] = 1; use(); refreshStock(); toast(L`買了${d.name}，之後都能換。`); });
    b.style.background = d.pal[d.pal.length > 2 ? 2 : 0]; b.setAttribute('aria-pressed', q.c === id); b.setAttribute('aria-label', d.name + (own ? '' : L`，${d.cost} 島幣，${needText(d.need)}`)); return b;
  });
  box.replaceChildren(el('b', { textContent: partName(q) }), el('div', { className: 'quick' }, act(L('收起來'), L`收起${partName(q)}`, () => { stashPart(i); deco.sel = -1; keepHouse(); openDecor(); toast(q.k === 'crop' ? L('收回背包了。') : L`收起來了，在「${HOUSE.TABS[HOUSE.PARTS[q.k].tab]}」那一頁可以再擺上去。`); }), next), el('div', { className: 'nudge' }, act('←', L('往左'), () => nudge(-1, 0)), act('↑', L('往上'), () => nudge(0, -1)), act('↓', L('往下'), () => nudge(0, 1)), act('→', L('往右'), () => nudge(1, 0))),
    ...(colors.length ? [el('div', { className: 'swatches' }, ...colors), hint] : []),
    el('div', { className: 'quick' }, act(L('疊到上面'), L('疊到上面'), () => swap(list.length - 1), { disabled: i === list.length - 1 }), act(L('放到後面'), L('放到後面'), () => swap(0), { disabled: !i })));
}
function setHouseSize(size) { // 換大小：原地或旁邊放得下就直接換，放不下就另外選地方
  const a = HOUSE.dims(S.style), style = HOUSE.resize(S.style, size), b = HOUSE.dims(style), near = [];
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) near.push([Math.hypot(x, y), S.house.x + (a.w - b.w) / 2 + x, S.house.y + a.rows - b.rows + y]);
  for (const [, x, y] of near.sort((p, q) => p[0] - q[0])) if (!problem({ kind: 'house', x, y, w: b.w, h: b.h, style })) { S.style = style; S.house = { x, y }; deco.sel = -1; const out = refit(); keepHouse(); SFX.play('build'); openDecor(); return toast(L`換成${b.name}了！${out ? L`房間變小，${out} 樣家具收起來了。` : ''}`); }
  startBuild('house', null, style); toast(L('這裡放不下，選一個新的地方吧。'));
}
function openDecor(tab) {
  if (typeof tab === 'string') deco.tab = tab; const same = sheet.open && $('sheetTitle').textContent === L('佈置小屋'), top = same ? sheet.scrollTop : 0; if (!same) deco.sel = -1;
  const cv = el('canvas', { id: 'stage', tabIndex: 0 }), at = e => { const r = cv.getBoundingClientRect(), d = HOUSE.dims(S.style); return [(e.clientX - r.left - cv.clientLeft) / cv.clientWidth * d.w * 16, (e.clientY - r.top - cv.clientTop) / cv.clientHeight * (d.top + HOUSE.YARD)]; };
  cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', L('小屋。選好東西後，用方向鍵移動。'));
  cv.onpointerdown = e => { if (e.button) return; const [x, y] = at(e), i = hitPart(x, y); selectPart(i); if (i < 0) return; const q = S.style.parts[i]; deco.drag = { id: e.pointerId, q, dx: q.x - x, dy: q.y - y, x: q.x, y: q.y, moved: false }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { const g = deco.drag; if (!g || g.id !== e.pointerId) return; const [x, y] = at(e); g.moved = true; g.q.x = x + g.dx; g.q.y = y + g.dy; HOUSE.hold(g.q, S.style); paintDecor(); };
  cv.onpointerup = cv.onpointercancel = e => { const g = deco.drag; if (!g || g.id !== e.pointerId) return; deco.drag = null; if (g.moved) { partBack(g.q, g.x, g.y); paintDecor(); keepHouse(); } showTools(); };
  cv.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (d && S.style.parts[deco.sel]) { e.preventDefault(); nudge(...d); } };
  const tabs = el('div', { className: 'quick' }, ...Object.entries({ home: L('房子'), ...HOUSE.TABS, crop: L('作物') }).map(([k, t]) => { const b = button(t, () => openDecor(k), { className: 'chip' }); b.setAttribute('aria-pressed', deco.tab === k); return b; })), rows = [];
  const named = (b, name) => { b.setAttribute('aria-label', name); return b; };
  if (deco.tab === 'home') {
    rows.push(el('h2', { textContent: L('大小') }), ...Object.entries(HOUSE.SIZES).map(([k, d]) => { const on = S.style.size === k, own = !d.cost || S.owned['size:' + k];
      return plain(d.name, L`佔地 ${d.w} × ${d.h} 格`, named(own ? button(on ? L('使用中') : L('換成這個'), () => setHouseSize(k), { className: 'owned', disabled: on }) : button(L`${d.cost} 島幣`, () => { if (lacking(L`換成${d.name}`, {}, d.cost)) return; setCoins(S.coins - d.cost); S.owned['size:' + k] = 1; save(); setHouseSize(k); }, S.coins >= d.cost ? {} : { className: 'short' }), L`${d.name}，${on ? L('使用中') : own ? L('換成這個') : d.cost + L(' 島幣')}`)); }));
    rows.push(el('h2', { textContent: L('牆面') }), ...Object.entries(HOUSE.COLORS.wall.items).map(([k, d]) => { const key = 'wall:' + k, on = S.style.wall === k, own = !d.cost || S.owned[key], use = () => { S.style.wall = k; keepHouse(); openDecor(); }, sw = el('img', { src: wallSwatch(k), alt: '' });
      return plain(d.name, own ? '' : L`需要${needText(d.need)}`, named(own ? button(on ? L('使用中') : L('換上'), use, { className: 'owned', disabled: on }) : button(L`${d.cost} 島幣`, () => { if (lacking(L`換成${d.name}`, d.need, d.cost)) return; setCoins(S.coins - d.cost); pay(d.need); S.owned[key] = 1; use(); toast(L`買了${d.name}！`); }, enough(d.need, d.cost) ? {} : { className: 'short' }), L`${d.name}，${on ? L('使用中') : own ? L('換上') : d.cost + L(' 島幣')}`), sw); }));
    if (S.style.parts.length) rows.push(button(L('全部收起來'), e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = L('確定全部收起來？'); return; } while (S.style.parts.length) stashPart(0); deco.sel = -1; keepHouse(); openDecor(); toast(L('都收起來了，可以重新佈置。')); }, { className: 'wide owned' }));
  } else if (deco.tab === 'crop') {
    const put = (key, name, sub, take, q) => { const b = button(L('擺上去'), () => { if (roomLeft()) { take(); addPart(q); } }); b.setAttribute('aria-label', L`擺上${name}`); return row(key, name, sub, b); };
    const list = [...S.special.map((q, i) => put('m:' + q.m, MUT.name(q.m), MUT.kilos(q.m, q.g), () => S.special.splice(i, 1), { k: 'crop', ...odd(q) })), ...owned().map(k => put(k, `${ITEMS[k].name} × ${S.bag[k]}`, '', () => { if (!--S.bag[k]) delete S.bag[k]; }, { k: 'crop', i: k }))];
    rows.push(el('p', { textContent: L('收成的作物也能擺在房子上，不會壞掉，收起來就回到背包。') }), ...(list.length ? list : [el('p', { textContent: L('背包裡還沒有作物，先去收成吧。') })]));
  } else rows.push(...bySet(Object.entries(HOUSE.PARTS).filter(([, d]) => d.tab === deco.tab).map(([k, d]) => {
    const n = S.decor[k] || 0, on = S.style.parts.filter(q => q.k === k).length, buy = named(button(L`買 ${d.cost}$`, () => { if (lacking(L`買${d.name}`, d.need, d.cost) || !roomLeft()) return; setCoins(S.coins - d.cost); pay(d.need); addPart({ k }); }), L`買${d.name}，${d.cost} 島幣`);
    const put = named(button(L('擺上去'), () => { if (!roomLeft()) return; if (!--S.decor[k]) delete S.decor[k]; addPart({ k }); }), L`擺上${d.name}`), im = el('img', { src: HOUSE.icon(k, S.style), alt: '' });
    return [d.set || 'plain', plain(d.name, [on ? L`擺了 ${on} 個` : '', n ? L`收著 ${n} 個` : '', L`需要${needText(d.need)}`].filter(Boolean).join(L('，')), n ? el('div', { className: 'pair' }, put, tone(Object.assign(buy, { className: 'owned' }), enough(d.need, d.cost))) : tone(buy, enough(d.need, d.cost)), im)];
  })));
  open(L('佈置小屋'), homeTabs(true), el('div', { className: 'decor' }, el('div', { className: 'stage' }, cv), el('div', { id: 'decoTools' })), tabs, ...rows); showStock(); paintDecor(); decoTools(); sheet.scrollTop = top;
}
addEventListener('resize', () => { if (sheet.open) paintDecor(); });
const netOpen = () => sheet.open && $('sheetTitle').textContent === L('群組');
const waiting = () => sheet.open && $('sheetTitle').textContent === L('連線中');
let invited = ''; try { invited = NET.cleanCode(sessionStorage.getItem('island-room')); sessionStorage.removeItem('island-room'); } catch (e) { /* 沒有邀請 */ }
function forget() { try { sessionStorage.removeItem(ACTIVE); localStorage.removeItem(ACTIVE); localStorage.removeItem(HELLO); } catch (e) { /* 沒關係 */ } }
const TOOK = 'family-island-took', HELLO = 'family-island-guest'; // TOOK：已經換成哪一份雲端進度；HELLO：選過「先不登入」，下次就不再問
function openLogin(note, fresh2 = false) { // 登入，或建立新帳號
  const p = textContent => el('p', { textContent }), field = (id, text, props) => { const q = el('input', { id, required: true, autocapitalize: 'none', spellcheck: false, ...props }); return [q, [el('label', { className: 'field', htmlFor: id, textContent: text }), q]]; };
  const [name, a] = field('acct', L('帳號（最多 12 個字）'), { type: 'text', maxLength: 12, autocomplete: 'username' }), [pass, b] = field('pass', fresh2 ? L('密碼（至少 6 個字）') : L('密碼'), { type: 'password', minLength: 6, maxLength: 60, autocomplete: fresh2 ? 'new-password' : 'current-password' });
  const [family, c2] = field('family', L('家人邀請碼（8 個英文或數字）'), { type: 'text', maxLength: 12, value: invited, autocomplete: 'off', autocapitalize: 'characters' });
  const keep = el('input', { type: 'checkbox', checked: true }), mine = !USER && !!S.name && !!(S.house || S.fields.length), bring = el('input', { type: 'checkbox', checked: true });
  const show = el('input', { type: 'checkbox' }); show.onchange = () => { pass.type = show.checked ? 'text' : 'password'; };
  const tick = (box, text) => el('label', { className: 'check' }, box, text), msg = el('p', { className: 'warn', textContent: typeof note === 'string' ? note : '' }); msg.setAttribute('role', 'alert');
  const go2 = el('button', { type: 'submit', className: 'wide', textContent: fresh2 ? L('建立帳號') : L('登入') });
  const form = el('form', {}, msg, ...a, ...b, tick(show, L('顯示密碼')), ...(fresh2 ? [...c2, p(L('邀請碼由第一位建立帳號的人自己決定，之後家人都輸入同一組。'))] : []), tick(keep, L('下次自動登入')), ...(fresh2 && mine ? [tick(bring, L`把「${S.name}」在這台裝置上的進度帶進新帳號`)] : []), go2);
  form.onsubmit = async e => {
    e.preventDefault(); if (go2.disabled) return; const user = NET.cleanName(name.value), room = NET.cleanCode(family.value);
    if (!user) { msg.textContent = L('請輸入帳號。'); return; } if (fresh2 && room.length !== 8) { msg.textContent = L('邀請碼要剛好 8 個英文或數字。'); return; }
    go2.disabled = true; msg.textContent = ''; go2.textContent = L('請稍等…');
    try {
      const uid = fresh2 ? await NET.register(user, pass.value, room, keep.checked) : await NET.login(user, pass.value, keep.checked);
      if (fresh2 && mine && bring.checked) { localStorage.setItem(keyOf(uid), JSON.stringify(S)); localStorage.setItem(GUEST + '-moved', JSON.stringify(S)); localStorage.removeItem(GUEST); } // 帶走以後，這台裝置的下一位才不會拿到同一份
      forget(); (keep.checked ? localStorage : sessionStorage).setItem(ACTIVE, uid); leaving = true; location.reload();
    } catch (e2) { go2.disabled = false; go2.textContent = fresh2 ? L('建立帳號') : L('登入'); msg.textContent = NET.why(e2); }
  };
  open(fresh2 ? L('建立帳號') : L('登入望月島'), ...(fresh2 ? [p(L('建立之後，進度會存在雲端，換手機也能接著玩。密碼忘記了沒辦法找回來，請記在安全的地方。'))] : []), form,
    fresh2 ? button(L('我已經有帳號'), () => openLogin('', false), { className: 'wide owned' }) : button(L('第一次玩，建立帳號'), () => openLogin('', true), { className: 'wide owned' }),
    button(L('先不登入，自己玩'), () => { try { localStorage.setItem(HELLO, '1'); } catch (e) { /* 下次再問 */ } if (USER) { forget(); leaving = true; return location.reload(); } close(); }, { className: 'wide owned' }), langBtn());
}
addEventListener('pagehide', () => { if (!leaving) { tickAway(); save(); } });
function openJoin(note) { // 有帳號，但還沒加入家人名單
  const code = el('input', { type: 'text', id: 'family', maxLength: 12, value: invited, autocomplete: 'off', autocapitalize: 'characters' }), msg = el('p', { className: 'warn', textContent: note || '' });
  open(L('輸入家人邀請碼'), msg, el('form', { onsubmit: async e => { e.preventDefault(); try { await NET.join(S.name || L('島民'), NET.cleanCode(code.value)); reload(); } catch (e2) { msg.textContent = NET.why(e2); } } }, el('label', { className: 'field', htmlFor: 'family', textContent: L('家人邀請碼（8 個英文或數字）') }), code, el('button', { type: 'submit', className: 'wide', textContent: L('加入') })), button(L('登出'), signOut, { className: 'wide owned' }));
}
async function signOut() {
  if (held) { forget(); leaving = true; return location.reload(); }
  toast(L('正在登出…')); save(); let ok = false; try { await Promise.race([NET.logout().then(() => { ok = true; }), new Promise(r => setTimeout(r, 6000))]); } catch (e) { /* 連不上時，進度留在這台裝置 */ }
  if (!ok) return toast(L('連不上網路，沒辦法確認進度已經存好。請等連線後再登出。'));
  leaving = true; try { localStorage.removeItem(KEY); } catch (e) { /* 沒關係 */ } forget(); location.reload();
}
function openNet(note) {
  const p = textContent => el('p', { textContent }), hint = typeof note === 'string' && note ? [p(note)] : [];
  if (!USER) return openLogin(note || L('登入後就能看到家人、聊天，進度也會存在雲端。'), !!invited);
  const link = `${location.origin}${location.pathname}#room=${NET.code}`;
  const invite = button(L('傳邀請給家人'), async () => { try { if (navigator.share) await navigator.share({ title: L('望月島'), url: link }); else { await navigator.clipboard.writeText(link); invite.textContent = L('已複製連結'); } } catch (e) { if (e.name !== 'AbortError') invite.textContent = L('請直接告訴家人邀請碼'); } }, { className: 'wide' });
  const chat = el('div', { id: 'chat', className: 'chat' }); chat.setAttribute('role', 'log'); chat.setAttribute('aria-label', L('聊天'));
  const input = el('input', { type: 'text', maxLength: 40, placeholder: L('說點什麼…'), autocomplete: 'off' }); input.setAttribute('aria-label', L('聊天內容'));
  const form = el('form', { className: 'say' }, input, el('button', { type: 'submit', textContent: L('送出') })); form.onsubmit = e => { e.preventDefault(); if (say(input.value)) input.value = ''; };
  open(L('群組'), ...hint, chat, form, el('div', { className: 'quick' }, ...[L('大家好！'), L('來我家玩'), L('謝謝你'), L('我先下線囉')].map(q => button(q, () => say(q), { className: 'owned' }))),
    el('h2', { textContent: L('島上的家人') }), el('div', { id: 'people' }), ...(NET.code ? [el('h2', { textContent: L('家人邀請碼') }), el('p', { className: 'code', textContent: NET.code }), p(L('只告訴家人就好，有邀請碼的人才能加入。')), invite] : []));
  updateOnline(); const old = chatLog.splice(0); old.forEach(q => addChat(...q)); if (!old.length) chat.append(el('p', { id: 'nochat', textContent: L('還沒有人說話。') }));
}
function goPlant(c, k) { // 從背包使用種子：拿著種子，走到最近的空田地
  const free = beds().flatMap(f => { const i = f.plots.indexOf(null); return i < 0 ? [] : [[f, i, ...plotAt(f, i)]]; }).sort((a, b) => Math.hypot(a[2] - me.x, a[3] - me.y) - Math.hypot(b[2] - me.x, b[3] - me.y))[0];
  if (!free) return toast(beds().length ? L('田都種滿了，等收成後再種吧。') : L('還沒有農田，先按「建造」蓋一塊吧。'));
  const [f, i, x, y] = free; close(); go({ x: x + .5, y: y + .5, fx: x + .5, fy: y + (isPot(f) ? 1.5 : .5), act: () => {} }); holdSeed(c, k); toast(L('點一格空地種一株。'));
}
const useBtn = (what, act, put) => { const b = button(put ? L('擺放') : L('使用'), act, { className: 'owned' }); b.setAttribute('aria-label', put ? L`擺放${what}` : L`使用${what}`); return b; };
const LOCK = [0, 1].map(on => `<svg viewBox="0 0 12 13" width="28" height="30" shape-rendering="crispEdges" aria-hidden="true"><path fill="none" stroke="#4a2413" stroke-width="2" d="${on ? 'M3 7V3h1V2h4v1h1v4' : 'M3 7V2h1V1h4v1h1v2'}"/><path fill="#4a2413" d="M1 6h10v7H1z"/><path fill="${on ? '#ffcf3a' : '#cfc6b8'}" d="M2 7h8v5H2z"/><path fill="#4a2413" d="M5 8h2v3H5z"/></svg>`);
/* 依品種和特性篩選。list 是 [{ node 那一列, k 品種, t 突變的類別（一般作物是空的） }]，只列出手上有的選項；done 在每次篩選後執行 */
const sifts = { bag: ['', ''], seeds: ['', ''] }, siftFits = (now, q) => (!now[0] || q.k === now[0]) && (!now[1] || (now[1] === '-' ? !q.t.length : q.t.includes(now[1])));
function lockBtn(r, name, on, flip, again) { // 在一列的最右邊加上鎖
  const q = el('button', { type: 'button', className: 'lock owned', onclick: () => { flip(); save(); SFX.play('pickup'); const top = sheet.scrollTop; again(); sheet.scrollTop = top; toast(on ? L`${name}解鎖了。` : L`${name}鎖起來了，不會被賣掉或送出去。要用的時候會先問你。`); } });
  q.innerHTML = LOCK[on ? 1 : 0]; q.setAttribute('aria-label', on ? L`解鎖${name}` : L`鎖住${name}`); q.setAttribute('aria-pressed', on); r.append(q); r.classList.toggle('locked', on); return r;
}
const lockRow = (key, r, name, again) => !canLock(key) ? r : lockBtn(r, name, !!S.lock[key], () => { if (S.lock[key]) delete S.lock[key]; else S.lock[key] = 1; }, again), lockPet = (q, r, again) => lockBtn(r, FRY.name(q), !!q.l, () => { if (q.l) delete q.l; else q.l = 1; }, again), lockOdd = (q, r, again) => lockBtn(r, MUT.name(q.m), !!q.l, () => { if (q.l) delete q.l; else q.l = 1; }, again);
function siftBar(name, list, done) {
  const now = sifts[name], kinds2 = Object.keys(ITEMS).filter(k => list.some(q => q.k === k)), types = Object.keys(MUT.TYPES).filter(t => list.some(q => q.t.includes(t))), none = list.some(q => !q.t.length);
  const make = (n, label2, all, opts) => { if (!opts.some(q => q[0] === now[n])) now[n] = ''; const id = `sift${name}${n}`, q = el('select', { id, onchange: () => { now[n] = q.value; run(); } }, el('option', { value: '', textContent: all }), ...opts.map(([value, textContent]) => el('option', { value, textContent }))); q.value = now[n]; return el('label', { htmlFor: id }, el('span', { textContent: label2 }), q); };
  const bar = el('div', { className: 'sift' }, make(0, L('品種'), L('全部品種'), kinds2.map(k => [k, ITEMS[k].name])), make(1, L('特性'), L('全部特性'), [...(none && types.length ? [['-', L('沒有突變')]] : []), ...types.map(t => [t, MUT.TYPES[t]])]));
  const run = () => { const on = !!(now[0] || now[1]); let n = 0; list.forEach(q => { q.node.hidden = !siftFits(now, q); if (!q.node.hidden) n++; }); done(on, n); };
  return { bar, run };
}
function openBag() {
  if (!(sheet.open && $('sheetTitle').textContent === L('背包'))) sifts.bag = ['', '']; const list = [], sift = (node, k, t = []) => { list.push({ node, k, t }); return node; };
  const again = () => openBag();
  const keep = (box, k, r, name = nameOf(k)) => lockRow(`${box}:${k}`, r, name, again);
  const have = owned();
  const mats = Object.keys(S.mats).filter(k => S.mats[k] > 0), goods = Object.keys(S.goods), tools = Object.keys(S.tools);
  const seeds = Object.keys(S.seeds), meals = Object.keys(EATS).filter(k => S.bag[k] > 0), raw = Object.keys({ ...FARMED, ...LIFE.CATCH }).filter(k => S.bag[k] > 0), on = Object.keys(LIFE.BOOST).filter(boosted);
  // 每一類可以縮小或打開，記在 S.shut。篩選的時候只看得到有符合的類別，而且都打開
  const parts = [], part = (id, title, ...rows) => { const box = el('div', {}, ...rows), head = el('button', { type: 'button', className: 'fold', onclick: () => { if (S.shut[id]) delete S.shut[id]; else S.shut[id] = 1; save(); fold(); } }, el('span', { textContent: Cap(String(title).trim()) }), el('i')), q = { id, box, head, crop: rows.some(r => list.some(o => o.node === r)) }; parts.push(q); return [el('h2', { className: 'foldhead' }, head), box]; };
  let sifting = false; const fold = () => { parts.forEach(q => { const has2 = [...q.box.children].some(r => !r.hidden), show = !sifting || (q.crop && has2), up = sifting || !S.shut[q.id]; q.head.parentNode.hidden = !show; q.box.hidden = !show || !up; q.head.disabled = sifting; q.head.setAttribute('aria-expanded', up); }); all.textContent = parts.some(q => !S.shut[q.id]) ? L('全部縮小') : L('全部打開'); all.hidden = sifting; };
  const all = button('', () => { if (parts.some(q => !S.shut[q.id])) parts.forEach(q => { S.shut[q.id] = 1; }); else S.shut = {}; save(); fold(); }, { className: 'owned' }), nothing = el('p', { textContent: L('沒有符合的東西。'), hidden: true });
  const body2 = [
    ...(meals.length ? part('food', L('食物'), ...meals.map(k => keep('bag', k, row(k, `${nameOf(k)} × ${S.bag[k]}`, L`${EATS[k].boost.map(b => LIFE.BOOST[b]).join(L('、'))}，${EATS[k].mins} 分鐘`, useBtn(nameOf(k), () => eat(k)))))) : []),
    ...(goods.length ? part('goods', L('做好的物品'), ...goods.map(k => row(k, `${nameOf(k)} × ${S.goods[k]}`, CRAFT.has('charm', k) ? GOODS[k].note : CRAFT.has('place', k) ? L('可以擺在島上') : GOODS[k].note, useBtn(nameOf(k), () => CRAFT.has('place', k) ? placeNew(k) : useBrew(k), CRAFT.has('place', k))))) : []),
    ...(S.carry.length ? part('carry', L('帶在身上的花盆'), ...S.carry.map((q, i) => sift(row(oddOnes(q.p).length ? 'm:' + oddOnes(q.p)[0] : q.p.k, plantName(q.p), ripe(q.p, q.wet) ? L('已經成熟了') : L`還要 ${duration(timeLeft(q.p, q.wet))}`, useBtn(plantName(q.p), () => S.things.length >= MAX_THINGS ? toast(L`最多擺 ${MAX_THINGS} 個，先收一些起來吧。`) : startBuild('item', null, 'pot', undefined, i), true)), q.p.k, [...new Set(oddOnes(q.p).flatMap(MUT.types))]))) : []),
    ...part('seeds', L('種子'), ...(seeds.length ? seeds.map(k => sift(keep('seeds', k, row('seed_' + k, `${ITEMS[k].name}${has(TREES, k) ? L('樹苗') : L('種子')} × ${S.seeds[k]}`, has(TREES, k) ? L('種在草地上，要 3 × 3 格') : L('種在空的田地'), useBtn(ITEMS[k].name + (has(TREES, k) ? L('樹苗') : L('種子')), has(TREES, k) ? () => plantTree(k) : () => goPlant('seeds', k))), ITEMS[k].name + (has(TREES, k) ? L('樹苗') : L('種子'))), k)) : [el('p', { textContent: L('沒有種子了，去園藝店買吧。') })])),
    ...(Object.keys(S.mut).length ? part('mut', L('突變種子'), ...Object.keys(S.mut).map(id => { const { k } = MUT.parse(id), t = has(TREES, k), n = MUT.name(id) + (t ? L('樹苗') : L('種子')); return sift(keep('mut', id, row('m:' + id, `${n} × ${S.mut[id]}`, t ? L('種在草地上，要 3 × 3 格') : L('種在空的田地'), useBtn(n, t ? () => plantTree(k, id) : () => goPlant('mut', id))), n), k, MUT.types(id)); })) : []),
    ...part('mats', L('材料和工具'), ...(mats.length + tools.length ? [...mats.map(k => keep('mats', k, row(k, `${nameOf(k)} × ${S.mats[k]}`, (RES[k] || CRAFT.EXTRA[k]) ? L`來自${(RES[k] || CRAFT.EXTRA[k]).from}` : L('加工材料')))), ...tools.map(k => worn(k, row(k, nameOf(k), GOODS[k].note)))] : [el('p', { textContent: L('點島上的樹、石頭、沙堆和礦石就能採集。') })])),
    ...(S.special.length ? part('special', L`特殊作物 ${S.special.length} / ${MAX_SPECIAL}`, ...S.special.map((q, i) => sift(lockOdd(q, row('m:' + q.m, MUT.name(q.m), MUT.kilos(q.m, q.g), useBtn(MUT.name(q.m), () => placeSpecial(i), true)), again), MUT.parse(q.m).k, MUT.types(q.m)))) : []),
    ...part('crops', L('收成'), ...(have.length ? have.map(k => sift(keep('bag', k, row(k, `${ITEMS[k].name} × ${S.bag[k]}`, '')), k)) : [el('p', { textContent: L('目前是空的，去收成吧！') })])),
    ...(raw.length ? part('raw', L('蛋、牛奶和魚'), ...raw.map(k => keep('bag', k, row(k, `${nameOf(k)} × ${S.bag[k]}`, heftText(heftOf(k)))))) : []),
    ...(S.pets.length ? part('pets', L`養大的魚 ${S.pets.length} / ${FRY.PETS}`, ...S.pets.map(q => lockPet(q, row(FRY.icon(q), FRY.name(q), fishText(q)), again))) : [])]; const { bar, run } = siftBar('bag', list, (on2, n) => { sifting = on2; nothing.hidden = !on2 || n > 0; fold(); });
  open(L('背包'), ...(on.length ? [el('p', { textContent: on.map(k => L`${LIFE.BOOST[k]}：還有 ${duration(S.boost[k] - Date.now())}`).join(L('。')) })] : []), ...(list.length ? [bar] : []), all, nothing, ...body2); run(); showStock();
}
/* ---------- 成就：達到目標就能領獎勵，從右上角的齒輪「設定」打開 ---------- */
const total = set => Object.keys(set).reduce((a, k) => a + (S.found[k] || 0), 0), kinds = set => Object.keys(set).filter(k => S.found[k]).length, st$ = k => S.stat[k] || 0;
const BONUS = .2; // 成就的島幣獎金倍率：下面寫的數字乘上這個，才是實際領到的
const coin = (...a) => a.map(coins => ({ coins }));
const DEEDS = { // [圖示, 名稱, 說明, 現在的數字, 目標, 每一階的獎勵]
  [L('種田')]: {
    harvest: ['radish', L('大豐收'), L('收成作物和水果'), () => total(ITEMS), [20, 200, 1000, 5000], coin(50, 300, 1500, 8000)],
    plant: ['seed_radish', L('播種高手'), L('播種'), () => st$('plant'), [20, 200, 1000], [{ coins: 50 }, { grow: 2 }, { grow: 5, coins: 1000 }]],
    water: ['glass', L('細心澆水'), L('澆水'), () => st$('water'), [5, 50, 200], coin(40, 300, 1200)],
    kinds: ['pumpkin', L('什麼都種'), L('收成過不同的作物和水果'), () => kinds(ITEMS), [5, 10, 18], coin(100, 1000, 20000)],
    fruit: ['apple', L('果園主人'), L('收成水果'), () => total(TREES), [10, 100, 500], coin(80, 600, 3000)],
  },
  [L('突變')]: {
    mut: ['m:radish||violet||', L('突變獵人'), L('收成突變作物'), () => st$('mut'), [1, 10, 50, 200], [{ coins: 100 }, { tonic: 1 }, { tonic: 3, coins: 1000 }, { tonic: 5, coins: 8000 }]],
    types: ['m:tomato||||rainbow', L('八種光彩'), L('收成過不同類的突變'), () => new Set(Object.keys(S.dex).map(k => MUT.typeOf(k.split('|')[1]))).size, [3, 5, 8], [{ dye: 2 }, { shine: 2 }, { coins: 10000, tonic: 3 }]],
    stack: ['m:pumpkin||||gold.fire', L('層層疊疊'), L('一株作物上疊加的突變'), () => st$('stack'), [2, 3, 4, 5], [{ coins: 200 }, { coins: 1000 }, { coins: 5000 }, { coins: 20000 }]],
    cross: ['m:strawberry|||heart|gold', L('配種專家'), L('配種成功'), () => st$('cross'), [1, 5, 20], [{ tonic: 1 }, { tonic: 3, coins: 1000 }, { elder: 1, coins: 8000 }]],
    dex: ['m:grape||||gold', L('突變博士'), L('收集突變圖鑑'), () => Object.keys(S.dex).length, [10, 50, 150, 300], coin(500, 3000, 20000, 200000)],
    brew: ['tonic', L('調配大師'), L('在營火旁調配肥料'), () => st$('brew'), [1, 10, 50], [{ grow: 1 }, { tonic: 2 }, { tonic: 5, coins: 2000 }]],
  },
  [L('釣魚和料理')]: {
    fish: ['bream', L('釣魚好手'), L('釣魚'), () => total(FISH), [1, 30, 150], coin(50, 400, 2500)],
    fishes: ['gold', L('魚類專家'), L('釣到不同的魚'), () => kinds(FISH), [3, 6, 10, 20, 30], coin(100, 500, 5000, 10000, 50000)],
    cook: ['grillfish', L('營火主廚'), L('做料理'), () => st$('cook'), [1, 10, 50], coin(60, 400, 2500)],
    dishes: ['pumpkinpie', L('滿滿一桌菜'), L('做過不同的料理'), () => kinds(DISHES), [3, 7, 15], coin(300, 2000, 8000)],
  },
  [L('島上生活')]: {
    gather: ['wood', L('採集達人'), L('採集資源'), () => st$('gather'), [10, 100, 500], [{ wood: 10, stone: 10 }, { metal: 10 }, { ingot: 10, coins: 1000 }]],
    craft: ['axe', L('巧手工匠'), L('合成物品'), () => st$('craft'), [5, 30, 100], coin(80, 500, 2000)],
    things: ['lantern', L('佈置達人'), L('在島上擺東西'), () => S.things.length, [5, 20, 50], coin(100, 500, 2000)],
    task: ['cake', L('熱心助人'), L('完成村民的任務'), () => st$('task'), [1, 20, 100], coin(50, 600, 4000)],
    tale: ['bread', L('聽故事的人'), L('聽村民說故事'), () => TELLERS.reduce((a, v) => a + S.tale[v.key].ch, 0), [1, 10, 28, TELLERS.reduce((a, v) => a + v.tale.length, 0)], coin(50, 500, 5000, 10000)],
    help: ['milk', L('好家人'), L('跟家人揮手或幫忙澆水'), () => st$('help'), [1, 20, 100], coin(50, 300, 1500)],
    rich: ['coins', L('小小富翁'), L('身上的島幣'), () => S.coins, [1000, 10000, 100000], [{ dye: 1 }, { shine: 2 }, { shine: 5, tonic: 5 }]],
  },
};
const cropPay = k => Math.round((20 + Math.sqrt(ITEMS[k].base || ITEMS[k].price) * 10) / 10) * 10;
const deedOf = id => { // 編號：c: 作物收成、d: 突變圖鑑、f: 魚，其他在 DEEDS
  const k = id.slice(2);
  if (id.startsWith('c:')) return [k, ITEMS[k].name, L('收成'), () => S.found[k] || 0, [10, 100, 500], coin(cropPay(k), cropPay(k) * 4, cropPay(k) * 12)];
  if (id.startsWith('d:')) return [k, ITEMS[k].name, L('突變'), () => MUT.LIST[k].filter(t => S.dex[`${k}|${t}`]).length, [1, 5, 10, 20], [{ coins: 100 }, { tonic: 1 }, { tonic: 2, coins: 1500 }, { ['m:' + MUT.only(k, 'rainbow')]: 1, coins: 10000 }]];
  if (id.startsWith('x:')) return ['m:' + MUT.sample(k), MUT.COMBOS[k].name, L('收成'), () => S.combo[k] || 0, [1, 5], coin(2000, 10000)];
  if (id.startsWith('f:')) return [k, FISH[k].name, L('釣到'), () => S.found[k] || 0, [1, 20], coin(FISH[k].base * 3, FISH[k].base * 15)];
  return Object.values(DEEDS).find(g => has(g, id))[id];
};
const TABS = { deeds: Object.values(DEEDS).flatMap(Object.keys), crops: [...Object.keys(ITEMS).map(k => 'c:' + k), ...Object.keys(ITEMS).map(k => 'd:' + k)], fish: Object.keys(FISH).map(k => 'f:' + k), combos: Object.keys(MUT.COMBOS).map(k => 'x:' + k) };
const prizeOf = (id, n) => { const d = deedOf(id)[5][n]; return d.coins ? { ...d, coins: Math.max(1, Math.round(d.coins * BONUS)) } : d; };
const claimed = id => S.claim[id] || 0, winnable = id => { const [, , , now, goals] = deedOf(id), n = claimed(id); return n < goals.length && now() >= goals[n]; };
const prizeText = d => Object.entries(d).map(([k, n]) => k === 'coins' ? `${n}$` : `${k.startsWith('m:') ? MUT.name(k.slice(2)) + (has(TREES, MUT.parse(k.slice(2)).k) ? L('樹苗') : L('種子')) : nameOf(k)} × ${n}`).join(L('、'));
function claim(ids) { // 一次領完已經達成的每一階
  const got = {}; ids.forEach(id => { while (winnable(id)) { const p = prizeOf(id, claimed(id)); S.claim[id] = claimed(id) + 1; Object.entries(p).forEach(([k, n]) => { got[k] = (got[k] || 0) + n; }); } });
  if (!Object.keys(got).length) return; Object.entries(got).forEach(([k, n]) => { if (k.startsWith('m:')) S.mut[k.slice(2)] = (S.mut[k.slice(2)] || 0) + n; else if (has(BREW, k)) S.goods[k] = (S.goods[k] || 0) + n; else put(k, n); });
  save(); SFX.play('done'); toast(L`領到${prizeText(got)}！`);
}
let won = null;
function badge() { // 「設定」上的紅點，有新成就時通知一次
  const list = Object.values(TABS).flat().filter(winnable), fresh2 = won && list.filter(id => !won.has(id)); won = new Set(list);
  $('btnSet').classList.toggle('dot', list.length > 0); $('btnSet').setAttribute('aria-label', L`設定${list.length ? L`，有 ${list.length} 個成就獎勵可以領` : ''}`);
  if (fresh2 && fresh2.length) { const d = deedOf(fresh2[0]); news(fresh2.length > 1 ? L`達成 ${fresh2.length} 個成就！到右上角齒輪「設定」的成就領獎勵。` : L`達成成就「${/^.:/.test(fresh2[0]) ? d[2].trim() + (EN ? ' ' : '') + d[1] : d[1]}」！到右上角齒輪「設定」的成就領獎勵。`); }
}
const meter = (now, goal) => { const b = el('i', { className: 'meter' }), f = el('i'); f.style.width = Math.min(100, now / goal * 100) + '%'; b.append(f); b.setAttribute('aria-hidden', true); return b; };
const mystery = () => el('div', { className: 'mystery', textContent: '?' }); // 還沒種出或釣到的，不讓人看到是什麼
const grownOnce = k => !!S.found[k] || MUT.LIST[k].some(t => S.dex[`${k}|${t}`]);
function openDeeds(tab = 'deeds', at = 0) { // at：從圖鑑回來時，捲回原來的位置
  const top = at || (sheet.open && $('sheetTitle').textContent === L('成就') && sheet.dataset.tab === tab ? sheet.scrollTop : 0), again = () => openDeeds(tab);
  const tabs = el('div', { className: 'tabs' }, ...[['deeds', L('成就')], ['crops', L('作物')], ['fish', L('魚類')], ['combos', L('組合')]].map(([k, t]) => { const b = button(t, () => openDeeds(k)); b.setAttribute('aria-pressed', k === tab); if (TABS[k].some(winnable)) { b.classList.add('dot'); b.setAttribute('aria-label', t + L('，有獎勵可以領')); } return b; }));
  const line = id => { const [, , what, now, goals] = deedOf(id), n = claimed(id), v = now(); return n >= goals.length ? [el('small', { textContent: L`${what} ${v}，獎勵都領完了` })] : [el('small', { textContent: L`${what} ${Math.min(v, goals[n])} / ${goals[n]}，獎勵 ${prizeText(prizeOf(id, n))}` }), meter(v, goals[n])]; };
  const item = (ids, title, pic, more = []) => { const r = row(pic, title, ''), ok = ids.some(winnable), b = button(L('領取'), () => { claim(ids); again(); }); b.setAttribute('aria-label', L`領取${title}的獎勵`); r.querySelector('small').remove(); r.querySelector('.info').append(...ids.flatMap(line)); if (ok || more.length) r.append(el('div', { className: 'pair' }, ...(ok ? [b] : []), ...more)); return r; };
  const parts = tab === 'deeds' ? Object.entries(DEEDS).flatMap(([g, set]) => [el('h2', { textContent: g }), ...Object.entries(set).map(([id, d]) => item([id], d[1], d[0]))])
    : tab === 'combos' ? [el('p', { textContent: L`一株作物同時有特別的幾種突變，就會變成「組合」，有專屬的名字和外觀，價格也更高。已經湊出 ${Object.keys(S.combo).length} / ${Object.keys(MUT.COMBOS).length} 種。` }), ...Object.entries(MUT.COMBOS).map(([k, d]) => { if (!S.combo[k]) return plain(L('？？？'), L`要 ${d.need.length} 種突變湊在一起`, null, mystery()); const r = item(['x:' + k], d.name, 'm:' + MUT.sample(k)); r.querySelector('.info').append(el('small', { textContent: L`${d.need.map(t => MUT.TRAITS[t].name).join(L('＋'))}，價格 ${d.x} 倍` })); return r; })]
    : tab === 'fish' ? Object.entries(FISH).map(([k, d]) => { const r = item(['f:' + k], S.found[k] ? d.name : L('？？？'), k); if (!S.found[k]) r.querySelector('img').replaceWith(mystery()); r.querySelector('.info').append(el('small', { textContent: L`在${homeOf(d)}${d.night ? L('，晚上才有') : ''}` })); const got = MIXED(k).map(g => `${gradeName(k, g)} × ${S.found[`${k}_${g}`]}`); if (got.length) r.querySelector('.info').append(el('small', { textContent: got.join(L('、')) })); return r; })
    : Object.entries(ITEMS).map(([k, d]) => { if (grownOnce(k)) return item(['c:' + k, 'd:' + k], d.name, k, [button(L('圖鑑'), () => openDex(k), { className: 'owned' })]); const r = plain(L('？？？'), L('還沒種出過'), null, mystery()); return r; });
  const all = TABS[tab].filter(winnable); sheet.dataset.tab = tab;
  open(L('成就'), tabs, ...(all.length > 1 ? [button(L`全部領取（${all.length} 個）`, () => { claim(TABS[tab]); again(); }, { className: 'wide' })] : []), ...parts); sheet.scrollTop = top;
}
function openDex(k) { // 一種作物的 21 種突變
  const at = sheet.scrollTop, back = () => openDeeds('crops', at), list = MUT.LIST[k], found = list.filter(t => S.dex[`${k}|${t}`]).length;
  open(L`${ITEMS[k].name}的突變 ${found} / ${list.length}`, el('p', { textContent: L('同一株可以疊加好幾種突變，收成時每一種都會記下來。問號是還沒種出過的，種出來才看得到。') }),
    el('div', { className: 'dex' }, ...list.map(t => { const n = S.dex[`${k}|${t}`], c2 = n ? el('div', { className: t }, el('img', { src: MUT.icon(MUT.only(k, t)), alt: '' }), el('b', { textContent: MUT.TRAITS[t].name }), el('small', { textContent: L`收成 ${n} 個` })) : el('div', {}, mystery(), el('b', { textContent: L('？？？') }), el('small', { textContent: L('還沒種出過') })); return c2; })),
    el('h2', { textContent: L('怎麼突變') }), ...Object.values(MUT.FACTORS).filter(d => !d.moon).map(d => plain(d.name, `${d.tip ? d.tip + L('。') : ''}${Object.keys(d.odds).length ? L`可能變成：${Object.keys(d.odds).map(t => MUT.TYPES[t]).join(L('、'))}` : ''}`)), plain(L('被雷打中'), L('下雨時偶爾會打雷。被打中的作物變成：轟雷，旁邊 1 格以內很可能變成：烈焰')), ...(S.tower.c >= 0 ? [plain(L('月靈的能量'), L('你不在線上的時候，牠正在用哪一種能量，作物就比較容易變成那一種'))] : []), button(L('回到成就'), back, { className: 'wide owned' })); backTo = back;
}
function openMap() {
  if (!st$('map')) { bump('map'); save(); }
  const cv = WORLD.map(), g = cv.getContext('2d'), x = Math.floor(me.x) - X0, y = Math.floor(me.y) - Y0;
  const dot = (q, w, h, col) => { g.fillStyle = col; g.fillRect(q.x - X0, q.y - Y0, w, h); };
  friends.forEach(f => { f.fields.forEach(q => !q.hidden && dot(q, q.w, q.h, '#8a5a35')); if (f.house && !f.house.hidden) dot(f.house, HOUSE.dims(f.style).w - 1, HOUSE.dims(f.style).h - 1, '#b45ad0'); dot({ x: Math.floor(f.x) - 1, y: Math.floor(f.y) - 1 }, 3, 3, '#ff8ad8'); });
  S.trees.forEach(q => dot(q, 3, 3, '#a4e04a')); S.fields.forEach(q => dot(q, q.w, q.h, '#8a5a35')); if (S.house) dot(S.house, HOUSE.dims(S.style).w - 1, HOUSE.dims(S.style).h - 1, '#e0331f');
  HOSTS.forEach(v => { if (v.lot) dot(v.lot, v.lot.w - 1, v.lot.h - 1, '#f2a03a'); });
  PEOPLE.forEach(v => dot({ x: Math.floor(v.x) - 1, y: Math.floor(v.y) - 1 }, 2, 2, S.asked[v.key] === today() ? '#d8d8d8' : '#1fe0e8'));
  if (!trader.away) { dot({ x: Math.floor(trader.x) - 2, y: Math.floor(trader.y) - 2 }, 5, 5, '#3b1206'); dot({ x: Math.floor(trader.x) - 1, y: Math.floor(trader.y) - 1 }, 3, 3, '#c07af0'); }
  g.fillStyle = '#3b1206'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = '#ffe03a'; g.fillRect(x - 2, y - 2, 5, 5);
  cv.className = 'map'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', L('小島地圖'));
  const home = el('button', { type: 'button', className: 'wide', textContent: L('回到小屋') });
  home.onclick = () => { leaveRoom(true); Object.assign(me, homeSpot(), { dir: 'down', path: [], then: null }); cam.x = me.x; cam.y = me.y; close(); };
  const next = S.guide !== 5 ? '' : !soldCrop() ? L('園藝店') : hotRadish() && !st$('lab') ? L('蔬果研究所') : !st$('seed') ? L('園藝店') : ''; // 新手教學的下一站
  open(L('地圖'), ...(next ? [el('p', { textContent: L`黃色的方塊是你。按下面的「${next}」，就會自己走過去。` })] : []), cv, home, el('h2', { textContent: L('想去哪裡') }), el('div', { className: 'quick' }, ...[[L('園藝店'), [27.5, 9.5]], [L('蔬果研究所'), [22.5, 9.5]], [L('食物店'), [WORLD.FOOD[0], WORLD.FOOD[1] + .5]], [L('材料店'), [WORLD.MATS[0], WORLD.MATS[1] + .5]], [L('乳牛牧場'), [8.5, 26.5]], [L('雞舍'), [22.5, -6.5]], [L('綿羊牧場'), [39.5, 22.5]], [L('城堡'), [WORLD.CASTLE[0], WORLD.CASTLE[1] + .5]], [L('城堡前的社區'), [166.5, -27.5]], [L('寒帶作物研究所'), [WORLD.IGLOO[0], WORLD.IGLOO[1] + .5]], [L('聖誕樹廣場'), [16.5, 12.5]], [L('沙漠綠洲'), [88.5, -37]], [L('海底遺跡'), [108.5, -71.5]], [L('金字塔'), [WORLD.PYRAMID[0], WORLD.PYRAMID[1] + .5]], ...(shopOpen() ? [[L('獅身人面像小店'), shopDoor()]] : []), [L('雪地高原'), [-16.5, -70]], [L('雪山頂'), [-16.5, -116.5]], [L('北方森林'), [56.5, -88]], [L('涼亭'), [84.5, 8.5]], [L('漁港'), [WORLD.FISHERY[0], WORLD.FISHERY[1] + .5]], [L('水族研究所'), [WORLD.PALACE[0], WORLD.PALACE[1] + .5]]].map(([n, [x, y]]) => button(n, () => { leaveRoom(); close(); me.then = null; me.path = pathTo(me, x, y); toast(L`走去${n}。`); }, { className: n === next ? 'hint' : 'owned' }))),
    el('h2', { textContent: L('旅行商人') }), trader.away ? plain(trader.name, L('天黑後回去休息了，天亮後會再來')) : plain(trader.name, L`在${trader.stop || L('路上')}，賣突變種子`, button(L('去找'), () => { close(); go({ x: trader.x, y: trader.y, fx: trader.x + (trader.x > me.x ? -1 : 1), fy: trader.y, villager: trader, act: () => { if (Math.hypot(trader.x - me.x, trader.y - me.y) < 3) openTrader(); else toast(L`${trader.name}已經走開了。`); } }); })),
    el('h2', { textContent: L('村民在哪裡') }),
    ...PEOPLE.map(v => plain(v.name, `${placeName(v)}${taleReady(v) ? L('，有故事想說') : S.asked[v.key] !== today() ? L('，有任務') : ''}`, seekBtn(v))));
}
function firstLot() { // 新玩家的房子：預設的位置被家人用了，就找最近的空地
  const near = []; for (let y = -34; y <= 34; y++) for (let x = -34; x <= 34; x++) near.push([Math.hypot(x, y), 4 + x, 5 + y]);
  const d = HOUSE.dims(S.style); let n = 0; for (const [, x, y] of near.sort((a, b) => a[0] - b[0])) { if (!WORLD.buildable(x, y) || !WORLD.buildable(x + d.w - 1, y + d.rows - 1) || nearPublic({ x, y, w: d.w, h: d.h }) || allLots().some(o => overlap({ x, y, w: d.w, h: d.h }, o))) continue; moveBuild(x, y); if (!build.bad || ++n > 60) return; }
}
const HELP = [ // 玩法：[分類, [[小標題, 說明], …]]。只寫怎麼做，不寫機率和計算
  [L('開始玩'), [
    [L('走路'), L('點地面就會走過去。電腦可以用方向鍵，手機可以用左下角的搖桿。')],
    [L('做事'), L('走到東西旁邊，按右下角的按鈕（電腦是空白鍵）就能採收、聊天或砍樹。直接點那樣東西也可以。')],
    [L('畫面上的圖示'), L('卷軸是任務，對話泡泡是聊天，齒輪是設定。手機上三條線的圖示是選單，裡面有背包、合成、建造和地圖。')],
    [L('放大和縮小'), L('用兩根手指或滑鼠滾輪，就能調整畫面的遠近。')],
    [L('找路'), L('打開地圖，選想去的地方就會走過去。也能按「回到小屋」。')],
    [L('聲音和音樂'), L('在「設定」的「聲音」裡，可以分別調整音效、大自然的聲音和音樂。')],
    [L('進度'), L('登入後，進度會存在雲端，換裝置也能接著玩。沒有登入的話，只存在這台裝置的瀏覽器裡。')],
  ]],
  [L('種田'), [
    [L('播種'), L('在園藝店買種子，點空的田地選一種，種子就會拿在手上，點一格種一株，花盆也可以。想種別的就按「換種子」。關掉遊戲，作物也會繼續長。')],
    [L('澆水'), L('點作物就會替整塊田澆水。土乾的時候也會長，但是比較慢。')],
    [L('採收'), L('作物成熟後，點一下就能採收。按住動作按鈕一邊走，可以一路採收。有些作物會再結果幾次。')],
    [L('果樹'), L('在園藝店買樹苗，種在草地上，要 3 × 3 格的空地。每人最多 50 棵，每棵可以採摘 10 次，採完就會消失。')],
    [L('花盆'), L('在「合成」或「建造」做花盆，草地、沙灘、沙漠和雪地都能放。澆過水後點裡面的作物，可以搬走或帶在身上。')],
    [L('把作物挖進花盆'), L('先在「合成」做幾個花盆放在背包。田裡還在長的作物澆過水後，點它，再按「挖進花盆」。')],
    [L('把花盆作物種回田裡'), L('先點花盆裡的作物，按「帶在身上」，再點田裡的空格子，選那株作物按「種下」。花盆會收回背包，突變和成長進度都會保留。')],
    [L('清除作物'), L('點還在長的作物，視窗最上面可以清除這一株。種子不會還。')],
    [L('偷摘'), L('點家人的田，每天可以偷摘每位家人 1 株成熟的作物。對方會收到通知。')],
  ]],
  [L('突變和配種'), [
    [L('突變'), L('作物長大的時候可能會突變，變色、變形或發光。同一株可以有好幾種突變，越多越值錢。')],
    [L('怎麼比較容易突變'), L('天氣、晚上、地形、營火和肥料都有影響。「成就」裡作物的「圖鑑」會寫每種突變怎麼來。')],
    [L('突變道具'), L('在「建造」可以做突變道具，放在作物旁邊就有效，只影響周圍 1 格，蜜蜂箱是周圍 3 格。')],
    [L('灑水器'), L('擺在農田或盆栽旁邊 2 格內，就會自動澆水。只要碰到一角，整塊田都澆得到。')],
    [L('突變種子'), L('收成作物時，偶爾會掉出突變種子。')],
    [L('配種'), L('兩株同一種作物種在隔壁，突變不一樣，都成熟後採收，有機會掉出混合兩邊突變的種子。用配種盆栽或蜜蜂箱，機會更大。')],
    [L('組合'), L('特別的幾種突變湊在一起，會變成「組合」，有自己的名字和外觀，也更值錢。')],
    [L('研究所'), L('溫室裡的蔬果研究所和雪地上的寒帶作物研究所，都會收購突變作物。種出來的會自動記在圖鑑裡，也會在寒帶作物研究所展出，可以進去參觀。')],
  ]],
  [L('釣魚'), [
    [L('準備釣竿'), L('用羊毛合成繩子，再做釣竿。長堤上的阿海可以教你，還會借你竿子練習。')],
    [L('怎麼釣'), L('點水面拋竿。魚會先拉著浮標跑，等浮標沉下去、出現「！」，再點一下畫面。')],
    [L('在哪裡釣'), L('每種魚住的地方不一樣，有些晚上才有。「成就」的「魚類」會寫在哪裡。')],
    [L('特別的魚'), L('偶爾會釣到特別大、顏色不同、金色或發白光的魚，比較值錢。')],
    [L('賣魚'), L('漁港的漁市場價錢最好，每天還有一種魚特別貴。特別大、顏色不同或有其他特性的魚，要賣給水族研究所的海豹館長。')],
    [L('水族研究所'), L('在漁港東邊，走過石橋就到。小水族箱放你釣過的魚，大水槽放全家最值錢的 7 條。門口左邊的魚缸是最值錢的 7 隻小型魚，右邊是最值錢的 7 隻蝦子、梭子蟹和小龍蝦，走過去就能看。')],
    [L('魚缸'), L('跟水族研究所的海豹館長買，要交材料和島幣。可以擺在島上或家裡，點魚缸就會放大，可以放魚進去，淡水魚和海水魚可以一起養。按「餵食」選作物，再點想丟的位置，魚會游過來搶著吃。沒吃完的最多留 12 小時。按「佈置」可以放裝飾、換底沙和背景，小型魚缸放 3 個、中型 6 個、大型 12 個。')],
    [L('養小魚'), L('兩隻同一種的成魚在同一天都吃飽，隔天天亮就有機會生小魚，這時候頭上偶爾會冒出小愛心。一天吃飽一次就算，不用一直餵。島上的一天是 8 小時，天亮是 7 點、15 點和 23 點，天黑是 12 點、20 點和 4 點。小型魚吃飽以後，每次天黑和天亮都會長大一次，最快一天就是成魚。中型魚要吃飽 3 天，大型魚要 8 天。沒吃飽只是不長大，不會死掉。小魚可能有爸媽的特性，也可能有爸媽前一天吃的作物的特性，吃越多有機會越高。偶爾會有爸媽沒有的特性。養大的魚放在背包另外一區，可以賣給漁市場和食物店，有特性的只有水族研究所收。價錢是釣到的一半，原本不到 100$ 的魚不打折。')],
  ]],
  [L('採集和合成'), [
    [L('採集'), L('點樹、仙人掌、石頭、沙堆和礦石，等圓圈跑滿就能拿到材料。草叢和枯草用手拔，會拿到 1 個木頭。採過的地方過一陣子會長回來。在小屋、農田、盆栽和攤位的範圍內，採掉就變成空地，把這些東西移走才會長回來。藍寶石一定會長回來。')],
    [L('工具'), L('有工具採得比較快，也拿得比較多。工具用久了會壞，要重新合成。')],
    [L('合成'), L('按「合成」可以做工具、花盆和加工材料。擺設和灑水器在「建造」裡。')],
    [L('營火'), L('在「建造」做一座營火擺在島上，就能做料理和調配肥料。要用到魚的時候，同一種魚都可以，有特性的也能用，會先讓你選。')],
    [L('食物'), L('吃了食物，會有一段時間的好處，畫面左邊會顯示還剩多久。一樣的效果不會疊加。')],
    [L('牧場'), L('雞舍、乳牛牧場和綿羊牧場的地上，會有雞蛋、牛奶和羊毛，走過去就能撿。')],
    [L('背包上鎖'), L('作物、種子和魚旁邊有鎖。鎖起來就不會被賣掉或送出去。要用在合成或任務時，會先問你。食物和材料不能鎖。')],
  ]],
  [L('商店和賺錢'), [
    [L('賺島幣'), L('賣掉收成、魚、雞蛋和牛奶，或完成村民每天的任務，都能賺島幣。')],
    [L('園藝店'), L('賣普通到傳說的種子和樹苗，也收購一般作物。每 30 分鐘補貨，存貨是全家共用的。')],
    [L('食物店和材料店'), L('食物店賣吃了有幫助的食物，也收購雞蛋、牛奶和魚。材料店可以買賣木頭、羊毛等材料。')],
    [L('擺攤'), L('在「建造」做一個攤位擺在島上，最多放 20 份東西，自己訂價錢。你不在線上，家人也能買。')],
    [L('旅行商人'), L('沙沙白天會來島上賣突變種子，也會跟你買，天黑就離開。打開地圖就能找到。')],
    [L('燈塔商店'), L('聽完第一部故事、點亮燈塔後才會開。賣配種盆栽、肥料熔煉爐和少見的種子。')],
    [L('肥料熔煉爐'), L('在燈塔商店用島幣和材料買，擺在自己的小屋附近，只有自己能用。高級肥料都在這裡做，每種要用 1 到 2 條指定的中型魚，還有一般的肥料、蛋、牛奶和作物。')],
  ]],
  [L('房子和裝扮'), [
    [L('蓋房子和農田'), L('按「建造」，下面會出現可以放的東西，點一樣就能選地點。農田越多塊，下一塊就越貴。')],
    [L('可以擺在哪裡'), L`擺設要放在自己的小屋左右 ${HOME_REACH.side} 格、後方 ${HOME_REACH.back} 格、前方 ${HOME_REACH.front} 格內，也可以放在攤位周圍 ${STALL_REACH} 格內，或緊鄰自己的農田、盆栽。房子旁邊空著的格子也可以放，門前那一排要留著走路。農田、盆栽、攤位和果樹可以放在島上任何空地。公共的房子和牧場周圍 ${WORLD.ROOMY} 格、藍寶石旁邊 1 格，都不能蓋東西。`],
    [L('無主物件'), L('不在範圍內的擺設，走近會看到主人的名字和剩餘時間。2 天後變成無主物件，誰先拿到就是誰的。在那之前搬回範圍內或收起來，就還是自己的。')],
    [L('搬東西'), L('按「建造」後，點自己的房子、農田、果樹或擺設，拖到新的位置，再按「放在這裡」。農田要先清空作物。')],
    [L('收起東西'), L('按「建造」後，點自己的東西，再按「收起來」。小屋、農田和果樹收在「建造」的「房子和田」，隨時可以再擺出來，不用錢。果樹會保留果實和剩下的採摘次數，收起來時不會長。')],
    [L('拆除'), L('按「建造」後，點自己的農田或擺設，再按「拆除」。東西會消失，退還 70% 的建材，島幣不退。')],
    [L('佈置家裡'), L('走進家裡按「佈置」，可以買家具、地板和壁紙，拖到喜歡的位置。也有日式、木屋和城堡風格的。')],
    [L('房子外觀'), L('在「建造」裡點「房子外觀」，可以換大小、牆面、屋頂和裝飾。屋頂、門窗都能點了收起來，再換別種。有日式、木屋和白石城堡的零件，可以混著用。')],
    [L('參觀家人的房子'), L('點家人的房子就能進去。不想讓人進來，可以在「佈置」裡鎖門。')],
    [L('名字和裝扮'), L('到城堡找管家阿福，可以改名字和基礎裝扮。特別的裝扮找裁縫彩線。')],
  ]],
  [L('島上探險'), [
    [L('沙漠'), L('在小鎮的東北邊，沙堆和礦石比較多，還有少見的藍寶石。')],
    [L('雪地高原'), L('在島的左上角，可以採冰晶。這裡只下雪，不下雨。沿著山路往北走，可以爬到雪山頂。')],
    [L('北方森林和玫瑰平原'), L('北方森林有湖和很多樹。玫瑰平原在島的最東邊，地方很大，適合蓋房子和種田。')],
    [L('海上'), L('海裡有礁岩、漩渦、海草、沈船和海底遺跡，那裡有別處沒有的魚。')],
    [L('城堡'), L('城堡在玫瑰平原的北邊，可以進去。廚師胡椒每天會用好價錢收一樣東西。')],
    [L('動物'), L('島上會遇到袋鼠、駱駝和奇異鳥，海邊會遇到海豚和鯨魚。點一下就能打招呼。')],
    [L('白天和晚上'), L('白天 5 小時，晚上 3 小時。晚上會出現不一樣的生物。「設定」會寫還有多久天黑或天亮。')],
    [L('天氣'), L('島上偶爾會下雨。下大雨時可能打雷，被打中的作物會突變。')],
  ]],
  [L('故事和任務'), [
    [L('故事'), L('村民頭上有驚嘆號，就是有故事想跟你說。每聽完一章都有謝禮。')],
    [L('每天的任務'), L('村民頭上有放大鏡，就是今天的任務還沒完成。每個人一天一個。')],
    [L('第三部故事'), L('第二部說完、天亮以後，石爺爺會在金字塔旁邊開店。跟他學會合成古遺跡印記，就能走進金字塔。塔裡不用趕時間，也不會答錯。')],
    [L('光球'), L('走完金字塔，光球會變成一種顏色，跟著你走。顏色和你在塔裡怎麼做、怎麼回答有關，只是好玩，不是正式的心理測驗。每種顏色有自己的習慣和能力，點光球可以看，也可以摸摸牠、改名字。')],
    [L('光球的能量'), L('點光球，畫面下面會出現三個圓瓶。點一個圓瓶，就能餵牠那一種突變作物，補充能量。你不在線上的時候，牠會用能量去工作，一次做一件，每小時換一種。牠正在用哪一種能量，作物就比較容易變成那一種。在「狀態」裡可以更換能量。')],
    [L('光球的表情'), L`光球不會說話，只會冒出圓圓的表情：${TOWER.MOODS.map(q => q[1]).join(L('、'))}。摸牠的時候也會有不同的表情。`],
    [L('第二部故事'), L('點亮燈塔後開始。每聽完一章，要等島上天亮，才會有新的故事。')],
    [L('任務清單'), L('點左邊的卷軸圖示，可以看現在要做什麼、要找誰，也能重看聽過的故事。')],
    [L('成就'), L('在「設定」裡。達到目標就能領獎勵，有獎勵可以領時，齒輪會有紅點。')],
  ]],
  [L('和家人一起玩'), [
    [L('住在同一座島'), L('每個人建立自己的帳號，再輸入同一組家人邀請碼。')],
    [L('聊天'), L('點左下角的對話泡泡就能打字。')],
    [L('送東西'), L('點家人就能送東西。離線的人下次登入會收到。')],
    [L('幫忙澆水'), L('點家人的田，可以幫忙澆水。')],
    [L('離線的時候'), L('角色白天會在島上慢慢採集，晚上回家睡覺。下次上線就能拿到東西。')],
    [L('委託家人'), L('點離線的家人，可以付島幣請角色採集材料，做完就會收到。')],
  ]],
];
function openHelp(i = -1) { // -1 是分類的目錄
  if (i < 0) return open(L('怎麼玩'), el('p', { textContent: L('想看哪一類？') }), el('div', { className: 'grid two' }, ...HELP.map(([title], n) => button(title, () => openHelp(n), { className: 'owned' }))));
  const [title, list] = HELP[i], back = () => openHelp(); open(title, ...list.flatMap(([name, text]) => [el('h2', { textContent: name }), el('p', { textContent: text })]), ...(i ? [] : [button(L('怎麼加到主畫面'), openInstall, { className: 'wide owned' })]), button(L('回到玩法'), back, { className: 'wide owned' })); backTo = back;
}
/* ---------- 名字和裝扮：第一次免費選基礎的，之後要到城堡付費更改 ----------
   基礎的找管家阿福，改一樣 BASE，最多 BASE_MAX；特別的找裁縫彩線，要付島幣和突變作物。買過的特別裝扮，再穿只付 WEAR_FEE */
const BASE = 50, BASE_MAX = 200, WEAR_FEE = 200, RENAME = 5000;
const WEAR = { // 特別的裝扮：ART.LOOK 的第幾個選項: [島幣, 要交的突變, 幾個]。#開頭是指定作物，什麼突變都可以
  cut: { 4: [3000, 'round', 1], 5: [3000, 'cloud', 1], 6: [5000, 'bolt', 1] },
  outfit: { 3: [6000, 'heart', 1], 4: [3000, 'ruby', 1], 5: [5000, 'silver', 1] },
  hat: { 3: [4000, 'ice', 1], 4: [8000, 'cat', 1], 5: [8000, 'moon', 1], 6: [8000, '#redrose', 1], 7: [50000, 'gold', 3] },
  face: { 2: [5000, 'ink', 1] },
};
const special = (key, i) => WEAR[key] && WEAR[key][i], wearKey = (key, i) => `look:${key}:${i}`, hasWear = (key, i) => S[key] === i || !!S.owned[wearKey(key, i)];
const oddName = t => t[0] === '#' ? L`突變${ITEMS[t.slice(1)].name}` : L`${MUT.TRAITS[t].name}作物`, oddPic = t => MUT.icon(t[0] === '#' ? MUT.only(t.slice(1), 'violet') : MUT.only(Object.keys(MUT.LIST).find(k => MUT.LIST[k].includes(t)), t));
const fitsOdd = (q, t) => t === 'any' ? true : t[0] === '#' ? MUT.parse(q.m).k === t.slice(1) : MUT.traits(q.m).includes(t);
function matchOdd(needs, all = false) { // 每個需求配一個手上的突變作物，便宜的先用；回傳 [配到第幾個, 配不到是 -1]。all：上鎖的也算
  const order = S.special.map((q, i) => i).filter(i => all || !S.special[i].l).sort((a, b) => !!S.special[a].l - !!S.special[b].l || tradePrice(S.special[a]) - tradePrice(S.special[b])), user = new Map();
  const put = (n, seen) => order.some(i => { if (seen.has(i) || !fitsOdd(S.special[i], needs[n])) return false; seen.add(i); if (user.has(i) && !put(user.get(i), seen)) return false; user.set(i, n); return true; });
  needs.forEach((t, n) => put(n, new Set())); const got = needs.map(() => -1); user.forEach((n, i) => { got[n] = i; }); return got;
}
const oddsFor = t => oddSort(S.special.filter(q => fitsOdd(q, t))); // 可以交出去的突變作物，上鎖的排在最後
function pickOdd(t, act, back, sub = () => '') { // 任務要交突變作物：一定讓玩家自己選。act(選的那一顆) 
  const list = oddsFor(t), give = q => { const i = S.special.indexOf(q); if (i < 0) return back(); act(() => S.special.splice(S.special.indexOf(q), 1), q); }; if (!list.length) return back();
  open(L('要交出哪一顆？'), el('p', { textContent: L('選一顆突變作物交出去。') }), ...list.map(q => { const b = button(L('交這顆'), () => give(q)), r = oddRow(q, b, sub(q)); b.setAttribute('aria-label', L`交出${MUT.name(q.m)}，${MUT.kilos(q.m, q.g)}`); return r; }), button(L('返回'), () => back(), { className: 'wide owned' }));
}
const oddHint = t => { const l = oddsFor(t); return l.length ? L`你有 ${l.length} 顆可以選` : ''; };
function lookView(look) { // 正面、側面和背面
  const pv = el('canvas', { id: 'preview', width: 66, height: 32 }); pv.setAttribute('role', 'img'); pv.setAttribute('aria-label', L('人物的正面、側面和背面'));
  const paint = () => { const q = pv.getContext('2d'); q.clearRect(0, 0, 66, 32); ['down', 'right', 'up'].forEach((d, i) => q.drawImage(ART.person(look, d, 0), 2 + i * 22, 0)); }; paint();
  return [el('div', { className: 'model' }, pv), paint];
}
function lookPicks(look, change, tailor) { // tailor：只列特別的裝扮，再點一次就取消；不然只列基礎的和現在穿的
  return Object.entries(ART.LOOK).flatMap(([key, { title, colors, names }]) => {
    if (tailor && !WEAR[key]) return [];
    const box = el('div', { className: colors ? 'swatches' : 'quick' }), list = []; box.setAttribute('role', 'group'); box.setAttribute('aria-label', title);
    const mark = () => list.forEach(([o, i]) => o.setAttribute('aria-pressed', look[key] === i));
    (colors || names).forEach((v, i) => {
      const d = special(key, i); if (tailor ? !d : d && S[key] !== i) return;
      const b = el('button', { type: 'button', className: colors ? '' : 'chip' });
      if (colors) { b.style.background = v; b.setAttribute('aria-label', `${title} ${i + 1}`); }
      else b.append(v, ...(tailor ? [el('small', { textContent: S[key] === i ? L('穿著') : hasWear(key, i) ? L`買過了，${WEAR_FEE}$` : `${d[0]}$` + L`＋${oddName(d[1])} ${d[2]}` })] : []));
      b.onclick = () => { look[key] = tailor && look[key] === i ? S[key] : i; mark(); change(); }; list.push([b, i]); box.append(b);
    });
    mark(); return [el('span', { className: 'field', textContent: title }), box];
  });
}
function openLook() { // 第一次免費選名字和裝扮
  if (S.fixed) return openMirror();
  const look = cleanLook(S), [view, paint] = lookView(look), msg = el('p', { className: 'msg' }); msg.setAttribute('role', 'status');
  const input = el('input', { type: 'text', id: 'pname', maxLength: 10, value: unnamed(S.name) ? plainText(accountName, 10) : S.name, autocomplete: 'off', placeholder: L('例如：阿嬤') });
  const go2 = el('button', { type: 'submit', className: 'wide' }), reset = () => { delete go2.dataset.sure; go2.textContent = L('選好了'); msg.textContent = ''; }; reset(); input.oninput = reset;
  const form = el('form', {}, el('p', { textContent: L('名字和裝扮只能免費選一次，之後要到城堡付島幣才能更改。特別的裝扮要在城堡用突變作物做。') }), view, el('label', { className: 'field', htmlFor: 'pname', textContent: L('名字') }), input, ...lookPicks(look, () => { paint(); reset(); }), msg, go2);
  form.onsubmit = e => {
    e.preventDefault(); const name = plainText(input.value, 10); if (!name) { msg.textContent = L('先輸入名字。'); return input.focus(); }
    if (!go2.dataset.sure) { go2.dataset.sure = 1; msg.textContent = L`你的名字是「${name}」。確定後，再改就要付島幣。`; go2.textContent = L('確定，就用這個'); return; }
    Object.assign(S, look, { name, fixed: true }); save(); close();
  };
  open(S.house ? L('選名字和裝扮') : L('歡迎來到望月島'), form);
}
function openMirror() { // 家裡的鏡子和衣櫃：只能看
  if (!S.fixed) return openLook(); open(L('照鏡子'), lookView(cleanLook(S))[0], el('p', { textContent: L('想換基礎的裝扮或改名字，到東邊的城堡大廳找管家阿福。想要特別的裝扮，找裁縫彩線。') }), button(L('打開地圖'), openMap, { className: 'wide owned' }));
}
const changed = look => Object.keys(ART.LOOK).filter(k => look[k] !== S[k]);
function dress(look, coins, text) { // 付錢，換上
  changed(look).forEach(k => { if (special(k, S[k])) S.owned[wearKey(k, S[k])] = 1; }); // 以前免費選到的特別裝扮，脫下來也還是自己的
  setCoins(S.coins - coins); Object.assign(S, look); save(); close(); SFX.play('coin'); toast(text);
}
function fitting(title, words, tailor, bill, wear) { // 試穿的畫面：預覽和價錢固定在上面。bill 回傳 [說明, 島幣, 夠不夠]
  if (!S.fixed) return openLook(); const look = cleanLook(S), [view, paint] = lookView(look), box = el('div', { className: 'bill' });
  const show = () => {
    paint(); if (!changed(look).length) return box.replaceChildren(el('p', { textContent: L('點選下面的裝扮就能試穿。付錢後才會真的換上。') }));
    const [text, coins, ok] = bill(look); box.replaceChildren(el('p', { textContent: text }), tone(button(L`付 ${coins}$，換上`, () => { if (changed(look).length) wear(look, bill(look)[1]); }, { className: 'wide' }), ok && S.coins >= coins));
  };
  open(title, el('p', { textContent: words }), el('div', { className: 'fitting' }, view, box), ...lookPicks(look, show, tailor)); show();
}
function openBasic() { // 管家阿福：換基礎的裝扮
  fitting(L('基礎換裝'), L`「基礎的裝扮交給我就好。」改一樣 ${BASE}$，一次最多收 ${BASE_MAX}$。特別的裝扮要找裁縫彩線。`, false,
    look => { const n = changed(look).length, coins = Math.min(BASE_MAX, n * BASE); return [L`改了 ${n} 樣，共 ${coins} 島幣。`, coins, true]; },
    (look, coins) => { if (!lacking(L('換裝扮'), {}, coins)) dress(look, coins, L('換好了！')); });
}
function openTailor() { // 裁縫彩線：要交突變作物的特別裝扮
  const need = look => { const list = changed(look), buy = list.filter(k => !hasWear(k, look[k])), needs = buy.flatMap(k => { const [, t, n] = special(k, look[k]); return Array(n).fill(t); }); return { buy, needs, got: matchOdd(needs, true), coins: buy.reduce((a, k) => a + special(k, look[k])[0], 0) + (list.length > buy.length ? WEAR_FEE : 0) }; };
  fitting(L('裁縫彩線'), L`「我只做特別的裝扮，每一件都要用突變作物。」做好的就是你的，之後再穿只要 ${WEAR_FEE}$。`, true, look => {
    const { needs, got, coins } = need(look), short = [...new Set(needs)].map(t => [t, needs.filter((q, i) => q === t && got[i] < 0).length]).filter(q => q[1]);
    return [[L`共 ${coins} 島幣`, ...(oddUse(needs) ? [oddUse(needs)] : []), ...(lockText({}, needs) ? [lockText({}, needs)] : []), ...short.map(([t, n]) => L`還差${oddName(t)} ${n} 個`)].join(L('。')) + L('。'), coins, !short.length];
  }, (look, coins) => {
    const { buy, needs } = need(look); useAll(L('換裝扮'), {}, coins, needs, () => { buy.forEach(k => { S.owned[wearKey(k, look[k])] = 1; }); dress(look, coins, L('換好了！')); });
  });
}
function openRename() { // 管家的名冊：改名字
  if (!S.fixed) return openLook(); const input = el('input', { type: 'text', id: 'pname', maxLength: 10, value: S.name, autocomplete: 'off' });
  open(L('改名字'), el('p', { textContent: L`管家阿福翻開島民名冊：「改一次名字是 ${RENAME}$，請想好再寫。」登入用的帳號不會變。` }), el('form', { onsubmit: e => {
    e.preventDefault(); const name = plainText(input.value, 10), old = S.name; if (!name) return toast(L('先輸入名字。')); if (name === old) return toast(L('和現在的名字一樣。')); if (lacking(L('改名字'), {}, RENAME)) return;
    [...S.lab, ...S.special].forEach(q => { if (q.b === old) q.b = name; }); S.was = cleanWas([...S.was.filter(q => q !== name), old]); S.name = name; museum = null; setCoins(S.coins - RENAME); save(); announce(); close(); SFX.play('coin'); toast(L`名字改好了，你現在叫「${name}」。`); // 自己種的作物也跟著換名字
  } }, el('label', { className: 'field', htmlFor: 'pname', textContent: L('新的名字') }), input, tone(el('button', { type: 'submit', className: 'wide', textContent: L`付 ${RENAME}$，改名字` }), S.coins >= RENAME)));
}
$('sheetClose').onclick = () => backTo ? backTo() : close(); sheet.addEventListener('cancel', e => { if (sheet.dataset.stay) e.preventDefault(); else if (backTo) { e.preventDefault(); backTo(); } });
sheet.addEventListener('click', e => { if (e.target === sheet) { const r = sheet.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) close(); } });
sheet.addEventListener('close', () => {
  if (sheet.dataset.stay) return sheet.showModal(); // 已經換到別的裝置
  canvas.focus(); if (S.name && !starting) return; if (leaving) return;
  if (!met) { met = true; if (!S.name) return openLook(); }
  starting = false; if (!S.name) S.name = L('島民'); save(); // 新玩家：取好名字後開始序章
  if (S.guide < 6) { if (!S.guide) guidePage(-1); } else if (yard) { if (!build) drawShelf(); } else if (!S.house) { startBuild('house'); moveBuild(4, 5); if (build.bad) firstLot(); seeBuild(true); }
});
/* ---------- 天氣：照時間決定，一起玩的家人會同時遇到下雨 ---------- */
const SPELL = 40 * MIN; // 每 40 分鐘看一次會不會下雨
function spell(n) { // 第 n 個 40 分鐘的雨，從什麼時候下到什麼時候；沒下雨回傳 null
  const q = i => ART.hash(n % 9973, i, 710); if (q(1) > .24) return null; const from = n * SPELL + q(3) * 15 * MIN; return { from, to: from + (8 + q(4) * 12) * MIN, kind: q(2) < .35 ? 'heavy' : 'light' };
}
function weather(now = Date.now()) {
  const s = spell(Math.floor(now / SPELL)), v = s ? Math.min(1, (now - s.from) / 40e3, (s.to - now) / 40e3) : 0;
  return v > 0 ? { kind: s.kind, v } : { kind: '', v: 0 };
}
const chilly = () => WORLD.cold(me.x, me.y); // 自己在雪地高原上
let sky = weather(), wasRain = '', flash = -1e9, boltWait = 15;
function tickWeather() {
  sky = weather(); const heavy = sky.kind === 'heavy'; const quiet = (chilly() ? .12 : 1) * (inside ? .3 : 1); SFX.setRain(heavy ? 0 : sky.v * quiet, heavy ? sky.v * quiet : 0); // 高原上只聽得到遠遠的雨聲
  if (sky.kind !== wasRain && S.name) { toast(chilly() ? (sky.kind ? L('高原上開始下雪了。') : L('雪停了。')) : heavy ? L('下大雨了，可能會打雷。') : sky.kind ? L('下小雨了。') : L('雨停了。')); wasRain = sky.kind; }
  if (heavy && sky.v > .6 && --boltWait <= 0) { boltWait = 20 + Math.random() * 40; flash = performance.now(); setTimeout(() => SFX.play('thunder', .6 + Math.random() * .4, 'nature'), 700 + Math.random() * 1800); }
}
setInterval(tickWeather, 1000);
const wrap = (a, n) => ((a % n) + n) % n;
function drawSnow(t) { // 雪地高原：下雨的時候改成下雪
  const w = low.width, h = low.height, n = Math.round(w * h / (sky.kind === 'heavy' ? 170 : 300) * sky.v), now = calm ? 0 : t;
  for (let i = 0; i < n; i++) {
    const k = .6 + ART.hash(i, 1, 730) * .8, x = wrap(ART.hash(i, 2, 730) * w + Math.sin(now / 900 + i) * 5 - now * .008 * k - ox, w), y = wrap(ART.hash(i, 3, 730) * h + now * .028 * k - oy, h); if (!WORLD.cold((x + ox) / 16, (y + oy) / 16)) continue;
    const big = k > .8 ? 2 : 1; c.fillStyle = 'rgba(120,150,190,.45)'; c.fillRect(Math.round(x) + 1, Math.round(y) + 1, big, big); c.fillStyle = '#ffffff'; c.fillRect(Math.round(x), Math.round(y), big, big);
  }
}
function drawRain(t) {
  if (!sky.v) return; drawSnow(t); const wet = (x, y) => !WORLD.cold((x + ox) / 16, (y + oy) / 16); const heavy = sky.kind === 'heavy', w = low.width, h = low.height, n = Math.round(w * h / (heavy ? 260 : 700) * sky.v), len = heavy ? 7 : 4, speed = heavy ? .34 : .22, now = calm ? 0 : t;
  c.fillStyle = heavy ? 'rgba(214,232,255,.6)' : 'rgba(214,232,255,.5)';
  for (let i = 0; i < n; i++) {
    const k = .8 + ART.hash(i, 1, 720) * .4, x = wrap(ART.hash(i, 2, 720) * w - now * speed * k * .25 - ox, w), y = wrap(ART.hash(i, 3, 720) * (h + 12) + now * speed * k - oy, h + 12) - 12; if (!wet(x, y + len)) continue;
    c.fillRect(Math.round(x), Math.round(y), 1, len >> 1); c.fillRect(Math.round(x) - 1, Math.round(y) + (len >> 1), 1, len - (len >> 1));
  }
  if (calm) return; c.fillStyle = 'rgba(232,244,255,.65)';
  for (let i = 0; i < n / 3; i++) { // 地上濺起的水花
    const p = t / 380 + ART.hash(i, 4, 720) * 9, j = Math.floor(p) % 997, s = p % 1, x = Math.round(wrap(ART.hash(i, j, 721) * w - ox, w)), y = Math.round(wrap(ART.hash(i, j, 722) * h - oy, h)); if (!wet(x, y)) continue;
    if (s < .3) c.fillRect(x, y, 1, 1); else if (s < .6) { c.fillRect(x - 1, y, 1, 1); c.fillRect(x + 1, y, 1, 1); c.fillRect(x, y - 1, 1, 1); } else if (s < .8) { c.fillRect(x - 2, y, 1, 1); c.fillRect(x + 2, y, 1, 1); }
  }
}
/* ---------- 聲音 ---------- */
function openSound() {
  const off = SFX.silent(), bar = ([k, title]) => {
    const out = el('output', { textContent: SFX.volume(k) }), input = el('input', { type: 'range', min: 0, max: 100, step: 5, value: SFX.volume(k), id: 'v_' + k });
    input.oninput = () => { SFX.setVolume(k, +input.value); out.textContent = input.value; all.textContent = SFX.silent() ? L('全部打開') : L('全部關掉'); };
    input.onchange = () => { if (k === 'sfx') SFX.play('pickup'); if (k === 'nature') SFX.play('bird', 1, 'nature'); };
    return el('div', { className: 'volume' }, el('label', { htmlFor: 'v_' + k, textContent: title }), out, input);
  };
  const all = button(off ? L('全部打開') : L('全部關掉'), () => { const v = SFX.silent() ? 50 : 0; Object.keys(SFX.NAMES).forEach(k => SFX.setVolume(k, v)); openSound(); }, { className: 'wide owned' });
  open(L('聲音'), el('p', { textContent: L('往左變小聲，拉到最左邊就是關掉。') }), ...Object.entries(SFX.NAMES).map(bar), all);
}
// 每秒看一次附近有什麼：靠近動物才聽得到叫聲，靠近海邊才有海浪
const isNight = () => CLOCK.night();
let cryWait = 4, wildWait = 3, byPen = false;
function listen() {
  if (inside) return SFX.setSea(0); // 屋裡聽不到海浪和動物
  const shore = Math.max(0, 1 - Math.max(0, coast(me.x, me.y)) / 14); SFX.setSea(shore * shore);
  const near = around().map(v => [v, Math.hypot(v.x - me.x, v.y - me.y)]).filter(q => q[1] < 12);
  if (near.length && !byPen) cryWait = Math.min(cryWait, 1); byPen = near.length > 0; // 一走近就先叫一聲
  if (--cryWait <= 0 && near.length) { const [v, d] = one(near); SFX.play(v.kind, (isNight() ? .6 : 1) * (1 - d / 15), 'nature'); cryWait = 3 + Math.random() * 4; }
  if (sky.v > .3 && wildWait < 2) wildWait = 3; // 下雨時鳥和蟲都躲起來了
  if (--wildWait <= 0) {
    const a = Math.floor(me.x), b = Math.floor(me.y), fresh = shore < .4 && WORLD.inWorld(a, b) && WORLD.at(WORLD.EDGE, a, b) < 4;
    SFX.play(one(isNight() ? [...(fresh ? ['frog', 'frog'] : []), 'cricket', 'cricket', 'owl'] : [...(fresh ? ['frog'] : []), ...(shore > .3 ? ['gull', 'gull'] : ['bird', 'bird', 'dove'])]), .5 + Math.random() * .4, 'nature');
    wildWait = 5 + Math.random() * 8;
  }
}
setInterval(listen, 1000);
setInterval(() => { // 火的聲音，走近才聽得到：營火和火把、壁爐、熔煉爐各有一種。進金字塔換一首音樂
  const loud = list => Math.max(0, 1 - Math.min(...list) / 7) ** 1.4, v = { camp: 0, hearth: 0, forge: 0 }, tower = !!inside && !!inside.tower;
  if (inside) { const far = k => inner().items.filter(q => ROOM.def(q)[k]).map(q => Math.hypot(q.x + ROOM.def(q).w / 2 - ro.x, Math.max(0, q.y) + .5 - ro.y) * (tower ? .75 : 1)); v.camp = loud(far('blaze')); v.hearth = loud(far('fire')); }
  else { const far = (x, y) => Math.hypot(x - me.x, y - me.y), all = k => [...S.things.filter(q => q.k === k && !isLost(q)), ...[...friends.values()].flatMap(f => f.things.filter(q => q.item === k && !q.hidden))]; v.camp = loud([far(...CAMPFIRE), ...all('campfire').map(q => far(q.x + .5, q.y + .5))]); v.forge = loud(all('smelter').map(q => far(q.x + 1, q.y + .5) * 1.3)); }
  SFX.setFire(v); SFX.setSong(tower ? 'tower' : 'isle');
}, 400);
document.addEventListener('click', e => { if (e.target.closest('button')) SFX.play('click'); }, true);
$('btnBag').onclick = openBag;
$('btnMap').onclick = openMap; $('btnTasks').onclick = () => openTasks();
$('btnBuild').onclick = () => myRoom() ? openFurnish() : openBuild(); // 在家裡就是佈置房間
$('btnCraft').onclick = () => openCraft();
$('btnSet').onclick = openSet; $('online').onclick = () => openNet();

/* ---------- 輸入與畫面 ---------- */
let zoom = 0; try { zoom = int(+localStorage.getItem('family-island-zoom'), -4, 4, 0); } catch (e) { /* 用預設大小 */ }
let vw, vh, scale, cam = { x: me.x, y: me.y };
let wide = null; const setWide = fit => { wide = fit ? { fit, z: 0 } : null; resize(); }; // 很大的房間：鏡頭自動拉遠，看得到整個場面
function setZoom(n) { if (wide) { wide.z += n - zoom; return resize(); } zoom = n; resize(); try { localStorage.setItem('family-island-zoom', zoom); } catch (e) { /* 這次有效 */ } }
function resize() {
  const r = Math.min(devicePixelRatio || 1, 2); vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight;
  canvas.width = Math.round(vw * r); canvas.height = Math.round(vh * r);
  const base = Math.max(2, Math.round(Math.max(40, Math.min(64, vw / 9, vh / 10)) * r / 16)), lo = Math.ceil(1.5 * r), hi = Math.round(6 * r);
  zoom = Math.max(Math.min(lo, base) - base, Math.min(hi - base, zoom)); scale = (base + zoom) * 16 / r;
  if (wide) { const n = Math.max(1, Math.floor(Math.min(vw / wide.fit[0], vh / wide.fit[1]) * r / 16 + .35)); wide.z = Math.max(0, Math.min(hi - n, wide.z)); scale = (Math.min(n, base) + wide.z) * 16 / r; }
  low.width = Math.ceil(vw * 16 / scale) + 2; low.height = Math.ceil(vh * 16 / scale) + 2;
  main.resetTransform(); main.scale(r, r);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 350)); resize();
/* ---------- 夜間生物：天黑才出現，畫法和機率在 night.js ---------- */
const PALACE_GLOW = [[124, 37.5, 5, '120,215,255', .42], [120, 38, 2.6, '120,215,255', .4], [128, 38, 2.6, '120,215,255', .4], [127.2, 32, 4, '170,235,255', .34]]; // 水族研究所晚上的光
const felled = o => WORLD.cleared(o) || S.nodes[o.tile] > Date.now(); // 樹不在了，貓頭鷹也不在
NIGHT.start({ trees: DECOR.filter(o => o.tree && o.res === 'wood') });
let flapped = false;
function tickNight() {
  if (inside) return;
  const near = NIGHT.bats.some(b => Math.hypot(b.x - me.x, b.y - me.y) < 7); if (near && !flapped) SFX.play('bat', .6, 'nature'); flapped = near;
}
setInterval(tickNight, 1000);
/* ---------- 室內：玩家的家和城堡。圖案、價格和擺放規則在 room.js ----------
   進屋以後 me 留在門口不動，屋裡走動的是 ro，座標是房間裡的格子。島上的天氣、作物和村民都不受影響 */
let inside = null, fix = null; // inside：{ key 哪一間（帳號或 castle）, id 主人（自己是空的）, hall, room 大小 }；fix：正在佈置 { q 選到的, ghost, cam, drag }
const ro = { x: 0, y: 0, dir: 'up', phase: 0, path: [], then: null, sit: false, back: null };
const deedCount = () => Object.values(S.claim).reduce((a, n) => a + n, 0);
let museum = null; // 展示室算好的內容，有新的突變作物時清掉重算
const bestLab = () => { const out = new Map(); labBook().forEach(q => { if (!out.has(q.m)) out.set(q.m, q); }); return [...out.values()]; }; // 每一種突變只留最高價的那一顆
const labRoom = () => museum = museum || ROOM.museum(bestLab(), Object.keys(ITEMS), q => MUT.parse(q.m).k); // 冰屋的展示長廊
const inView = q => !inside.lab || Math.abs(q.y - cam.y) < low.height / 32 + 6; // 長廊很長，只算畫面附近的
// 水族研究所：釣過的魚會出現在自己的水族箱裡，還沒釣過的是空的
const MIXED = k => LIFE.MIXES.filter(g => S.found[`${k}_${g}`]); // 這種魚釣過哪些特別的
const HOMES = [[L('河流和湖泊'), d => d.at.fresh], [L('近海'), d => !d.at.fresh && (d.base < LIFE.RARE || d.size === 'small')], [L('深海和稀有'), d => !d.at.fresh && d.base >= LIFE.RARE && d.size !== 'small']];
const seaList = () => HOMES.map(([name, is]) => { const all = Object.keys(FISH).filter(k => is(FISH[k])).map(s => ({ s, f: S.found[s] ? [s, ...(FISH[s].base < 30 ? [s] : []), ...MIXED(s).slice(-2).map(g => `${s}_${g}`)] : [] })); return { name, n: all.filter(q => q.f.length).length, all }; });
// 館裡的大水槽：全家釣過最值錢的 7 條
const prizes = () => topFish([...(S.prize || []).map(q => ({ ...q, by: S.name })), ...[...friends.values()].flatMap(f => (f.prize || []).map(q => ({ ...q, by: f.name })))]);
function firstPools() { // 第一次：從圖鑑補以前釣的，加上已經養大的
  if (S.pools || held) return; weighAll(); S.pools = { s: [], c: [] }; Object.keys(FISH).filter(poolOf).forEach(k => { const mix = MIXED(k); mix.forEach(g => joinPool({ k: `${k}_${g}`, w: S.heavy[`${k}_${g}`] || 0 })); if (S.found[k] > mix.reduce((a, g) => a + S.found[`${k}_${g}`], 0)) joinPool({ k, w: 0 }); });
  [...S.pets, ...ownTanks().flatMap(([, o]) => o.f)].forEach(q => { if (q.r && FRY.grown(q)) joinPool(q); });
}
const POOLAT = [['s', 119.7, 37.5], ['c', 127.4, 37.1]]; // 展示魚缸在哪裡：[哪一個, x, 上緣]
const POOLS = { s: { name: L('小魚排行'), none: L('還是空的。釣到或養大小型魚，就會住進來。') }, c: { rack: true, name: L('蝦蟹排行'), none: L('還是空的。釣到或養大蝦子、梭子蟹、小龍蝦，就會住進來。') } };
const poolList = id => topPool([...(S.pools ? S.pools[id] : []).map(q => ({ ...q, by: S.name })), ...[...friends.values()].flatMap(f => (f.pools ? f.pools[id] : []).map(q => ({ ...q, by: f.name })))]);
function openPool(id) { // 走到展示魚缸前面按動作，放大來看
  const list = poolList(id);
  openTank('tankM', { f: list }, null, { show: POOLS[id] });
}
function firstPrize() { // 以前釣的沒有一條一條記，從圖鑑補：每一種算一條，特別的用釣過最重的
  if (S.prize || held) return; weighAll(); const list = []; Object.keys(FISH).forEach(k => { const mix = MIXED(k); mix.forEach(g => list.push({ k: `${k}_${g}`, w: S.heavy[`${k}_${g}`] || 0 })); if (S.found[k] > mix.reduce((a, g) => a + S.found[`${k}_${g}`], 0)) list.push({ k, w: 0 }); }); S.prize = topFish(list);
}
function openPrize() {
  const list = prizes(); open(L`最值錢的 ${TOPS} 條魚`, el('p', { textContent: list.length ? L('大水槽裡住著大家釣過最值錢的魚。釣到更值錢的，就會換牠住進來。') : L('大水槽還是空的。去釣魚吧，最值錢的會住進來。') }),
    ...list.map((q, i) => { const r = row(q.k, `${i + 1}. ${nameOf(q.k)}`, `${L`平常賣 ${Math.round(LIFE.CATCH[q.k].price * 1.2)}$`}${q.w ? `${L('，')}${L`重 ${kg(q.w)}`}` : ''}`); r.querySelector('.info').append(el('small', { textContent: L`捕獲者：${q.by}` })); return r; }), button(L('繼續參觀'), close, { className: 'wide' }));
}
/* 公告：特殊作物和魚的前 7 名有變動時，每個人都會看到。S.tops 記下上次看到的排名，不在線上時的變動，下次進來會補報 */
let topsNew = true, allHere = !USER; // allHere：家人的資料都收到了，才能開始比
function tickTops() {
  if (!topsNew || !allHere || !S.name || held || starting || !S.prize || !S.labbed || (USER && NET.state !== 'on')) return; topsNew = false;
  const old = S.tops, now = S.tops = { c: bestLab().slice(0, TOPS).map(q => [q.m, q.p, q.b]), f: prizes().map(q => [q.k, q.w, q.by]) }; if (JSON.stringify(old) === JSON.stringify(now)) return; save(); if (!old) return; const said = [];
  now.c.forEach(([m, p, b], i) => { const j = old.c.findIndex(q => q[0] === m); if (j >= 0 && (p <= old.c[j][1] || (i >= j && b === old.c[j][2]))) return; said.push([i, L`公告：${b || L('島民')}獲得${MUT.name(m)}，價值 ${p}$，目前特殊作物排行第 ${i + 1} 名！`]); });
  const left = old.f.map(q => q[0] + '@' + q[1]); now.f.forEach(([k, w, by], i) => { const n = left.indexOf(k + '@' + w); if (n >= 0) return left.splice(n, 1); said.push([i, L`公告：${by || L('島民')}獲得${nameOf(k)}，價值 ${Math.round(LIFE.CATCH[k].price * 1.2)}$，目前魚類排行第 ${i + 1} 名！`]); });
  said.sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(q => news(q[1])); // 很久沒來時，只報最前面的三則
}
function cleanTops(d) { const list = (q, ok) => (Array.isArray(q) ? q : []).filter(o => Array.isArray(o) && ok(o[0])).slice(0, TOPS).map(o => [o[0], num(o[1], 0, 1e15, 0), plainText(o[2] || '', 10)]); return d && typeof d === 'object' ? { c: list(d.c, m => !!MUT.parse(m)), f: list(d.f, k => has(LIFE.CATCH, k)) } : null; }
setInterval(tickTops, 1500);
let aquarium = null; const seaRoom = () => aquarium = aquarium || ROOM.aquarium(seaList());
const aquaText = q => q.f.length ? [FISH[q.s].name, L`釣過 ${S.found[q.s]} 條`, ...(MIXED(q.s).length ? [MIXED(q.s).length > 3 ? L`特別的 ${MIXED(q.s).length} 種` : MIXED(q.s).map(g => gradeName(q.s, g)).join(L('、'))] : [])] : [L('？？？'), L('還沒釣到過')];
const gradeName = (k, g) => LIFE.words(k, g).join(EN ? ' ' : '');
const homeOf = d => d.only ? d.only === 'river' ? L('河流') : L('池塘和湖泊') : Object.keys(LIFE.ZONES).every(z => z === 'fresh' || d.at[z]) ? L('所有海域') : Object.keys(d.at).map(z => LIFE.ZONES[z]).join(L('、')); // 這種魚住在哪裡
function openAqua(q) { // 一種魚的圖鑑：普通的和特別的樣子，只有水族研究所看得到
  const k = q.s, d = FISH[k], G = LIFE.GRADE; if (!q.f.length) return toast(L('這個水族箱還是空的。釣到還沒釣過的魚，就會住進來。'));
  const cell = (key, name, n) => n ? el('div', { className: /_big/.test(key) ? 'giant' : 'usual' }, el('img', { src: icons[key], alt: '' }), el('b', { textContent: name }), el('small', { textContent: L`釣過 ${n} 條` }), ...(fancy(key) ? [el('small', { textContent: S.heavy[key] ? L`最重 ${kg(S.heavy[key])}` : L('沒有重量紀錄') })] : [])) : el('div', {}, mystery(), el('b', { textContent: L('？？？') }), el('small', { textContent: L('還沒釣到過') }));
  const kinds = [['big', L('比一般的大，重量是 2 到 3 倍')], ['alt', L('顏色跟平常不一樣')], ['gold', L('全身金色')], ['holy', L('全身發著白光')]], seen = g => MIXED(k).some(m => m.split('_').includes(g));
  open(L`${d.name}的圖鑑 ${MIXED(k).length + 1} / ${LIFE.MIXES.length + 1}`, el('p', { textContent: L`在${homeOf(d)}${d.night ? L('，晚上才有') : ''}。` }),
    el('div', { className: 'dex' }, cell(k, L('普通'), S.found[k]), ...LIFE.MIXES.map(g => cell(`${k}_${g}`, gradeName(k, g), S.found[`${k}_${g}`]))),
    el('h2', { textContent: L('特別的樣子') }), el('p', { textContent: L('特別的魚可以同時有好幾種樣子。問號是還沒釣到過的，釣到才看得到。') }), ...kinds.map(([g, text]) => plain(seen(g) ? LIFE.word(k, g) : L('？？？'), L`${text}。機率 ${+(G[g].odds * 100).toFixed(1)}%`)), button(L('繼續參觀'), close, { className: 'wide' }));
}
const SEAL = { name: L('海豹館長'), key: 'curator', calls: [L('我這裡有賣魚缸喔！'), L('買個魚缸，把魚養在家裡吧。')] };
function sealCall(dt) { // 走進來一下子，館長就會說他有賣魚缸，之後每隔一陣子再說一次
  const now = performance.now(); if (now - inside.at < 1500) { SEAL.wait = 0; return; } if ((SEAL.wait -= dt) > 0) return; SEAL.wait = 14000 + Math.random() * 6000; speak(SEAL, one(SEAL.calls));
}
function openCurator() {
  const list = seaList(), n = list.reduce((a, q) => a + q.n, 0), all = Object.keys(FISH).length; let line = !n ? L('歡迎。水族箱都擦乾淨了，就等第一條魚。你去釣，我在這裡等。') : n < all ? L`歡迎。你釣過 ${n} 種，都住在這裡了。空的水族箱我每天也擦。` : L('每個水族箱都有魚了。我擦了很多年，沒想過會有這一天。'); line += (EN ? ' ' : '') + L('我這裡也有賣魚缸，可以帶回家養魚。'); SFX.voice(SEAL.name, line);
  open(SEAL.name, saying({ name: SEAL.name, kind: 'seal' }, line), button(L('買魚缸'), () => openTankShop(), { className: 'wide' }), button(L('賣魚'), openSeaSell, { className: 'wide' }), ...list.flatMap(q => [el('h2', { textContent: `${q.name} ${q.n} / ${q.all.length}` }), meter(q.n, q.all.length)]), button(L('繼續參觀'), close, { className: 'wide' }));
}
const soldAt = d => d.at === 'sea' ? L('水族研究所有賣') : d.at === 'stone' ? L('獅身人面像小店有賣') : L('燈塔有賣');
function openTankShop(list = ['tankS'], back = openCurator) { // 魚缸：交材料和島幣。館長賣小型的，石爺爺賣中型和大型的
  const rows = list.map(k => {
    const d = GOODS[k], n = owns(k), full = n >= d.max, b = button(full ? L('買滿了') : L`買 ${d.shop}$`, () => {
      if (owns(k) >= d.max) return; useAll(L`買${d.name}`, d.cost, d.shop, d.odd, () => { pay(d.cost); setCoins(S.coins - d.shop); S.goods[k] = (S.goods[k] || 0) + 1; save(); SFX.play('buy'); openTankShop(list, back); toast(L`買了${d.name}！在「建造」或「佈置」可以擺出來。`); });
    }, { disabled: full }); if (!full) tone(b, enough(d.cost, d.shop) && !matchOdd(d.odd, true).includes(-1)); b.setAttribute('aria-label', full ? L('買滿了') : L`買${d.name}，${d.shop} 島幣`);
    const r = row(k, d.name, L`${d.note}。每人最多 ${d.max} 個，你有 ${n} 個。需要${[needText(d.cost), ...oddLack(d.odd).map(q => `${q[1]} ${q[2]}`)].join(L('、'))}` + (!full && oddUse(d.odd) ? L('。') + oddUse(d.odd) : ''), b); return full ? r : lockNote(r, d.cost, d.odd);
  });
  open(L('買魚缸'), el('p', { textContent: list.includes('tankS') ? L('魚缸可以擺在島上或家裡，小型的也能放在展示台上。') : L('魚缸可以擺在島上或家裡。') }), ...rows, button(L('返回'), () => back(), { className: 'wide owned' })); showStock();
}
function enterSea() {
  if (sheet.open) close(); aquarium = null; inside = { key: '#sea', id: '', hall: false, sea: true, at: performance.now() }; inside.room = seaRoom(); stepIn(L('水族研究所'));
}
const inner = () => inside.tower ? inside.room : inside.sea ? seaRoom() : inside.lab ? labRoom() : inside.hall ? ROOM.HALL : inside.npc ? inside.npc.place.room : inside.id ? friends.get(inside.id).inner : S.inner;
const myRoom = () => !!inside && !inside.hall && !inside.lab && !inside.sea && !inside.tower && !inside.npc && !inside.id;
const CREW = [ // 城堡裡的人
  { name: L('廚師胡椒'), look: { skin: 1, cut: 7, hair: 1, outfit: 5, shirt: 7, pants: 2, hat: 3 }, x: 2, y: 2.4, act: () => openCastle() },
  { name: L('管家阿福'), look: { skin: 0, cut: 0, hair: 3, outfit: 5, shirt: 8, pants: 2, face: 1 }, x: 13.5, y: 3.4, act: () => openButler() },
  { name: L('裁縫彩線'), look: { skin: 4, cut: 4, hair: 7, outfit: 3, shirt: 4, face: 1 }, x: 18.5, y: 3.6, act: () => openTailor() },
];
const TALES = [L('《海的另一邊》：「船長說，只要記得回家的路，走多遠都不算遠。」'), L('《月亮麵包店》：「半夜開門的麵包店，只賣圓圓的麵包。」'), L('《怎麼種出大南瓜》：「秘訣第一條：每天跟它說早安。」'), L('《貓頭鷹偵探》：「犯人把腳印留在了雪地上。」'), L('《望月島的故事》：「很久以前，月亮掉進海裡，浮起來就變成了一座島。」'), L('《一百種湯》：「第七十三種：什麼都沒有的時候，先煮一鍋熱水。」')];
const crew = () => inside.hall ? CREW : inside.sea ? [{ name: SEAL.name, kind: 'seal', say: SEAL.say, x: inside.room.keeper[0], y: inside.room.keeper[1], act: openCurator }] : inside.lab ? [{ name: L('冰博士'), kind: 'polar', x: inside.room.keeper[0], y: inside.room.keeper[1], act: () => openMenu('snowlab') }] : inside.npc && inside.npc.abed ? [sleeper(inside.npc)] : [];
const sleeper = v => { const b = v.place.bed, d = ROOM.def(b); return { name: v.name, kind: v.kind, say: v.say, x: b.x + .5, y: b.y + .5, sit: true, v, rect: [b.x, b.y, d.w, d.d], act: () => talk(v) }; };
function enterHome(v) { // 村民的家，主人不在也可以進去看看
  if (sheet.open) close(); inside = { key: '@' + v.key, id: '', hall: false, npc: v, room: ROOM.dims(v.place.style.size), at: performance.now() }; stepIn(L`${v.name}的家`);
}
function enterLab() {
  if (sheet.open) close(); museum = null; inside = { key: '#long', id: '', hall: false, lab: true, at: performance.now() }; inside.room = labRoom(); stepIn(L('寒帶作物研究所'));
}
function lengthen() { // 有新的突變作物，長廊變長或變短：門口不動，人跟著門口算位置
  const next = labRoom(), d = next.h - inside.room.h; inside.room = next; if (d) { ro.y += d; cam.y += d; ro.path.forEach(p => { p.y += d; }); ro.then = null; if (ro.back) ro.back.y += d; }
}
function enterRoom(id = '') { // id：家人的帳號、'castle'，空的就是自己家
  const hall = id === 'castle', f = !hall && id ? friends.get(id) : null;
  if (!hall && id) { if (!f || !f.house) return; if (!f.inner) return toast(L`${f.name}還沒有更新遊戲，更新後才能進去參觀。`); if (f.inner.lock) return toast(L`${f.name}把門鎖起來了，下次再來吧。`); }
  if (!hall && !id && !S.house) return; if (sheet.open) close();
  const room = hall ? ROOM.HALL : ROOM.dims((f || S).style.size); inside = { key: hall ? 'castle' : id || NET.id || USER || 'me', id: hall ? '' : id, hall, room, at: performance.now() };
  stepIn(hall ? L('城堡大廳') : f ? L`${f.name}的家` : L('我的家'));
}
function stepIn(name) { // 站到門口，換上室內的畫面
  const { room } = inside; setWide(room.fit); me.path = []; me.then = null; me.sit = me.fish = me.work = null; me.dir = 'down'; me.phase = 0; freeStick(); Object.assign(ro, { x: room.door, y: room.h - .4, dir: 'up', phase: 0, path: [], then: null, sit: false, back: null, out: 0, going: false }); cam.x = ro.x; cam.y = ro.y;
  $('roomName').textContent = name; $('roomFix').hidden = !myRoom(); $('roomOrb').hidden = !inside.tower; $('roombar').hidden = false; document.body.classList.add('indoors'); SFX.play('door'); listen(); tickWeather();
}
function leaveRoom(quietly) {
  if (!inside) return; endFix(); inside = null; if (wide) setWide(null); ro.sit = false; ro.path = []; ro.then = null; $('roombar').hidden = true; document.body.classList.remove('indoors'); outAt = performance.now(); cam.x = me.x; cam.y = me.y; if (quietly !== true) SFX.play('door'); listen(); tickWeather();
}
let outAt = -1e9;
function stash(q) { // 收起來：家具回倉庫，作物回背包，魚缸連魚一起收
  if (isTank(q)) return stowTank(q.k, q); if (q.k !== 'crop') S.furn[q.k] = (S.furn[q.k] || 0) + 1; else if (q.m) S.special.push(odd(q)); else S.bag[q.i] = (S.bag[q.i] || 0) + 1;
}
function refit() { // 房子換了大小：擺不下的收回倉庫
  const room = ROOM.dims(S.style.size), [keep, out] = ROOM.split(S.inner.items, room); S.inner.items = keep; out.forEach(stash); if (myRoom()) { inside.room = room; if (ro.x > room.w || ro.y > room.h || ROOM.solid(room, keep, Math.floor(ro.x), Math.floor(ro.y))) toMat(); } return out.length;
}
const toMat = () => Object.assign(ro, { x: inside.room.door, y: inside.room.h - .4, path: [], then: null, sit: false, back: null });
const mates = () => inside.tower ? [] : [...friends].filter(([, f]) => (f.on || f.abed) && f.inn === inside.key).map(([id, f]) => ({ id, f, p: f.room }));
const facing = q => { const d = ROOM.def(q); return d.views === 4 ? ['down', 'right', 'up', 'left'][q.r || 0] : d.views === 2 && q.r ? 'up' : 'down'; };
const seatOf = p => p.sit ? inner().items.find(q => { const d = ROOM.def(q); return (d.seat || d.bed) && ROOM.covers(q, Math.floor(p.x), Math.floor(p.y)); }) : null;
function standUp() { if (ro.sit) { ro.sit = false; Object.assign(ro, ro.back || {}); } }
function sitRoom(q) { // 坐下或躺下：找離自己最近、沒有人的位子
  const d = ROOM.def(q), free = (d.one ? [q.x + d.w / 2 - .5] : [...Array(d.w).keys()].map(i => q.x + i)).filter(x => !mates().some(m => m.p.sit && Math.abs(m.p.x - x - .5) < .4 && ROOM.covers(q, Math.floor(m.p.x), Math.floor(m.p.y)))).sort((a, b) => Math.abs(a + .5 - ro.x) - Math.abs(b + .5 - ro.x));
  if (!free.length) return toast(d.bed ? L('床上有人了。') : L('這裡有人坐了。')); ro.back = { x: ro.x, y: ro.y }; Object.assign(ro, { x: free[0] + .5, y: q.y + .5, dir: facing(q), sit: true, path: [], then: null }); SFX.play('sit'); toast(d.bed ? L('躺下來休息一下。走動就會起床。') : L('坐下來休息一下。走動就會站起來。'));
}
const gapTo = ([x, y, w, h]) => Math.hypot(Math.max(x - ro.x, 0, ro.x - x - w), Math.max(y - ro.y, 0, ro.y - y - h));
function useItem(q) {
  const k = q.k, owner = inside.id && friends.get(inside.id), h = Math.floor(CLOCK.hour()), d = ROOM.def(q); if (d.seat || d.bed) return sitRoom(q);
  if (d.show) { const on = inner().items.find(o => o.k === 'crop' && o.x === q.x && o.y === q.y), mine = myRoom(); if (!on && !mine) return toast(L('展示台上還沒有作物。')); return openStand(d.name, on, mine && { put: o => { if (S.inner.items.length >= ROOM.MAX) { toast(L`一間房子最多擺 ${ROOM.MAX} 樣，先收一些起來吧。`); return false; } S.inner.items.push(o.t ? { k: o.t, f: o.f, x: q.x, y: q.y, r: 0 } : { k: 'crop', ...o, x: q.x, y: q.y, r: 0 }); }, take: () => { S.inner.items.splice(S.inner.items.indexOf(on), 1); stash(on); } }, owner ? L`這是${owner.name}的展示台。` : ''); }
  if (k === 'wardrobe' || d.use === L('照鏡子')) return openMirror(); if (d.use === L('做料理')) return openFire(); if (d.tank) return openTank(q.k, q, null, inside.npc || owner);
  if (k === 'trophy') return inside.npc ? toast(L('獎盃都擦得亮亮的。')) : owner ? toast(L`${owner.name}領過 ${owner.deed} 個成就獎勵。`) : openDeeds(); if (k === 'honor') return openHonor();
  if (k === 'fridge') return inside.hall || inside.npc ? toast(L('冰箱裡塞滿了今天要用的食材。')) : openBag(); if (k === 'piano') { SFX.play('piano'); return float(q.x + 1, q.y - 1.4, '♪'); } if (k === 'sink') { SFX.play('water'); return toast(L('手洗乾淨了！')); }
  if (d.ocean) return openPrize();
  if (k === 'clock') return toast(L`島上現在是${h < 5 || h >= 19 ? L('晚上') : h < 11 ? L('早上') : h < 14 ? L('中午') : L('下午')} ${(h + 11) % 12 + 1} 點，再 ${duration(CLOCK.left())}${CLOCK.night() ? L('天亮') : L('天黑')}。`);
  if (k === 'armor') return toast(L('盔甲擦得很亮，照得出自己的臉。')); if (d.use === L('看書')) return toast(one(TALES));
}
function roomTargets() {
  const out = [], list = inner().items.filter(inView); mates().forEach(({ id, f, p }) => out.push({ rect: [p.x - .3, p.y - .3, .6, .6], hit: [p.x - .6, p.y - 1.5, p.x + .6, p.y + .5], z: p.y + .5, verb: L('互動'), act: () => openFriend(id) }));
  crew().forEach(v => out.push({ rect: v.rect || [v.x - .4, v.y - .4, .8, .8], hit: v.rect ? [v.rect[0], v.rect[1] - .8, v.rect[0] + v.rect[2], v.rect[1] + v.rect[3]] : [v.x - .6, v.y - 1.5, v.x + .6, v.y + .5], z: v.y + .5, verb: L('聊天'), act: v.act }));
  if (orbShown()) out.push({ rect: [orbAt.x - .3, orbAt.y, .6, 1], hit: [orbAt.x - .55, orbAt.y - .55, orbAt.x + .55, orbAt.y + .55], z: inside.tower ? 99 : -1, far: true, verb: L('找光球'), act: () => inside.tower ? openOrb() : openPet() });
  list.forEach(q => { const d = ROOM.def(q); if (inside.tower) { if (!q.tw) return; const b = drawBox(q, list), wall = ROOM.layer(q) === 'wall'; return out.push({ rect: wall ? [q.x, 0, d.w, 0] : [q.x, q.y, d.w, d.d], wall, hit: b, z: b[3], verb: q.verb, act: q.act }); } if (inside.lab && q.m) { const b = drawBox(q, list); return out.push({ rect: [q.x, q.y, 1, 1], hit: [Math.min(b[0], q.x), b[1], Math.max(b[2], q.x + 1), q.y + 1], z: q.y + 1, verb: L('看看'), show: q, act: () => openExhibit(q) }); } if (q.s) { const b = drawBox(q, list); return out.push({ rect: [q.x, q.y, 2, 1], hit: b, z: q.y + 1, verb: L('看看'), show: q, act: () => openAqua(q) }); } if (!d.use && !d.seat && !d.bed || d.bed && inside.npc && inside.npc.abed || d.show && list.some(o => ROOM.def(o).tank && o.x === q.x && o.y === q.y)) return; const wall = ROOM.layer(q) === 'wall', b = drawBox(q, list), on = d.show && list.find(o => o.k === 'crop' && o.x === q.x && o.y === q.y); if (on) b[1] = Math.min(b[1], drawBox(on, list)[1]); out.push({ show: on, rect: wall ? [q.x, 0, d.w, 0] : [q.x, q.y, d.w, d.d], wall, hit: b, z: b[3], verb: d.show ? on || !myRoom() ? L('看看') : L('放作物') : d.use || (d.bed ? L('躺下') : L('坐下')), act: () => useItem(q) }); });
  return out;
}
const reach = t => t.wall ? 2.2 : 1.2;
function roomNear() { // 身邊最近、最好是面對著的東西
  const [a, b] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[ro.dir]; let best = null, far = 1.4;
  for (const t of roomTargets()) { if (t.far) continue; const g = gapTo(t.rect); if (g > reach(t)) continue; const [x, y, w, h] = t.rect, dx = x + w / 2 - ro.x, dy = y + h / 2 - ro.y, l = Math.hypot(dx, dy) || 1, n = (t.wall ? g * .5 + .25 : g) - (dx * a + dy * b) / l * .35; if (n < far) { far = n; best = t; } } return best;
}
const exitNear = () => Math.abs(ro.x - inside.room.door) < 1.1 && ro.y > inside.room.h - .9;
function roomAct() { if (ro.sit) return standUp(); const t = roomNear(); if (t) { ro.path = []; ro.then = null; turnTo(t.rect); t.act(); } else if (exitNear()) leaveRoom(); }
function turnTo([x, y, w, h]) { const dx = x + w / 2 - ro.x, dy = y + h / 2 - ro.y; ro.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
function roomTap(x, y) {
  const { room } = inside, list = inner().items.filter(inView), t = roomTargets().filter(({ hit: h }) => x >= h[0] && x <= h[2] && y >= h[1] && y <= h[3]).sort((a, b) => b.z - a.z)[0]; standUp(); if (t && t.far) return t.act();
  if (!t && y > room.h && Math.abs(x - room.door) < 1.4) { ro.path = ROOM.path(room, list, ro, room.door, room.h - .5); ro.then = { rect: [room.door, room.h, 0, 0], door: true, act: () => { ro.going = true; } }; return; }
  if (!t) { ro.then = null; ro.path = ROOM.path(room, list, ro, x, Math.max(.1, y)); return; }
  const [a, b, w, h] = t.rect; ro.path = gapTo(t.rect) < .75 ? [] : ROOM.path(room, list, ro, Math.max(a, Math.min(a + w, ro.x)), t.wall ? .5 : b + h + .3); ro.then = t;
}
const DOOR_WAIT = 400, onAisle = room => inside.lab && Math.abs(ro.x - room.door) < 1.2 && ro.y > ROOM.STAGE - 1; // 展示長廊的中央走道走得快 3 倍，走到兩邊看展示就恢復
function updateRoom(dt) {
  const own = inside.id ? friends.get(inside.id) : null; if (inside.id && (!own || !own.inner || !own.house || own.inner.lock)) { leaveRoom(); return toast(own && own.inner && own.inner.lock ? L`${own.name}把門鎖起來了。` : L('這間房子現在不能參觀了。')); }
  if (own) inside.room = ROOM.dims(own.style.size); if (inside.lab) lengthen(); const { room } = inside, list = inner().items.filter(inView), free = (x, y) => !ROOM.solid(room, list, Math.floor(x), Math.floor(y)); let kx = 0, ky = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) kx--; if (keys.has('ArrowRight') || keys.has('KeyD')) kx++; if (keys.has('ArrowUp') || keys.has('KeyW')) ky--; if (keys.has('ArrowDown') || keys.has('KeyS')) ky++;
  let pace = 1; if (stick.x || stick.y) { kx = stick.x; ky = stick.y; pace = Math.max(.45, Math.min(1, Math.hypot(kx, ky))); } if (onAisle(room)) pace *= 3; const dist = dt * .0046 * pace, legs = dt * .009 * (pace > 1 ? 1.7 : 1);
  if (kx || ky || ro.path.length) { ro.going = false; standUp(); const n = Math.floor(ro.phase / 2); if (n !== ro.foot) { ro.foot = n; SFX.play('stepWood'); } }
  if (!ro.sit && !free(ro.x, ro.y)) { toMat(); } // 主人剛好把家具擺在這裡
  if (kx || ky) {
    ro.path = []; ro.then = null; const l = Math.hypot(kx, ky), nx = ro.x + kx / l * dist, ny = ro.y + ky / l * dist; if (free(nx, ro.y)) ro.x = nx; if (free(ro.x, ny)) ro.y = ny;
    ro.dir = Math.abs(kx) > Math.abs(ky) ? (kx < 0 ? 'left' : 'right') : (ky < 0 ? 'up' : 'down'); ro.phase += legs;
  } else if (ro.path.length) { const p = ro.path[0]; turnTo([p.x, p.y, 0, 0]); ro.phase += legs; if (step(ro, p.x, p.y, dist)) ro.path.shift(); }
  else { ro.phase = 0; if (ro.then) { const t = ro.then; ro.then = null; if (t.door ? exitNear() : gapTo(t.rect) <= reach(t)) { turnTo(t.rect); t.act(); } else toast(L('前面有東西擋住，走不過去。')); } }
  const out = inside && (ro.y > room.h + .15 || ro.going); if (out) ro.y = Math.min(ro.y, room.h + .3); ro.out = out ? ro.out + dt : 0; if (ro.out >= DOOR_WAIT) leaveRoom(); // 碰到門要停一下才會出去，不會走太快就衝出門
}

/* ---------- 畫室內 ---------- */
const spotOf = q => { if (!fix || !fix.ghost) return q; if (q === fix.q) return { ...q, ...fix.ghost }; return fix.riders.includes(q) ? { ...q, x: q.x + fix.ghost.x - fix.q.x, y: q.y + fix.ghost.y - fix.q.y } : q; }; // 拖動中的家具畫在手指的位置
function drawBox(q, list) { // 這樣東西畫在哪個範圍（格）
  const p = spotOf(q), d = ROOM.def(q), im = ROOM.pic(q, isNight()), wall = ROOM.layer(q) === 'wall', table = ROOM.layer(q) === 'small' && ROOM.holder(list, q), up = table ? (ROOM.def(table).on + 2) / 16 : 0;
  const x = p.x + d.w / 2, y = p.y + (wall ? d.h - (d.h * 16 - im.height) / 32 : table ? 1 : q.up ? .62 : ROOM.layer(q) === 'rug' ? d.d - (d.d * 16 - im.height) / 32 : d.d) - up; return [x - im.width / 32, y - im.height / 16, x + im.width / 32, y];
}
const toRight = (k, s) => Math.cos(s) > 0 !== k.startsWith('seahorse'); // 往右游的時候要翻面：魚的圖都朝左，只有海馬朝右
function drawItem(q, list, t) {
  if (q.k === 'ocean') { PORT.tank(c, q.x * 16 - ox, q.y * 16 - oy + 1, t, calm, prizes().map(({ k }) => ({ im: LIFE.mini(k), flip: k.startsWith('seahorse') }))); return; }
  if (q.s) { drawAqua(q, list, t); return; }
  const b = drawBox(q, list), im = ROOM.pic(q, isNight()), x = (b[0] + b[2]) / 2, y = b[3], d = ROOM.def(q), layer = ROOM.layer(q); if (layer === 'solid') shadow(x, y - .12, Math.max(4, im.width / 2 - 1), 2); stamp(im, x, y);
  if (q.m) aura(q.m, x, y - .4, 1); if (d.fire) hearth(x, y, t, d.fire); if (d.blaze) blaze(x, y - d.blaze[0] / 16, t, d.blaze[1]);
  if (d.candle && !calm) { c.fillStyle = '#ffd86a'; for (const i of [-6, 0, 6]) c.fillRect(Math.round(x * 16) - ox + i, Math.round((y - 2) * 16) - oy - 1 - Math.floor(t / 160 + i) % 2, 1, 3); }
  if (d.clock) { const h = CLOCK.hour(), cx = Math.round(x * 16) - ox - 1, cy = Math.round(y * 16) - oy - 9, hand = (a, len, col) => { c.fillStyle = col; for (let i = 0; i <= len; i++) c.fillRect(Math.round(cx + Math.sin(a) * i), Math.round(cy - Math.cos(a) * i), 1, 1); }; hand(h % 1 * Math.PI * 2, 4, '#2a1a1f'); hand(h / 6 * Math.PI, 3, '#c2483f'); }
  if (d.tank) drawSwim(q.k, q, x, y, t);
}
const CRAWL = new Set(['shrimp', 'glowshrimp', 'flounder', 'crab', 'lobster', 'kingcrab', 'crayfish', 'octopus']); // 待在箱底的
function drawSwim(k, { f, deco }, x, y, t) { // 魚缸裡游的魚。x 是中間，y 是魚缸的底
  if (deco && (deco.s || deco.b)) stamp(ROOM.dressTank(k, deco), x, y); if (!f.length) return; const im = PICS[k], [a, b, w, h] = ROOM.ITEMS[k].water, left = Math.round(x * 16 - im.width / 2) - ox + a, top = Math.round(y * 16 - im.height) - oy + b, small = k === 'tankS', big = k === 'tankL';
  c.save(); c.beginPath(); c.rect(left, top, w, h); c.clip();
  f.forEach((q, i) => {
    const s0 = LIFE.sort(q.k), kilo = FISH[s0].kg, u = Math.max(6, Math.round(Math.min(w * .7, (small ? 7 : LIFE.bigFish(q.k) ? 24 : kilo >= 2 ? 12 : 9) * LIFE.long(q.k) * LIFE.heavy(q) * FRY.scale(q)))), p = FRY.mini(q, Math.max(4, u - 2)), v = Math.min(h * .8, u * p.height / p.width), low = CRAWL.has(s0);
    const s = calm ? i * 2.4 : t / ((low ? 5200 : 2600) + i * 170) + i * 2.4, go = Math.max(1, (w - u) / 2), lane = ART.hash(i, 5, 91), px = Math.round(left + w / 2 + Math.sin(s) * go), py = Math.round(low ? top + h - v / 2 - (big ? 1 : 0) : top + v / 2 + lane * (h - v - 1) + (calm ? 0 : Math.sin(s * 2.3) * .8));
    c.save(); c.translate(px, py); if (toRight(q.k, s)) c.scale(-1, 1); c.drawImage(p, -Math.round(u / 2), -Math.round(v / 2), Math.round(u), Math.round(v)); c.restore();
  });
  c.restore(); if (f.some(q => /_(gold|holy)$/.test(q.k))) twinkle(x, y - .6, .5);
}
const pooled = { at: -1e9 }; // 排行隔一秒才重算一次
function drawPool(id, left, top, w, h, t) { // 水族研究所外面的展示魚缸：縮小的樣子，裡面就是排行裡的魚
  if (Math.abs(t - pooled.at) > 1000) Object.assign(pooled, { at: t, s: poolList('s'), c: poolList('c') }); const rack = POOLS[id].rack, n = pooled[id].length;
  if (rack && n) REEF.RACK.slice(0, 3).forEach(([l, r, y], i) => { const a = Math.round(left + l * w), b = Math.round(left + r * w), at = Math.round(top + y * h); c.fillStyle = '#6a6878'; c.fillRect(a, at, b - a, i ? 3 : h - (at - top)); c.fillStyle = '#7c7a8a'; if (!i) for (let j = at + 3; j < top + h; j += 4) c.fillRect(a, j, b - a, 1); c.fillStyle = '#6fb58a'; c.fillRect(a, at, b - a, 1); }); // 跟放大後一樣的岩石平台
  for (let i = n - 1; i >= 0; i--) { const q = pooled[id][i], u = Math.max(7, Math.round(Math.min(rack ? 11 * LIFE.long(q.k) : 17, (rack ? 9 : 12) * LIFE.long(q.k) * LIFE.heavy(q)))), p = FRY.mini(q, u - 2), v = u * p.height / p.width, s = calm ? i * 2.4 : t / ((rack ? 5200 : 3400) + i * 190) + i * 2.4, [l, r, y] = REEF.RACK[i];
    const px = Math.round(rack ? left + (l + r) / 2 * w + Math.sin(s) * Math.max(0, ((r - l) * w - u) / 2) : left + w / 2 + Math.sin(s) * (w - u) / 2), py = Math.round(rack ? top + y * h - v / 2 + (y < 1 ? 1 : 2) : CRAWL.has(LIFE.sort(q.k)) ? top + h - v / 2 + 1 : top + v / 2 + ((i * 3) % 7) / 6 * Math.max(0, h - v) + (calm ? 0 : Math.sin(s * 2.3) * .8));
    c.save(); c.translate(px, py); if (toRight(q.k, s)) c.scale(-1, 1); c.drawImage(p, -Math.round(u / 2), -Math.round(v / 2), u, Math.round(v)); c.restore(); }
}
function drawAqua(q, list, t) {
  const im = ROOM.pic(q), x = q.x + 1, y = q.y + 1; shadow(x, y - .12, 15, 2); stamp(im, x, y); const left = Math.round(x * 16) - ox - 15, top = Math.round(y * 16) - oy - 37;
  c.save(); c.beginPath(); c.rect(left, top, 30, 23); c.clip();
  q.f.forEach((k, i) => { const big = /_big/.test(k) ? 20 : q.f.length > 1 ? 13 : 16, p = LIFE.mini(k, big - 2), w = big, h = Math.round(big * p.height / p.width), low = CRAWL.has(q.s), s = calm ? i * 2.1 + .8 : t / (low ? 3400 : 1900) + i * 2.1 + q.x, px = Math.round(left + 15 + Math.sin(s) * (low ? 6 : 8)), py = Math.round(low ? top + 22 - h / 2 : top + 7 + (i % 3) * 5 + (calm ? 0 : Math.sin(s * 2.3))); c.save(); c.translate(px, py); if (toRight(k, s)) c.scale(-1, 1); c.drawImage(p, -w / 2, -h / 2, w, h); c.restore(); });
  if (!calm) { c.fillStyle = 'rgba(230,250,255,.8)'; for (let i = 0; i < 2; i++) c.fillRect(left + 6 + i * 3, Math.round(top + 20 - (t * .009 + i * 11 + q.x * 5 + q.y * 3) % 20), 1, 1); } c.restore();
  if (q.f.some(k => /_(gold|holy)$/.test(k))) twinkle(x, y - 1.5, .6);
}
function drawMate(look, p, q, t) { // q 是坐著的椅子
  if (!q) { shadow(p.x, p.y + .3, 6, 2); return stamp(ART.person(look, p.dir || 'down', p.phase ? Math.floor(p.phase) % 4 : 0), p.x, p.y + .4); }
  const d = ROOM.def(q), way = facing(q); if (way === 'down') return stamp(ART.sitting(look), p.x, q.y + d.d + .1); stampPart(ART.person(look, way, 0), p.x, q.y + d.d - (d.seat - 2) / 16, .8);
}
function drawRoom(t) {
  const { room } = inside, data = inner(), list = data.items.filter(inView), left = cam.x * 16 - vw * 8 / scale, top = cam.y * 16 - vh * 8 / scale, night = isNight(), things = [], people = [{ look: S, p: ro, name: S.name, say: me.say, heart: me.heart, me: true }, ...mates().map(({ f, p }) => ({ look: f, p, name: f.name, say: f.say, heart: f.heart })), ...crew().map(v => ({ look: v.look, kind: v.kind, p: { x: v.x, y: v.y, dir: 'down', phase: 0, sit: v.sit }, name: v.name, say: v.say, crew: true }))];
  ox = Math.floor(left); oy = Math.floor(top); c.fillStyle = '#1b1420'; c.fillRect(0, 0, low.width, low.height); c.drawImage(ROOM.back(room, data.floor, data.paper), -8 - ox, -room.tall * 16 - 8 - oy);
  people.forEach(m => { m.q = seatOf(m.p); }); const asleep = q => people.filter(m => m.q === q);
  const zones = (data.zones || []).filter(z => Math.abs(z.y + z.h / 2 - cam.y) < low.height / 32 + z.h / 2 + 2); // 長廊裡一種作物一區，地上鋪淺色，上面有名牌
  zones.forEach(z => { const x = z.x * 16 - ox, y = z.y * 16 - oy, w = z.w * 16, h = z.h * 16; c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(x + 1, y + 2, w - 2, h - 4); c.fillStyle = '#5a2f1a'; c.fillRect(x + 1, y + 2, w - 2, 12); c.fillStyle = '#e2bd84'; c.fillRect(x + 2, y + 3, w - 4, 10); c.fillStyle = '#f7dfb0'; c.fillRect(x + 2, y + 3, w - 4, 1); });
  for (const kind of ['rug', 'wall']) list.forEach(q => { if (ROOM.layer(q) === kind) drawItem(q, list, t); });
  if (fix) { c.fillStyle = 'rgba(255,255,255,.22)'; for (let x = 0; x <= room.w; x++) c.fillRect(x * 16 - ox, -oy, 1, room.h * 16); for (let y = 0; y <= room.h; y++) c.fillRect(-ox, y * 16 - oy, room.w * 16, 1); }
  list.forEach(q => { const kind = ROOM.layer(q), d = ROOM.def(q), p = spotOf(q); if (kind === 'rug' || kind === 'wall') return; const held = kind === 'small' && ROOM.holder(list, q), y = held ? spotOf(held).y + ROOM.def(held).d + .02 : p.y + d.d;
    things.push([q.up ? y + .01 : y, () => { drawItem(q, list, t); if (!d.bed) return; const who = asleep(q); who.forEach(m => m.kind ? stampPart(ART.beast(m.kind, false, 0), m.p.x, q.y + .72, .62) : stampPart(ART.person(m.look, 'down', 0), m.p.x, q.y + .62, 18 / 32)); if (who.length) stamp(ROOM.cover(q.k), q.x + d.w / 2, q.y + 2); }]); });
  people.forEach(m => { if (m.q && ROOM.def(m.q).bed) return; things.push([m.q ? m.q.y + ROOM.def(m.q).d + (facing(m.q) === 'up' ? -.01 : .01) : m.p.y + .35, () => { if (!m.kind) return drawMate(m.look, m.p, m.q, t); shadow(m.p.x, m.p.y + .3, 7, 2); stamp(ART.beast(m.kind, false, calm ? 0 : Math.floor(t / 700) % 5 === 0 ? 1 : 0), m.p.x, m.p.y + .4); }]); });
  things.sort((a, b) => a[0] - b[0]).forEach(o => o[1]()); people.forEach(m => { if (m.heart > t) stamp(P.heart, m.p.x, m.p.y - 1.9); });
  if (fix && fix.q) { const g = spotOf(fix.q), d = ROOM.def(fix.q), bad = fix.ghost && fix.ghost.bad; c.fillStyle = bad ? 'rgba(226,60,50,.45)' : 'rgba(120,235,110,.4)'; c.fillRect(g.x * 16 - ox, g.y * 16 - oy, d.w * 16, (d.h || d.d) * 16); c.strokeStyle = bad ? '#ff5a4a' : '#fff6c9'; c.lineWidth = 1; c.strokeRect(g.x * 16 - ox + .5, g.y * 16 - oy + .5, d.w * 16 - 1, (d.h || d.d) * 16 - 1); }
  main.imageSmoothingEnabled = false; main.drawImage(low, (ox - left) * scale / 16, (oy - top) * scale / 16, low.width * scale / 16, low.height * scale / 16);
  const [bx, by] = toScreen(0, -room.tall), dark = inside.tower ? (tw.done ? .18 : tw.i === 12 ? .2 : tw.i > 12 ? .34 : .24) : !night || fix ? 0 : inside.lab ? .18 : inside.hall ? .26 : inside.sea ? .3 : .34; if (dark) { main.fillStyle = `rgba(24,22,70,${dark})`; main.fillRect(bx, by, room.w * scale, (room.h + room.tall) * scale); }
  main.globalCompositeOperation = 'lighter'; list.forEach(q => { const d = ROOM.def(q); if (!d.light || fix || (!dark && !d.fire && !d.candle)) return; const b = drawBox(q, list), kind = d.fire || d.candle || d.blaze ? 'fire' : 'lamp', [sx, sy] = toScreen((b[0] + b[2]) / 2, d.blaze ? b[3] - d.blaze[0] / 16 - .3 : d.fire ? b[3] - .7 : d.candle ? b[1] + .4 : b[1] + (b[3] - b[1]) * (q.k === 'stove' ? .7 : .25)), r = d.light * scale * waver(kind, q.x, t), a = dark ? dark * 1.05 : .1; if (sx < -r || sy < -r || sx > vw + r || sy > vh + r) return;
    const gr = main.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, d.cold ? `rgba(90,200,255,${a * .7})` : `rgba(255,185,90,${a})`); gr.addColorStop(1, d.cold ? 'rgba(60,150,255,0)' : 'rgba(255,150,60,0)'); main.fillStyle = gr; main.fillRect(sx - r, sy - r, r * 2, r * 2); }); main.globalCompositeOperation = 'source-over';
  if (!fix) { drawPets(t); drawOrb(t); } if (inside.tower) { if (tw.hand !== null) { const im = TOWER.PIC[TOWER.ROOMS[tw.i].t](tw.hand), [hx, hy] = toScreen(ro.x, ro.y - 2.1), k = scale / 16; main.imageSmoothingEnabled = false; main.drawImage(im, hx - im.width * k / 2, hy - im.height * k, im.width * k, im.height * k); } }
  if (!fix) people.forEach(m => { const lie = m.q && ROOM.def(m.q).bed, y = lie ? m.q.y - .85 : m.p.y - (m.q ? 1.75 : 1.75); if (m.name) label(m.name, m.p.x, y, 15, m.me ? '#fff' : m.crew ? '#d9f6ff' : '#ffe9a8', '#3b2320'); if (lie) label('Z', m.p.x + .7, y + .5 - (calm ? 0 : (t / 1800) % 1 * .5), 16, '#fff', '#3b2320'); if (m.say && m.say.until > t) talkBox({ x: m.p.x, y: lie ? y + 1.7 : m.p.y }, m.say.text); });
  zones.forEach(z => label(z.name || L`${ITEMS[z.k].name} ${z.n} 種`, z.x + z.w / 2, z.y + .5, 14, '#43200f'));
  if (inside.sea) prizes().forEach((q, i, all) => { const p = PORT.lap(i, all.length, t, calm), x = p.x / 16, y = -5 + p.y / 16 + Math.min(1, LIFE.mini(q.k).height / 32); label(`${i + 1}. ${EN ? FISH[LIFE.CATCH[q.k].of || q.k].name : nameOf(q.k)}`, x, y + .25, 12, '#fff', '#123a5c'); label(q.by, x, y + .72, 12, '#ffe9a8', '#123a5c'); });
  if (inside.lab) ROOM.PLACES.forEach(([, , , x, y], i) => label(L`第 ${i + 1} 名`, x, y, 16, ['#ffe03a', '#eef4fa', '#ffc08a'][i] || '#cfeaff', '#3b2320'));
  const near = !fix && !sheet.open && roomNear(); if (near && near.show) { const q = near.show; tagBox(q.s ? aquaText(q) : !inside.lab ? showText(q) : [MUT.name(q.m), L`種植者：${q.b || L('島民')}`, L`重 ${MUT.kilos(q.m, q.g)}，最高收購價 ${q.p}$`], q.x + (q.s ? 1 : .5), Math.min(near.hit[1] + .15, Math.abs(ro.x - q.x - .5) < 2.5 && ro.y - near.hit[1] < 2.2 && ro.y > near.hit[1] ? ro.y - 2.05 : 99), '#e8f6ff'); }
  if (inside.npc && inside.npc.abed && hasNews(inside.npc)) { marks = []; mark(markOf(inside.npc), inside.npc.place.bed.x + .5, inside.npc.place.bed.y - 1.25); drawMarks(t); }
  if (inside.hall && !fix && S.castle !== today()) label(L('！'), CREW[0].x, CREW[0].y - 2.4 - (calm ? 0 : Math.abs(Math.sin(t / 400)) * .1), 24, '#ffe03a', '#7a1f14');
  drawFloats(t); const gone = (t - inside.at) / 420; if (gone < 1 && !calm) { main.fillStyle = `rgba(20,14,20,${1 - gone})`; main.fillRect(0, 0, vw, vh); }
}
function roomCam(k, hw, hh, keep) {
  const { room } = inside; if (sheet.dataset.ask && room.fit) { // 跟阿努比斯說話：鏡頭讓開對話框，看得到他和天平
    const b = sheet.getBoundingClientRect(), side = b.left > vw * .4, x = 12 + (side ? (vw - b.left) / 2 / scale : 0), y = side ? (room.h - room.tall) / 2 : 8.6 - (b.top - vh / 2) / scale, f = calm ? 1 : k; cam.x += (x - cam.x) * f; cam.y += (y - cam.y) * f; return;
  }
  const at = fix ? fix.cam : ro, top = room.tall + (fix ? 1 : room.fit ? 2.6 : 4), low = fix ? $('fixbar').offsetHeight / scale + 1.6 : room.fit ? 1.4 : 3; /* 佈置時讓開下面的工具列 */ cam.x += (keep(at.x, hw, -1, room.w + 2) - cam.x) * k; cam.y += (keep(at.y, hh, -top, room.h + top + low) - cam.y) * k; }

/* ---------- 佈置：在房間裡直接拖動家具 ---------- */
function startFix(q) {
  if (!myRoom()) return; standUp(); if (sheet.open) close(); keys.clear(); freeStick(); ro.path = []; ro.then = null; fix = { q: null, riders: [], ghost: null, drag: null, cam: { x: ro.x, y: ro.y } }; document.body.classList.add('building', 'fixing'); $('fixbar').hidden = false; choose(q || null, true); canvas.focus();
}
function endFix() {
  if (!fix) return; fix = null; document.body.classList.remove('building', 'fixing'); $('fixbar').hidden = true; if (inside && ROOM.solid(inside.room, S.inner.items, Math.floor(ro.x), Math.floor(ro.y))) toMat();
}
const furnName = q => q.k === 'crop' ? (q.m ? MUT.name(q.m) : ITEMS[q.i].name) : ROOM.ITEMS[q.k].name;
function choose(q, look) {
  fix.q = q; fix.ghost = null; fix.riders = q && ROOM.def(q).on ? S.inner.items.filter(o => ROOM.layer(o) === 'small' && ROOM.holder(S.inner.items, o) === q) : []; if (q && look) { const d = ROOM.def(q); fix.cam = { x: q.x + d.w / 2, y: q.y + (d.h || d.d) / 2 }; }
  $('fixText').textContent = q ? L`${furnName(q)}：拖到喜歡的位置` : L('點家具就能拖動，拖空的地方可以移動畫面'); $('fixTurn').disabled = !q || q.k === 'crop' || ROOM.views(ROOM.def(q)) < 2; $('fixAway').disabled = !q;
}
function moveTo(x, y) { const q = fix.q, rest = S.inner.items.filter(o => o !== q && !fix.riders.includes(o)); fix.ghost = { x, y, bad: !ROOM.fits({ ...q, x, y }, inside.room, rest) }; }
function dropIt() { // 放手：可以放就放下，不行就回到原來的位置
  const g = fix.ghost, q = fix.q; if (!g) return; if (g.bad) { fix.ghost = null; SFX.play('fail'); return toast(ROOM.layer(q) === 'wall' ? L('這裡不能掛：只能掛在牆上，不能疊在一起。') : L('這裡放不下：不能疊在別的家具上，也不能擋住門口。')); }
  const dx = g.x - q.x, dy = g.y - q.y; fix.ghost = null; if (!dx && !dy) return; [q, ...fix.riders].forEach(o => { o.x += dx; o.y += dy; }); const all = S.inner.items; all.push(...all.splice(all.indexOf(q), 1)); choose(q); today$().room = 1; SFX.play('place'); save();
}
function shove(dx, dy) { const q = fix && fix.q; if (!q) return; const { room } = inside, rest = S.inner.items.filter(o => o !== q && !fix.riders.includes(o)); for (let n = 1; n < 15; n++) { const x = q.x + dx * n, y = q.y + dy * n; if (x < 0 || y < -room.tall || x > room.w || y > room.h) return; if (ROOM.fits({ ...q, x, y }, room, rest)) { moveTo(x, y); dropIt(); return choose(q, true); } } } // 方向鍵：旁邊有東西就跳過去
function itemAt(x, y) { // 點到哪一個：小東西優先，地毯最後
  const list = S.inner.items, rank = { small: 3, solid: 2, wall: 1, rug: 0 }; return list.filter(q => { const b = drawBox(q, list); return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]; }).sort((a, b) => rank[ROOM.layer(b)] - rank[ROOM.layer(a)] || b.y - a.y)[0] || null;
}
const spotAt = e => [(e.clientX - vw / 2) / scale + cam.x, (e.clientY - vh / 2) / scale + cam.y];
canvas.addEventListener('pointerdown', e => { // 佈置的時候，拖動的是家具，不是人
  if (!fix) return; e.stopImmediatePropagation(); if (e.button || fix.drag) return; const [x, y] = spotAt(e), q = itemAt(x, y); try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 沒關係 */ }
  if (q) { if (q !== fix.q) choose(q); fix.drag = { id: e.pointerId, dx: q.x - x, dy: q.y - y }; } else fix.drag = { id: e.pointerId, pan: true, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, x, y }; fix.cam = { x: cam.x, y: cam.y };
}, true);
canvas.addEventListener('pointermove', e => {
  if (!fix) return; e.stopImmediatePropagation(); const g = fix.drag; if (!g || g.id !== e.pointerId) return; if (g.pan) { const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (Math.hypot(dx, dy) > 8) g.moved = true; if (g.moved) { fix.cam = { x: g.cx - dx / scale, y: g.cy - dy / scale }; cam.x = fix.cam.x; cam.y = fix.cam.y; } return; }
  const [x, y] = spotAt(e), a = Math.round(x + g.dx), b = Math.round(y + g.dy), at = fix.ghost || fix.q; if (a !== at.x || b !== at.y) moveTo(a, b);
}, true);
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { if (!fix) return; e.stopImmediatePropagation(); const g = fix.drag; if (!g || g.id !== e.pointerId) return; fix.drag = null; if (!g.pan) return type === 'pointerup' ? dropIt() : void (fix.ghost = null); if (!g.moved) choose(null); }, true);
/* 建造模式：拖空的地方移動畫面，拖選到的東西就是搬它，兩指縮放 */
const onGhost = (x, y) => { const b = build; if (!b) return false; const up = b.kind === 'item' ? Math.min(2, picOf(b.k, b.m).height / 16 - 1) : 0; return x > b.x - .4 && x < b.x + b.w + .4 && y > b.y - up - .3 && y < b.y + b.h + .4; };
canvas.addEventListener('pointerdown', e => {
  if (!yard) return; e.stopImmediatePropagation(); if (e.button) return; if (e.pointerType === 'touch') useTouch(); try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 沒關係 */ }
  yard.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (yard.pts.size > 1) { const [a, b] = [...yard.pts.values()]; yard.pinch = Math.hypot(a.x - b.x, a.y - b.y); if (yard.drag && !yard.drag.pan && build) moveBuild(build.x, build.y); yard.drag = null; return; }
  const [x, y] = spotAt(e); yard.cam = { x: cam.x, y: cam.y }; yard.drag = onGhost(x, y) ? { id: e.pointerId, dx: build.x - x, dy: build.y - y } : { id: e.pointerId, pan: true, sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, x, y };
}, true);
canvas.addEventListener('pointermove', e => {
  if (!yard) return; e.stopImmediatePropagation(); const f = yard.pts.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY;
  if (yard.pts.size === 2 && yard.pinch) { const [a, b] = [...yard.pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), k = d / yard.pinch; if (k > 1.22 || k < .82) { setZoom(zoom + (k > 1 ? 1 : -1)); yard.pinch = d; } return; }
  const g = yard.drag; if (!g || g.id !== e.pointerId) return;
  if (g.pan) { const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (Math.hypot(dx, dy) > 10) g.moved = true; if (g.moved) yard.cam = { x: g.cx - dx / scale, y: g.cy - dy / scale }; return; }
  if (!build) return; const [x, y] = spotAt(e), a = Math.round(x + g.dx), b = Math.round(y + g.dy); if (a !== build.x || b !== build.y) { g.moved = true; moveBuild(a, b, true); }
}, true);
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { if (!yard) return; e.stopImmediatePropagation(); yard.pts.delete(e.pointerId); yard.pinch = 0; const g = yard.drag; if (!g || g.id !== e.pointerId) return; yard.drag = null; if (g.pan) { if (!g.moved && type === 'pointerup') yardTap(g.x, g.y); } else if (g.moved && build) moveBuild(build.x, build.y); }, true);
$('fixTurn').onclick = () => { const q = fix && fix.q; if (!q) return; q.r = ((q.r || 0) + 1) % ROOM.views(ROOM.def(q)); SFX.play('place'); save(); };
$('fixAway').onclick = () => { const q = fix && fix.q; if (!q) return; const on = ROOM.def(q).show && S.inner.items.find(o => (o.k === 'crop' || isTank(o)) && o.x === q.x && o.y === q.y); [q, on].forEach(o => { if (o) { S.inner.items.splice(S.inner.items.indexOf(o), 1); stash(o); } }); choose(null); save(); toast(q.k === 'crop' ? L('收回背包了。') : L`${furnName(q)}收起來了，隨時可以再擺。`); };
$('fixMore').onclick = () => { endFix(); openFurnish(); }; $('fixDone').onclick = () => { endFix(); toast(L('佈置好了！')); };
$('roomOut').onclick = () => leaveRoom(); $('roomFix').onclick = () => openFurnish(); $('roomOrb').onclick = () => openOrb();
function addFurn(q) { // 擺一樣新的到房間裡，放不下就回傳 false
  const at = ROOM.place(q, inside.room, S.inner.items); if (S.inner.items.length >= ROOM.MAX || !at) { toast(at ? L`一間房子最多擺 ${ROOM.MAX} 樣，先收一些起來吧。` : ROOM.layer(q) === 'wall' ? L('牆上沒有空位了，先收一些起來吧。') : L('房間裡沒有空位了，先收一些起來吧。')); return false; }
  S.inner.items.push(at); today$().room = 1; SFX.play('place'); startFix(at); return true;
}
let furnTab = 'room';
function openFurnish(tab) {
  if (!myRoom()) return; if (typeof tab === 'string') furnTab = tab; const again = sheet.open && $('sheetTitle').textContent === L('佈置房間') && sheet.dataset.tab === furnTab, top = again ? sheet.scrollTop : 0, rows = [], named = (b, name) => { b.setAttribute('aria-label', name); return b; };
  const tabs = el('div', { className: 'quick' }, ...Object.entries({ room: L('房間'), ...ROOM.TABS, crop: L('作物') }).map(([k, t]) => { const b = button(t, () => openFurnish(k), { className: 'chip' }); b.setAttribute('aria-pressed', furnTab === k); return b; }));
  const look = (kind, title, list) => rows.push(el('h2', { textContent: title }), ...Object.entries(list).filter(([, d]) => !d.hall).map(([k, d]) => { const key = `${kind}:${k}`, on = S.inner[kind] === k, own = !d.cost || S.owned[key], use = () => { S.inner[kind] = k; save(); openFurnish(); };
    return plain(d.name, own ? '' : L`需要${needText(d.need)}`, own ? named(button(on ? L('使用中') : L('換上'), use, { className: 'owned', disabled: on }), L`${d.name}，${on ? L('使用中') : L('換上')}`) : named(tone(button(L`${d.cost} 島幣`, () => { if (lacking(L`換成${d.name}`, d.need, d.cost)) return; setCoins(S.coins - d.cost); pay(d.need); S.owned[key] = 1; use(); SFX.play('buy'); toast(L`買了${d.name}，之後都能換。`); }), enough(d.need, d.cost)), L`${d.name}，${d.cost} 島幣`), el('img', { src: ROOM.swatch(kind, k), alt: '' })); }));
  if (furnTab === 'room') {
    look('floor', L('地板'), ROOM.FLOORS); look('paper', L('壁紙'), ROOM.PAPERS);
    rows.push(el('h2', { textContent: L('其他') }), plain(L('參觀'), S.inner.lock ? L('門鎖著，家人進不來') : L('家人可以進來參觀，你不在線上也可以'), button(S.inner.lock ? L('打開門') : L('鎖門'), () => { S.inner.lock = !S.inner.lock; save(); openFurnish(); toast(S.inner.lock ? L('門鎖好了。') : L('門打開了，歡迎家人來玩。')); }, { className: 'owned' })));
    if (S.inner.items.length) rows.push(button(L('家具全部收起來'), e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = L('確定全部收起來？'); return; } S.inner.items.splice(0).forEach(stash); save(); openFurnish(); toast(L('都收起來了，可以重新佈置。')); }, { className: 'wide owned' }));
  } else if (furnTab === 'crop') {
    const put = (key, name, sub, take, q) => row(key, name, sub, named(button(L('擺出來'), () => { if (addFurn(q)) { take(); save(); } }), L`擺出${name}`)), list = [...S.special.map(q => put('m:' + q.m, MUT.name(q.m), MUT.kilos(q.m, q.g), () => S.special.splice(S.special.indexOf(q), 1), { k: 'crop', ...odd(q), r: 0 })), ...owned().map(k => put(k, `${ITEMS[k].name} × ${S.bag[k]}`, '', () => { if (!--S.bag[k]) delete S.bag[k]; }, { k: 'crop', i: k, r: 0 }))];
    rows.push(el('p', { textContent: L('作物可以放在桌上、櫃子上或地上，不會壞掉。收起來就回到背包。') }), ...(list.length ? list : [el('p', { textContent: L('背包裡還沒有作物，先去收成吧。') })]));
  } else rows.push(...bySet(Object.entries(ROOM.ITEMS).filter(([k, d]) => d.tab === furnTab && !(GOODS[k] && GOODS[k].later && !shopOpen() && !owns(k))).map(([k, d]) => {
    if (d.own) { const all = spareTanks(k), put = all.length ? named(button(L('擺出來'), () => { const q = all[0]; if (addFurn({ k, r: 0, ...inTank(q) })) { useTank(q); save(); } }), L`擺出${d.name}`) : null; return ['plain', plain(d.name, [d.layer === 'small' ? L('可以放在桌上或展示台上') : '', L('晚上會亮'), all.length ? L`收著 ${all.length} 個` : owns(k) ? L('已經擺了') : soldAt(GOODS[k]), all.length ? tankNote(all[0]) : ''].filter(Boolean).join(L('，')), put, el('img', { src: ROOM.icon(k), alt: '' }))]; }
    const n = S.furn[k] || 0, on = S.inner.items.filter(q => q.k === k).length, fresh2 = () => ({ k, r: 0 }), buy = named(tone(button(L`買 ${d.cost}$`, () => { if (lacking(L`買${d.name}`, d.need, d.cost) || !addFurn(fresh2())) return; setCoins(S.coins - d.cost); pay(d.need); save(); toast(L`買了${d.name}，拖到喜歡的位置吧。`); }), enough(d.need, d.cost)), L`買${d.name}，${d.cost} 島幣`);
    const put = named(button(L('擺出來'), () => { if (!addFurn(fresh2())) return; if (!--S.furn[k]) delete S.furn[k]; save(); }), L`擺出${d.name}`), uses = { seat: L('可以坐'), bed: L('可以躺'), on: L('上面可以放小東西'), light: L('晚上會亮') };
    return [d.set || 'plain', plain(d.name, [...(d.show ? [L('可以放 1 顆作物或小型魚缸，走近會顯示名字和是誰種的')] : [...Object.keys(uses).filter(u => d[u]).map(u => uses[u]), d.use && L`可以${d.use}`]), d.layer === 'small' && L('可以放在桌上'), on ? L`擺了 ${on} 個` : '', n ? L`收著 ${n} 個` : '', L`需要${needText(d.need)}`].filter(Boolean).join(L('，')), n ? (buy.classList.add('owned'), el('div', { className: 'pair' }, put, buy)) : buy, el('img', { src: ROOM.icon(k), alt: '' }))];
  })));
  sheet.dataset.tab = furnTab; open(L('佈置房間'), homeTabs(false), button(L('移動家具'), () => startFix(), { className: 'wide' }), tabs, ...rows); showStock(); sheet.scrollTop = top;
}
/* ---------- 放大的魚缸：像走進水族館，隔著大玻璃看魚。魚隨意游，丟作物下去會搶著吃 ----------
   魚的 s 是 [哪一分鐘開始變餓, 肚子裡有幾公斤, { 作物的特性: 幾公斤 }]，d 是哪一天吃飽過，過了天亮就算長大和生小魚。其他欄位寫在 fry.js。
   魚缸的 food 是沒吃完的作物 [{ c 作物（突變的前面有 m:）, g 剩幾公斤, t 什麼時候丟的 }]，最多留 12 小時 */
const FOODS = 12, STALE = 12 * 60 * MIN, CRUMB = .0002; // 缸底最多幾種作物、作物留多久、少於幾公斤就當作沒有
const HOLD = 120, EMPTY = 360; // 吃飽以後維持幾分鐘、再過幾分鐘肚子空了
const fullAt = q => Math.min(8, FRY.mass(q) * .3); // 吃自己體重的三成會飽，最多 8 公斤
const LAP = CLOCK.LEN * 60, dayOf = t => Math.round(CLOCK.dawn(t) / MIN), ate = (q, t = Date.now()) => q.s ? Math.max(0, q.s[1] - Math.max(0, t / MIN - q.s[0]) / EMPTY * fullAt(q)) : 0, roomIn = (q, t) => { const m = fullAt(q), n = m - ate(q, t); return n < Math.min(CRUMB, m * .01) ? 0 : n; }; // LAP：島上的一天是幾分鐘
function bite(q, g, c2, past) { // 吃一口。作物的特性也照重量記下來，生小魚時照比例算機率。past：補算以前的時間
  const at = past || Date.now(), day = dayOf(at); if (q.d && (q.d < day || past && q.d === day)) return 0; // 昨天的還沒算完（newDay），先不吃
  const a = Math.min(g, roomIn(q, at)); if (!a) return 0;
  const had = ate(q, at), n = had + a, got = {}, keep = had && q.s[2] ? had / q.s[1] : 0; if (keep) Object.entries(q.s[2]).forEach(([t, v]) => { const u = +(v * keep).toFixed(5); if (u) got[t] = u; });
  if (c2.startsWith('m:')) MUT.traits(c2.slice(2)).forEach(t => { got[t] = +((got[t] || 0) + a).toFixed(5); });
  q.s = [Math.floor(at / MIN), +n.toFixed(5), ...(Object.keys(got).length ? [got] : [])]; if (roomIn(q, q.s[0] * MIN)) return a;
  q.s[0] += HOLD; if (FRY.quick(q) && CLOCK.night(at)) q.u = day; q.d = day; return a; // 吃飽了。天黑以後才吃飽的，等天亮才算
}
const lasts = (o, day) => o.t + STALE > (day - LAP) * MIN; // 這份作物放到島上的這一天，還沒過期
function redate(tank) { // 第 99 版以前，魚記的是 e：[哪一天, 那天吃了幾公斤, 特性]，換成現在的記法
  const now = Math.floor(Date.now() / MIN), today = dayOf(Date.now()); let n = 0;
  tank.f.forEach(q => { if (!q.e) return; const [d, g, got] = q.e, near = dayOf((d - 61) * MIN), day = Math.abs(near - d) <= 60 ? near : Math.min(today, dayOf(d * MIN)), full = fullAt(q) - g < CRUMB; if (q.u === d) q.u = day; else delete q.u;
    if (!q.s) { q.s = [Math.min(now, day + LAP) + (full ? HOLD : 0), g, ...(got ? [got] : [])]; if (full) q.d = day; } delete q.e; n++; }); return n > 0;
}
function newDay(k, tank, seen2) { // 過了天亮：把前一天算完，吃飽的長大、生小魚；剩的作物隔天繼續吃。很久沒來也會一天一天補算。seen2：正在看這個魚缸，今天的讓牠們自己游過去吃
  const today = dayOf(Date.now()), born = []; let changed = redate(tank), from = 0;
  const dusk = d => { if (Date.now() < CLOCK.dusk(d * MIN)) return; tank.f.forEach(q => { if (!FRY.quick(q) || q.d !== d || q.u === d) return; q.u = d; delete q.d; FRY.grow(q); changed = true; if (FRY.grown(q)) { delete q.u; joinPool(q); } }); }; // 天黑：天黑以前吃飽的小型魚長大
  const share = (day, when) => { // when：那一天的什麼時候吃
    (tank.food || []).forEach(o => { if (dayOf(o.t) <= day && lasts(o, day)) for (const q of tank.f) { if (o.g < CRUMB) break; o.g -= bite(q, o.g, o.c, Math.max(day * MIN, o.t, Math.min(when, o.t + STALE))); } }); if (tank.food) { tank.food = tank.food.filter(o => o.g >= CRUMB); if (!tank.food.length) delete tank.food; } };
  for (let i = 0; i < 40; i++) {
    const d = Math.max(from, Math.min(...tank.f.filter(q => q.d).map(q => q.d), ...(tank.food || []).map(o => dayOf(o.t)), today)), next = d + LAP; dusk(d); if (d >= today) break; changed = true; share(d, next * MIN - 1);
    const young = tank.f.filter(q => !FRY.grown(q)), fed = tank.f.filter(q => q.d && q.d <= d); born.push(...FRY.day(k, tank.f, d)); young.forEach(q => { if (FRY.grown(q)) { delete q.u; joinPool(q); } });
    fed.forEach(q => { delete q.d; }); if (next < today || next === today && !seen2) share(next, next * MIN); if (next === today && !seen2) share(next, Date.now()); if (tank.food) { tank.food = tank.food.filter(o => lasts(o, next) && (next < today || Date.now() - o.t < STALE)); if (!tank.food.length) delete tank.food; }
    if (next >= today) { dusk(today); break; } from = next;
  }
  return { changed, born };
}
const ownTanks = () => [...S.things.flatMap(q => isTank(q) ? [[q.k, q]] : q.on && q.on.t ? [[q.on.t, q.on]] : []), ...S.inner.items.flatMap(q => isTank(q) ? [[q.k, q]] : q.on && q.on.t ? [[q.on.t, q.on]] : []), ...S.kept.filter(q => q.t === 'tank').map(q => [q.k, q])]; // 自己所有的魚缸，收起來的也算
function tickFry() {
  if (held || leaving || NET.gone) return; let some = false; const born = [];
  ownTanks().forEach(([k, tank]) => { const on = !!hall && hall.tank === tank, q = newDay(k, tank, on); if (!q.changed) return; some = true; born.push(...q.born); if (on && sheet.open && $('sheetBody').querySelector('.tankview')) openTank(k, tank, hall.moves); });
  if (!some) return; refreshLots(); save(); if (born.length) news(L`魚缸裡有 ${born.length} 隻小魚出生了：${swim(born)}。`);
}
setInterval(tickFry, 3000);
function leftFood(tank, all) { // 沒在看的時候，缸裡剩的作物分給還餓的魚；超過 12 小時的清掉。all：連還沒過期的也分
  const now = Date.now(), today = dayOf(now); tank.food = (tank.food || []).filter(o => {
    const old = now - o.t >= STALE; if (!all && !old) return true;
    if (lasts(o, today)) for (const q of tank.f) { if (o.g < CRUMB) break; o.g -= bite(q, o.g, o.c); }
    return !old && o.g >= CRUMB;
  }); if (!tank.food.length) delete tank.food;
}
const sizeText = k => ({ big: L('大型魚'), mid: L('中型魚'), small: L('小型魚') })[LIFE.sizeOf(k)], fishText = q => sizeText(q.k) + (FRY.grown(q) ? '' : L('，') + (q.z ? L('半大') : L('幼魚'))) + (q.w ? L('，') + L`重 ${kg(FRY.mass(q))}` : '');
const FULLCOL = ['#e8663c', '#f0b23a', '#5cb84a']; // 飽食條：餓、半飽、吃飽
const fullLevel = f => { const n = f.reduce((a, q) => a + fullAt(q), 0); return !n || f.every(q => !roomIn(q)) ? 1 : Math.min(.99, f.reduce((a, q) => a + Math.min(ate(q), fullAt(q)), 0) / n); }, fullCol = n => FULLCOL[n >= 1 ? 2 : n >= .4 ? 1 : 0], fullWord = n => n >= 1 ? L('吃飽了') : n >= .4 ? L('半飽') : L('肚子餓');
function fullBar(f) { const n = fullLevel(f), i = el('i'); i.style.width = `${Math.round(n * 100)}%`; i.style.background = fullCol(n); return el('small', { className: 'fullbar' }, el('span', {}, i), fullWord(n)); } // 不寫數字，看長度和顏色
const cropOf = c2 => c2.startsWith('m:') ? { m: c2.slice(2) } : { i: c2 }, foodName = c2 => cropName(cropOf(c2));
let hall = null; // 正在看的魚缸：{ tank, k, hand 手上要丟的作物, set 正在佈置 { hand 要放的裝飾, sel 選到第幾個 }, bits 水裡的碎塊, pose 每隻魚的位置 }
function endHall() { if (!hall || sheet.open) return; /* 關閉的通知晚到，已經又打開了 */ const { tank, owner } = hall; hall = null; if (!owner) { leftFood(tank, true); save(); } }
sheet.addEventListener('close', endHall);
const newBits = (o, x, y) => { const n = Math.max(5, Math.min(20, Math.ceil(o.g / .08) + 4)); return Array.from({ length: n }, () => ({ o, g: o.g / n, x, y, vx: (Math.random() - .5) * 420, vy: 30 + Math.random() * 120, sink: Math.random() < .35 ? 150 + Math.random() * 90 : 30 + Math.random() * 60, ph: Math.random() * 7, at: Math.random(), sit: false })); };
const handLeft = h => h.c.startsWith('m:') ? S.special.filter(q => !q.l && 'm:' + q.m === h.c).length : locked(h.c) ? 0 : S.bag[h.c] || 0;
function takeCrop(h) { // 從背包拿一顆，回傳重量
  if (!handLeft(h)) return 0; if (h.c.startsWith('m:')) { let i = S.special.indexOf(h.q); if (i < 0) i = S.special.findIndex(q => !q.l && 'm:' + q.m === h.c); const [q] = S.special.splice(i, 1); return MUT.STD[MUT.parse(q.m).k] * q.g; }
  if (!--S.bag[h.c]) delete S.bag[h.c]; return MUT.STD[h.c];
}
function openTank(k, tank, moves, owner) { // moves：擺在島上的才有，搬動和收起來的按鈕；owner：家人的魚缸，只能看
  const enter = !hall || hall.tank !== tank; if (!owner) { const q = newDay(k, tank, !enter); if (q.changed) { refreshLots(); save(); if (q.born.length) news(L`魚缸裡有 ${q.born.length} 隻小魚出生了：${swim(q.born)}。`); } } if (enter) { if (hall && !hall.owner) leftFood(hall.tank, true); hall = { tank, k, owner, hand: null, bits: [], falls: [], fx: [], pose: new Map(), sel: tank.f[0] }; if (!owner) leftFood(tank); }
  const h = hall, f = tank.f, show = owner && owner.show, nameIn = q => (show ? `${f.indexOf(q) + 1}. ` : '') + FRY.name(q); h.moves = moves; h.falls.forEach(d => h.bits.push(...newBits(d.o, d.x, d.y))); h.falls = []; if (!f.includes(h.sel)) h.sel = f[0]; if (h.hand && !handLeft(h.hand)) h.hand = null; // show：水族研究所外面的展示魚缸，名字前面有名次
  const cv = el('canvas', { className: 'tankview' }), card = el('div', { className: 'fishcard' }), tools = el('div', { className: 'two' }), panel = el('div', { className: 'tankpanel' }, card, tools), g = cv.getContext('2d');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', f.length ? swim(f) : show ? show.none : L('魚缸裡還沒有魚。')); card.setAttribute('aria-live', show ? 'off' : 'polite');
  const line = text => el('small', { textContent: text });
  h.show = () => {
    if (h.set) { const n = (tank.deco && tank.deco.d || []).length, { hand, sel } = h.set; return card.replaceChildren(el('b', { textContent: hand ? REEF.ITEMS[hand].name : sel >= 0 ? REEF.ITEMS[tank.deco.d[sel][0]].name : L`裝飾 ${n} / ${REEF.MAX[k]}` }), line(hand ? L('點缸底想放的位置。') : sel >= 0 ? L('拖到喜歡的位置，或點別的地方搬過去。') : n ? L('點裝飾可以搬動或收起來。') : L('放了裝飾以後，原本的水草會收掉。'))); }
    if (h.hand) return card.replaceChildren(el('b', { textContent: `${foodName(h.hand.c)} × ${handLeft(h.hand)}` }), line(L('點魚缸裡想丟的位置，就會從上面丟下去。')), ...(f.every(q => !roomIn(q)) ? [line(L('魚都吃飽了，沒吃完的最多留 12 小時。'))] : []));
    const q = h.sel; if (!q) return card.replaceChildren(line(show ? show.none : L('魚缸裡還沒有魚。'))); if (show) { card.classList.add('ranks'); card.replaceChildren(...f.map(o => el('div', { className: o === q ? 'rank on' : 'rank' }, el('b', { textContent: nameIn(o) }), el('b', { textContent: `${Math.round(FRY.price(o) * 1.2)}$` }), line(o.r ? L`飼養者：${o.by}` : L`捕獲者：${o.by}`), line(o.w ? kg(FRY.mass(o)) : '')))); card.children[f.indexOf(q)].scrollIntoView({ block: 'nearest' }); return; } const d = FISH[LIFE.sort(q.k)];
    h.bar = Math.round(fullLevel([q]) * 100); const young = !FRY.grown(q), days = young ? FRY.need(q) - (q.n || 0) : 0;
    card.replaceChildren(el('b', { textContent: FRY.name(q) }), line(fishText(q)), ...(owner ? [] : [fullBar([q])]), ...(young ? [line(FRY.quick(q) ? q.z ? L('吃飽以後，天黑或天亮就是成魚') : L('吃飽以後，天黑或天亮就會長大') : q.z ? L`再吃飽 ${days} 天就是成魚` : L`再吃飽 ${days} 天會長大`)] : S.found[q.k] || S.found[LIFE.sort(q.k)] ? [line(L`野外住在${homeOf(d)}${d.night ? L('，晚上才有') : ''}`)] : []));
  };
  const shut = () => { h.set = null; menu2(); }, decorated = () => { const d = tank.deco; if (d) { if (!d.d || !d.d.length) delete d.d; if (!Object.keys(d).length) delete tank.deco; } refreshLots(); save(); };
  const menu2 = () => { h.show(); if (owner) return tools.replaceChildren(); if (h.set) return tools.replaceChildren(...(h.set.sel >= 0 ? [button(L('收起來'), () => { const [q] = tank.deco.d.splice(h.set.sel, 1); S.reef[q[0]] = (S.reef[q[0]] || 0) + 1; h.set.sel = -1; decorated(); SFX.play('pickup'); menu2(); }, { className: 'owned' })] : [button(L('選裝飾'), () => openReefDecor(k, tank, moves), { className: 'owned' })]), button(L('沙和背景'), () => openBacks(k, tank, moves), { className: 'owned' }), button(L('完成'), shut)); tools.replaceChildren(...(h.hand ? [button(L('換別的作物'), () => openFeed(k, tank, moves), { className: 'owned' }), button(L('不餵了'), () => { h.hand = null; menu2(); })] : [button(L('餵食'), () => openFeed(k, tank, moves), { disabled: !f.length }), button(L('放魚和撈魚'), () => openKeep(k, tank, moves), { className: 'owned' }), button(L('佈置'), () => { h.set = { hand: null, sel: -1 }; menu2(); }, { className: 'owned' })])); };
  open(show ? show.name : owner ? L`${owner.name}的${GOODS[k].name}` : GOODS[k].name, cv, panel); hall = h; sheet.dataset.tank = enter ? 'enter' : 'on'; $('sheetClose').textContent = L('離開'); menu2(); if (enter) SFX.play('door');

  let W = 0, H = 0, A = null, last = 0; const R2 = (a, b) => a + Math.random() * (b - a);
  const fit = () => {
    W = cv.clientWidth; H = cv.clientHeight; const r = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * r); cv.height = Math.round(H * r); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.imageSmoothingEnabled = false;
    const p = panel.getBoundingClientRect(), wide = H < 500, top = document.querySelector('.sheet-head').getBoundingClientRect().bottom + 10, x1 = wide ? p.left - 12 : W - 12, y1 = wide ? H - 46 : p.top - 52, aw = x1 - 12, ah = y1 - top;
    let w2 = aw, z2 = ah; if (k === 'tankS') { z2 = Math.min(ah - 10, 380, Math.max(170, ah * .54)); w2 = Math.min(aw, z2 * 1.08, Math.max(190, aw * .72)); z2 = Math.min(z2, w2 * 1.08); const more = Math.min(1.2, aw / w2, (ah - 10) / z2); w2 *= more; z2 *= more; } if (k === 'tankM') { w2 = Math.min(aw * .97, 780); z2 = Math.min(ah - 10, w2 * .8); w2 = Math.min(w2, z2 * 1.9); } if (k === 'tankL' && !inside) { w2 = aw * .95; z2 = ah * .84; } // 小型和中型的魚缸比較小，放在窗邊；大型的在室內是整面玻璃，在室外留一點邊看得到風景
    const x0 = 12 + (aw - w2) / 2, yb = top + (ah - z2) * .5 + z2, y0 = yb - z2, lid = k === 'tankL' ? 34 : 24; A = { x: x0, y: y0, r: x0 + w2, b: yb, sea: y0 + lid, floor: yb - 12, bed: yb - Math.min(32, z2 * .12), w: w2, base: y1, go: Math.max(.55, Math.min(1, w2 / 340)), n: Math.max(1.5, Math.min(3, Math.sqrt(w2 * z2) / 190)) };
    const s = Math.max(.72, Math.min(1.5, Math.sqrt(A.w * z2 / (Math.max(4, f.length) * 11000))));
    f.forEach(q => { const im = FRY.fine(q), low = CRAWL.has(LIFE.sort(q.k)); let w = Math.max(16, LIFE.span(q) * FRY.scale(q) * s) * FRY.wide(q), z = w * im.height / im.width; const most = Math.min(low ? 90 : 130, (A.b - A.sea) * .5), wide2 = A.w * .5; if (z > most) { w *= most / z; z = most; } if (w > wide2) { z *= wide2 / w; w = wide2; }
      const old = h.pose.get(q), o = old || { x: R2(A.x + 30, A.r - 30), y: R2(A.sea + 40, A.floor - 60), vx: 0, vy: 0, face: Math.random() < .5 ? 1 : -1, until: 0, nerve: R2(.8, 1.25), ph: R2(0, 7), rest: 0, pep: 1, tilt: 0, bob: 0 }; o.turn = o.face; Object.assign(o, { w, h: z, low, far: 0, spot: show && show.rack && REEF.RACK[f.indexOf(q)] }); h.pose.set(q, o); keep(o); });
    h.bits.forEach(b => { b.x = Math.max(A.x + 8, Math.min(A.r - 8, b.x)); if (b.sit) b.y = A.floor - 2; });
  };
  const side = (o, up = o.air) => { if (!o.spot) return room4(o, up); const [l, r, y] = o.spot, n = o.w / 2 + 5, foot = (y < 1 ? A.sea + (A.bed - A.sea) * y + 3 : A.floor) - o.h / 2; return [A.x + A.w * l + n, A.x + A.w * r - n, up ? Math.max(A.sea + o.h / 2 + 10, foot - (A.floor - A.sea) * .3) : foot - (y < 1 ? 2 : 6), foot + (y < 1 ? 2 : 6)]; }; // 站在自己的平台上。up：正浮在水裡
  const room4 = (o, up) => [A.x + o.w / 2 + 3, A.r - o.w / 2 - 3, o.low && !up ? A.floor - o.h / 2 - 16 : A.sea + o.h / 2 + 10, A.floor - o.h / 2 + (o.low ? 7 : -2)], within = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)); // 游得到的範圍
  const keep = o => { const [a, b, c1, c2] = side(o); o.x = within(o.x, a, b); o.y = within(o.y, c1, c2); };
  const placeOf = q => { const im = REEF.pic(q[0]), pw = im.width * A.n, ph = im.height * A.n; return { px: within(A.x + A.w * q[1] / 100, A.x + pw / 2, A.r - pw / 2), py: A.bed + 6 + (A.b - 3 - A.bed - 6) * q[2] / 100, pw, ph }; }; // 裝飾畫在哪裡
  const rise = (o, t) => { // 蝦子和螃蟹有時會離開缸底，斜斜往上游 1 到 4 秒，再慢慢沉回去
    const long = R2(1, 4), v = R2(38, 72) * A.go * (calm ? .5 : 1), a = R2(.45, 1.05), [x1, x2, y1, y2] = side(o, true), way = o.x - x1 < 50 ? 1 : x2 - o.x < 50 ? -1 : Math.random() < .5 ? -1 : 1; o.air = true; o.rise = o.until = t + long; o.pep = v;
    o.tx = within(o.x + way * Math.cos(a) * v * long * 1.2, x1, x2); o.ty = within(o.y - Math.sin(a) * v * long * 1.6, y1, y2); };
  const sink = (o, t) => { const [x1, x2, y1, y2] = side(o, false); o.rise = 0; o.until = t + 12; o.pep = R2(34, 56) * A.go * (calm ? .5 : 1); o.tx = within(o.x + R2(-70, 70), x1, x2); o.ty = (y1 + y2) / 2; };
  const wander = (o, t) => { // 隨意找個地方游過去：有時慢慢晃，有時停一下，有時衝一段
    if (o.air) return sink(o, t); if (o.low && Math.random() < .12) return rise(o, t);
    const m = Math.random(), slow = calm ? .4 : 1; o.until = t + R2(1.2, 6); o.pep = slow * (m < .22 ? R2(2, 7) : m > .9 ? R2(95, 150) : R2(16, 58)) * (o.low ? .5 : 1) * A.go; if (m > .9) o.until = t + R2(.5, 1.1);
    const near = Math.random() < .3; let best = -1; // 挑三個地方，游去比較空的那一個
    for (let i = 0; i < 3; i++) { const x = near ? o.x + R2(-90, 90) : o.spot ? A.x + A.w * R2(o.spot[0], o.spot[1]) : R2(A.x + 20, A.r - 20), y = o.low ? R2(A.floor - 34, A.floor) : near ? o.y + R2(-60, 60) : R2(A.sea + 26, A.floor - 24); let gap = 1e9; h.pose.forEach(p => { if (p !== o) gap = Math.min(gap, Math.hypot(p.x - x, (p.y - y) * 1.4)); }); if (gap > best) { best = gap; const [a, b, c1, c2] = side(o); o.tx = within(x, a, b); o.ty = within(y, c1, c2); } }
  };
  const step = (dt, t) => {
    h.falls = h.falls.filter(d => { d.vy += 620 * dt; d.y += d.vy * dt; if (d.y < A.sea + 6) return true; // 碰到水面，碎開
      h.bits.push(...newBits(d.o, d.x, A.sea + 8)); for (let i = 0; i < 14; i++) h.fx.push({ x: d.x + R2(-10, 10), y: A.sea, vx: R2(-70, 70), vy: R2(-150, -40), life: .6, col: '#dff6ff', s: 3, up: true }); SFX.play('water'); h.pose.forEach(o => { o.wake = t + R2(.05, .8) / o.nerve; }); return false; });
    h.bits.forEach(b => { if (b.sit) return; b.vx *= 1 - 2.2 * dt; b.vy += (b.sink - b.vy) * 2 * dt; b.x = Math.max(A.x + 8, Math.min(A.r - 8, b.x + (b.vx + Math.sin(t * 2 + b.ph) * 9) * dt)); b.y += b.vy * dt; if (b.y >= A.floor - 2) { b.y = A.floor - 2 + b.at * 5; b.sit = true; } });
    const list = f.map(q => [q, h.pose.get(q)]).filter(q => q[1]);
    list.forEach(([q, o]) => {
      let food = null, best = 1e9; if (!owner && h.bits.length && t > (o.wake || 0) && roomIn(q)) for (const b of h.bits) { const d = Math.hypot(b.x - o.x, b.y - o.y) + Math.abs(Math.sin(b.ph * 9 + o.ph * 5)) * 60; if (d < best) { best = d; food = b; } } // 每隻看上的不一定一樣，也會搶同一塊
      let tx, ty, v, grip;
      if (food) { const [a2, b2, c1, c3] = side(o); tx = within(food.x - o.w * .36 * (Math.abs(food.x - o.x) < o.w * .3 ? o.face : food.x > o.x ? 1 : -1), a2, b2); ty = within(food.y, c1, c3); o.rise = 0; v = (o.low ? 85 : 185) * A.go * o.nerve * (calm ? .5 : 1); grip = 5; o.until = 0;
        if (Math.hypot((food.x - o.x) / (o.w * .5 + 8), (food.y - o.y) / (o.h * .5 + (o.low ? 30 : 16))) < 1 && t > o.rest) { // 吃到了
          const was = roomIn(q), a = bite(q, food.g, food.o.c); food.g -= a; food.o.g -= a; o.rest = t + R2(.3, .6) * (LIFE.bigFish(q.k) ? 2.2 : 1); o.gulp = t + .16; if (food.g < CRUMB) h.bits.splice(h.bits.indexOf(food), 1); if (food.o.g < CRUMB) { tank.food = (tank.food || []).filter(z => z !== food.o); if (!tank.food.length) delete tank.food; }
          for (let i = 0; i < 5; i++) h.fx.push({ x: food.x, y: food.y, vx: R2(-45, 45), vy: R2(-40, 25), life: .5, col: i % 2 ? '#ffe9a8' : '#e8a552', s: 3 }); SFX.play('munch'); o.bar = t + 4; if (was > 0 && !roomIn(q)) o.cheer = t + 2.2; if (h.hand ? !roomIn(q) : q === h.sel) h.show();
        }
      } else { if (t > o.until || (!(o.rise > t) && Math.hypot(o.tx - o.x, o.ty - o.y) < 10)) wander(o, t); tx = o.tx; ty = o.ty; if (o.air) tx += Math.sin(t * 2.6 + o.nerve * 9) * 16; v = o.pep; grip = 1.6; }
      const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy) || 1, go = Math.min(v, d * 3); o.vx += (dx / d * go - o.vx) * Math.min(1, grip * dt); o.vy += (dy / d * go * (food ? 1 : .7) - o.vy) * Math.min(1, grip * dt);
      o.x += o.vx * dt; o.y += o.vy * dt; if (Math.abs(o.vx) > 9 && t > (o.hold || 0) && o.vx > 0 !== o.face > 0) { o.face = -o.face; o.hold = t + .5; } if (o.air && !(o.rise > t) && o.y >= side(o, false)[2]) { o.air = false; o.until = 0; } keep(o); // 轉身以後至少半秒才會再轉
      o.turn += (o.face - o.turn) * Math.min(1, 11 * dt); o.tilt += (Math.max(-.32, Math.min(.32, o.vy / (Math.abs(o.vx) + 70) * .6)) - o.tilt) * Math.min(1, 3.5 * dt); o.pace = (o.pace || 0) + (Math.hypot(o.vx, o.vy) - (o.pace || 0)) * Math.min(1, 2 * dt); o.ph += dt * (o.low ? 1.6 : 2.4 + o.pace / 26); // 擺動的節奏慢慢變，不會跳
    });
    h.fx = h.fx.filter(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.up) p.vy += 420 * dt; return p.life > 0; });
  };
  const text = (s2, x, y, size, col, most) => { g.font = `700 ${size}px "PingFang TC","Microsoft JhengHei",sans-serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(12,32,62,.85)'; g.strokeText(s2, x, y, most); g.fillStyle = col; g.fillText(s2, x, y, most); };
  const paint = t => {
    const { x, y, r, b, w, sea, floor, bed } = A, deco = tank.deco, [dark, lit] = REEF.backOf(deco).glow, sand = REEF.sandOf(deco), items = deco && deco.d || [], z = b - y, sway = calm ? 0 : t; g.fillStyle = '#0a1322'; g.fillRect(0, 0, W, H);
    const base = A.base, raised = base - b > 4, glow = g.createLinearGradient(0, base, 0, H); glow.addColorStop(0, '#1f4a6e'); glow.addColorStop(.45, '#132c47'); glow.addColorStop(1, '#0a1628');
    if (raised && show) REEF.gallery(g, W, H, A, sway, show.name); else if (raised) (inside ? REEF.seaside : REEF.yard)(g, W, H, A, sway, CLOCK.night()); else { // 室內：小型和中型放在窗邊，大型是整面玻璃。室外：都在草地上
    g.fillStyle = glow; g.fillRect(0, base, W, H - base); // 展廳的地板映著水光
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(130,205,240,${.05 + .05 * Math.abs(Math.sin(sway * .7 + i))})`; const q = 60 + ART.hash(i, 6, 95) * 120; g.fillRect(ART.hash(i, 7, 95) * W - q / 2 + Math.sin(sway * .5 + i) * 10, base + 14 + i * 13, q, 4); }
    }
    g.fillStyle = '#1c2c44'; g.fillRect(x - 8, y - 8, w + 16, z + 16); g.fillStyle = '#34506f'; g.fillRect(x - 8, y - 8, w + 16, 3); g.fillStyle = '#0f1a2b'; g.fillRect(x - 3, y - 3, w + 6, z + 6);
    g.save(); g.beginPath(); g.rect(x, y, w, z); g.clip();
    g.fillStyle = '#17324f'; g.fillRect(x, y, w, sea - y); for (const p of [.2, .5, .8]) { g.fillStyle = '#fff4cf'; g.fillRect(x + w * p - 20, y, 40, 4); g.fillStyle = 'rgba(255,244,207,.12)'; g.beginPath(); g.moveTo(x + w * p - 20, y + 4); g.lineTo(x + w * p + 20, y + 4); g.lineTo(x + w * p + 44, sea); g.lineTo(x + w * p - 44, sea); g.fill(); }
    const water = g.createLinearGradient(0, sea, 0, b); REEF.backOf(deco).water.forEach((q, i) => water.addColorStop([0, .3, 1][i], q)); g.fillStyle = water; g.fillRect(x, sea, w, b - sea); REEF.scene(g, deco && deco.b, x, sea, w, b - sea, sway);
    g.fillStyle = 'rgba(255,255,255,.07)'; for (const p of [.16, .44, .76]) { const a = x + w * p + Math.sin(sway * .25 + p * 9) * 14; g.beginPath(); g.moveTo(a - 16, sea); g.lineTo(a + 16, sea); g.lineTo(a - 20, b); g.lineTo(a - 84, b); g.fill(); }
    for (let i = 0; i < w; i += 8) { g.fillStyle = i % 16 ? '#e2f7ff' : '#b5e6fa'; g.fillRect(x + i, Math.round(sea + Math.sin(sway * 1.6 + i * .05) * 2), 8, 3); }
    for (let i = 0; i < (k === 'tankS' ? 2 : 5); i++) { const a = x + ART.hash(i, 8, 95) * w, n = 26 + ART.hash(i, 9, 95) * 34; g.fillStyle = dark; g.beginPath(); g.ellipse(a, bed + 8, n, n * .62, 0, 0, 7); g.fill(); g.fillStyle = lit; g.beginPath(); g.ellipse(a - n * .2, bed + 4, n * .5, n * .36, 0, 0, 7); g.fill(); }
    if (!items.length) for (let i = 0; i < Math.max(5, Math.min(12, w / 28)); i++) { const a = x + 8 + ART.hash(i, 1, 95) * (w - 16), n = 6 + Math.floor(ART.hash(i, 2, 95) * z / 42); for (let j = 0; j < n; j++) { g.fillStyle = j % 3 ? '#3f9a5a' : '#2c7a48'; g.fillRect(Math.round(a + Math.sin(j * .7 + sway * .9 + i) * (2 + j * .3)), bed - j * 7, 5, 7); } } // 還沒放裝飾的時候才有的水草
    { const [c1, c2, c3, c4] = sand.pal, many = Math.ceil(w * (b - bed) / (sand.mix ? 90 : 420)); g.fillStyle = c1; g.fillRect(x, bed, w, b - bed); g.fillStyle = c2; g.fillRect(x, bed, w, 3); for (let i = 0; i < many; i++) { g.fillStyle = sand.mix ? sand.mix[i % sand.mix.length] : i % 2 ? c3 : c4; g.fillRect(Math.round(x + ART.hash(i, 3, 95) * w), Math.round(bed + 5 + ART.hash(i, 10, 95) * (b - bed - 8)), sand.mix ? 5 : 4, sand.mix ? 4 : 2); } }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; items.map((q, i) => [q, i]).sort((a, c2) => a[0][2] - c2[0][2]).forEach(([q, i]) => { const { px, py, pw, ph } = placeOf(q); if (h.set && h.set.sel === i) { g.fillStyle = 'rgba(255,226,122,.35)'; g.fillRect(px - pw / 2 - 4, py - ph - 4, pw + 8, ph + 8); g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.strokeRect(px - pw / 2 - 4, py - ph - 4, pw + 8, ph + 8); } REEF.put(g, q[0], px, py, A.n, sway); if (REEF.ITEMS[q[0]].bubble && !calm) for (let n = 0; n < 4; n++) { const a = (t / 3 + n / 4) % 1; g.fillStyle = 'rgba(230,248,255,.75)'; g.fillRect(Math.round(px + Math.sin(a * 8 + n) * 5), Math.round(py - ph * .6 - a * Math.min(130, py - ph - sea)), 4, 4); } }); g.imageSmoothingEnabled = false;
    for (let i = 0; i < 10; i++) { const a = calm ? i / 10 : (t / 7 + i / 10) % 1; g.fillStyle = 'rgba(230,248,255,.7)'; g.fillRect(Math.round(x + w * (.06 + ART.hash(i, 4, 95) * .88) + Math.sin(a * 9 + i) * 4), Math.round(floor - (floor - sea) * a), i % 3 ? 3 : 5, i % 3 ? 3 : 5); }
    const chunk = o => { const p = cropPic(cropOf(o.o.c)), n = Math.max(9, Math.min(17, 9 + Math.sqrt(o.g) * 9)), u = p.width / 2, v = p.height / 2; g.drawImage(p, u * (o.at < .5 ? .3 : .7), v * (o.at * 2 % 1 < .5 ? .4 : .9), u, v, Math.round(o.x - n / 2), Math.round(o.y - n / 2), n, n); };
    if (show && show.rack) REEF.ledges(g, x, w, sea, bed);
    h.bits.forEach(chunk);
    g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineJoin = 'round';
    const order = f.map(q => [q, h.pose.get(q)]).filter(q => q[1]).sort((a, c2) => a[1].y - c2[1].y);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; order.forEach(([q, o]) => { // 尾巴分段擺動
      const p = FRY.fine(q), big = t < (o.gulp || 0) ? 1.08 : 1, flat = Math.max(.35, Math.abs(o.turn)) * (o.turn > 0 !== q.k.startsWith('seahorse') ? -1 : 1), stiff = o.low || LIFE.sort(q.k) === 'seahorse' || LIFE.sort(q.k) === 'nautilus', snake = /^(eel|eleceel|oarfish)$/.test(LIFE.sort(q.k)); g.save(); g.translate(o.x, o.y + (calm || (o.low && !o.air) ? 0 : Math.sin(o.ph * .5) * 1.5)); g.scale(flat * big, big); if (!stiff || o.air) g.rotate(-o.tilt);
      if (stiff || calm) g.drawImage(p, -o.w / 2, -o.h / 2, o.w, o.h); else { const n = 22, cut = p.width / n; let a = -o.w / 2; for (let i = 0; i < n; i++) { const u = (i + .5) / n, m = u < .5 ? 0 : (u - .5) * 2, wide = o.w / n * (1 - m * (snake ? .04 : .3) * (.5 + .5 * Math.sin(o.ph * 1.6 - u * 2))), lift = snake ? Math.sin(o.ph * 1.3 - u * 5) * o.h * .06 * (.3 + u) : m * m * Math.sin(o.ph * 1.6 - u * 2) * o.h * .025; g.drawImage(p, i * cut, 0, Math.min(cut + .8, p.width - i * cut), p.height, a, -o.h / 2 + lift, wide + .7, o.h); a += wide; } }
      g.restore(); }); g.imageSmoothingEnabled = false; if (!calm) order.forEach(([q, o]) => { // 魔法的詞條會動：火星往上飄、雪花往下掉、電光閃、聖光亮一下
      FRY.traits(q).filter(m => FRY.kindOf(m) === 'magic' && q.x).forEach((m, j) => { for (let i = 0; i < 4; i++) { const a = (t * (m === 'bolt' ? 1.7 : .55) + i / 4 + j * .13 + o.nerve * 9) % 1, u = ART.hash(i + j * 5, Math.floor(t * (m === 'bolt' ? 1.7 : .55) + i / 4 + j * .13 + o.nerve * 9), 77) - .5, px = o.x + u * o.w * .8; g.globalAlpha = Math.min(1, (1 - a) * 1.6);
        if (m === 'fire') { g.fillStyle = i % 2 ? '#ffc94a' : '#ff7a2a'; g.fillRect(Math.round(px), Math.round(o.y - o.h * .3 - a * 26), 3, 3); } else if (m === 'ice') { g.fillStyle = '#e6f8ff'; g.fillRect(Math.round(px), Math.round(o.y + o.h * .3 + a * 22), 3, 3); } else if (m === 'bolt') { if (a < .22) { g.fillStyle = '#fff27a'; const y2 = o.y + (u > 0 ? -1 : 1) * o.h * .42; g.fillRect(Math.round(px), Math.round(y2 - 6), 3, 5); g.fillRect(Math.round(px) - 3, Math.round(y2 - 2), 5, 3); g.fillRect(Math.round(px) - 3, Math.round(y2 + 1), 3, 5); } } else { const n = Math.sin(a * Math.PI) * 5, y2 = o.y + (ART.hash(i, j + 3, 78) - .5) * o.h; g.fillStyle = '#fff8d0'; g.fillRect(Math.round(px - n), Math.round(y2), Math.round(n * 2) + 1, 1); g.fillRect(Math.round(px), Math.round(y2 - n), 1, Math.round(n * 2) + 1); } } g.globalAlpha = 1; }); });
    order.forEach(([q, o]) => { const s2 = nameIn(q); g.font = '700 12px "PingFang TC","Microsoft JhengHei",sans-serif'; const half = Math.min(130, g.measureText(s2).width) / 2 + 4; text(s2, Math.max(x + half, Math.min(r - half, o.x)), o.y - o.h / 2 - 3, 12, q === h.sel ? '#ffe27a' : '#ffffff', 130); if (t < (o.bar || 0)) { const n = fullLevel([q]), bx = Math.round(Math.max(x + 22, Math.min(r - 22, o.x)) - 20), by = Math.round(Math.min(b - 12, o.y + o.h / 2 + 5)); g.globalAlpha = Math.min(1, (o.bar - t) * 2); g.fillStyle = '#3a2030'; g.fillRect(bx - 2, by - 2, 44, 10); g.fillStyle = '#fff2d2'; g.fillRect(bx, by, 40, 6); g.fillStyle = fullCol(n); g.fillRect(bx, by, Math.max(3, Math.round(40 * n)), 6); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(bx, by, Math.max(3, Math.round(40 * n)), 2); g.globalAlpha = 1; } // 吃了東西，腳下出現飽食條
      if (t < (o.cheer || 0)) text(L('吃飽了！'), Math.max(x + 34, Math.min(r - 34, o.x)), o.y - o.h / 2 - 18 - (2.2 - o.cheer + t) * 8, 14, '#ffd76a'); });
    if (!show) { if (t > (h.loveAt || 0)) { h.loveAt = t + 1; h.love = FRY.mates(k, f, dayOf(Date.now())); } // 正在配對的兩隻，頭上偶爾一起冒出半透明的小愛心，慢慢出現再慢慢消失
      h.love.forEach((two, i) => { const u = ((t + i * 3.1) % 8) / 3; if (u >= 1) return; two.forEach(q => { const o = h.pose.get(q); if (!o || t < (o.cheer || 0)) return; const n = P.heart.width * 1.4, v = P.heart.height * 1.4; g.globalAlpha = Math.sin(u * Math.PI) * .6; g.drawImage(P.heart, Math.round(Math.max(x + n / 2, Math.min(r - n / 2, o.x)) - n / 2), Math.round(Math.max(y + 2, o.y - o.h / 2 - 19 - v - (calm ? 0 : u * 8))), n, v); }); }); g.globalAlpha = 1; }
    h.fx.forEach(p => { g.globalAlpha = Math.min(1, p.life * 3); g.fillStyle = p.col; g.fillRect(p.x, p.y, p.s, p.s); }); g.globalAlpha = 1; g.restore();
    const whole = (c2, a, d) => { const p = cropPic(cropOf(c2)), n = Math.min(2.2, 40 / Math.max(p.width, p.height)); g.drawImage(p, Math.round(a - p.width * n / 2), Math.round(d - p.height * n / 2), p.width * n, p.height * n); };
    h.falls.forEach(d => whole(d.o.c, d.x, d.y)); if (h.hand && !h.falls.length) { const a = h.aim === undefined ? x + w / 2 : h.aim; whole(h.hand.c, a, sea - 18 + (calm ? 0 : Math.sin(t * 3) * 3)); g.fillStyle = 'rgba(255,244,207,.55)'; for (let i = 0; i < 5; i++) g.fillRect(Math.round(a) - 1, sea + 12 + i * 12, 3, 6); }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(x + w * .06, y); g.lineTo(x + w * .15, y); g.lineTo(x + w * .02, y + z * .4); g.lineTo(x, y + z * .4); g.lineTo(x, y + z * .18); g.fill();
  };
  const tick = ms => { if (!cv.isConnected || !sheet.open || hall !== h) return; const t = ms / 1000, dt = Math.min(.05, last ? t - last : 0); last = t; if (cv.clientWidth && (cv.clientWidth !== W || cv.clientHeight !== H)) { fit(); if (!owner && !h.bits.length && tank.food) tank.food.forEach(o => h.bits.push(...newBits(o, 0, 0).map(b => Object.assign(b, { x: R2(A.x + 20, A.r - 20), y: A.floor - 2 + b.at * 5, sit: true })))); } if (W) { step(dt, t); paint(t); } if (!owner && !h.set && !h.hand && h.sel && t > (h.barAt || 0)) { h.barAt = t + 5; if (Math.round(fullLevel([h.sel]) * 100) !== h.bar) h.show(); } requestAnimationFrame(tick); };
  const spot = e => { const b = cv.getBoundingClientRect(), n = b.width / cv.clientWidth; return [(e.clientX - b.left) / n, (e.clientY - b.top) / n]; }, aim2 = e => { h.aim = Math.max(A.x + 18, Math.min(A.r - 18, spot(e)[0])); };
  const setAt = (x, y) => [Math.round(within((x - A.x) / A.w * 100, 0, 100)), Math.round(within((y - A.bed - 6) / (A.b - 9 - A.bed) * 100, 0, 100))], hitSet = (x, y) => (tank.deco && tank.deco.d || []).map((q, i) => [q, i, placeOf(q)]).filter(([, , o]) => Math.abs(x - o.px) < Math.max(22, o.pw / 2 + 4) && y > o.py - Math.max(40, o.ph + 6) && y < o.py + 8).sort((a, b) => b[0][2] - a[0][2])[0]; // 點到哪一個裝飾
  let drag = null; cv.style.touchAction = 'none';
  cv.onpointerdown = e => { drag = null; if (!h.set || h.set.hand || !A) return; const [x, y] = spot(e), hit = hitSet(x, y); if (!hit) return; drag = { q: hit[0], dx: hit[2].px - x, dy: hit[2].py - y, x, y, on: false }; h.set.sel = hit[1]; menu2(); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (h.hand && A) aim2(e); if (!drag || !A) return; const [x, y] = spot(e); if (!drag.on && Math.hypot(x - drag.x, y - drag.y) < 5) return; drag.on = true; [drag.q[1], drag.q[2]] = setAt(x + drag.dx, y + drag.dy); };
  cv.onpointerup = cv.onpointercancel = () => { if (drag && drag.on) decorated(); };
  cv.onclick = e => {
    if (!A) return; const [x, y] = spot(e);
    if (h.set) { // 正在佈置
      if (drag) { drag = null; return; } if (x < A.x - 10 || x > A.r + 10 || y < A.y || y > A.b + 10) return; const all = tank.deco && tank.deco.d || [], { hand, sel } = h.set;
      if (hand) { h.set.hand = null; if (all.length >= REEF.MAX[k] || !(S.reef[hand] > 0)) return menu2(); if (!--S.reef[hand]) delete S.reef[hand]; tank.deco = { ...tank.deco, d: [...all, [hand, ...setAt(x, y)]] }; h.set.sel = all.length; decorated(); SFX.play('place'); }
      else if (sel >= 0 && all[sel]) { [all[sel][1], all[sel][2]] = setAt(x, y); decorated(); SFX.play('place'); } return menu2();
    }
    if (h.hand) { if (h.falls.length || y > A.b + 10 || x > A.r + 10 || x < A.x - 10 || y < A.y - 10) return; aim2(e); const now = Date.now(), c2 = h.hand.c, same = (tank.food || []).find(o => o.c === c2 && dayOf(o.t) === dayOf(now)); if (!same && (tank.food || []).length >= FOODS) return card.replaceChildren(el('b', { textContent: L('缸底的食物太多了，等魚吃掉一些吧。') }));
      const w = takeCrop(h.hand); if (!w) { h.hand = null; return menu2(); } const o = { c: c2, g: w, t: now }; tank.food = [...(tank.food || []), o]; h.falls.push({ o, x: h.aim, y: A.sea - 18, vy: 0 }); SFX.play('cast'); save(); if (!handLeft(h.hand)) h.hand = null; return menu2(); }
    const near = [...h.pose].filter(q => f.includes(q[0])).map(([q, o]) => [Math.hypot((o.x - x) / (o.w * .6 + 14), (o.y - 6 - y) / (o.h * .6 + 16)), q]).sort((a, b) => a[0] - b[0])[0]; if (near && near[0] < 1) { h.sel = near[1]; SFX.play('click'); h.show(); }
  };
  requestAnimationFrame(tick);
}
function openFeed(k, tank, moves) { // 選一種作物拿在手上
  const h = hall, back = () => openTank(k, tank, moves), hold = q => { h.hand = q; h.aim = undefined; back(); }, pick = (r, q) => { r.querySelector('button').setAttribute('aria-label', L`拿${foodName(q.c)}來餵`); return r; };
  const plain2 = owned().filter(o => !locked(o)).map(o => pick(row(o, `${ITEMS[o].name} × ${S.bag[o]}`, L`一顆重 ${kg(MUT.STD[o])}`, button(L('拿來餵'), () => hold({ c: o }))), { c: o })), odd2 = S.special.filter(q => !q.l).map(q => pick(row('m:' + q.m, MUT.name(q.m), L`重 ${MUT.kilos(q.m, q.g)}`, button(L('拿來餵'), () => hold({ c: 'm:' + q.m, q }))), { c: 'm:' + q.m }));
  open(L('要餵什麼？'), el('p', { textContent: L('魚吃自己體重的三成會飽，最多 8 公斤。吃飽可以維持 2 小時，再過 6 小時肚子就空了。沒吃完的最多留 12 小時。') }), el('p', { className: 'fullrow' }, L('這缸魚現在'), fullBar(tank.f)), ...(plain2.length ? [el('h2', { textContent: L('一般作物') }), ...plain2] : []), ...(odd2.length ? [el('h2', { textContent: L('特殊作物') }), ...odd2] : []), ...(plain2.length || odd2.length ? [] : [el('p', { textContent: L('背包裡沒有可以餵的作物，先去收成吧。') })])); backTo = back;
}
const fitOut = () => { if (!hall.set) hall.set = { hand: null, sel: -1 }; };
function openReefDecor(k, tank, moves) { // 選一個裝飾來放，沒有的可以做
  const n = (tank.deco && tank.deco.d || []).length, full = n >= REEF.MAX[k], again = sheet.open && $('sheetTitle').textContent === L('選裝飾'), top = again ? sheet.scrollTop : 0, back = () => { fitOut(); openTank(k, tank, moves); };
  const rows = Object.entries(REEF.ITEMS).map(([o, d]) => {
    const have = S.reef[o] || 0, make = () => { if (lacking(L`做${d.name}`, d.cost, d.coins)) return; pay(d.cost); if (d.coins) setCoins(S.coins - d.coins); S.reef[o] = (S.reef[o] || 0) + 1; save(); SFX.play('craft'); openReefDecor(k, tank, moves); };
    const b = have ? button(L('放進去'), () => { fitOut(); hall.set.hand = o; hall.set.sel = -1; openTank(k, tank, moves); }, { disabled: full }) : tone(button(d.coins ? L`做一個 ${d.coins}$` : L('做一個'), make), enough(d.cost, d.coins)); b.setAttribute('aria-label', have ? L`放${d.name}` : L`做${d.name}`);
    return plain(d.name, have ? L`有 ${have} 個還沒放` : L`需要${needText(d.cost)}`, b, el('img', { src: REEF.pic(o).toDataURL(), alt: '' }));
  });
  open(L('選裝飾'), el('p', { textContent: full ? L`這個魚缸放滿 ${REEF.MAX[k]} 個了，收一些起來才能再放。` : L`已經放了 ${n} 個，最多 ${REEF.MAX[k]} 個。` }), ...rows, button(L('返回'), back, { className: 'wide owned' })); showStock(); sheet.scrollTop = top; backTo = back;
}
function openBacks(k, tank, moves) { // 換底沙和背景，買一次每個魚缸都能用
  const title = L('沙和背景'), again = sheet.open && $('sheetTitle').textContent === title, top = again ? sheet.scrollTop : 0, back = () => { fitOut(); openTank(k, tank, moves); };
  const list = (all, key, first) => Object.entries(all).map(([o, d]) => {
    const on = (tank.deco && tank.deco[key] || first) === o, mine = !d.coins || S.looks.includes(o), use = () => { const q = { ...tank.deco, [key]: o }; if (o === first) delete q[key]; if (Object.keys(q).length) tank.deco = q; else delete tank.deco; refreshLots(); save(); openBacks(k, tank, moves); };
    const b = on ? button(L('使用中'), () => {}, { disabled: true }) : mine ? button(L('換上'), () => { SFX.play('place'); use(); }) : tone(button(L`買 ${d.coins}$`, () => { if (lacking(L`買${d.name}`, {}, d.coins)) return; setCoins(S.coins - d.coins); S.looks.push(o); SFX.play('buy'); use(); }), enough({}, d.coins)); b.setAttribute('aria-label', `${b.textContent} ${d.name}`);
    const cv = el('canvas', { width: 48, height: 48 }), g = cv.getContext('2d'); if (key === 's') { g.fillStyle = d.pal[0]; g.fillRect(0, 0, 48, 48); g.fillStyle = d.pal[1]; g.fillRect(0, 0, 48, 4); for (let i = 0; i < 26; i++) { g.fillStyle = d.mix ? d.mix[i % d.mix.length] : d.pal[2 + i % 2]; g.fillRect(ART.hash(i, 1, 82) * 44, 6 + ART.hash(i, 2, 82) * 38, d.mix ? 6 : 4, d.mix ? 5 : 3); } } else { const w = g.createLinearGradient(0, 0, 0, 48); d.water.forEach((q, i) => w.addColorStop([0, .3, 1][i], q)); g.fillStyle = w; g.fillRect(0, 0, 48, 48); REEF.scene(g, o, 0, 0, 48, 60, 1); }
    return plain(d.name, '', b, cv);
  });
  open(title, el('p', { textContent: L('買一次，自己的每個魚缸都能用。') }), el('h2', { textContent: L('底沙') }), ...list(REEF.SANDS, 's', 'yellow'), el('h2', { textContent: L('背景') }), ...list(REEF.BACKS, 'b', 'blue'), button(L('返回'), back, { className: 'wide owned' })); showStock([]); sheet.scrollTop = top; backTo = back;
}
function openKeep(k, tank, moves) { // 放魚進去、撈回來，還有搬動和收起來
  const f = tank.f, title = L('放魚和撈魚'), again = sheet.open && $('sheetTitle').textContent === title, top = again ? sheet.scrollTop : 0, T = LIFE.TANKS[k], big = f.filter(q => LIFE.bigFish(q.k)).length, redo = () => { save(); refreshLots(); openKeep(k, tank, moves); }, named = (b, name) => { b.setAttribute('aria-label', name); return b; };
  const have = catches().filter(o => LIFE.canKeep(k, o)), pets = S.pets.filter(q => LIFE.canKeep(k, q.k)), why = { full: L('魚缸滿了'), big: L`大型魚最多 ${T.big} 隻` };
  open(title, ...(moves ? [moves()] : []), el('p', { textContent: GOODS[k].note + L('。') }), el('h2', { textContent: L`缸裡的魚 ${f.length} / ${T.max}` + (T.big ? L`（大型魚 ${big} / ${T.big}）` : '') }),
    ...(f.length ? f.map(q => row(FRY.icon(q), FRY.name(q), fishText(q), named(button(L('撈回背包'), () => { if (q.r && S.pets.length >= FRY.PETS) return toast(L`背包最多放 ${FRY.PETS} 隻養大的魚，先賣掉一些吧。`); f.splice(f.indexOf(q), 1); if (q.r) { const { e, ...o } = q; S.pets.push(o); SFX.play('water'); return redo(); } S.bag[q.k] = (S.bag[q.k] || 0) + 1; if (q.w && fancy(q.k)) addHeft(S, q.k, [q.w]); SFX.play('water'); redo(); }, { className: 'owned' }), L`撈回${FRY.name(q)}`))) : []),
    ...(pets.length ? [el('h2', { textContent: L('養大的魚') }), ...pets.map(q => { const no = LIFE.noRoom(k, f, q.k); return row(FRY.icon(q), FRY.name(q), no ? why[no] : fishText(q), named(button(L('放進去'), () => { const i = S.pets.indexOf(q); if (i < 0 || LIFE.noRoom(k, f, q.k)) return; S.pets.splice(i, 1); const { l, ...o } = q; f.push(o); SFX.play('water'); redo(); }, { disabled: !!no }), L`把${FRY.name(q)}放進去`)); })] : []),
    el('h2', { textContent: L('背包裡的魚') }), ...(have.length ? have.map(o => { const no = LIFE.noRoom(k, f, o); return row(o, `${nameOf(o)} × ${S.bag[o]}`, no ? why[no] : heftText(heftOf(o)), named(button(L('放進去'), () => { if (!(S.bag[o] > 0) || LIFE.noRoom(k, f, o)) return; weighAll(); const w = fancy(o) && S.heft[o] && S.heft[o].pop() || LIFE.weighAny(o); f.push({ k: o, w }); if (!--S.bag[o]) delete S.bag[o]; SFX.play('water'); redo(); }, { disabled: !!no }), L`把${nameOf(o)}放進去`)); }) : [el('p', { textContent: catches().length ? L('背包裡的魚都不能養在這個魚缸。') : L('沒有魚，先去水邊釣魚吧。') })]));
  sheet.scrollTop = top; backTo = () => openTank(k, tank, moves);
}
function openExhibit(q) { // 展示台上的突變作物
  const got = labBook().filter(o => o.m === q.m), n = got.reduce((a, o) => a + o.n, 0);
  open(MUT.name(q.m), el('img', { src: MUT.icon(q.m), alt: '', className: 'big' }), el('p', {}, el('b', { textContent: L`種植者：${q.b || L('島民')}` })), el('p', { textContent: L`重 ${MUT.kilos(q.m, q.g)}，最高收購價 ${q.p}$` }), el('p', { textContent: L`種出過 ${n} 個` }),
    ...(got.length > 1 ? [el('h2', { textContent: L('其他人種的') }), ...got.filter(o => o.b !== q.b).map(o => plain(o.b || L('島民'), L`重 ${MUT.kilos(o.m, o.g)}，最高收購價 ${o.p}$`))] : []));
}
function openHonor() { // 榮譽牆：全家的成就
  const all = [{ name: L`${S.name}（你）`, n: deedCount(), dex: Object.keys(S.dex).length }, ...[...friends.values()].map(f => ({ name: f.name, n: f.deed, old: !f.inner }))].sort((a, b) => b.n - a.n);
  open(L('榮譽牆'), el('p', { textContent: L('領過的成就獎勵越多，名字就排在越前面。') }), ...all.map((q, i) => plain(`${i + 1}. ${q.name}`, q.old ? L('還沒有更新遊戲，看不到成就') : L`領過 ${q.n} 個成就獎勵`)), button(L('看我的成就'), () => openDeeds(), { className: 'wide owned' }));
}
function openButler() {
  open(L('管家阿福'), el('p', { className: 'tale', textContent: L`「${fill(one([L('歡迎來到望月島城堡，{n}。椅子都可以坐，王座也可以，只是請先擦擦鞋子。'), L('{n}，今天的地板我擦了三遍。請放心走，我會再擦第四遍。'), L('這面榮譽牆寫著每位島民的努力。{n}，您的名字也在上面。'), L('廚師胡椒每天都會換菜單。如果您剛好有他想要的食材，謝禮很不錯喔。'), L('晚上點起蠟燭的時候，是大廳最漂亮的時候。')]))}」` }), button(L`改名字（${RENAME}$）`, openRename, { className: 'wide' }), button(L`基礎換裝（${BASE}～${BASE_MAX}$）`, openBasic, { className: 'wide' }), button(L('看榮譽牆'), openHonor, { className: 'wide owned' }), button(L('再聊一句'), openButler, { className: 'wide owned' }));
}

function tap(cx, cy) {
  const x = (cx - vw / 2) / scale + cam.x, y = (cy - vh / 2) / scale + cam.y;
  if (yard) return; if (mooning) return moonTap(x, y);
  if (inside) return roomTap(x, y);
  if (me.fish) return reel();
  const animal = SEA.find(x, y), nocturnal = !animal && NIGHT.find(x, y, felled);
  if (animal) return toast(animal.k.say); if (nocturnal) { SFX.play(nocturnal.sound, .8, 'nature'); return toast(nocturnal.say); }
  const t = targets().find(({ hit: h }) => x >= h[0] && y >= h[1] && x <= h[2] && y <= h[3]);
  if (me.work) { const o = me.work.o; if (t && (me.work.field ? t.plot && t.plot[0] === me.work.field : t.x === o.x && Math.abs(t.y - o.y) < 1.1)) return; me.work = null; } // 再點同一個不會重來
  if (!t && S.tower.c >= 0 && Math.hypot(x - orbAt.x, y - orbAt.y) < .6) return openPet();
  if (t && t.plot && t.plot[2] && !t.plot[0].plots[t.plot[1]] && sowing() && Math.hypot(t.x - me.x, t.y - me.y) < 3) { leaveRoom(); me.path = []; me.then = null; face(t.x - me.x, t.y - me.y); return t.act(); } // 拿著種子，旁邊幾格不用走過去就能種
  if (t) go(t); else if (isWater(x, y)) { if (bestRod() && castPoint(x, y) && Math.hypot(x - me.x, y - me.y) < 5) cast(x, y); else { me.path = pathTo(me, x, y); me.then = { x, y, act: () => cast(x, y) }; } } else { me.then = null; me.path = pathTo(me, x, y); }
}
// 滑鼠按下就走；手指要放開才算，這樣兩指縮放時不會亂走
const fingers = new Map(); let pinch = 0;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // 避免放開手指時又點到剛打開的視窗
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') { if (e.button === 0) tap(e.clientX, e.clientY); return; }
  useTouch(); if (me.fish) return reel(); // 釣魚要快，按下就拉
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, tap: fingers.size === 0 }); if (fingers.size === 2) { pinch = spread(); fingers.forEach(f => { f.tap = false; }); }
});
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY; if (Math.hypot(f.x - f.sx, f.y - f.sy) > 18) f.tap = false;
  if (fingers.size === 2 && pinch) { const k = spread() / pinch; if (k > 1.22 || k < .82) { setZoom(zoom + (k > 1 ? 1 : -1)); pinch = spread(); } }
});
canvas.addEventListener('pointerup', e => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); pinch = 0; if (f && f.tap) tap(e.clientX, e.clientY); });
canvas.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); pinch = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.timeStamp - wheelAt > 180) { wheelAt = e.timeStamp; setZoom(zoom + (e.deltaY < 0 ? 1 : -1)); } }, { passive: false }); let wheelAt = 0;

/* ---------- 手機和平板：搖桿、動作按鈕、選單 ---------- */
function useTouch() { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); } }
if (matchMedia('(pointer: coarse)').matches) useTouch();
const pad = $('stick'), knob = pad.firstElementChild;
const push = e => {
  const r = pad.getBoundingClientRect(), max = r.width / 2 - 14, dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / max);
  stick.x = k < .2 ? 0 : dx / d * k; stick.y = k < .2 ? 0 : dy / d * k; knob.style.transform = `translate(${dx / d * k * max}px, ${dy / d * k * max}px)`;
};
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
pad.addEventListener('pointerdown', e => { if (stick.id !== null) return; stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); push(e); });
pad.addEventListener('pointermove', e => { if (e.pointerId === stick.id) push(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, e => { if (e.pointerId === stick.id) freeStick(); });
function nearest() { // 身邊最近、最好是面對著的東西
  const [a, b] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[me.dir], d = t => { const x = t.x - me.x, y = t.y - me.y, l = Math.hypot(x, y); if (l < .55 && !t.villager) return l - 1; return Math.min(l, Math.hypot(t.fx - me.x, t.fy - me.y) + .3) - (l > .3 ? (x * a + y * b) / l * .3 : 0) + (t.rest ? .6 : 0); };
  let best = null, far = 1.4; for (const t of targets()) { const n = d(t); if (n < far) { far = n; best = t; } } return best;
}
const ahead = () => { const [a, b] = { left: [-3, 0], right: [3, 0], up: [0, -3], down: [0, 3] }[me.dir]; return castPoint(me.x + a, me.y + b) ? [me.x + a, me.y + b] : null; };
function doAction() {
  if (sheet.open || yard || fix || mooning) return; if (inside) return roomAct(); if (me.fish) return reel(); if (me.work) return;
  const t = nearest(); if (t) { me.path = []; me.then = null; face(t.x - me.x, t.y - me.y); t.act(); } else { const p = ahead(); if (p) cast(...p); }
}
const actBtn = $('act');
let aim = null, hold = false; // aim：現在對到的東西；hold：按住動作可以一路採收
function showAction() { // 按鈕上的字跟著身邊的東西變
  if (inside) { aim = null; if (!document.body.classList.contains('touch') || sheet.open || fix) return; const t = ro.sit ? null : roomNear(), text = ro.sit ? L('站起來') : t ? t.verb : exitNear() ? L('出門') : ''; actBtn.textContent = text || L('動作'); actBtn.disabled = !text; return actBtn.classList.remove('bite'); }
  aim = sheet.open || yard || mooning || me.fish || me.work || me.sit ? null : nearest();
  if (hold && aim && aim.plot && aim.plot[2] && !me.then) { const [f, i] = aim.plot, p = f.plots[i]; if (p && ripe(p, f.wet) && S.special.length + oddOnes(p).length <= MAX_SPECIAL) { harvest(f, i); aim = null; } }
  if (!document.body.classList.contains('touch') || sheet.open || yard) return;
  const bite = me.fish && performance.now() > me.fish.bite, t = aim, text = me.fish ? (bite ? L('拉！') : me.fish.felt ? L('魚在拉了') : L('等魚上鉤')) : me.work ? (me.work.done ? L('澆水中') : L('採集中')) : t && !t.rest ? t.verb : !t && !me.sit && bestRod() && ahead() ? L('釣魚') : '';
  actBtn.textContent = text || L('動作'); actBtn.disabled = !text || !!me.work || (!!me.fish && !bite); actBtn.classList.toggle('bite', !!bite);
}
setInterval(showAction, 120);
actBtn.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
actBtn.addEventListener('pointerdown', e => { if (e.button === 0) { hold = true; doAction(); } });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (e.pointerId !== stick.id) hold = false; });
actBtn.addEventListener('click', e => { if (e.detail === 0) doAction(); }); // 鍵盤或輔助工具
let installEvent = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function openInstall() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), p = textContent => el('p', { textContent });
  const apple = [L('用 Safari 打開這個網頁。'), L('點「分享」按鈕（方框加向上箭頭）。'), L('往下找到「加入主畫面」，再點「加入」。')], android = [L('用 Chrome 打開這個網頁。'), L('點右上角的選單（三個點）。'), L('選「加到主畫面」或「安裝應用程式」。')], steps = ios ? apple : android;
  const list = s => el('ol', {}, ...s.map(textContent => el('li', { textContent })));
  if (installed()) return open(L('加到主畫面'), p(L('已經加到主畫面了！你現在就是從主畫面的圖示打開的。')), p(L`想教家人怎麼加，請他們打開 ${location.host}${location.pathname}，再照下面的步驟做。`), el('h2', { textContent: L('iPhone 和 iPad') }), list(apple), el('h2', { textContent: L('Android 手機和平板') }), list(android), p(L('如果是從 LINE 點開的，要先從右上角選單選「用其他瀏覽器開啟」。')));
  open(L('加到主畫面'), p(L('加好之後，桌面會有「望月島」的圖示。從圖示打開就沒有網址列，畫面會比較大。')),
    ...(installEvent ? [button(L('安裝望月島'), async () => { const q = installEvent; installEvent = null; close(); try { await q.prompt(); } catch (e) { toast(L('沒有安裝成功，請從瀏覽器選單加入。')); } }, { className: 'wide' })] : [list(steps)]),
    p(L('如果是從 LINE 點開的，要先從右上角選單選「用其他瀏覽器開啟」。')), ...(ios ? [p(L('從圖示第一次打開時，要再登入一次。沒有帳號的話，在 Safari 裡玩過的進度可能不會帶過去。'))] : []));
}
const langBtn = () => button(EN ? '切換成中文' : 'Switch to English', () => { if (!setLang(EN ? 'zh' : 'en')) return toast(L('這個瀏覽器存不了設定，沒有換成功。')); save(); location.reload(); }, { className: 'wide owned', lang: EN ? 'zh-Hant' : 'en' }); // 換語言要重新載入，村民的話和物品名稱才會一起換
function openSet() { // 右上角的設定：平常比較少用的功能
  const item = (text, act) => button(text, act, { className: 'owned' }), prize = Object.values(TABS).flat().some(winnable), deeds = item(L('成就'), () => openDeeds()); if (prize) { deeds.classList.add('dot'); deeds.setAttribute('aria-label', L('成就，有獎勵可以領')); }
  open(L('設定'), el('div', { className: 'grid two' }, deeds, item(USER ? L('群組') : L('登入'), () => openNet()), item(L('玩法'), () => openHelp()), item(SFX.silent() ? L('聲音：關') : L('聲音'), openSound), item(L('加到主畫面'), openInstall), ...(oldSave() && behind(S, oldSave()) ? [item(L('找回舊進度'), openOld)] : [])),
    el('p', { textContent: L`島上現在是${CLOCK.night() ? L('晚上') : L('白天')}，再 ${duration(CLOCK.left())}${CLOCK.night() ? L('天亮') : L('天黑')}。` }), el('h2', { textContent: EN ? 'Language / 語言' : '語言 / Language' }), langBtn(), ...(USER ? [button(L('登出'), signOut, { className: 'wide owned' })] : []), el('p', { textContent: L`版本 ${BUILD}${trouble ? L`。畫面出了一點問題，請截圖回報：${trouble}` : ''}` }));
}
/* 選單在動作按鈕上方，點了往上展開 */
const uiPic = (k, n) => el('img', { className: 'pic', src: ART.UI[k].toDataURL(), alt: '', width: n, height: n });
for (const [id, k, n] of [['btnSet', 'gear', 34], ['btnTasks', 'task', 34], ['btnChat', 'chat', 34], ['btnMenu', 'menu', 32], ['btnBag', 'bag', 28], ['btnCraft', 'craft', 28], ['btnBuild', 'build', 28], ['btnMap', 'map', 28], ['mBag', 'bag', 30], ['mCraft', 'craft', 30], ['mBuild', 'build', 30], ['mMap', 'map', 30]]) $(id).prepend(uiPic(k, n));
document.querySelector('.coins i').append(uiPic('coin', 24));
const menu = $('menu'), menuBtn = $('btnMenu');
function openMain(on = menu.hidden) { menu.hidden = !on; menuBtn.setAttribute('aria-expanded', on); menuBtn.setAttribute('aria-label', on ? L('收起') : L('選單')); menuBtn.replaceChildren(uiPic(on ? 'shut' : 'menu', 32)); }
for (const [id, act] of Object.entries({ mBag: openBag, mCraft: () => openCraft(), mBuild: () => $('btnBuild').onclick(), mMap: openMap })) $(id).onclick = () => { openMain(false); act(); };
const unfinished = () => S.guide < 6 || TELLERS.some(v => nextOf(v.key)) || !!nextOf('light') || allDone() && !S.light || towerNow().length > 0; // 「進行中」有還沒做完的故事任務。在等天亮、沒有事可做的時候不算
function taskDot() { const on = unfinished(); $('btnTasks').classList.toggle('dot', on); $('btnTasks').setAttribute('aria-label', on ? L('任務，有還沒完成的') : L('任務')); }
taskDot(); setInterval(taskDot, 2000);
menuBtn.onclick = () => openMain();
addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu, #btnMenu, #stick')) { openMain(false); if (e.target === canvas) e.stopPropagation(); } }, true); // 點旁邊就收起來
addEventListener('keydown', e => { if (e.code === 'Escape' && !menu.hidden) { openMain(false); menuBtn.focus(); } });
addEventListener('keydown', e => {
  if (sheet.open || lackBox.open || e.target.closest('button') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (fix) { // 佈置房間：方向鍵移動選到的家具
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (d) { e.preventDefault(); shove(...d); } else if (e.code === 'Tab' && e.target === canvas && S.inner.items.length && !e.shiftKey) { const all = S.inner.items, n = all.indexOf(fix.q); if (n < all.length - 1) { e.preventDefault(); choose(all[n + 1], true); } } else if (e.code === 'KeyR') $('fixTurn').click(); else if (e.code === 'Escape' || e.code === 'Enter') $('fixDone').click(); return;
  }
  if (yard) { // 方向鍵：有選東西就移動它，沒有就移動畫面
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (d) { e.preventDefault(); if (build) { moveBuild(build.x + d[0], build.y + d[1]); seeBuild(); } else yard.cam = { x: cam.x + d[0] * 3, y: cam.y + d[1] * 3 }; } else if (e.code === 'Enter' && build) endBuild(true); else if (e.code === 'Escape') { if (build) endBuild(false); else closeYard(); }
    return;
  }
  if (mooning) { if (e.code === 'Escape') return moonShow(false); if (/^(Arrow|Key[WASD]$)/.test(e.code)) moonShow(false); else return; }
  if (e.code === 'KeyT') { e.preventDefault(); return chatOpen(true); }
  if (/^(Arrow|Key[WASD]$)/.test(e.code)) { keys.add(e.code); e.preventDefault(); }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
    e.preventDefault(); hold = true;
    doAction();
  }
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space' || e.code === 'Enter') hold = false; });
addEventListener('blur', () => { hold = false; keys.clear(); freeStick(); });

function drawXmas(o, t) { // 聖誕樹：燈泡輪流閃，樹頂的星星會發亮
  const over = me.y < o.y && me.y > o.y - 8.2 && Math.abs(me.x - o.x) < 2.6; if (over) c.globalAlpha = .45;
  const x = Math.round(o.x * 16 - TOWN.TW / 2) - ox, y = Math.round(o.y * 16) - TOWN.TH - oy + 2; c.drawImage(TOWN.xmas, x, y); c.drawImage(TOWN.star, x + TOWN.TW / 2 - 10, y - 4 - (calm ? 0 : Math.round(Math.sin(t / 700) * .5)));
  TOWN.LIGHTS.forEach(([a, b, col], i) => { const on = calm || (Math.floor(t / 650) + i) % 3; c.fillStyle = on ? col : ART.tools.tone(col, .5); c.fillRect(x + a - 1, y + b - 1, 3, 3); if (on) { c.fillStyle = '#ffffff'; c.fillRect(x + a - 1, y + b - 1, 1, 1); } });
  c.globalAlpha = 1;
}
const DROP = ART.tools.sprite(16, 16, () => { const { R, ball } = ART.tools; ball(7.5, 9.5, 4.6, 4.4, ['#2a62b2', '#3f8fdc', '#63b8e8', '#b8e8f8']); R(7, 2, 2, 3, '#63b8e8'); R(6, 4, 4, 3, '#3f9fdc'); R(5, 8, 1, 3, '#e4f8fc'); }, '#1c3a66');
function drops2(w, t) { // 澆水時落在田裡的水滴
  const [x, y, a, b] = w.area, k = calm ? 0 : t; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) for (let n = 0; n < 2; n++) {
    const h = ART.hash(x + i, y + j, 70 + n), s = (k / 520 + h) % 1, px = Math.round((x + i + .15 + ART.hash(x + i, y + j, 72 + n) * .7) * 16) - ox, py = Math.round((y + j + .8 - (1 - s) * .9) * 16) - oy;
    c.fillStyle = s > .85 ? '#e4f8fc' : '#7cc8f0'; if (s > .85) c.fillRect(px - 1, py, 3, 1); else c.fillRect(px, py, 1, 3);
  }
}
const talkBox = (who, text) => { // 說話的框；英文比較長，太寬就換行
  let [sx, sy] = toScreen(who.x, who.y - 2.3); main.font = '700 16px "PingFang TC","Microsoft JhengHei",sans-serif'; const lines = [''], room = Math.min(vw - 40, 270);
  if (EN) text.split(' ').forEach(q => { const t = lines[lines.length - 1], next = t ? `${t} ${q}` : q; if (t && main.measureText(next).width > room) lines.push(q); else lines[lines.length - 1] = next; }); else lines[0] = text;
  const w = Math.max(...lines.map(q => main.measureText(q).width)) + 20, up = (lines.length - 1) * 20; if (sx > -w && sx < vw + w) sx = Math.max(w / 2 + 6, Math.min(vw - w / 2 - 6, sx));
  main.fillStyle = '#4a2413'; main.fillRect(sx - w / 2 - 3, sy - 17 - up, w + 6, 34 + up); main.fillStyle = '#fff9e6'; main.fillRect(sx - w / 2, sy - 14 - up, w, 28 + up); main.fillStyle = '#43200f'; main.textAlign = 'center'; main.textBaseline = 'middle'; lines.forEach((q, n) => main.fillText(q, sx, sy + 1 - up + n * 20));
};
const talks = [], talkLater = (...a) => talks.push(a); // 說話的框最後才畫，才不會被名字蓋住
function drawFloats(t) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i], a = (t - f.t) / 1500;
    if (a >= 1) { floats.splice(i, 1); continue; }
    main.globalAlpha = Math.min(1, 2 - a * 2); const fy = f.y - (calm ? 0 : a * .8); label(f.text, f.x, fy, 18, '#fff6c9', '#2c5a24'); if (f.icon) { const [sx, sy] = toScreen(f.x, fy); main.imageSmoothingEnabled = false; main.drawImage(f.icon, sx - main.measureText(f.text).width / 2 - 32, sy - 14, 28, 28); } main.globalAlpha = 1;
  }
}
function draw(t) {
  if (inside) return drawRoom(t);
  const h = CLOCK.hour();
  const dark = h < 5 || h > 20 ? .45 : h < 7 ? .45 * (7 - h) / 2 : h > 17.5 ? .45 * (h - 17.5) / 2.5 : 0;
  const left = cam.x * 16 - vw * 8 / scale, top = cam.y * 16 - vh * 8 / scale; // 畫面左上角（像素圖座標）
  ox = Math.floor(left); oy = Math.floor(top);
  WORLD.drawGround(c, ox, oy, low.width, low.height); drawShades();
  const x1 = ox / 16, y1 = oy / 16, x2 = x1 + low.width / 16, y2 = y1 + low.height / 16;
  for (let y = Math.floor(y1); y < y2; y++) for (let x = Math.floor(x1); x < x2; x++) { // 水面閃光
    const q = ART.hash(x, y, 60); if (q > .16 || WORLD.at(WORLD.EDGE, x, y, -9) > -.6 || WORLD.onBridge(x, y) || WORLD.stony(x, y - 1)) continue;
    const f = calm ? 1 : Math.floor(t / 420 + q * 900) % 9; if (f > 2) continue;
    c.fillStyle = f === 1 ? '#e4f8fc' : '#9bd6f2'; c.fillRect(Math.round((x + q * 6) * 16) - ox - f, y * 16 + Math.floor(q * 90) - oy, 3 + f * 2, 1);
  }
  PORT.city(c, ox, oy, x1, y1, x2, y2, t, calm, dark / .45, heard('tower', STORY.TOWER.tale.length));
  PORT.beds(c, ox, oy, Math.floor(x1) - 1, Math.floor(y1) - 1, Math.ceil(x2) + 1, Math.ceil(y2) + 1, t, calm);
  const seabed = WORLD.SEABED.filter(z => z.x > x1 - 5 && z.x < x2 + 5 && z.y > y1 - 5 && z.y < y2 + 6); seabed.forEach(z => PORT.bed(z, c, ox, oy, t, calm));
  const things = DECOR.filter(o => !WORLD.cleared(o) && o.x > x1 - 3 && o.x < x2 + 3 && o.y > y1 - 1 && o.y < y2 + 9).map(o => [o.img === PORT.palace ? o.y - 1 : o.y, () => { // 博物館的平台在門口前面，站在門口的人要畫在前面
    if (o.img === TOWN.xmas) return drawXmas(o, t); if (o.img === PORT.palace) { stamp(o.img, o.x, o.y); return PORT.front(c, Math.round(o.x * 16) - ox, Math.round(o.y * 16) - oy, t, calm, (n, ...box) => drawPool(n ? 'c' : 's', ...box, t)); }
    if (me.work && me.work.o === o && !calm && t - me.work.hit < 160) { const s = Math.floor(t / 40) % 2 ? .07 : -.07; return stamp(o.img, o.x + s, o.y); }
    if (!o.res || !(S.nodes[o.tile] > Date.now())) { (o.tree ? stampTree : stamp)(o.img === PICS.fountain ? MANOR.FOUNT[calm ? 0 : Math.floor(t / 160) % 3] : o.img, o.x, o.y); if (o.img === ART.fire) flames(o.x, o.y, t); return; }
    if (o.tree) return stamp(P.stump, o.x, o.y); c.globalAlpha = .3; stamp(o.img, o.x, o.y); c.globalAlpha = 1; // 剛採過
  }]);
  seabed.forEach(z => PORT.parts(z).forEach(q => things.push([q.y, () => stampTree(q.img, q.x, q.y)])));
  WORLD.BOATS.forEach(([x, y, i]) => { if (x > x1 - 4 && x < x2 + 4 && y > y1 - 1 && y < y2 + 5) things.push([y, () => stampTree(PORT.boat[i], x, y + (calm ? 0 : Math.round(Math.sin(t / 900 + i * 2)) / 16))]); });
  if (shopOpen()) { const [x, y] = shopDoor(); things.push([y - .5, () => { stampTree(TOWER.sphinx, x, y - .5); stamp(ART.bust('turtle', calm ? 0 : Math.floor(t / 700) % 5 === 0 ? 1 : 0), x, y - 1.1); if (stoneNow() && todoDone(stoneNow().q, stoneNow().st)) mark(P.bang, x, y - 2.3); }]); }
  if (heard('main', STORY.MAIN.length) && !shopOpen()) things.push([STONE.y + .35, () => { shadow(STONE.x, STONE.y + .3, 7, 2); stamp(ART.beast('turtle', false, 0), STONE.x, STONE.y + .4); }]);
  const [lx, ly] = WORLD.LIGHT; things.push([ly + 2, () => stampTree(S.light ? CRAFT.LIGHT.on : allDone() ? CRAFT.LIGHT.built : CRAFT.LIGHT.off, lx + 1.5, ly + 2.2)]);
  things.push([WORLD.CASTLE[1] - .05, () => stampTree(MANOR.castle, WORLD.CASTLE[0], WORLD.CASTLE[1] + .2)]);
  S.drops.forEach(q => { const left = q.until - Date.now(); if (left > 60e3 || calm || Math.floor(t / 250) % 2) things.push([q.y, () => { c.globalAlpha = left < 60e3 ? .7 : 1; shadow(q.x, q.y, 4, 1); stamp(FISH[LIFE.sort(q.k)] ? LIFE.mini(q.k) : LIFE.PICS[q.k], q.x, q.y + .15); c.globalAlpha = 1; }]); });
  const near = o => o && !o.hidden && o.x > x1 - 10 && o.x < x2 + 2 && o.y > y1 - 9 && o.y < y2 + 6;
  const away = build && build.was && !stays(build) ? build : null, still = kind => (_, i) => !(away && away.kind === kind && away.i === i); // away：正在搬的，原本的位置先不畫
  const homes = [...HOSTS.filter(v => v.lot).map(v => [v.lot, v.abed ? v.place.dim : v.place.style]), ...(S.house && !yard ? [[S.house, S.style]] : []), ...[...friends.values()].filter(f => f.house).map(f => [f.house, f.style])].filter(q => near(q[0]));
  (yard ? [] : S.fields).concat(...[...friends.values()].map(f => f.fields)).filter(near).forEach(f => drawField(f, things));
  homes.forEach(([h, style]) => drawHouse(h, style, things, t));
  const placed = (yard ? [] : S.things.map(thingLot)).concat(...[...friends.values()].map(f => f.things)).filter(near);
  const wallsOf = list => { const walls = new Map(); list.forEach(q => { if (MANOR.BLOCKS.has(q.item)) for (let i = 0; i < q.w; i++) walls.set(`${q.x + i},${q.y}`, q.item); }); return walls; }; // 建材要看旁邊接了什麼
  const flow = MANOR.FOUNT[calm ? 0 : Math.floor(t / 160) % 3], look = (q, walls) => q.item === 'fountain' ? flow : MANOR.BLOCKS.has(q.item) ? MANOR.joined(q.item, q.x, q.y, walls) : picOf(q.item, q.m);
  const putThings = (list, things, walls = wallsOf(list)) => list.forEach(q => { const w = GOODS[q.item].w || 1; if (GOODS[q.item].flat) stamp(PICS[q.item], q.x + w / 2, q.y + 1); else things.push([q.y + .95, () => { if (q.m) shadow(q.x + .5, q.y + .85, Math.round(MUT.pic(q.m).width / 2.6), 2); stamp(look(q, walls), q.x + w / 2, q.y + 1); if (q.f) drawSwim(q.item, q, q.x + w / 2, q.y + 1, t); if (q.on) { const y = q.y + 1 - (ROOM.ITEMS[q.item].on + 2) / 16; stamp(cropPic(q.on), q.x + .5, y); if (q.on.t) drawSwim(q.on.t, q.on, q.x + .5, y, t); if (q.on.m) aura(q.on.m, q.x + .5, y - .4, 1); } if (q.pot) q.pot.plots.forEach((p, i) => { if (p) drawCrop(p, q.pot.wet, q.x + i, q.y - .62); }); if (q.m) aura(q.m, q.x + .5, q.y + .4, 1.2); if (q.item === 'campfire') flames(q.x + .5, q.y + 1, t); if (q.item === 'smelter') hearth(q.x + 1, q.y + 1, t, FORGE); if (q.item === 'brazier') flames(q.x + .5, q.y + .52, t); if (q.item === 'boltrod' || q.item === 'moonmirror' || q.item === 'prism') twinkle(q.x + .5, q.y - .4, .7); if (q.item === 'stall') forSale(q.own).slice(0, 3).forEach(([, l], i) => stamp(lotPic(l), q.x + .55 + i * .95, q.y + 1, 17)); }]); });
  putThings(placed, things);
  friends.forEach(f => f.inn || things.push([f.y + (f.sit ? -.45 : .35), () => { if (f.sit) return stamp(ART.sitting(f), f.x, f.y - .35); if (f.fish && Math.hypot(f.fish.x - f.x, f.fish.y - f.y) < 5) drawRod(f, f.fish, t); shadow(f.x, f.y + .3, 6, 2); stamp(ART.person(f, f.dir, f.phase ? Math.floor(f.phase) % 4 : 0), f.x, f.y + .4); if (f.work) stamp(CRAFT.ACTS[f.work] || LIFE.ACTS[f.work], f.x + .85, f.y + .4, calm || Math.floor(t / 500) % 2 ? 2 : 0); if (f.heart > t) stamp(P.heart, f.x, f.y - 1.9); }]));
  friends.forEach((f, id) => { if (f.task && f.task.fish && !f.on) things.push([f.task.at[1] + .3, () => drawMoonRod(f, id, t)]); });
  things.push([me.y + (sitting(me) ? -.45 : .35), () => { drawPerson(); if (me.fish) drawRod(me, me.fish, t); if (me.splash) drawSplash(me.splash, t); if (me.heart > t) stamp(P.heart, me.x, me.y - 1.9); }]);
  SEA.list.forEach(e => things.push([e.y + .3, () => SEA.draw(e, stamp, stampPart, setAlpha)]));
  NIGHT.draw(things, [x1, y1, x2, y2], t, me, { stamp, part: stampPart, alpha: setAlpha, shadow, calm, gone: felled });
  drawGarden(things); KEEPERS.forEach(k => things.push([k.z || Math.ceil(k.y) + 1.02, () => drawKeeper(k, t)]));
  marks = []; drawTrader(things); PEOPLE.concat(around()).forEach(v => { if (!v.abed) things.push([v.y + (v.sit ? -.45 : .35), () => drawVillager(v)]); else if (hasNews(v)) mark(markOf(v), v.lot.x + v.lot.w / 2, v.lot.y - .6); }); // 在家睡覺：標記放在屋頂上
  const putTrees = (list, things) => list.forEach(p => {
    const x = p.x + 1, y = p.y + 1; things.push([y + .9, () => { shadow(x + .5, y + .85, treeStage(p) * 4 + 3, treeStage(p) + 2); stampTree(ART.fruitTree(treeStage(p), ripe(p, p.wet) ? p.k : null, p.k), x + .5, y + 1); if (treeStage(p) > 1) hang(p, ripe(p, p.wet), x + .5, y + .1, [[-.7, 0], [.65, -.05], [0, -1.1]]); }]);
  }); putTrees((yard ? [] : S.trees).concat(...[...friends.values()].map(f => f.trees)).filter(near), things);
  const paintAll = list => list.sort((a, b) => a[0] - b[0]).forEach(o => { try { o[1](); } catch (e) { oops(e); c.globalAlpha = 1; } }); paintAll(things); if (me.work && me.work.done) drops2(me.work, t);
  if (yard) { // 建造模式：別的東西變淡，自己的再畫在上面
    c.fillStyle = 'rgba(243,240,228,.64)'; c.fillRect(0, 0, low.width, low.height); const mine = [];
    if (build) { c.fillStyle = 'rgba(90,70,50,.13)'; for (let x = Math.ceil(x1); x < x2; x++) c.fillRect(x * 16 - ox, 0, 1, low.height); for (let y = Math.ceil(y1); y < y2; y++) c.fillRect(0, y * 16 - oy, low.width, 1); }
    S.fields.filter(still('field')).filter(near).forEach(f => drawField(f, mine)); if (S.house && near(S.house) && !(away && away.kind === 'house')) drawHouse(S.house, S.style, mine, t); putThings(S.things.filter(still('item')).map(thingLot).filter(near), mine); putTrees(S.trees.filter(still('tree')).filter(near), mine); paintAll(mine);
    if ((!build || ranged(build)) && S.house) { const a = homeArea(); c.strokeStyle = '#c98a3a'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(a.x * 16 - ox, a.y * 16 - oy, a.w * 16, a.h * 16); S.things.forEach(q => { if (q.k === 'stall') c.strokeRect((q.x - STALL_REACH) * 16 - ox, (q.y - STALL_REACH) * 16 - oy, (GOODS.stall.w + STALL_REACH * 2) * 16, (1 + STALL_REACH * 2) * 16); }); c.setLineDash([]); } // 虛線：可以擺東西的範圍，一進建造就看得到
  } else { drawRain(t); drawBolt(t); } const spot2 = !yard && !sheet.open && !me.fish && !me.work && aim && aim.plot, tag = !yard && !sheet.open && !me.fish && !me.work && aim && (aim.tree ? [aim.tree, aim.tree.wet, aim.tree.x + 1, aim.tree.y + 1] : spot2 && [spot2[0].plots[spot2[1]], spot2[0].wet, ...plotAt(spot2[0], spot2[1])]);
  if (spot2) { const [x, y] = plotAt(spot2[0], spot2[1]), a = x * 16 - ox, b = y * 16 - oy; c.fillStyle = '#fff6c9'; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.fillRect(a + i * 11, b + j * 15, 5, 1); c.fillRect(a + i * 15, b + j * 11, 1, 5); } } // 對到哪一格
  if (build) { // 建造預覽：綠色可以蓋，紅色不行
    const later = [], b = build;
    c.fillStyle = b.bad ? 'rgba(226,60,50,.45)' : 'rgba(120,235,110,.45)'; c.fillRect(b.x * 16 - ox, b.y * 16 - oy, b.w * 16, b.h * 16);
    if (!stays(b)) { c.globalAlpha = .8; if (b.kind === 'house') { drawHouse(b, b.style || S.style, later, t); later.sort((p, q) => p[0] - q[0]).forEach(o => o[1]()); } else if (b.kind === 'item') stamp(picOf(b.k, b.m), b.x + b.w / 2, b.y + 1); else if (b.kind === 'tree') stamp(ART.fruitTree(b.kept ? treeStage(asNow(b.kept)) : S.trees[b.i] ? treeStage(S.trees[b.i]) : 3, b.k, b.k), b.x + 1.5, b.y + 2); else c.drawImage(ART.plotBase(b.w, b.h), b.x * 16 - 8 - ox, b.y * 16 - 8 - oy); c.globalAlpha = 1; }
    const rim = b.kind === 'item' ? GOODS[b.k].water || +(GOODS[b.k].charm || 0) : 0; if (rim) { const n = (rim * 2 + 1) * 16; c.fillStyle = 'rgba(255,230,110,.28)'; c.fillRect((b.x - rim) * 16 - ox, (b.y - rim) * 16 - oy, n, n); c.strokeStyle = '#ffe27a'; c.lineWidth = 1; c.strokeRect((b.x - rim) * 16 - ox + .5, (b.y - rim) * 16 - oy + .5, n - 1, n - 1); if (GOODS[b.k].water) { c.strokeStyle = '#2f9be0'; c.lineWidth = 3; wetBeds(b).forEach(f => c.strokeRect(f.x * 16 - ox, f.y * 16 - oy, f.w * 16, f.h * 16)); } } // 藍框：會澆到的田和盆栽 // 道具有效的範圍
    c.strokeStyle = b.bad ? '#ff5a4a' : '#d8ffb0'; c.lineWidth = 2; c.strokeRect(b.x * 16 - ox, b.y * 16 - oy, b.w * 16, b.h * 16);
  }

  main.imageSmoothingEnabled = false;
  main.drawImage(low, (ox - left) * scale / 16, (oy - top) * scale / 16, low.width * scale / 16, low.height * scale / 16); if (yard) { drawLost(S.things.map(thingLot).filter(near)); return drawFloats(t); }
  if (sky.v) { main.fillStyle = `rgba(38,52,92,${(sky.kind === 'heavy' ? .26 : .12) * sky.v * (chilly() ? .4 : 1)})`; main.fillRect(0, 0, vw, vh); }
  if (dark) { main.fillStyle = `rgba(20,24,84,${dark})`; main.fillRect(0, 0, vw, vh); }
  main.globalCompositeOperation = 'lighter'; // 光：[x, y, 半徑, 種類]。營火白天也有一點光，營火和路燈會輕輕晃動
  for (const [x, y, r, kind] of [[...CAMPFIRE, 3.2, 'fire'], ...(boosted('glow') ? [[me.x, me.y - .5, 4.2, 'lamp']] : []), ...placed.filter(q => GOODS[q.item].light).map(q => q.item === 'campfire' ? [q.x + .5, q.y + .4, 3.2, 'fire'] : q.item === 'smelter' ? [q.x + 1, q.y + .5, 2.2, 'fire'] : [q.x + .5, q.y - .4, GOODS[q.item].light, 'lamp']), ...(!dark ? [] : [...LAMPS.map(o => [o.x, o.y - 1.6, 2.6, 'lamp']), [WORLD.XMAS[0], WORLD.XMAS[1] - 3.6, 5.6, 'lamp'], [WORLD.XMAS[0], WORLD.XMAS[1] - 7.9, 2.4, 'lamp'], ...(S.light ? [[lx + 1.5, ly - 3.8, 9]] : []), ...[[79.4, 0], [89.9, 0], [81.4, -1.6], [87.7, -1.6], [80.5, 7.2], [88.5, 7.2], [41.5, 8.5], [48.5, 8.5], [91.3, 40.3], [75.7, 40.3], [79.7, 39.8], [96.2, 38.8]].map(q => [...q, 1.7]), ...homes.flatMap(houseLights), ...S.fields.concat(...[...friends.values()].map(f => f.fields)).filter(near).concat(placed.filter(q => q.pot).map(q => q.pot)).flatMap(shroomLights)])]) {
    const w = waver(kind, x, t), a = (kind === 'fire' ? Math.max(.13, dark * 1.2) : dark) * (kind ? 1 + (w - 1) * 2.4 : 1); if (!a) continue;
    const [sx, sy] = toScreen(x + (kind === 'fire' && !calm ? Math.sin(t / 130 + x) * .05 : 0), y), q = r * scale * w; if (sx < -q || sy < -q || sx > vw + q || sy > vh + q) continue;
    const gr = main.createRadialGradient(sx, sy, 0, sx, sy, q); gr.addColorStop(0, kind === 'fire' ? `rgba(255,165,70,${Math.min(1, a * 1.3)})` : kind === 'shroom' ? `rgba(70,255,190,${Math.min(1, a * 1.1)})` : `rgba(255,190,90,${Math.min(1, a * 1.3)})`); gr.addColorStop(1, kind === 'shroom' ? 'rgba(40,220,170,0)' : 'rgba(255,150,60,0)');
    main.fillStyle = gr; main.fillRect(sx - q, sy - q, q * 2, q * 2);
  }
  if (dark) {
    for (const [x, y, r, rgb, a, dot] of [...NIGHT.lights([x1, y1, x2, y2], t, sky.v > .3, calm), ...SEA.lights(), ...PALACE_GLOW]) { // 螢火蟲、發光的海洋生物、大章魚怪的眼睛
      const [sx, sy] = toScreen(x, y), q = r * scale, p = Math.max(2, Math.round(scale / 14)), v = Math.min(1, a * dark * 2); if (sx < -q || sy < -q || sx > vw + q || sy > vh + q) continue;
      const gr = main.createRadialGradient(sx, sy, 0, sx, sy, q); gr.addColorStop(0, `rgba(${rgb},${v * .75})`); gr.addColorStop(1, `rgba(${rgb},0)`); main.fillStyle = gr; main.fillRect(sx - q, sy - q, q * 2, q * 2); if (dot) { main.fillStyle = `rgba(${rgb},${v})`; main.fillRect(sx - p / 2, sy - p / 2, p, p); }
    }
    if (S.light) { // 燈塔慢慢轉動的光
      const [sx, sy] = toScreen(lx + 1.5, ly - 3.8), a = calm ? Math.PI : t / 2600, len = 16 * scale;
      if (sx > -len && sy > -len && sx < vw + len && sy < vh + len) for (const b of [a, a + Math.PI]) { const gr = main.createRadialGradient(sx, sy, 0, sx, sy, len); gr.addColorStop(0, `rgba(255,236,160,${dark})`); gr.addColorStop(1, 'rgba(255,236,160,0)'); main.fillStyle = gr; main.beginPath(); main.moveTo(sx, sy); main.arc(sx, sy, len, b - .16, b + .16); main.fill(); }
    }
  }
  main.globalCompositeOperation = 'source-over';
  if (!calm && t - flash < 600) { main.fillStyle = `rgba(235,242,255,${.38 * (1 - (t - flash) / 600)})`; main.fillRect(0, 0, vw, vh); } // 閃電，只亮一下
  WORLD.PATCHES.forEach(z => { if (Math.hypot(z.x - me.x, z.y - me.y) < 7) label(LIFE.ZONES[z.k], z.x, z.y - .6, 14, '#e4fbff', '#1c3a66'); });
  seabed.forEach(z => { if (Math.hypot(z.x - me.x, z.y - me.y) < 8) label(LIFE.ZONES[z.k], z.x, z.y - (z.k === 'ruin' ? -.1 : z.k === 'wreck' ? 4.4 : 2.4), 14, '#e4fbff', '#1c3a66'); });
  drawLost(placed); placed.forEach(q => { if (q.item === 'stall' && Math.hypot(q.x + 1.5 - me.x, q.y - me.y) < 9) label(L`${q.own ? friends.get(q.own).name : S.name}的攤位`, q.x + 1.5, q.y - 2.2, 14, '#fff3d6', '#5a2f1a'); });
  label(L('水族研究所'), WORLD.PALACE[0], 33.1, 16, '#eafcff', '#1c3a66'); label(L('寒帶作物研究所'), WORLD.IGLOO[0], -76.05, 15, '#fff3d6', '#5a2f1a'); label(L('漁市場'), WORLD.FISHERY[0], 37.85, 15, '#fff3d6', '#5a2f1a'); label(L('園藝店'), 28, 7.95, 15, '#fff3d6', '#5a2f1a'); label(L('蔬果研究所'), 22.4, 6.1, 15, '#fff3d6', '#5a2f1a'); label(L('乳牛牧場'), 5.4, 22.7, 14, '#fff3d6', '#5a2f1a'); label(L('雞舍'), 23, -9.6, 14, '#fff3d6', '#5a2f1a'); label(L('食物店'), WORLD.FOOD[0], 5.85, 15, '#fff3d6', '#5a2f1a'); label(L('材料店'), WORLD.MATS[0], 5.85, 15, '#fff3d6', '#5a2f1a'); label(L('綿羊牧場'), 40, 19.4, 14, '#fff3d6', '#5a2f1a'); label(L('城堡'), WORLD.CASTLE[0], WORLD.CASTLE[1] + .5, 15, '#fff3d6', '#5a2f1a');
  friends.forEach(f => { if (f.inn) return; label(f.on ? f.name : f.name + (f.roam && f.roam.job ? L('（幫忙中）') : L('（離線）')), f.x, f.y - (f.sit ? 2.4 : 1.75), 15, f.on ? '#ffe9a8' : '#e2dfe8', '#3b2320'); if (f.roam && f.roam.k === 'rest' && !f.phase) label('Z', f.x + .7, f.y - .9 - (calm ? 0 : (t / 1800) % 1 * .5), 16, '#fff', '#3b2320'); if (f.say && f.say.until > t) talkLater(f, f.say.text); });
  if (!trader.away && Math.hypot(trader.x - me.x, trader.y - me.y) < 8) label(L`旅行商人 ${trader.name}`, trader.x, trader.y + .75, 14, '#ffe9a8', '#3b2320'); if (trader.say && trader.say.until > t) talkLater(trader, trader.say.text);
  if (shopOpen()) { const [x, y] = shopDoor(); label(L('獅身人面像小店'), x, y - 5.35, 15, '#fff3d6', '#5a2f1a'); }
  drawMarks(t);
  KEEPERS.forEach(k => { if (k.say && k.say.until > t) talkLater({ x: k.x, y: k.y - k.up + 1.6 }, k.say.text); });
  WORLD.GARDENS.forEach(([x, y]) => label(L('村民菜園'), x + 3, y - .4, 14, '#fff3d6', '#5a2f1a'));
  HOSTS.forEach(v => { if (v.lot && Math.hypot(v.door[0] - me.x, v.door[1] - me.y) < 5) label(L`${v.name}的家`, v.lot.x + v.lot.w / 2, v.lot.y + v.lot.h + .1, 14, '#fff3d6', '#5a2f1a'); });
  PEOPLE.forEach(v => { if (v.abed) return; if (v.sit && !v.path.length) label('…', v.x + .6, v.y - 1.7, 18, '#fff', '#3b2320'); if (Math.hypot(v.x - me.x, v.y - me.y) < 5) label(v.name, v.x, v.y + .75, 14, '#d9f6ff', '#3b2320'); if (v.say && v.say.until > t) talkLater(v, v.say.text); else if (v.slot && v.slot.act === 'nap' && !v.path.length) label('Z', v.x + .5, v.y - 1 - (calm ? 0 : (t / 1800) % 1 * .5), 16, '#fff', '#3b2320'); });
  if (me.work) { // 進度圈
    const w = me.work, [sx, sy] = toScreen(w.o.x, w.o.y - (w.o.tree || w.done ? 1.7 : 1.35)), r = 20, a = Math.min(1, w.t / w.ms);
    main.beginPath(); main.arc(sx, sy, r + 5, 0, Math.PI * 2); main.fillStyle = '#4a2413'; main.fill(); main.beginPath(); main.arc(sx, sy, r + 2, 0, Math.PI * 2); main.fillStyle = '#fff3d6'; main.fill();
    main.beginPath(); main.arc(sx, sy, r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * a); main.strokeStyle = '#3f9a2a'; main.lineWidth = 8; main.stroke();
    const im = w.done ? DROP : w.hand ? LIFE.PICS.hand : PICS[w.tool], up = t - w.hit < 160 && !calm ? 3 : 0; main.imageSmoothingEnabled = false; main.drawImage(im, sx - 11, sy - 11 + up, 22, 22);
  }
  placed.forEach(q => { if (q.item === 'sign' && q.t && Math.hypot(q.x + .5 - me.x, q.y + .5 - me.y) < 3) board(q); });
  if (me.fish && t > me.fish.bite) { const f = me.fish; main.globalAlpha = f.mood ? .7 + .3 * sunk(f, t - f.bite) : 1; label(L('！'), me.x, me.y - 2.2, 32, '#ffe03a', '#7a1f14'); main.globalAlpha = 1; } // 只在頭上，沉得越深越不透明
  drawPets(t); if (S.tower.c >= 0) { drawOrb(t); if (!me.path.length && !me.phase && feeling.until < t) label(petName(), orbAt.x, orbAt.y - .5, 13, '#fff', '#3b2320'); }
  if (S.name) label(S.name, me.x, me.y - (sitting(me) ? 2.4 : 1.75), 15, '#fff', '#3b2320');
  if (me.say && me.say.until > t) talkLater(me, me.say.text);
  talks.splice(0).forEach(a => talkBox(...a));
  if (!sheet.open) for (const [id, x, y] of POOLAT) if (Math.hypot(me.x - x, me.y - 39.8) < 3) label(POOLS[id].name, x, y - .35, 14, '#fff3d6', '#5a2f1a'); // 走近展示魚缸
  if (aim && aim.show && !sheet.open && !me.fish && !me.work) { const q = aim.show, top = q.y + 1 - (ROOM.ITEMS[q.item || q.k].on + 2 + cropPic(q.on).height) / 16; tagBox(showText(q.on), q.x + .5, Math.min(top + .15, Math.abs(me.x - q.x - .5) < 2.5 && me.y - q.y < 2.2 && me.y > q.y ? me.y - 2.05 : 99), '#fff9e6'); }
  if (tag) { // 對到的作物或果樹：名稱和還要多久；剛採收時先讓「+3」飄完
    const [p, wet, x, y] = tag; if (p && !floats.some(q => t - q.t < 1100 && Math.hypot(q.x - x - .5, q.y - y) < 2.5)) { const done = ripe(p, wet), text = [plantName(p), done ? L('可以採收了') : L`還要 ${duration(timeLeft(p, wet))}`, ...(ITEMS[p.k].times ? [L`還可以採收 ${picksLeft(p)} 次`] : [])]; tagBox(text, x + .5, Math.min(y - .75, Math.abs(me.x - x - .5) < 2.5 && me.y - y < 2.2 && me.y > y - .6 ? me.y - 2.05 : 99), done ? '#d9f2a8' : '#fff9e6'); }
  }
  drawFloats(t); if (t - outAt < 420 && !calm) { main.fillStyle = `rgba(20,14,20,${1 - (t - outAt) / 420})`; main.fillRect(0, 0, vw, vh); }
}
let last = performance.now(), trouble = ''; // trouble：畫面出過什麼錯，顯示在設定裡
function oops(e) { if (trouble) return; trouble = `${e && e.message} ${((e && e.stack || '').match(/(\w+\.js)[^:]*:(\d+)/) || []).slice(1).join(':')}`.slice(0, 160); console.error(e); }
function frame(t) { // 就算這一格出錯，下一格還是要繼續畫，不然整個島會停在一片藍色
  requestAnimationFrame(frame); try { tick(t); } catch (e) { oops(e); main.globalCompositeOperation = 'source-over'; main.globalAlpha = c.globalAlpha = 1; }
}
const lean = { x: 0, y: 0 }; // 鏡頭往海邊偏多少
function tick(t) {
  const dt = Math.min(50, Math.max(0, t - last)); last = t;
  update(dt);
  const k = calm ? 1 : Math.min(1, dt * .005), hw = vw / scale / 2, hh = vh / scale / 2;
  const keep = (v, half, from, size) => half * 2 > size ? from + size / 2 : Math.max(from + half, Math.min(from + size - half, v)); // 鏡頭不超出地圖
  if (mooning || sheet.open) moonFlasks(t, dt); const up = moonLow() / 2 / scale; // 狀態列擋住下面，鏡頭往下移
  if (inside) { roomCam(k, hw, hh, keep); cam.y += up * k; updateFriends(dt, t); if (inside.sea && !sheet.open) sealCall(dt); return draw(t); }
  // 靠近海邊時，鏡頭往海的方向移一些，才看得到海裡的動物
  if (yard) { edgeRoll(dt); const f = yard.drag ? 1 : Math.min(1, k * 2), low2 = yardLow() / scale; yard.cam = { x: keep(yard.cam.x, hw, X0, W), y: keep(yard.cam.y, hh, Y0, H + low2) }; cam.x += (yard.cam.x - cam.x) * f; cam.y += (yard.cam.y - cam.y) * f; updateFriends(dt, t); return draw(t); }
  const at = me; // 釣魚時鏡頭不動
  const shore = Math.max(0, Math.min(1, (6 - coast(me.x, me.y)) / 4)), gx = coast(me.x + 3, me.y) - coast(me.x - 3, me.y), gy = coast(me.x, me.y + 3) - coast(me.x, me.y - 3), g = Math.max(4, Math.hypot(gx, gy)), soft = Math.min(1, dt * .0015); // 碼頭和小島兩邊都是海，方向不明顯時就少偏一點，而且慢慢移，畫面才不會晃
  lean.x += (gx / g * shore - lean.x) * soft; lean.y += (gy / g * shore - lean.y) * soft;
  cam.x += (keep(at.x - lean.x * hw * .55, hw, X0, W) - cam.x) * k; cam.y += (keep(at.y - lean.y * hh * .45, hh, Y0, H) + up - cam.y) * k;
  updateFriends(dt, t); if (!sheet.open) ambient(dt);
  if (!sheet.open) { SEA.update(dt, me, cam, hw, hh); NIGHT.update(dt, me, cam, hw, hh, sky.v > .3); }
  draw(t);
}
(function settleOld() { // 地圖加了新建築：剛好蓋在上面的舊房子和農田移到最近的空地，擺設收回背包
  let moved = false;
  S.things = S.things.filter(q => { const l = thingLot(q); if ([...Array(l.w).keys()].every(i => WORLD.placeable(q.x + i, q.y))) return true; giveBack(q.on); if (q.m) S.special.push(odd(q)); else if (q.k === 'pot' && q.plots[0]) carry(q.plots[0], q.wet); else if (q.k === 'twinpot') { q.plots.forEach(p => { if (p) carry(p, q.wet); }); S.goods.twinpot = (S.goods.twinpot || 0) + 1; } else S.goods[q.k] = (S.goods[q.k] || 0) + 1; moved = true; return false; });
  const fits = b => { for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (!WORLD.buildable(b.x + x, b.y + y, y >= yardFrom(b))) return false; return true; };
  const shift = (o, b) => {
    if (fits(b)) return; const near = [];
    for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) near.push([Math.hypot(x, y), b.x + x, b.y + y]);
    for (const [, x, y] of near.sort((p, q) => p[0] - q[0])) if (fits({ ...b, x, y }) && !problem({ ...b, x, y })) { o.x = x; o.y = y; moved = true; return; }
  };
  if (S.house) shift(S.house, { kind: 'house', x: S.house.x, y: S.house.y, w: HOUSE.dims(S.style).w, h: HOUSE.dims(S.style).h });
  S.fields.forEach((f, i) => shift(f, { kind: 'field', i, x: f.x, y: f.y, w: f.w, h: f.h }));
  S.trees.forEach((p, i) => shift(p, { kind: 'tree', i, k: p.k, x: p.x, y: p.y, w: 3, h: 3 }));
  if (moved) { Object.assign(me, homeSpot()); cam.x = me.x; cam.y = me.y; setTimeout(() => toast(L('島上蓋了新建築，擋到的東西已經移到旁邊或收進背包。')), 1200); }
})();
/* ---------- 自動更新：每 2 分鐘看一次網站有沒有新版本。忙的時候先等，最多等 5 分鐘；存好進度才重新載入 ---------- */
const BACK = 'island-back', RENEW = { every: 2 * MIN, count: 30, wait: 5 * MIN }, renewBox = $('renew');
let newer = 0, newerAt = 0, counting = -1, renewing = false, retryAt = 0, lookedAt = 0, landed = null;
try { landed = JSON.parse(sessionStorage.getItem(BACK) || 'null'); sessionStorage.removeItem(BACK); } catch (e) { landed = null; }
if (landed && !(landed.to <= +BUILD)) retryAt = Date.now() + 5 * MIN; // 拿到的還是舊版：過一陣子再試，不要一直重新載入
async function lookNewer() {
  if (newer || document.hidden || Date.now() - lookedAt < 20e3) return; lookedAt = Date.now();
  try { const r = await fetch(`${location.pathname}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return; const v = +(/island\.js\?v=(\d+)/.exec(await r.text()) || [])[1]; if (v > +BUILD && !newer) { newer = v; newerAt = Date.now(); } } catch (e) { /* 沒有網路，下次再看 */ }
}
const busy = () => !!mooning || sheet.open || lackBox.open || !!yard || !!fix || !!me.fish || !!me.work || !!me.then || !!ro.then || !chatBar.hidden;
function tickNewer() {
  const ready = newer && !leaving && !NET.gone && !held && !saveWarned && Date.now() >= retryAt && (!USER || NET.state === 'on');
  if (renewing) return; if (!ready) { counting = -1; renewBox.hidden = true; document.body.classList.remove('renewing'); return; }
  const late = Date.now() - newerAt > RENEW.wait, go = late || !busy(); counting = !go ? -1 : counting < 0 ? RENEW.count : counting - 1;
  const home = go && lackBox.open ? lackBox : go && sheet.open ? sheet : document.body; if (renewBox.parentNode !== home) home.append(renewBox); // 視窗開著時，外面的按鈕點不到
  const text = go ? L('島上有新版本，快要自動更新了。') : L('島上有新版本，忙完後會自動更新。'); if ($('renewText').textContent !== text) $('renewText').textContent = text;
  $('renewGo').textContent = go ? L`現在更新（${Math.max(0, counting)}）` : L('現在更新'); renewBox.hidden = false; document.body.classList.add('renewing'); if (counting === 0) renew();
}
async function renew() {
  if (renewing || leaving) return; renewing = true; $('renewText').textContent = L('正在存檔，馬上就好…'); $('renewGo').disabled = true;
  try {
    if (yard) closeYard(); tickAway(); save();
    if (USER) { if (NET.state !== 'on') throw new Error('offline'); await Promise.race([NET.flush(true), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]); }
    if (NET.gone || leaving) throw new Error('gone'); save(); if (saveWarned) throw new Error('store');
    try { sessionStorage.setItem(BACK, JSON.stringify({ to: newer, x: me.x, y: me.y, dir: me.dir, ...(inside && !inside.id && !inside.npc ? { room: inside.tower ? 'tower' : inside.sea ? 'sea' : inside.lab ? 'lab' : inside.hall ? 'castle' : '', rx: ro.x, ry: ro.y } : {}) })); } catch (e) { /* 只是回不到原來的位置 */ }
    leaving = true; location.replace(`${location.pathname}?fresh=${Date.now()}`);
  } catch (e) { retryAt = Date.now() + MIN; if (!NET.gone && !leaving) toast(L('進度還沒存好，先不更新，等一下會再試。')); renewing = false; $('renewGo').disabled = false; tickNewer(); }
}
$('renewGo').onclick = () => renew();
function comeBack() { // 更新完：回到剛剛站的地方
  const b = landed; if (!b || !S.name) return;
  if (Number.isFinite(b.x) && Number.isFinite(b.y) && WORLD.walkable(Math.floor(b.x), Math.floor(b.y))) { Object.assign(me, { x: b.x, y: b.y, dir: ['up', 'down', 'left', 'right'].includes(b.dir) ? b.dir : 'down' }); cam.x = me.x; cam.y = me.y; }
  if (typeof b.room === 'string') { if (b.room === 'tower') { if (S.tower.tab && !towerShut()) enterTower(true); } else if (b.room === 'sea') enterSea(); else if (b.room === 'lab') enterLab(); else enterRoom(b.room === 'castle' ? 'castle' : ''); if (inside && num(b.rx, 0, inside.room.w, null) !== null && num(b.ry, 0, inside.room.h, null) !== null && !ROOM.solid(inside.room, inner().items, Math.floor(b.rx), Math.floor(b.ry))) { ro.x = b.rx; ro.y = b.ry; cam.x = ro.x; cam.y = ro.y; } }
  if (b.to <= +BUILD) { let n = 0; const tell = setInterval(() => { if (sheet.open && ++n < 60) return; clearInterval(tell); toast(L`已更新到版本 ${BUILD}。`); }, 1000); }
}
setInterval(tickNewer, 1000); setInterval(lookNewer, RENEW.every); setTimeout(lookNewer, 10e3); document.addEventListener('visibilitychange', lookNewer);
keepLimits(); firstPrize(); firstPools(); firstLab(); backPay(); lampPay(); refit(); setCoins(S.coins); refreshLots(); planVillagers(0, true); tickTrader(0); tickNature(true); if (!USER) tickAway(); save(); comeBack();
requestAnimationFrame(frame);
updateOnline();
if (USER) { met = true; open(L('連線中'), el('p', { textContent: L('正在回到望月島，請稍等一下…') }), ...(held ? [] : [button(L('先開始玩'), close, { className: 'wide owned' })])); if (held) sheet.dataset.stay = '1'; NET.start(USER, handlers); }
else if (invited || !peek('localStorage', HELLO)) openLogin(invited ? L('家人邀請你一起玩！建立帳號就能加入。') : '', !!invited);
else { met = true; if (!S.name) openLook(); }
})();

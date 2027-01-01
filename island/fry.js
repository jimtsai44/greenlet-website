/* 魚缸裡的小魚：出生、長大、詞條（突變）和詞條的樣子。要在 garden.js、fish.js、life.js 後面載入。
   缸裡的一隻是 { k 種類, w 長大後的重量, s 肚子裡的, d 哪一天吃飽過, z 長到哪裡（0 幼魚, 1 半大, 沒寫就是成魚）, n 這個階段吃飽幾天了, u 哪一天的天黑已經算過了（小型魚）, x [其他詞條], r 1 魚缸裡出生的 }。
   大隻、異色、金色、發白光寫在 k 裡（跟釣到的一樣，用魚自己的稱呼），其他詞條寫在 x。想調整機率和價格，改這裡就好 */
const FRY = (() => {
'use strict';
const T = GARDEN.TRAITS, FISH = LIFE.FISH, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), INK = '#2a1a1f';
// 兩隻都吃飽時，隔天生小魚的機率：小型魚、中型魚、大型魚
const BIRTH = { small: 1, mid: .7, big: .4 };
const GROW = { small: [1, 1], mid: [1, 2], big: [3, 5] }; // 吃飽幾天長大：[幼魚, 半大]。小型魚天黑也算一次，所以最快一天就長大
// 爸媽有的詞條，小魚得到的機率，越值錢越低：[價格幾倍以內, 機率]
const HEIR = [[3, .5], [6, .3], [10, .2], [16, .1], [Infinity, .05]], heir = t => HEIR.find(([x]) => ODDS[t][1] <= x)[1];
// 詞條：[吃作物得到的機率, 價格幾倍]。前一天吃的全是有這個特性的作物，就是這個機率；只吃一部分就照比例算。爸媽有的看上面的 HEIR；
// 釣魚會有的四種（大隻、異色、金色、發白光），爸媽沒有也可能出現，機率跟釣魚一樣（life.js 的 GRADE）
const all = (list, v) => Object.fromEntries(list.split(' ').map(t => [t, v]));
const KINDS = {
  size: { big: [.3, 2], mini: [.25, 1.5], titan: [.12, 3] },
  color: { ...all('jade azure rose coral lemon mint choco peachy ruby lilac amber', [.25, 2]), ...all('violet snow ink teal', [.18, 3]), alt: [.15, 4], shadow: [.1, 5] },
  shape: { twin: [.2, 2], ...all('square round gem', [.15, 3]), cloud: [.12, 4], heart: [.08, 5], ...all('moon cat', [.06, 6]), star: [.04, 9] },
  metal: { silver: [.12, 5], gold: [.06, 8], rainbow: [.02, 25] },
  magic: { ice: [.15, 4], fire: [.15, 4], bolt: [.07, 10], holy: [.03, 16] },
};
const ODDS = Object.assign({}, ...Object.values(KINDS)), kindOf = t => Object.keys(KINDS).find(n => has(KINDS[n], t)), GRADES = Object.keys(LIFE.GRADE), fromCrop = t => t === 'giant' ? 'big' : t;
const WEIGH = { mini: [.35, .6], big: [2, 3], titan: [3.2, 4.2] }, SMALL = [.2, .5]; // 體型的重量倍數；幼魚和半大的魚是成魚的幾成重
const sort = LIFE.sort, traits = q => [...(LIFE.GRAND[q.k] ? LIFE.GRAND[q.k].grade.split('_') : []), ...(q.x || [])], grown = q => q.z === undefined, mass = q => (q.w || FISH[sort(q.k)].kg) * (grown(q) ? 1 : SMALL[q.z]), need = q => GROW[LIFE.sizeOf(q.k)][q.z ? 1 : 0], quick = q => q.z !== undefined && LIFE.sizeOf(q.k) === 'small'; // need：吃飽幾天會長到下一個階段。quick：小型魚天黑的時候也會長大
const grow = q => { delete q.n; if (q.z) delete q.z; else q.z = 1; }; // 長到下一個階段
const make = (s, list) => { const g = GRADES.filter(t => list.includes(t)).join('_'), x = list.filter(t => !GRADES.includes(t)); return { k: s + (g ? '_' + g : ''), ...(x.length ? { x } : {}) }; };
const shareOf = (q, t) => { const e = q.s; return !e || !e[2] ? 0 : Math.min(1, Object.entries(e[2]).reduce((a, [c, n]) => a + (fromCrop(c) === t ? n : 0), 0) / e[1]); }; // 肚子裡的作物，有這個特性的佔多少
const chance = (a, b, t) => traits(a).includes(t) || traits(b).includes(t) ? heir(t) : 1 - (1 - ODDS[t][0] * (shareOf(a, t) + shareOf(b, t)) / 2) * (1 - (GRADES.includes(t) ? LIFE.GRADE[t].odds : 0));
function baby(a, b) { // 生一隻。大小、顏色、形狀、金屬各留最值錢的一個，魔法可以都有
  const got = Object.keys(ODDS).filter(t => Math.random() < chance(a, b, t)), keep = got.filter(t => kindOf(t) === 'magic' || !got.some(o => o !== t && kindOf(o) === kindOf(t) && (ODDS[o][1] > ODDS[t][1] || ODDS[o][1] === ODDS[t][1] && pick(o) > pick(t)))), s = sort(a.k), size = keep.find(t => WEIGH[t]), [lo, hi] = size ? WEIGH[size] : [1, 1];
  order = null; return { ...make(s, keep), w: +(FISH[s].kg * (.75 + Math.random() * .5) * (lo + Math.random() * (hi - lo))).toPrecision(3), z: 0, r: 1 };
}
let order = null; const pick = t => { order = order || {}; return order[t] = order[t] || Math.random(); }; // 一樣值錢的，隨機留一個
function clean(q) { // 存檔和家人傳來的資料
  const kinds = traits({ k: q.k }).map(kindOf).filter(n => n !== 'magic'), x = (Array.isArray(q.x) ? q.x : []).filter((t, i, l) => { if (typeof t !== 'string' || !has(ODDS, t) || GRADES.includes(t) || l.indexOf(t) !== i) return false; const n = kindOf(t); if (n === 'magic') return true; if (kinds.includes(n)) return false; kinds.push(n); return true; });
  return { ...(x.length ? { x } : {}), ...(q.z === 0 || q.z === 1 ? { z: q.z, ...(Number.isInteger(q.n) && q.n > 0 && q.n < 9 ? { n: q.n } : {}) } : {}), ...(q.z !== undefined && Number.isInteger(q.u) ? { u: q.u } : {}), ...(q.r === 1 ? { r: 1 } : {}) };
}
const cleanPets = d => (Array.isArray(d) ? d : []).filter(q => q && typeof q === 'object' && typeof q.k === 'string' && has(LIFE.CATCH, q.k)).slice(0, PETS).map(q => ({ k: q.k, w: typeof q.w === 'number' && q.w > 0 && q.w < 1e4 ? q.w : FISH[sort(q.k)].kg, ...clean({ ...q, r: 1 }), ...(q.l ? { l: 1 } : {}) }));
const PETS = 60; // 背包最多放幾隻養出來的魚
const comboOf = q => { const l = traits(q).map(t => t === 'big' ? 'giant' : t); return GARDEN.comboOf(l); };
function name(q) { // 組合的名字 + 其他詞條 + 魚名。大隻、異色、金色、發白光用這種魚自己的稱呼
  const s = sort(q.k), c = comboOf(q), used = c ? GARDEN.COMBOS[c].need.map(fromCrop) : [], l = traits(q).filter(t => !used.includes(t)); if (!q.x && !c) return LIFE.CATCH[q.k].name;
  const list = [...(c ? [GARDEN.COMBOS[c].name] : []), ...l.map(t => GRADES.includes(t) ? LIFE.word(s, t) : T[t].name), FISH[s].name]; return EN ? list.map((t, i) => i ? t.toLowerCase() : t).join(' ') : list.join('');
}
const price = q => { const s = sort(q.k), full = traits(q).reduce((a, t) => a * ODDS[t][1], FISH[s].price); return Math.max(1, full * (q.r && FISH[s].price >= 100 ? .5 : 1) * (grown(q) ? 1 : SMALL[q.z])); }; // 養出來的賣半價，原本不到 100$ 的魚不打折；還沒長大的照體重少賣

/* ---------- 過了一天：吃飽的長大，兩隻同種的成魚都吃飽就有機會生小魚 ---------- */
function mates(t, f, n) { // 第 n 天吃飽過的成魚，同一種的兩隻一對。同一天怎麼算都是同樣的配對，所以頭上有愛心的就是會生的那一對
  const adult = {}; f.forEach((q, i) => { if (q.d === n && grown(q)) (adult[sort(q.k)] = adult[sort(q.k)] || []).push([ART.hash(i, n % 9973, 43), q]); });
  return Object.entries(adult).flatMap(([s, l]) => { if (LIFE.noRoom(t, f, s)) return []; l.sort((a, b) => a[0] - b[0]); return Array.from({ length: l.length >> 1 }, (_, i) => [l[i * 2][1], l[i * 2 + 1][1]]); });
}
function day(t, f, n) { // 第 n 天過完了。回傳出生的小魚
  const born = [], pairs = mates(t, f, n); f.forEach(q => { if (q.d !== n || grown(q)) return; q.n = (q.n || 0) + 1; if (q.n >= need(q)) grow(q); });
  pairs.forEach(([a, b]) => { const s = sort(a.k); if (Math.random() < BIRTH[LIFE.sizeOf(s)] && !LIFE.noRoom(t, f, s)) { const q = baby(a, b); f.push(q); born.push(q); } });
  return born;
}

/* ---------- 詞條的樣子：眼睛、花紋和尾巴留著，形狀只換身體 ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => { const q = hex(c); return q[0] * .3 + q[1] * .59 + q[2] * .11; };
const INSIDE = { // 形狀的範圍，-1 到 1
  square: (x, y) => Math.abs(x) < .95 && Math.abs(y) < .95, heart: (x, y) => { const a = x * 1.16, b = -y * 1.12 + .14; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0; }, round: (x, y) => Math.hypot(x, y) < 1 && Math.hypot(x - .22, y) > .34, gem: (x, y) => Math.abs(x) + Math.abs(y) < 1.05,
  cloud: (x, y) => [[-.55, .2, .5], [.55, .2, .5], [-.2, -.4, .56], [.35, -.3, .5], [0, .4, .55]].some(([a, b, r]) => Math.hypot(x - a, y - b) < r), moon: (x, y) => Math.hypot(x, y) < 1.05 && Math.hypot(x - .12, y + .72) > .74, star: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, -y), t = Math.abs(((a / (Math.PI * .4)) % 1 + 1.5) % 1 - .5) * 2; return r < .56 + (1 - t) * .62; },
};
function shape(info, f) {
  const { px, W, H, eyes, zone, tailX } = info; if (!f || f === 'twin') return info; const P = 8, w = W + P * 2, h = H + P * 2, at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? px[y * W + x] : null, out = Array(w * h).fill(null), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = c; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[(y + P) * w + x + P] = at(x, y); let [cx, cy, rx, ry, tip] = zone; const two = eyes.length > 1;
  if (f === 'cat') { const e = eyes[0], mid = two ? (eyes[0][0] + eyes[1][0] + 3) / 2 : e[0] + 3, topAt = x => { for (let y = 0; y < H; y++) if (at(Math.round(x), y)) return y; return e[1]; };
    for (const d of two ? [-5, 5] : [-1, 6]) { const X = Math.round(mid + d) + P, ty = Math.max(Math.min(topAt(mid + d), e[1] - 1), e[1] - 8) + P + 1, at2 = Math.round(two ? mid + d : mid + 6), col = [1, 2, 3, 4, 5].map(n => at(at2, topAt(at2) - 1 + n)).find(q => q && q !== INK && q !== '#ffffff') || '#888888'; for (let j = 0; j < 6; j++) for (let i = -Math.floor((5 - j) / 2); i <= Math.floor((5 - j) / 2); i++) set(X + i, ty - j, i === 0 && j < 3 ? '#ff9cac' : col); }
    return { px: out, W: w, H: h, eyes: eyes.map(([a, b, c]) => [a + P, b + P, c]), zone: [cx + P, cy + P, rx, ry], tailX: tailX && tailX + P }; }
  if (!tip) ry = Math.max(ry, rx * .78); if (f === 'star' || f === 'gem') ry *= 1.18; const keep = new Map(); eyes.forEach(([ex, ey, t]) => { for (let j = 0; j < t + 2; j++) for (let i = -2; i < 4; i++) { const q = at(ex + i, ey + j); if (j < t ? i >= 0 && i < 3 : q === '#ff9c8c') keep.set((ex + i) + ',' + (ey + j), q); } });
  const x1 = tailX || cx + rx, body = (x, y) => INSIDE[f]((x + .5 - cx) / rx, (y + .5 - cy) / ry), src = (x, y) => { // 這一格要用原本哪裡的顏色
    if (!tip) for (let s = .96; s > 0; s -= .05) { const a = Math.floor(cx + (x - cx) * s), b = Math.floor(cy + (y - cy) * s * .8); if (keep.has(a + ',' + b)) continue; const q = at(a, b); if (q && q !== INK) return q; }
    const v = Math.max(-1, Math.min(1, (y - cy) / ry)), col = Math.round(cx - 3), l = []; for (let j = 0; j < H; j++) { const q = at(col, j); if (q && q !== INK) l.push(q); } return l[Math.min(l.length - 1, Math.floor((v + 1) / 2 * l.length))] || '#999999'; };
  if (!tip) for (let y = -P; y < H + P; y++) for (let x = -P; x < W + P; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (tailX ? x < x1 && x >= cx - rx - (y < cy - ry * .75 ? -5 : 1) : u * u + v * v < 1) set(x + P, y + P, null); }
  for (let y = -P; y < H + P; y++) for (let x = -P; x < W + P; x++) if (body(x, y)) set(x + P, y + P, f === 'cloud' && (y - cy) / ry < -.45 ? '#ffffff' : src(x, y));
  if (tailX) for (let y = Math.round(cy) - 2; y <= cy + 2; y++) { const c = at(x1, y) || at(x1 + 1, y); if (c) for (let x = x1 - 1; x > cx && !out[(y + P) * w + x + P]; x--) set(x + P, y + P, c); }
  const point = f === 'gem' || f === 'star', mv = two || tip || !tailX ? [0, 0] : [point || f === 'moon' ? 3 : f === 'heart' ? 1 : 0, point || f === 'moon' ? 2 : 0]; keep.forEach((c, k) => { const [a, b] = k.split(',').map(Number); if (c) set(a + P + mv[0], b + P + mv[1], c); });
  return { px: out, W: w, H: h, eyes: eyes.map(([a, b, c]) => [a + P + mv[0], b + P + mv[1], c]), zone: [cx + P, cy + P, rx, ry], tailX: tailX && tailX + P };
}
function tint(info, s, c, m, white) { // 照深淺換成詞條的顏色；金屬和顏色都有就一條一條交錯
  if (!c && !m && !white) return info; let { px } = info; const { W, eyes } = info, safe = (x, y) => eyes.some(([a, b, t]) => x >= a && x < a + 3 && y >= b && y < b + t), ls = px.filter(q => q && q !== INK).map(lum).sort((a, b) => a - b), cut = [.16, .46, .8].map(q => ls[Math.floor(q * ls.length)]);
  const alt = c === 'alt' && (() => { const d = new Uint8ClampedArray(px.length * 4); px.forEach((q, i) => { if (q) { d.set(hex(q), i * 4); d[i * 4 + 3] = 255; } }); const to = LIFE.altered(d, s); return i => '#' + to(i * 4).map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join(''); })();
  px = px.map((q, i) => { const x = i % W, y = Math.floor(i / W); if (!q || q === INK || safe(x, y)) return q; const l = lum(q), n = l > 232 ? 3 : l <= cut[0] ? 0 : l <= cut[1] ? 1 : l <= cut[2] ? 2 : 3, metal = m && (!c || (x + y) % 8 < 4);
    if (metal) return m === 'rainbow' ? `hsl(${((x + y * .6) / 30) % 1 * 360} 88% ${[42, 54, 68, 86][n]}%)` : T[m].pal[(x - y + 90) % 13 === 0 ? 3 : n]; return !c ? ['#8a7ac8', '#c8c0f4', '#f4f0ff', '#ffffff'][n] : alt ? alt(i) : T[c].pal[n]; });
  return { ...info, px };
}
const EDGE = { fire: (x, y) => y % 3 ? '#ff8a2a' : '#ffc94a', ice: (x, y) => (x + y) % 3 ? '#a8e4ff' : '#ffffff', bolt: (x, y) => (x + y) % 3 ? '#ffe14a' : '#8f74ff', holy: () => '#fff3b0' };
function outline({ px, W, H, thin }, gap = 0) { const w0 = W - gap * 2, wall = (x, y) => on(x, y) && !(thin && x >= gap && x < W - gap && thin.has((y - gap) * w0 + x - gap)); const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[y * W + x], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = on(x, y) || (wall(x - 1, y) || wall(x + 1, y) || wall(x, y - 1) || wall(x, y + 1) ? INK : null); if (q) { c.fillStyle = q; c.fillRect(x, y, 1, 1); } } return cv; }
function trim(cv) { // 去掉四周的空白，留 1 格
  const { width: w, height: h } = cv, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; let a = w, b = h, x2 = 0, y2 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { a = Math.min(a, x); x2 = Math.max(x2, x); b = Math.min(b, y); y2 = Math.max(y2, y); }
  const out = document.createElement('canvas'); out.width = x2 - a + 1; out.height = y2 - b + 1; out.getContext('2d', { willReadFrequently: true }).drawImage(cv, -a, -b); return out;
}
function draw(s, list, bare) { // bare：島上的小圖，不畫火焰和冰柱
  const is = n => list.find(t => kindOf(t) === n), f = is('shape'), g = bare ? [] : list.filter(t => kindOf(t) === 'magic'), cb = !bare && comboOf(make(s, list)), base = FINE.pic(s).info, info = tint({ ...shape(base, f), thin: base.thin }, s, is('color'), is('metal'), list.includes('holy')), im = outline(info, (info.W - base.W) / 2), { eyes, zone } = info;
  const P = g.length || cb ? 12 : 2, off = f === 'twin' ? [11, 9] : [0, 0], w = im.width + P * 2 + off[0], h = im.height + P * 2 + off[1], cv = document.createElement('canvas'); cv.width = w; cv.height = h; const q = cv.getContext('2d', { willReadFrequently: true }); if (f === 'twin') q.drawImage(im, P + off[0], P); q.drawImage(im, P, P + off[1]); const X = P, Y = P + off[1];
  if (g.length || cb) {
    const src = q.getImageData(0, 0, w, h).data, full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 0, dot = (x, y, c, a = 1, b = 1) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), a, b); }, H0 = ART.hash, top = x => { for (let y = 0; y < h; y++) if (full(x, y)) return y; return -1; }, bot = x => { for (let y = h - 1; y >= 0; y--) if (full(x, y)) return y; return -1; }, near = (x, y) => eyes.some(([a, b, t]) => x >= a + X - 1 && x < a + X + 4 && y >= b + Y - 1 && y < b + Y + t + 2);
    if (g.length) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!full(x, y) && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) dot(x, y, EDGE[g[Math.floor((x + y) / 4) % g.length]](x, y));
    if (g.includes('ice')) { for (let x = 0; x < w; x++) { const t = top(x); if (t < 0) continue; for (let j = 1; j < 2 + H0(x >> 1, 3, 91) * 5; j++) if (full(x, t + j) && !near(x, t + j)) dot(x, t + j, j === 1 ? '#ffffff' : (x + j) % 2 ? '#c8f0ff' : '#9cdcff'); } for (let x = P; x < w; x += 5) { const y = bot(x); if (y > 0) { dot(x - 1, y + 1, '#d8f6ff', 2, 2); dot(x - 1, y + 3, '#ffffff', 1, 1 + x % 2); } }
      const a = Math.round(zone[0] + X + 3), b = Math.round(zone[1] + Y + 1); for (const [u, v] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [0, 1], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) if (full(a + u, b + v) && !near(a + u, b + v)) dot(a + u, b + v, '#ffffff'); }
    if (g.includes('fire')) { for (let x = P + 7; x < w; x += 3) { const y = top(x); if (y < 0) continue; const n = 2 + Math.floor(H0(x, 1, 93) * 4); dot(x, y - n, '#ffc94a', 1, n + 1); dot(x - 1, y - n + 2, '#ff6a1f', 1, n - 1); dot(x + 1, y - n + 2, '#ff6a1f', 1, n - 1); } let r = 0; for (let x = 0; x < w; x++) if (top(x) >= 0) r = x; for (let y = 0; y < h; y++) { let x = w - 1; while (x >= 0 && !full(x, y)) x--; if (x < r - 7 || x < 0 || y % 2) continue; const n = 3 + Math.floor(H0(y, 2, 93) * 6); dot(x + 1, y, '#ff6a1f', n); dot(x + 1, y, '#ffc94a', Math.max(1, n - 3)); } }
    if (g.includes('bolt')) { const a = zone[0] + X + 2, b = zone[1] + Y - 5; for (const [u, v, n] of [[3, 0, 3], [2, 1, 3], [1, 2, 3], [0, 3, 6], [2, 4, 3], [1, 5, 3], [0, 6, 3], [0, 7, 1]]) for (let i = -1; i <= n; i++) if (full(a + u + i, b + v) && !near(a + u + i, b + v)) dot(a + u + i, b + v, i < 0 || i === n ? '#6a48c8' : v < 3 ? '#fffbd0' : '#ffe14a'); for (const [x, y, d] of [[X - 3, zone[1] + Y - 10, 1], [X + im.width + 1, zone[1] + Y + 6, -1], [X + im.width * .6, Y - 6, 1]]) for (const [u, v] of [[2, 0], [1, 1], [0, 2], [1, 2], [2, 2], [1, 3], [0, 4]]) dot(x + u * d, y + v, v < 3 ? '#fffbd0' : '#ffe14a'); }
    if (g.includes('holy')) { const e = eyes.length > 1 ? (eyes[0][0] + eyes[1][0] + 3) / 2 : eyes[0][0] + 3, cx = Math.round(e + X), y = Math.max(2, top(cx) - 5), r = 5; dot(cx - r + 1, y - 1, '#ffe97a', r * 2 - 1); dot(cx - r + 1, y + 1, '#e8b830', r * 2 - 1); dot(cx - r, y, '#ffe97a'); dot(cx + r, y, '#ffe97a'); for (const [a, b] of [[X + im.width * .55, Y - 3], [X + im.width, Y + 4], [X + im.width * .7, Y + im.height + 2]]) { dot(a, b - 1, '#fff6c0', 1, 3); dot(a - 1, b, '#fff6c0', 3, 1); dot(a, b, '#ffffff'); } }
    if (cb) { const [a, b] = GARDEN.COMBOS[cb].pal; for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + .5, x = X + im.width / 2 + Math.cos(t) * (im.width * .5 + 4), y = Y + im.height / 2 + Math.sin(t) * (im.height * .42 + 4); dot(x - 1, y, i % 2 ? a : b, 3, 1); dot(x, y - 1, i % 2 ? a : b, 1, 3); dot(x, y, '#ffffff'); } }
  }
  return trim(cv);
}
const scale = q => (grown(q) ? 1 : [.55, .78][q.z]) * (traits(q).includes('mini') ? .75 : traits(q).includes('titan') ? 1.2 : 1); // 幼魚、半大的魚和特別體型畫多大
const drawn = new Map(), keep2 = (id, fn) => { if (!drawn.has(id)) { if (drawn.size > 120) drawn.delete(drawn.keys().next().value); drawn.set(id, fn()); } return drawn.get(id); };
const plain = q => !q.x && !comboOf(q), pic = q => plain(q) ? LIFE.PICS[q.k] : keep2(q.k + '|' + q.x, () => draw(sort(q.k), traits(q))); // 看得清楚的圖
const fine = q => plain(q) ? LIFE.fine(q.k) : FINE.large(pic(q)), wide = q => plain(q) ? 1 : pic(q).width / LIFE.PICS[sort(q.k)].width; // 魚缸裡放大的圖；火焰和冰柱多出來的寬度是原圖的幾倍
const mini = (q, w) => { if (plain(q)) return LIFE.mini(q.k, w); const g = traits(q).filter(t => kindOf(t) === 'magic'), n = keep2(`${q.k}|${q.x}|bare`, () => draw(sort(q.k), traits(q), true)); return LIFE.mini(`${q.k}|${q.x}`, w, n, g.length ? EDGE[g[0]](1, 1) : undefined); }; // 島上的小圖：只看得出顏色、形狀和邊
const icon = q => { const im = pic(q); return keep2('url' + q.k + '|' + q.x, () => im.toDataURL()); };
return { BIRTH, KINDS, ODDS, PETS, SMALL, traits, kindOf, grown, mass, need, quick, grow, chance, baby, clean, cleanPets, comboOf, name, price, day, mates, scale, pic, fine, wide, mini, icon, draw };
})();

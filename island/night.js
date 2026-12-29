/* 夜間生物：島上天黑以後才出現，天亮就離開。蝙蝠、貓頭鷹、螢火蟲和大章魚怪。
   會發光的水母和魚跟其他海洋生物放在一起，在 sea.js。 */
const NIGHT = (() => {
'use strict';
const { sprite, flip, R, blob, ball, line } = ART.tools, INK = '#1d1830', both = im => [im, flip(im)]; // [朝右, 朝左]
const hash = ART.hash, MIN = 60e3;

/* ---------- 想調整出現的機率，改這裡 ---------- */
const BATS = { wait: [18e3, 50e3], group: [3, 6], most: 8 };        // 每隔多久飛過一群、一群幾隻
const OWL = .035;                                                  // 每棵樹上有貓頭鷹的機率，每天晚上換位置
const FLY = .022;                                                  // 每格草地有螢火蟲的機率
const KRAKEN = { every: 20 * MIN, odds: .25, cycle: 30e3 };        // 每 20 分鐘看一次，odds 是出現的機率。用時間算，所以家人會看到同一隻

/* ---------- 圖 ---------- */
const BAT = ['#4b3a6b', '#6f5a96', '#9a86c0'];
const bat = [-1, 0, 1].map(up => both(sprite(26, 18, () => { // 翅膀往上、平、往下
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const y = 9 - up * i * .55 - Math.sin(i / 10 * Math.PI) * 1.5, h = Math.max(1.5, 5 - i * .35) + (i % 3 === 0 ? 1.5 : 0); R(13 + s * (2 + i) - (s < 0 ? 1 : 0), y, 1, h, i % 3 === 0 ? BAT[0] : BAT[1]); R(13 + s * (2 + i) - (s < 0 ? 1 : 0), y, 1, 1, BAT[2]); }
  ball(12.5, 10, 2.6, 3.4, [BAT[0], BAT[1], BAT[2], BAT[2]]); R(10, 5, 1, 3, BAT[1]); R(14, 5, 1, 3, BAT[1]); R(11, 8, 1, 1, '#ffe14a'); R(14, 8, 1, 1, '#ffe14a');
}, INK)));
const OW = ['#5b3b22', '#8a6038', '#b98a54', '#e3bd84'];
const owl = [0, 1, 2].map(f => both(sprite(18, 22, () => { // 0 睜眼，1 閉眼，2 轉頭
  ball(9, 13, 6, 7, OW); ball(9, 7, 6, 5, OW); R(3, 1, 2, 3, OW[1]); R(13, 1, 2, 3, OW[1]); for (let y = 12; y < 18; y += 2) for (let x = 6 + (y / 2) % 2; x < 12; x += 2) R(x, y, 1, 1, '#f6e2b8');
  R(3, 11, 2, 7, OW[0]); R(13, 11, 2, 7, OW[0]); const d = f === 2 ? 2 : 0;
  for (const x of [5, 10]) { if (f === 1) { R(x + d, 7, 3, 1, INK); continue; } R(x - 1 + d, 5, 4, 4, '#f6e2b8'); R(x + d, 5, 3, 3, '#ffd23f'); R(x + 1 + (f === 2 ? 1 : 0), 6, 1, 2, INK); }
  R(8 + d, 8, 2, 2, '#e8952c'); R(6, 19, 2, 2, '#e8952c'); R(10, 19, 2, 2, '#e8952c');
}, INK)));
const OCT = ['#5e1f4e', '#96305f', '#c94f78', '#f290a4'];
const head = [0, 1].map(f => sprite(66, 58, () => { // 1 是眨眼。大頭往上鼓，兩顆發光的眼睛
  ball(33, 24, 25, 22, OCT); ball(33, 42, 20, 13, OCT); for (const [x, y, r] of [[22, 11, 3], [38, 8, 2], [46, 17, 3], [28, 19, 2], [15, 22, 2]]) blob(x, y, r, r * .8, OCT[3]);
  for (const x of [21, 45]) { if (f) { R(x - 6, 35, 12, 2, INK); continue; } ball(x, 35, 7, 6, ['#d99a1f', '#ffd23f', '#fff08a', '#fffbd0']); R(x - 1, 30, 3, 10, INK); R(x + 2, 31, 2, 2, '#ffffff'); }
  line(13, 25, 27, 30, '#2a0f2c', 2); line(39, 30, 53, 25, '#2a0f2c', 2); blob(33, 46, 3, 2.4, OCT[0]);
}, '#2a0f2c'));
const ARM = 8, arm = Array.from({ length: ARM }, (_, f) => both(sprite(36, 56, () => { // 一條觸手，底部在水面，會左右擺
  const p = f / ARM * Math.PI * 2; let x = 0, tip = 0;
  for (let i = 0; i < 54; i++) { const t = i / 53, w = 8 * (1 - t) ** .8 + 2; x = 15 + Math.sin(t * 2.6 + Math.sin(p) * .55) * 11 * t + Math.cos(p) * 3 * t * t + (t > .75 ? (t - .75) * 26 : 0); const y = 55 - i + (t > .82 ? (t - .82) * 40 : 0); R(x - w / 2, y, w, 1, OCT[1]); R(x - w / 2, y, w * .35, 1, OCT[2]); R(x + w / 2 - 1, y, 1, 1, OCT[0]); if (i % 5 === 1 && w > 3) { R(x + w / 2 - 3, y, 2, 2, OCT[3]); } tip = y; }
  blob(x, tip, 2, 2, OCT[2]);
}, '#2a0f2c')));
const foam = [0, 1].map(f => sprite(80, 10, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; R(40 + Math.cos(a) * (35 + f * 3), 5 + Math.sin(a) * 3.4, 4 - (i + f) % 3, 1, (i + f) % 2 ? '#dff5fc' : '#9fd8f0'); } }));

const ripple = [0, 1].map(f => sprite(18, 4, () => { R(1 + f, 1, 6, 1, '#dff5fc'); R(10 - f, 1, 6, 1, '#9fd8f0'); R(4 - f, 3, 10 + f, 1, '#dff5fc'); }));

/* ---------- 出現在哪裡 ---------- */
const night = () => CLOCK.night(), number = () => Math.round((Date.now() + CLOCK.left()) / 36e5); // 今天晚上的編號：同一個晚上都一樣
let trees = [], shore = [], bats = [], batWait = 4000, clock = 0;
function start(o) { trees = o.trees; shore = o.shore; }
const owlIn = o => night() && hash(Math.round(o.x * 2), Math.round(o.y * 2), 900 + number() % 97) < OWL;
const owlAt = o => [o.x, o.y - o.img.height / 16 + 1.1];
const kraken = { turn: -1, away: true, x: 0, y: 0, where: '' };
const SPREAD = Array.from({ length: 11 * 9 }, (_, i) => [i % 11 - 5, Math.floor(i / 11) - 6]); // 觸手會佔到的範圍，不能碰到碼頭
const openSea = (x, y) => [[0, 0, -4], [-3.4, 0, -2.6], [3.4, 0, -2.6], [0, 1.6, -2.4], [0, -3, -2.4]].every(([a, b, d]) => WORLD.at(WORLD.COAST, Math.floor(x + a), Math.floor(y + b), 9) < d) && !SPREAD.some(([a, b]) => WORLD.onBridge(Math.floor(x + a), Math.floor(y + b))) && !WORLD.BOATS.some(([a, b]) => Math.abs(a - x) < 8 && Math.abs(b - y) < 6) && !WORLD.SEABED.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 3);
function lair(n) { // 找一個從岸邊看得到的海面
  for (let i = 0; i < 80; i++) {
    const [a, b] = shore[Math.floor(hash(n, i, 821) * shore.length)];
    for (let r = 5; r < 8; r += .5) for (let k = 0; k < 16; k++) { const w = k * Math.PI / 8, x = a + Math.cos(w) * r, y = b + Math.sin(w) * r; if (openSea(x, y)) return [x, y]; }
  }
  return null;
}
function tickKraken(tell) { // 每 20 分鐘換一次；tell(方向) 在剛出現時叫一次
  const n = Math.floor(Date.now() / KRAKEN.every), dark = night(), key = dark ? n : -2; if (kraken.turn === key) return; kraken.turn = key;
  const at = dark && hash(n % 9973, 5, 820) < KRAKEN.odds ? lair(n % 9973) : null; kraken.away = !at; if (!at) return; [kraken.x, kraken.y] = at;
  const dx = (kraken.x - WORLD.X0) / WORLD.W - .5, dy = (kraken.y - WORLD.Y0) / WORLD.H - .5; kraken.where = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? L('西邊') : L('東邊')) : (dy < 0 ? L('北邊') : L('南邊')); tell(kraken.where);
}
const rise = () => { const p = (Date.now() % KRAKEN.cycle) / 1000; return p < 3 ? p / 3 : p < 24 ? 1 : p < 27 ? (27 - p) / 3 : 0; }; // 浮上來、待一陣子、沉下去

const rand = (a, b) => a + Math.random() * (b - a);
function update(dt, me, cam, hw, hh, wet) { // 蝙蝠從畫面外飛過去
  clock += dt;
  if ((batWait -= dt) < 0) {
    batWait = rand(...BATS.wait);
    if (night() && !wet && !bats.length) { const dir = Math.random() < .5 ? 1 : -1, y = cam.y + rand(-hh * .7, hh * .5), n = Math.floor(rand(BATS.group[0], BATS.group[1] + 1)); for (let i = 0; i < Math.min(n, BATS.most); i++) bats.push({ x: cam.x - dir * (hw + 1.5 + i * 1.1 + Math.random()), y: y + rand(-1.8, 1.8), dir, seed: Math.random() * 9, v: rand(.0042, .0056) }); }
  }
  bats = bats.filter(b => { b.x += b.dir * b.v * dt; b.y += Math.sin(clock / 420 + b.seed) * dt * .0016; return Math.abs(b.x - cam.x) < hw + 12 && Math.abs(b.y - cam.y) < hh + 12; });
}
// 放進要畫的東西裡：things 是 [前後順序, 畫的函式]
function draw(things, view, t, me, { stamp, part, alpha, shadow, calm, gone }) {
  const [x1, y1, x2, y2] = view;
  bats.forEach(b => things.push([b.y + 60, () => { shadow(b.x, b.y + 2.6, 4, 1); stamp(bat[calm ? 1 : [0, 1, 2, 1][Math.floor(t / 70 + b.seed) % 4]][b.dir < 0 ? 1 : 0], b.x, b.y); }]));
  if (!night()) return;
  trees.forEach(o => { if (o.x < x1 - 2 || o.x > x2 + 2 || o.y < y1 - 1 || o.y > y2 + 9 || !owlIn(o) || gone(o)) return; const [x, y] = owlAt(o), near = Math.hypot(me.x - x, me.y - y) < 6, k = Math.floor(t / 1000 + (o.x - WORLD.X0) * 7); /* 島的西邊 x 是負的，要先變成正數，不然會找不到圖 */ things.push([o.y + .01, () => stamp(owl[!calm && t % 4100 < 160 ? 1 : near ? 0 : [0, 2, 0, 1][Math.floor(k / 3) % 4]][(near ? me.x < x : k % 12 > 6) ? 1 : 0], x, y)]); });
  const up = rise(); if (kraken.away || kraken.x < x1 - 7 || kraken.x > x2 + 7 || kraken.y < y1 - 3 || kraken.y > y2 + 6) return;
  const { x, y } = kraken, f = i => calm ? i % ARM : Math.floor(t / 170 + i * 2.7) % ARM, limb = (a, b, i, d) => things.push([y + b, () => { part(arm[f(i)][d], x + a, y + b, Math.max(0, Math.min(1, up * 1.35 - (i % 3) * .12))); stamp(ripple[Math.floor(t / 400 + i) % 2], x + a + (d ? .15 : -.15), y + b + .1); }]);
  if (!up) { things.push([y, () => { alpha(.7); stamp(foam[Math.floor(t / 400) % 2], x, y + .3); alpha(1); }]); return; } // 沉下去的時候，海面還在冒泡
  limb(-1.5, -.8, 1, 1); limb(1.6, -.8, 2, 0); limb(-3, -.2, 3, 1); limb(3.1, -.2, 4, 0);
  things.push([y, () => part(head[!calm && t % 5200 < 180 ? 1 : 0], x, y + (calm ? 0 : Math.sin(t / 900) * .08), Math.min(1, up * 1.1))]);
  limb(-2.3, .6, 5, 1); limb(2.4, .6, 6, 0); things.push([y + .7, () => stamp(foam[Math.floor(t / 400) % 2], x, y + .75)]);
}
function lights(view, t, wet, calm) { // 晚上會發光的地方：[x, y, 半徑, 顏色, 亮度]
  if (!night()) return []; const [x1, y1, x2, y2] = view, out = [];
  if (!wet) for (let y = Math.floor(y1); y < y2; y++) for (let x = Math.floor(x1); x < x2; x++) {
    if (hash(x, y, 910) > FLY || WORLD.at(WORLD.TYPE, x, y) !== 'G') continue; const s = hash(x, y, 911) * 99, k = calm ? 0 : t, a = calm ? .8 : Math.max(0, Math.sin(k / 900 + s)); if (a < .05) continue;
    out.push([x + .5 + Math.sin(k / 2100 + s) * 1.3, y - .3 + Math.sin(k / 1500 + s * 2) * .7, .5, '205,255,110', a, true]);
  }
  if (!kraken.away && rise() > .8 && (calm || t % 5200 > 180)) for (const d of [-.75, .75]) out.push([kraken.x + d, kraken.y - 1.45, 1.3, '255,215,70', .75]);
  return out;
}
function find(x, y, gone) { // 點到了哪一種
  if (bats.some(b => Math.hypot(b.x - x, b.y - .5 - y) < 1)) return { say: L('是蝙蝠！牠們天黑才出來找蟲吃。'), sound: 'bat' };
  if (!night()) return null;
  if (!kraken.away && rise() > .3 && Math.abs(x - kraken.x) < 3.8 && y < kraken.y + 1 && y > kraken.y - 3.4) return { say: L('是大章魚怪！牠揮揮觸手，好像在跟你打招呼。'), sound: 'kraken' };
  return trees.some(o => { if (Math.abs(o.x - x) > .7 || !owlIn(o) || gone(o)) return false; const b = owlAt(o)[1]; return y < b + .1 && y > b - 1.5; }) ? { say: L('貓頭鷹轉過頭來看你：「咕——咕——」'), sound: 'owl' } : null;
}
return { BATS, OWL, FLY, KRAKEN, kraken, start, tickKraken, rise, update, draw, lights, find, owlIn, owlAt, get bats() { return bats; }, set batWait(v) { batWait = v; } };
})();

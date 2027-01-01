/* 魚缸的佈置：底沙、背景和裝飾。
   魚缸上的 deco 是 { s 底沙, b 背景, d: [[裝飾, 左右 0~100, 前後 0~100（越大越靠前）]] }，沒換過的不會有。
   底沙和背景買一次，每個魚缸都能用；裝飾一個一個做，cost 是材料，coins 是島幣 */
const REEF = (() => {
'use strict';
const { sprite, R, blob, ball, line } = ART.tools, INK = '#2a1a1f', own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const MAX = { tankS: 3, tankM: 6, tankL: 12 }; // 每種魚缸最多放幾個裝飾
const SANDS = { // pal 是 [沙, 表面, 深色顆粒, 淺色顆粒]
  yellow: { name: L('黃沙'), coins: 0, pal: ['#d9bd7c', '#f2dea6', '#bd9d5c', '#fff3cf'] },
  white:  { name: L('白沙'), coins: 500, pal: ['#dcdfe2', '#ffffff', '#b9c0c8', '#f6f8fa'] },
  black:  { name: L('黑石'), coins: 1000, pal: ['#3a3d4a', '#5c6070', '#262833', '#7c8296'] },
  pebble: { name: L('彩色碎石'), coins: 2000, pal: ['#8a93a8', '#b4bccc', '#e8708f', '#ffd35c'], mix: ['#e8708f', '#5cc0a0', '#ffd35c', '#6aa8e8', '#ffffff', '#b48ae0'] },
};
const BACKS = { // water 是水從上到下的顏色，glow 是水草後面那些影子的顏色
  blue:   { name: L('藍海'), coins: 0, water: ['#6cc3ea', '#3d92c8', '#17507f'], glow: ['#2b6a92', '#37799f'] },
  reef:   { name: L('珊瑚礁'), coins: 2000, water: ['#7fdcea', '#3fa9c8', '#1f6a90'], glow: ['#b0668c', '#cf86a0'] },
  deep:   { name: L('深海'), coins: 3000, water: ['#2c5f94', '#17386a', '#0a1a3c'], glow: ['#122a54', '#1b3a68'] },
  sunset: { name: L('夕陽'), coins: 5000, water: ['#ffc58a', '#e8806a', '#6a3f7c'], glow: ['#7c4676', '#9a5a80'] },
  stars:  { name: L('星空'), coins: 8000, water: ['#3a3a86', '#23265e', '#12143a'], glow: ['#1c1f50', '#2a2e6a'] },
};
const weed = (p, seed) => sprite(18, 30, () => { for (const [x, n, k] of [[5, 20, 0], [9, 27, 2], [13, 17, 4]]) for (let i = 0; i < n; i++) { const a = x + Math.sin(i * .45 + k + seed) * 1.6; R(a, 28 - i, 2, 1, p[i % 4 === 0 ? 0 : 1]); if (i % 4 === 2) R(a + (i % 8 === 2 ? 2 : -2), 27 - i, 2, 2, p[2]); } }, INK);
const branch = p => sprite(26, 24, () => { for (const [a, b, c, d, w] of [[13, 22, 13, 12, 4], [13, 16, 6, 9, 3], [13, 15, 20, 8, 3], [6, 9, 4, 4, 3], [6, 9, 9, 4, 2], [20, 8, 18, 3, 2], [20, 8, 23, 4, 3], [13, 12, 13, 4, 3]]) { line(a, b, c, d, p[1], w); } for (const [x, y] of [[4, 4], [9, 4], [13, 3], [18, 3], [23, 4]]) { R(x - 1, y - 1, 3, 2, p[2]); R(x - 1, y - 1, 1, 1, '#ffffff'); } R(12, 14, 1, 8, p[2]); R(14, 14, 1, 8, p[0]); }, INK);
const PLANK = ['#4a2f20', '#7a5030', '#a8743f', '#cf9c5c'], ROCK = ['#5a5868', '#7c7a8a', '#a09eac', '#c8c6d2'], GOLD = ['#a8681a', '#e0a42c', '#ffd85a', '#fff4b0'];
const DRAW = {
  weed: () => weed(['#2c7a48', '#3f9a5a', '#74c46a'], 0),
  redweed: () => weed(['#8a2c4a', '#c04a5c', '#f08a7c'], 1.6),
  pinkcoral: () => branch(['#b04878', '#ec7ca8', '#ffb8d0']),
  orangecoral: () => sprite(28, 22, () => { for (const [x, y, r] of [[8, 14, 6], [19, 13, 7], [13, 8, 6]]) { ball(x, y, r, r, ['#b0501c', '#e8803a', '#ffab5c', '#ffd8a0']); for (const [a, b] of [[-2, -1], [1, 1], [2, -3], [-1, 3]]) R(x + a, y + b, 1, 1, '#b0501c'); } R(7, 18, 14, 3, '#b0501c'); }, INK),
  cave: () => sprite(42, 28, () => { ball(12, 18, 11, 11, ROCK); ball(30, 18, 11, 10, ROCK); ball(21, 12, 14, 10, ROCK); R(2, 22, 38, 5, ROCK[1]); blob(21, 21, 8, 8, '#1c2233'); R(13, 21, 16, 6, '#1c2233'); for (const [x, y] of [[9, 12], [29, 9], [34, 18], [18, 5]]) { R(x, y, 3, 1, ROCK[3]); R(x + 1, y + 2, 2, 1, ROCK[0]); } R(4, 20, 3, 3, '#4f9a5a'); R(35, 14, 3, 2, '#4f9a5a'); }, INK),
  drift: () => sprite(44, 24, () => { line(3, 19, 40, 14, PLANK[1], 6); line(3, 17, 40, 12, PLANK[2], 2); line(18, 15, 11, 4, PLANK[1], 3); line(29, 13, 36, 3, PLANK[1], 3); line(28, 13, 35, 3, PLANK[2], 1); line(36, 5, 41, 4, PLANK[1], 2); R(1, 15, 3, 7, PLANK[3]); R(2, 17, 1, 3, PLANK[0]); for (const x of [9, 17, 25, 33]) R(x, 19 - Math.floor(x / 8), 4, 1, PLANK[0]); R(20, 11, 5, 2, '#5dac58'); }, INK),
  shell: () => sprite(20, 17, () => { for (let i = -7; i <= 7; i++) { const h = Math.round(13 * Math.sqrt(1 - (i / 8) ** 2)); R(10 + i, 15 - h, 1, h, Math.abs(i) % 3 === 1 ? '#e89aa8' : i < 0 ? '#ffe4dc' : '#ffcfc8'); } R(6, 13, 9, 3, '#e89aa8'); R(8, 14, 5, 1, '#ffe4dc'); }, INK),
  jar: () => sprite(22, 23, () => { ball(11, 14, 8, 8, ['#7a3c22', '#b0603a', '#d88a58', '#f4bc8c']); R(7, 3, 8, 5, '#b0603a'); R(5, 2, 12, 2, '#d88a58'); R(8, 2, 6, 1, '#4a2418'); for (let x = 5; x < 18; x += 3) { R(x, 12, 2, 1, '#fff0d0'); R(x + 1, 13, 2, 1, '#fff0d0'); } R(2, 6, 2, 5, '#b0603a'); R(2, 5, 5, 2, '#b0603a'); R(18, 6, 2, 5, '#b0603a'); R(15, 5, 5, 2, '#b0603a'); }, INK),
  wreck: () => sprite(72, 44, () => { for (let x = 0; x < 58; x++) { const top = 26 + Math.round(Math.sin(x / 58 * 3) * -1 + (x < 12 ? (12 - x) * -.5 : x > 46 ? (x - 46) * -.7 : 0)), low = 41 - Math.round(Math.max(0, (14 - x) * .8, (x - 48) * .9)); for (let y = top; y < low; y++) R(6 + x, y, 1, 1, y === top ? PLANK[3] : (y - top) % 5 === 4 || (x + Math.floor((y - top) / 5) * 7) % 17 === 0 ? PLANK[0] : PLANK[(y - top) % 5 < 2 ? 2 : 1]); } blob(31, 34, 6, 4.5, '#1c2233'); blob(50, 31, 2.5, 2.5, '#1c2233'); blob(16, 31, 2.5, 2.5, '#1c2233'); line(26, 26, 22, 4, PLANK[1], 3); line(44, 25, 47, 10, PLANK[1], 3); line(14, 11, 32, 8, PLANK[2], 2); for (let y = 0; y < 11; y++) { const w = 13 - (y % 3) * 2 - (y > 7 ? 4 : 0); R(16 + (y % 2), 12 + y, w, 1, y % 4 ? '#e8dcc4' : '#c8b89c'); } R(9, 38, 5, 3, '#4f9a5a'); R(40, 24, 7, 2, '#4f9a5a'); R(56, 34, 4, 4, '#4f9a5a'); }, INK),
  temple: () => sprite(66, 48, () => { const M = ['#7c90a4', '#a4b6c4', '#ccd8e0', '#f2f7fa']; R(3, 41, 60, 5, M[1]); R(3, 41, 60, 1, M[3]); R(7, 37, 52, 4, M[2]); R(7, 37, 52, 1, M[3]); R(12, 17, 42, 20, '#23405c'); for (const x of [9, 21, 38, 50]) { const h = x === 50 ? 13 : 20; R(x, 37 - h, 7, h, M[2]); R(x, 37 - h, 2, h, M[3]); R(x + 5, 37 - h, 2, h, M[0]); R(x - 1, 35, 9, 2, M[1]); if (x < 50) R(x - 1, 16, 9, 2, M[3]); } R(6, 12, 42, 4, M[2]); R(6, 12, 42, 1, M[3]); R(6, 15, 42, 1, M[0]); for (let i = 0; i < 10; i++) R(9 + i * 2, 11 - i, 37 - i * 4, 1, i === 0 ? M[0] : M[1 + (i % 2)]); ball(27, 9, 3, 2.4, GOLD); R(48, 13, 4, 2, M[1]); R(56, 34, 6, 5, M[1]); R(56, 34, 6, 1, M[3]); ball(33, 31, 5, 5, ['#2a7a94', '#4fc0d8', '#a4f0f8', '#ffffff']); for (const [x, y] of [[8, 32], [22, 22], [42, 36]]) R(x, y, 4, 2, '#4f9a5a'); }, INK),
  chest: () => sprite(28, 22, () => { R(3, 11, 22, 9, PLANK[1]); R(3, 15, 22, 1, PLANK[0]); R(3, 2, 22, 5, PLANK[2]); R(4, 1, 20, 1, PLANK[3]); R(4, 7, 20, 4, '#3a2418'); for (const [x, y] of [[6, 8], [10, 7], [14, 8], [18, 7], [8, 9], [12, 9], [16, 9], [20, 9]]) { R(x, y, 3, 2, GOLD[2]); R(x, y, 1, 1, GOLD[3]); } R(13, 6, 2, 2, '#e8506a'); R(19, 6, 2, 2, '#5cc8e8'); for (const x of [3, 23]) { R(x, 11, 2, 9, GOLD[1]); R(x, 2, 2, 5, GOLD[1]); } R(12, 12, 4, 4, GOLD[2]); R(13, 13, 2, 2, INK); }, INK),
  crystal: () => sprite(32, 34, () => { const C = ['#4a7ad0', '#7ab0f0', '#b8e4ff', '#ffffff']; const gem = (x, b, w, h) => { for (let y = 0; y < h; y++) { const n = Math.min(w, 1 + y); R(x - Math.floor(n / 2), b - h + y, n, 1, C[1]); R(x - Math.floor(n / 2), b - h + y, Math.max(1, Math.floor(n * .35)), 1, C[2]); R(x - Math.floor(n / 2) + n - Math.max(1, Math.floor(n * .3)), b - h + y, Math.max(1, Math.floor(n * .3)), 1, C[0]); } R(x - 1, b - h + 4, 1, h - 8, C[3]); }; gem(8, 31, 7, 17); gem(25, 31, 6, 14); gem(16, 31, 9, 29); gem(21, 32, 5, 10); R(4, 30, 25, 3, ROCK[1]); R(4, 30, 25, 1, ROCK[2]); }, INK),
};
const ITEMS = {
  weed:        { name: L('綠水草'), cost: { sand: 6, wood: 2 }, sway: true },
  redweed:     { name: L('紅水草'), cost: { sand: 6, wood: 4 }, sway: true },
  pinkcoral:   { name: L('粉珊瑚'), cost: { stone: 8, sand: 6 } },
  orangecoral: { name: L('橘珊瑚'), cost: { stone: 8, sand: 6 } },
  shell:       { name: L('大貝殼'), cost: { sand: 12, stone: 4 } },
  jar:         { name: L('陶罐'), cost: { sand: 16, wood: 6 } },
  drift:       { name: L('沉木'), cost: { wood: 20 } },
  cave:        { name: L('岩洞'), cost: { stone: 30 } },
  chest:       { name: L('寶箱'), coins: 10000, cost: { ingot: 5, sapphire: 1 }, bubble: true },
  crystal:     { name: L('水晶'), coins: 12000, cost: { icecrystal: 8, sapphire: 1 } },
  wreck:       { name: L('沉船'), coins: 20000, cost: { plank: 20, ingot: 6 } },
  temple:      { name: L('海底神殿'), coins: 30000, cost: { stone: 60, icecrystal: 6, sapphire: 2 } },
};
const made = {}, pic = k => made[k] = made[k] || DRAW[k]();
const clean = (t, d) => { // 讀存檔或家人的魚缸，不對的拿掉；都沒有就回傳空的
  if (!d || typeof d !== 'object') return {}; const mid = v => Number.isInteger(v) && v >= 0 && v <= 100, list = (Array.isArray(d.d) ? d.d : []).filter(q => Array.isArray(q) && own(ITEMS, q[0]) && mid(q[1]) && mid(q[2])).slice(0, MAX[t]).map(q => q.slice(0, 3));
  const deco = { ...(own(SANDS, d.s) && d.s !== 'yellow' ? { s: d.s } : {}), ...(own(BACKS, d.b) && d.b !== 'blue' ? { b: d.b } : {}), ...(list.length ? { d: list } : {}) }; return Object.keys(deco).length ? { deco } : {};
};
const sandOf = d => SANDS[d && d.s || 'yellow'], backOf = d => BACKS[d && d.b || 'blue'];
function scene(g, id, x, y, w, h, t) { // 背景上特別的東西。x, y 是水面的左上角，t 是秒
  const H = ART.hash; if (id === 'reef') for (let i = 0; i < Math.ceil(w / 34); i++) { const a = x + (i + H(i, 1, 81) * .7) * 34, n = 20 + H(i, 2, 81) * h * .2; g.fillStyle = ['rgba(240,130,160,.4)', 'rgba(255,175,110,.36)', 'rgba(190,140,220,.4)'][i % 3]; for (const [dx, k] of [[-10, .6], [0, 1], [10, .75]]) { g.fillRect(Math.round(a + dx), Math.round(y + h - 26 - n * k), 6, Math.ceil(n * k)); g.fillRect(Math.round(a + dx - 2), Math.round(y + h - 26 - n * k), 10, 5); } }
  if (id === 'deep') for (let i = 0; i < 16; i++) { const v = .25 + .45 * Math.abs(Math.sin(t * .7 + i * 1.7)); g.fillStyle = `rgba(${i % 3 ? '130,235,255' : '190,160,255'},${v})`; g.fillRect(Math.round(x + H(i, 3, 81) * w + Math.sin(t * .3 + i) * 8), Math.round(y + 20 + H(i, 4, 81) * (h - 70)), i % 4 ? 3 : 5, i % 4 ? 3 : 5); }
  if (id === 'sunset') { const a = x + w * .72, b = y + h * .3, r = Math.min(w, h) * .13; for (const [k, c] of [[1.7, 'rgba(255,240,190,.16)'], [1.3, 'rgba(255,240,190,.24)'], [1, '#fff0c0']]) { g.fillStyle = c; g.beginPath(); g.arc(a, b, r * k, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,240,190,.4)'; const n = r * (1.7 - i * .2); g.fillRect(Math.round(a - n / 2 + Math.sin(t + i) * 4), Math.round(b + r * 1.25 + i * 8), Math.round(n), 3); } }
  if (id === 'stars') { for (let i = 0; i < Math.ceil(w / 11); i++) { g.fillStyle = `rgba(255,250,215,${.35 + .6 * Math.abs(Math.sin(t * .8 + i * 2.3))})`; const n = i % 5 ? 2 : 4; g.fillRect(Math.round(x + H(i, 5, 81) * w), Math.round(y + 12 + H(i, 6, 81) * h * .66), n, n); } const a = x + w * .2, b = y + h * .2, r = Math.min(w, h) * .09; g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.fillStyle = 'rgba(214,196,130,.55)'; g.fillRect(a - r * .4, b - r * .3, r * .4, r * .4); g.fillRect(a + r * .2, b + r * .2, r * .3, r * .3); }
}
function put(g, k, x, y, n, t) { // 畫一個裝飾，x 是中間，y 是底，n 是放大幾倍；水草會搖
  const im = FINE.large(pic(k)), w = pic(k).width * n, h = pic(k).height * n; if (!ITEMS[k].sway || !t) return g.drawImage(im, x - w / 2, y - h, w, h);
  const rows = 10; for (let i = 0; i < rows; i++) { const up = 1 - (i + .5) / rows; g.drawImage(im, 0, im.height * i / rows, im.width, im.height / rows, x - w / 2 + Math.sin(t * 1.3 + x + up * 2) * up * up * 4 * n, y - h + h * i / rows, w, h / rows + .6); }
}
/* ---------- 看魚的時候，小型和中型魚缸後面的窗邊：白天是藍天和海，晚上有月亮和星星 ----------
   A 是魚缸的位置（x 左, r 右, y 上, b 下, base 櫃子到哪裡），t 是秒數，不要動畫時固定是 0 */
const PLATES = new Map(), plate = (id, w, h, fn) => { // 不會動的部分只畫一次
  const had = PLATES.get(id); if (had && had.width === w && had.height === h) return had; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); PLATES.set(id, c); return c; };
const FRAME = ['#8a5834', '#c08850', '#e6b87c'], BOOKS = ['#c8524a', '#4f8fae', '#e0b04a', '#5d9a5a', '#9a6ab0', '#e8dcc0'], DRAPE = ['#b8506a', '#d86a80', '#ec8c98', '#d86a80'];
const glowAt = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/,[^,]*$/, ',0)')); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
function heaven(g, W, A, hz, end, t, night, mx, my) { // 天空：白天有太陽和雲，晚上有月亮和星星
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, H1 = ART.hash, light = (...a) => glowAt(g, ...a);
  const sky = g.createLinearGradient(0, 0, 0, hz); (night ? ['#141a48', '#2c367e', '#6a62ac'] : ['#4aa8e8', '#8ccff2', '#e2f4ec']).forEach((c, i) => sky.addColorStop(i / 2, c)); g.fillStyle = sky; g.fillRect(0, 0, W, end);
  if (night) for (let i = 0; i < Math.max(46, W / 9); i++) { const n = i % 7 ? 3 : 5; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * 1.2 + i * 2)); box(H1(i, 1, 5) * W, H1(i, 2, 5) * hz, n, n, '#fffadc'); } g.globalAlpha = 1;
  const ball = plate(night ? 'moon' : 'sun', 60, 60, q => {
    for (let j = -10; j < 10; j++) for (let i = -10; i < 10; i++) { const d = Math.hypot(i + .5, j + .5); if (d > 9.6) continue; const spot = night && [[-3, -2, 2.4], [3, 3, 1.8], [2, -5, 1.4], [-4, 4, 1.2]].some(([a, b, r]) => Math.hypot(i - a, j - b) < r); q.fillStyle = night ? spot ? '#e4cf8e' : i + j > 8 ? '#ecd99a' : '#fff4c4' : d > 7.8 ? '#ffd75e' : i + j < -4 ? '#fffbe0' : '#ffeb94'; q.fillRect(30 + i * 3, 30 + j * 3, 3, 3); } });
  light(mx, my, 130, night ? 'rgba(255,240,180,.5)' : 'rgba(255,255,225,.85)'); g.drawImage(ball, mx - 30, my - 30);
  for (let i = 0; i < Math.max(3, Math.round(W / 260)); i++) { const x = (t * 5 + i * 170) % (W + 180) - 90, y = Math.max(24, A.y - 116) + i % 3 * 46; g.globalAlpha = night ? .28 : .92; for (const [a, b, w] of [[0, 0, 90], [15, -9, 54], [27, -15, 27]]) box(x + a, y + b, w, b ? b < -9 ? 6 : 9 : 9, '#fff'); } g.globalAlpha = 1;
}
function seaside(g, W, H, A, t, night) {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, H1 = ART.hash, mid = (A.x + A.r) / 2, sill = Math.round(A.b + 6), hz = Math.round(A.y + (A.b - A.y) * .5), tall = A.b - A.y;
  const light = (...a) => glowAt(g, ...a);
  g.save(); g.imageSmoothingEnabled = false;
  // 月亮或太陽：旁邊有空位就放旁邊，沒有就放魚缸上方
  const n = Math.max(8, Math.min(22, Math.round(A.x / 5.5))), beside = W - n * 6 - A.r > 84, mx = Math.round(beside ? (A.r + 8 + W - n * 6) / 2 : mid + A.w * .26), my = Math.round(beside ? Math.max(70, H * .2) : Math.max(46, A.y - 84));
  heaven(g, W, A, hz, sill, t, night, mx, my);
  box(0, hz, W, sill - hz, night ? '#26407e' : '#3f9ccc'); box(0, hz, W, 3, night ? '#5a78be' : '#a8e2f4');
  for (let i = 0; i < Math.max(40, W / 9); i++) box(H1(i, 4, 6) * W + Math.sin(t * .8 + i) * 9, hz + 6 + Math.floor(H1(i, 3, 6) * (sill - hz - 6) / 6) * 6, 18 + H1(i, 5, 6) * 24, 3, night ? '#4766ac' : '#8ad4ee');
  for (let i = 0; i < 14; i++) { const w = (18 + i * 3) * (.7 + .3 * Math.sin(t * 2 + i)); box(mx - w / 2, hz + 3 + i * 9, w, 3, night ? 'rgba(255,240,180,.75)' : 'rgba(255,252,225,.6)'); }
  if (A.x > 120) { const x = Math.round(A.x * .62); for (let i = 0; i < 9; i++) box(x - 54 + i * 4.5, hz - 3 * i, 108 - i * 9, 3, night ? '#1d2a50' : '#4f9a5a'); box(x - 6, hz - 60, 12, 36, night ? '#c8c0d8' : '#ffffff'); box(x - 6, hz - 48, 12, 6, '#c84a4a'); box(x - 9, hz - 69, 18, 9, '#ffe27a'); if (night) light(x, hz - 64, 60, 'rgba(255,230,130,.7)'); } // 夠寬的畫面才看得到遠方的燈塔
  // 窗框、窗簾
  const bar = Math.round(Math.max(24, A.y - 160)); box(0, 0, W, 12, FRAME[0]); for (let i = -4; i <= 4; i++) { const x = Math.round(mid - 6 + i * 220); box(x, 0, 12, sill, FRAME[1]); box(x, 0, 3, sill, FRAME[2]); } box(0, bar, W, 9, FRAME[1]); box(0, bar, W, 3, FRAME[2]);
  const tie = sill - Math.min(100, tall * .4); for (const d of [0, 1]) { for (let i = 0; i < n; i++) box(d ? W - 6 * (i + 1) : i * 6, 0, 6, sill - 10 - (i / n) ** 2 * Math.min(110, tall * .45) + Math.sin(t * .9 + i * .5) * 3, DRAPE[i % 4]); box(d ? W - n * 6 : 0, tie, n * 6, 9, '#ffd75e'); }
  if (night) { g.fillStyle = 'rgba(30,20,70,.16)'; for (const d of [0, 1]) g.fillRect(d ? W - n * 6 : 0, 0, n * 6, sill); }
  // 窗台、下面的木牆和書架
  box(0, sill, W, 18, FRAME[2]); box(0, sill + 15, W, 6, FRAME[0]); const top = sill + 21;
  g.drawImage(plate('wall' + night, W, Math.max(1, H - top), (q, h = Math.max(1, H - top)) => { const f = ROOM.PAPERS.wood.pic; for (let j = 0; j * 3 < h; j++) for (let i = 0; i * 3 < W; i++) { q.fillStyle = f(i, j); q.fillRect(i * 3, j * 3, 3, 3); } q.fillStyle = night ? 'rgba(40,18,40,.42)' : 'rgba(60,30,30,.18)'; q.fillRect(0, 0, W, h); }), 0, top);
  const put = (k, x) => { const im = ROOM.pic({ k, r: 0 }), m = im.width * 3 > A.x - 10 ? 2 : 3; g.drawImage(im, Math.round(x - im.width * m / 2), sill + 4 - im.height * m, im.width * m, im.height * m); }, room = Math.min(90, A.x / 2 + 6);
  if (A.x > 44) { put('bonsai', A.x - 8 - room / 2 - (A.x > 120 ? 10 : 0)); const x = A.r + 8 + room / 2 + (A.x > 120 ? 10 : 0); put('lantern', x); if (night) light(x, sill - 28, 90, 'rgba(255,200,110,.6)'); }
  const y = top + 24, h = Math.min(96, A.base - y + 14); if (h > 44) { box(A.x - 3, y, A.w + 6, h + 3, INK); box(A.x, y + 3, A.w, h - 3, '#3a2418'); box(A.x - 9, y - 6, A.w + 18, 9, FRAME[2]); let q = A.x + 6; for (let i = 0; q < A.r - 15; i++) { if (i % 9 === 6) { q += 24; continue; } const z = h * (.55 + H1(i, 1, 9) * .3), w = H1(i, 2, 9) < .5 ? 9 : 12; box(q, y + h - z, w, z, BOOKS[i % 6]); box(q, y + h - z + 6, w, 3, 'rgba(255,255,255,.4)'); q += w + (i % 4 === 3 ? 6 : 0); } }
  light(mid, (A.y + A.b) / 2, A.w * .8, night ? 'rgba(150,225,255,.22)' : 'rgba(190,240,255,.16)'); g.restore();
}
/* ---------- 擺在室外的魚缸：後面是島上的草地、樹和遠方的海，魚缸放在石台上 ---------- */
let yardOf = '';
function yard(g, W, H, A, t, night) {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, H1 = ART.hash, mid = (A.x + A.r) / 2, lawn = Math.round((A.y + Math.min(130, (A.b - A.y) * .42)) / 3) * 3, hz = lawn - 54, foot = Math.round(A.base + 8), side = W - A.r;
  const mx = Math.round(side > 170 ? A.r + side * .42 : mid + A.w * .2), my = Math.round(side > 170 ? Math.max(48, Math.min(H * .17, hz - 72)) : Math.max(46, A.y - 92)), lamps = side > 60 ? [A.r + Math.min(side - 24, 58)] : [], post = foot + 6;
  g.save(); g.imageSmoothingEnabled = false; heaven(g, W, A, hz, lawn, t, night, mx, my);
  box(0, hz, W, lawn - hz, night ? '#26407e' : '#3f9ccc'); box(0, hz, W, 3, night ? '#5a78be' : '#a8e2f4');
  for (let i = 0; i < Math.max(24, W / 14); i++) box(H1(i, 4, 6) * W + Math.sin(t * .8 + i) * 9, hz + 6 + Math.floor(H1(i, 3, 6) * 7) * 6, 15 + H1(i, 5, 6) * 18, 3, night ? '#4766ac' : '#8ad4ee');
  for (let i = 0; i < 5; i++) { const w = (20 + i * 5) * (.7 + .3 * Math.sin(t * 2 + i)); box(mx - w / 2, hz + 3 + i * 9, w, 3, night ? 'rgba(255,240,180,.75)' : 'rgba(255,252,225,.6)'); }
  const id = 'yard' + night, now = [W, H, lawn, foot, A.x, A.r, night].map(v => Math.round(v)).join(); if (yardOf !== now) { PLATES.delete('yardtrue'); PLATES.delete('yardfalse'); yardOf = now; }
  g.drawImage(plate(id, W, H, q => {
    q.imageSmoothingEnabled = false; const dot = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x / 3) * 3, Math.round(y / 3) * 3, w, h); }, put = (im, x, y, n = 3) => { q.fillStyle = 'rgba(20,50,30,.28)'; q.beginPath(); q.ellipse(x, y - 4, im.width * n * .36, 8, 0, 0, 7); q.fill(); q.drawImage(im, Math.round(x - im.width * n / 2), Math.round(y - im.height * n), im.width * n, im.height * n); };
    for (let x = 0; x < W; x += 3) { const y = lawn - 6 + Math.round(Math.sin(x * .021) * 2 + Math.sin(x * .008 + 2) * 2) * 3; dot(x, y - 6, 3, 9, '#f0dca0'); dot(x, y, 3, H - y + 3, '#62b844'); dot(x, y, 3, 3, '#9bdc58'); } // 沙灘和草地的邊
    for (let y = lawn + 12; y < H; y += 24) for (let x = 0; x < W; x += 24) { const n = ART.noise(x / 130, y / 90, 41); if (n > .56) dot(x, y, 24, 24, '#59ac40'); }
    for (let i = 0; i < W * (H - lawn) / 900; i++) { const x = H1(i, 1, 42) * W, y = lawn + 12 + H1(i, 2, 42) * (H - lawn - 12), c = H1(i, 3, 42) > .45 ? '#4a9a38' : '#86cf50'; dot(x, y, 3, 6, c); dot(x + 6, y, 3, 6, c); dot(x + 3, y + 3, 3, 6, c); }
    const kinds = ['oak', 'pink', 'deep', 'pine', 'lime', 'oak'], many = Math.ceil(W / 92); // 後面一排樹，高低錯開，太陽和月亮的位置讓開
    for (let i = 0; i <= many; i++) { const x = i * W / many + (H1(i, 5, 42) - .5) * 40; if (Math.abs(x - mx) < 84) continue; put(ART.tree(kinds[(i * 5 + 1) % 6], i % 3), x, lawn + 24 + H1(i, 6, 42) * 24); }
    for (let i = 0; i * 48 < W + 48; i++) q.drawImage(ART.props.fenceH, i * 48, lawn + 24, 48, 60);
    for (let i = 0; i < W / 60; i++) { const x = H1(i, 7, 42) * W; put(ART.props.bush, x, lawn + 108 + H1(i, 8, 42) * 12, 2); }
    const flowers = ['flowerP', 'flowerY', 'flowerW', 'flowerB'], bed = Math.max(60, H - lawn - 130); for (let i = 0; i < W * bed / 9000; i++) put(ART.props[flowers[i % 4]], H1(i, 9, 42) * W, lawn + 140 + H1(i, 10, 42) * bed, 2);
    // 石板地和石台
    const c1 = Math.round(A.x - 15), cw = Math.round(A.w + 30), top = Math.round(A.b + 6), tall = foot - top; for (let j = 0; j < 4; j++) for (let x = c1 - 36 + j % 2 * 24, n = 0; x < c1 + cw + 24; n++) { const w = 42 + Math.floor(H1(n, j, 43) * 8) * 3; dot(x, foot - 18 + j * 21, w - 3, 18, '#7d7a72'); dot(x, foot - 18 + j * 21, w - 3, 15, ['#c4bda8', '#b3ac98', '#d2ccb8'][Math.floor(H1(n, j, 44) * 3)]); x += w; }
    q.fillStyle = INK; q.fillRect(c1 - 3, top - 3, cw + 6, tall + 6); q.fillStyle = '#8b8794'; q.fillRect(c1, top, cw, tall);
    for (let y = top + 12, j = 0; y < foot; y += 21, j++) for (let x = c1 - j % 2 * 24, n = 0; x < c1 + cw; x += 48, n++) { const a = Math.max(c1, x), b = Math.min(c1 + cw, x + 45), z = Math.min(18, foot - y); if (b <= a) continue; q.fillStyle = ['#aaa5b0', '#9c97a4', '#b9b4be'][Math.floor(H1(n, j, 45) * 3)]; q.fillRect(a, y, b - a, z); q.fillStyle = '#cbc7ce'; q.fillRect(a, y, b - a, 3); }
    q.fillStyle = '#dedae0'; q.fillRect(c1 - 9, top - 3, cw + 18, 12); q.fillStyle = '#6d6979'; q.fillRect(c1 - 9, top + 9, cw + 18, 3);
    lamps.forEach(x => put(ART.props.lamp, x, post)); if (A.x > 60) put(ART.props.bush, A.x - Math.min(A.x - 30, 62), post, 3);
    if (night) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(16,22,84,.56)'; q.fillRect(0, 0, W, H); }
  }), 0, 0);
  if (night) { lamps.forEach(x => { box(x - 9, post - 90, 18, 24, '#ffe28a'); box(x - 6, post - 87, 6, 15, '#fffbd6'); glowAt(g, x, post - 78, 130, 'rgba(255,210,120,.55)'); glowAt(g, x, post, 80, 'rgba(255,200,110,.28)'); });
    for (let i = 0; i < Math.max(12, W / 50); i++) { const x = H1(i, 1, 46) * W + Math.sin(t * .5 + i * 2) * 26, y = lawn - 60 + H1(i, 2, 46) * (H - lawn + 40) + Math.sin(t * .8 + i) * 14, n = .25 + .75 * Math.abs(Math.sin(t * .9 + i * 1.7)); g.globalAlpha = n; glowAt(g, x, y, 15, 'rgba(225,255,130,.6)'); box(x - 1, y - 1, 3, 3, '#f6ffb0'); } g.globalAlpha = 1; } // 螢火蟲
  else for (let i = 0; i < Math.max(4, W / 190); i++) { const x = (H1(i, 3, 46) * W + t * (9 + i % 3 * 4)) % (W + 40) - 20, y = lawn - 30 + H1(i, 4, 46) * (H - lawn - 20) + Math.sin(t * 1.4 + i * 2) * 18, n = Math.sin(t * 9 + i) > 0 ? 6 : 3, c = ['#ffffff', '#ffd75e', '#ff9ac0', '#9ad0ff'][i % 4]; box(x - n, y - 3, n, 6, c); box(x + 3, y - 3, n, 6, c); box(x, y - 3, 3, 9, INK); } // 蝴蝶
  glowAt(g, mid, (A.y + A.b) / 2, A.w * .8, night ? 'rgba(150,225,255,.26)' : 'rgba(190,240,255,.12)'); g.restore();
}
/* ---------- 水族研究所外面兩個展示魚缸的背景：後面牆上有一整排大水槽，魚缸放在石座上，sign 是牌子上的字 ---------- */
function gallery(g, W, H, A, t, sign) {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, mid = (A.x + A.r) / 2, floor = Math.round(A.base - 18), H1 = ART.hash; g.save(); g.imageSmoothingEnabled = false;
  g.drawImage(plate('gallery' + floor, W, H, q => {
    for (let j = 0; j * 3 < H; j++) for (let i = 0; i * 3 < W; i++) { const low = j * 3 >= floor, r = Math.floor(j / 9), o = r % 2 * 9, u = (i + o) % 18; q.fillStyle = low ? (Math.floor(i / 12) + Math.floor((j - Math.floor(floor / 3)) / 6)) % 2 ? '#1b3a5c' : '#24496e' : j % 9 === 0 || u === 0 ? '#16304e' : j % 9 === 1 ? '#2c5478' : H1(Math.floor((i + o) / 18), r, 3) > .7 ? '#264a6c' : '#214264'; q.fillRect(i * 3, j * 3, 3, 3); }
    q.fillStyle = '#3d6a90'; q.fillRect(0, floor - 6, W, 9); }), 0, 0);
  // 牆上的大水槽：魚缸上面有空位就放上面，沒有就在魚缸後面，從兩邊看得到
  const over = A.y - 132 >= 48, y1 = Math.round(over ? 96 : A.y + 24), h = Math.round(over ? A.y - 36 - y1 : (A.b - A.y) * .62), w = g.createLinearGradient(0, y1, 0, y1 + h); w.addColorStop(0, '#3f9cc8'); w.addColorStop(1, '#1d5a8c');
  box(0, y1 - 12, W, h + 24, '#0e2038'); g.save(); g.beginPath(); g.rect(0, y1, W, h); g.clip(); g.fillStyle = w; g.fillRect(0, y1, W, h);
  g.fillStyle = 'rgba(200,240,255,.1)'; for (let a = -20; a < W + 80; a += 90) { const x = a + Math.sin(t * .3 + a) * 14; g.beginPath(); g.moveTo(x, y1); g.lineTo(x + 40, y1); g.lineTo(x - 10, y1 + h); g.lineTo(x - 70, y1 + h); g.fill(); }
  g.globalAlpha = .55; const many = Math.max(5, Math.round(W / 130)), far = W + 260; for (let i = 0; i < many; i++) { const s = ['sunfish', 'tuna', 'ancient', 'bream', 'tuna'][i % 5], im = LIFE.PICS[s], n = i % 5 === 0 ? 3 : 2, x = (t * (12 + i % 5 * 4) + i * far / many + H1(i, 3, 4) * 50) % far - 130, left = i % 2; g.save(); g.translate(Math.round(left ? W - x : x), Math.round(y1 + h * (.25 + H1(i, 2, 4) * .5))); g.scale(left ? n : -n, n); g.drawImage(im, -Math.round(im.width / 2), -Math.round(im.height / 2)); g.restore(); } g.globalAlpha = 1;
  for (let i = 0; i * 50 < W + 50; i++) for (let j = 0; j < 4 + i % 3 * 2 && j * 9 < h * .75; j++) box(i * 50 + Math.round(Math.sin(t + j * .7 + i) * 2) * 3, y1 + h - 9 - j * 9, 9, 9, i % 2 ? '#1c6a70' : '#24808a');
  box(0, y1, W, h, 'rgba(20,60,110,.25)'); g.restore(); box(0, y1 - 12, W, 6, '#4f7ea4'); box(0, y1 + h + 6, W, 6, '#4f7ea4');
  if (A.y > 90) for (const d of [-1, 0, 1]) { const x = mid + d * A.w * .36; box(x - 9, A.y - 30, 18, 9, '#0e2038'); g.fillStyle = 'rgba(255,240,190,.1)'; g.beginPath(); g.moveTo(x - 9, A.y - 21); g.lineTo(x + 9, A.y - 21); g.lineTo(x + 60, A.base); g.lineTo(x - 60, A.base); g.fill(); }
  // 石座和牌子
  const c1 = Math.round(A.x - 18), cw = Math.round(A.w + 36), top = Math.round(A.b + 6), tall = Math.round(A.base + 8 - top), n = Math.max(4, Math.round(cw / 64)); box(c1 - 3, top - 3, cw + 6, tall + 6, '#0c1a30'); box(c1, top, cw, tall, '#7f9ab4'); box(c1, top, cw, 9, '#dcebf4');
  if (tall > 30) { box(c1, top + 9, cw, 3, '#5a7894'); box(c1, top + tall - 15, cw, 15, '#a4bccf'); for (let i = 1; i < n; i++) box(c1 + i * cw / n, top + 12, 3, tall - 27, '#5f7d98'); }
  if (tall > 72) { g.font = '700 16px "PingFang TC","Microsoft JhengHei",sans-serif'; const pw = Math.min(cw - 24, Math.max(150, g.measureText(sign).width + 36)), y = Math.round(top + 12 + (tall - 27 - 42) / 2); box(mid - pw / 2 - 3, y - 3, pw + 6, 48, '#5a3a14'); box(mid - pw / 2, y, pw, 42, '#ffd75e'); box(mid - pw / 2 + 3, y + 3, pw - 6, 36, '#fff0b8'); g.fillStyle = '#4a2a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, mid, y + 22, pw - 16); }
  if (A.x > 78) for (const d of [-1, 1]) { const x = d < 0 ? c1 - 30 : c1 + cw + 30, end = d < 0 ? 0 : W; for (let i = Math.min(x, end); i < Math.max(x, end); i += 3) box(i, A.base - 51 + Math.sin(Math.min(1, Math.abs(i - x) / 120 % 1) * Math.PI) * 15, 3, 6, '#c8324a'); for (let p = x; d < 0 ? p > 0 : p < W; p += d * 120) { box(p - 3, A.base - 60, 6, 78, '#e8b83a'); box(p - 6, A.base - 66, 12, 9, '#fff0a0'); box(p - 9, A.base + 15, 18, 6, '#a87a1c'); } } // 兩旁夠寬才放紅繩
  for (let i = 0; i < 14; i++) { const u = 60 + H1(i, 6, 95) * 120; box(H1(i, 7, 95) * W - u / 2 + Math.sin(t * .5 + i) * 10, A.base + 22 + i * 11, u, 3, `rgba(150,225,250,${.08 + .1 * Math.abs(Math.sin(t * .7 + i))})`); }
  glowAt(g, mid, A.base + 50, A.w * .8, 'rgba(120,215,250,.3)'); g.restore();
}
// 蝦蟹展示缸裡的岩石平台：第 1 名在中間最高的，2、3 名在兩旁，4 到 7 名在缸底各佔一段。[左, 右, 高度]，都是 0 到 1，高度 1 是缸底
const RACK = [[.3, .7, .47], [0, .32, .7], [.68, 1, .7], [0, .25, 1], [.25, .5, 1], [.5, .75, 1], [.75, 1, 1]];
function ledges(g, x, w, sea, bed) {
  g.drawImage(plate('ledges', Math.ceil(w), Math.ceil(bed - sea) + 6, (q, W = Math.ceil(w), H = Math.ceil(bed - sea) + 6) => RACK.slice(0, 3).forEach(([l, r, y], n) => { const a = l * W / 3, b = r * W / 3, top = y * (H - 6) / 3, end = n ? top + 11 : H / 3;
    for (let j = Math.floor(top); j < end; j++) for (let i = Math.floor(a); i < b; i++) { const u = (i - a) / (b - a), d = j - top, wall = n === 1 ? u : n === 2 ? 1 - u : 0, rough = ART.hash(Math.floor(i / 3), n, 31) * 2, cut = n ? d > 11 * (1 - wall * wall) + rough - 1 : Math.abs(u - .5) > .5 - Math.min(.1, d * .012) - ART.hash(n, Math.floor(j / 3), 33) * .025 + (d > (end - top) * .7 ? (d / (end - top) - .7) * .3 : 0); if (cut || d < 1 && rough > 1.3) continue;
      const m = ART.hash(Math.floor((i + Math.floor(j / 4) % 2 * 4) / 8), Math.floor(j / 4), 35 + n); q.fillStyle = d < 2 ? (i + j) % 5 ? '#6fb58a' : '#a4dcae' : d < 3 ? '#3f7a62' : j % 4 === 0 ? ROCK[0] : m > .72 ? ROCK[2] : m > .3 ? ROCK[1] : '#6a6878'; q.fillRect(i * 3, j * 3, 3, 3); } })), Math.round(x), Math.round(sea));
}
return { MAX, SANDS, BACKS, ITEMS, RACK, ledges, pic, clean, sandOf, backOf, scene, put, seaside, yard, gallery };
})();

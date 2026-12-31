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
return { MAX, SANDS, BACKS, ITEMS, pic, clean, sandOf, backOf, scene, put };
})();

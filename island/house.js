/* 小屋：大中小三種房子，屋頂、門窗和裝飾都是可以自由擺放的零件。
   座標用像素（一格 16）：x 是離房子正中間多遠，y 是零件底部離房子底線多遠，往上是負的，正的在前院。
   style = { v: 2, size, wall, parts: [{ k 種類, x, y, c 顏色 }] }，越後面的疊在越上面。擺上去的作物是 { k: 'crop', i 作物 } 或 { k: 'crop', m 突變編號, g 重量 } */
const HOUSE = (() => {
'use strict';
const { sprite, R, blob, ball, line, planks, roof, shingle, pane, foliage, BARK, PLANK, GREEN, LIME } = ART.tools, hash = ART.hash, INK = '#2a1a1f';

/* ---------- 房子大小：w、h 佔地幾格（最下面 2 列是前院）, rows 房子本體幾列, wall 牆的寬高, top 上面可以擺多高。想調整價格，改 cost 就好 ---------- */
const SIZES = {
  s: { name: L('小房子'), cost: 0, w: 5, h: 5, rows: 3, wall: [52, 32], top: 96 },
  m: { name: L('中房子'), cost: 800, w: 7, h: 6, rows: 4, wall: [76, 40], top: 144 },
  l: { name: L('大房子'), cost: 2500, w: 9, h: 7, rows: 5, wall: [108, 66], top: 176 },
};
const YARD = 32, MAX = 60; // 前院的高度；一間房子最多擺幾個零件
const COLORS = {
  roof: { label: L('屋頂'), items: {
    red: { name: L('紅色'), cost: 0, pal: ['#5f1a24', '#8c2a2a', '#b8402f', '#dc6a3e'] }, blue: { name: L('藍色'), cost: 200, need: { stone: 5, sand: 5 }, pal: ['#1d3560', '#2c5590', '#3f78bd', '#78aee0'] },
    green: { name: L('綠色'), cost: 200, need: { stone: 5, sand: 5 }, pal: ['#1c4a35', '#2c6e45', '#449658', '#86c874'] }, pink: { name: L('粉紅色'), cost: 300, need: { stone: 6, sand: 6 }, pal: ['#7d2f58', '#b14d7c', '#dc7da2', '#f8b4c8'] },
    violet: { name: L('紫色'), cost: 300, need: { stone: 6, sand: 6 }, pal: ['#2b1d4a', '#453070', '#624795', '#8a6cc0'] }, gold: { name: L('金色'), cost: 2000, need: { ingot: 5 }, pal: ['#8a5210', '#c08420', '#edb932', '#fff08a'] } } },
  wall: { label: L('牆面'), items: {
    wood: { name: L('原木牆'), cost: 0, pal: PLANK }, white: { name: L('白木牆'), cost: 250, need: { wood: 12, sand: 4 }, pal: ['#a59a94', '#d5ccc0', '#f3ebdb', '#fffdf5'] }, pink: { name: L('粉紅木牆'), cost: 350, need: { wood: 12, sand: 6 }, pal: ['#b06a72', '#d99a9b', '#f3c3bd', '#ffe0d6'] },
    brick: { name: L('紅磚牆'), cost: 500, need: { stone: 12, sand: 8 }, pal: ['#6f2f28', '#9c4a38', '#bd6248', '#dd8a64'] }, stone: { name: L('石牆'), cost: 600, need: { stone: 25 }, pal: ['#5d5868', '#85808c', '#a39da6', '#c9c4c6'] } } },
  door: { label: L('門'), items: { teal: { name: L('青綠色'), cost: 0, pal: ['#2f7f86', '#56a9a8'] }, red: { name: L('紅色'), cost: 80, need: { wood: 4, sand: 2 }, pal: ['#a8322f', '#d8574a'] }, yellow: { name: L('黃色'), cost: 80, need: { wood: 4, sand: 2 }, pal: ['#d09a26', '#f5cc55'] }, blue: { name: L('藍色'), cost: 80, need: { wood: 4, sand: 2 }, pal: ['#2f5aa0', '#5b8ad0'] } } },
};
const TABS = { roof: L('屋頂'), wall: L('樓層'), open: L('門窗'), deco: L('牆飾'), yard: L('院子') };

function tex(id, x, y) { // 牆面紋理
  const p = COLORS.wall.items[id].pal, mod = (a, n) => ((a % n) + n) % n;
  if (id === 'brick') { const row = Math.floor(y / 4); return p[mod(y, 4) === 3 || mod(x + (row % 2) * 4, 8) === 0 ? 0 : mod(y, 4) === 0 ? 3 : hash(Math.floor((x + (row % 2) * 4) / 8), row, 5) > .6 ? 1 : 2]; }
  if (id === 'stone') { const row = Math.floor(y / 6), o = hash(row, 1, 6) * 9 | 0, c = Math.floor((x + o) / 9); return p[mod(y, 6) === 5 || mod(x + o, 9) === 0 ? 0 : mod(y, 6) === 0 ? 3 : hash(c, row, 7) > .5 ? 2 : 1]; }
  return p[mod(y, 5) === 4 ? 0 : mod(y, 5) === 0 ? 3 : hash(x >> 2, y, 8) > .93 ? 1 : 2];
}
function fill(id, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) R(x + i, y + j, 1, 1, tex(id, x + i, y + j)); R(x, y, 1, h, COLORS.wall.items[id].pal[3]); R(x + w - 2, y, 2, h, COLORS.wall.items[id].pal[1]); }

/* ---------- 零件：tab 分類, cost 價錢, need 還要付的材料, tint 可以換哪一組顏色, at 剛買來時放在哪裡, light 晚上會亮, solid 擋路, flat 可以踩, img(d 房子大小, p 顏色, w 牆面) 畫圖 ---------- */
const box = (w, h, f) => sprite(w, h, f, INK), above = d => -d.wall[1] - 1;
const doorway = (x, y, w, h) => R(x, y, w, h, '#5a2f1a'), panel = (x, y, w, h, p) => { R(x, y, w, h, p[0]); R(x + 1, y + 1, w - 2, Math.floor(h * .4), p[1]); };
const flower = (x, y, i) => { R(x, y + 1, 2, 2, GREEN[3]); R(x, y, 2, 2, ['#ff7d9c', '#ffe16b', '#ffffff'][i % 3]); };
const stack = () => { R(3, 4, 10, 25, '#8d8791'); for (let y = 6; y < 29; y += 4) { R(3, y, 10, 1, '#5d5868'); R(5 + y % 8, y, 1, 4, '#5d5868'); } R(1, 1, 14, 4, '#b5afb5'); };
const PARTS = {
  longroof: { tab: 'roof', name: L('長屋頂'), cost: 150, need: { plank: 2 }, tint: 'roof', at: d => [0, above(d) + 3], img: (d, p) => { const w = d.wall[0] + 16, h = { 52: 32, 76: 40, 108: 46 }[d.wall[0]]; return box(w, h, () => roof(1, w - 2, 1, h - 2, Math.round(w * .16), p)); } },
  bigroof: { tab: 'roof', name: L('大三角屋頂'), cost: 250, need: { plank: 3, stone: 5 }, tint: 'roof', at: d => [0, above(d) + 3], img: (d, p) => { const w = d.wall[0] + 16, h = Math.round(w * .55), m = w / 2; return box(w, h, () => { for (let y = 1; y < h - 1; y++) { const e = (y / (h - 2)) * (m - 2); for (let x = Math.ceil(m - e); x < m + e; x++) R(x, y, 1, 1, x < m - e + 3 ? p[3] : x > m + e - 3 ? p[0] : shingle(x, y, 1, p)); } R(2, h - 3, w - 4, 2, p[0]); }); } },
  gable: { tab: 'roof', name: L('尖角小屋頂'), cost: 120, need: { plank: 2 }, tint: 'roof', at: d => [0, above(d) + 5], img: (d, p, w) => { const n = { 52: 38, 76: 52, 108: 60 }[d.wall[0]], h = Math.round(n * .66), m = n >> 1; return box(n, h, () => { for (let y = 1; y < h - 1; y++) { const e = Math.min(m - 1, Math.round((y / (h - 2)) * (m - 1)) + 1); for (let x = m - e; x <= m + e; x++) { const q = Math.abs(x - m); R(x, y, 1, 1, q > e - 5 ? p[q > e - 1 ? 0 : x < m ? 3 : 1] : tex(w, x, y)); } } }); } },
  dome: { tab: 'roof', name: L('蘑菇屋頂'), cost: 600, need: { plank: 4, glass: 1 }, tint: 'roof', at: d => [0, above(d) + 5], img: (d, p) => { const w = d.wall[0] + 18, r = w / 2 - 1, h = Math.round(w * .58); return box(w, h, () => {
    for (let y = 1; y < h - 1; y++) { const v = (h - 2 - y) / (h - 2), q = Math.round(r * Math.sqrt(Math.max(0, 1 - v * v))); for (let i = -q; i < q; i++) { const l = -(i / r) * .6 + v * .9 - .1 + (hash((i + 99) >> 1, y >> 1, 4) - .5) * .12; R(w / 2 + i, y, 1, 1, y > h - 7 ? '#f3dfba' : p[l > .85 ? 3 : l > .25 ? 2 : l > -.2 ? 1 : 0]); } }
    for (const [a, b, z] of [[.3, .42, 6], [.55, .22, 7], [.76, .55, 6], [.48, .68, 5], [.17, .74, 4]]) { const k = z * w / 100; blob(a * w, b * h + 1, k, k * .8, '#d9cbb0'); blob(a * w, b * h, k, k * .75, '#fff8e6'); } }); } },
  cone: { tab: 'roof', name: L('尖塔頂'), cost: 200, need: { plank: 2, stone: 4 }, tint: 'roof', at: d => [0, above(d)], img: (d, p) => box(34, 50, () => { for (let y = 10; y < 49; y++) { const w = Math.round((y - 9) * .4); for (let i = -w; i <= w; i++) R(16 + i, y, 1, 1, i < -w * .4 ? p[3] : shingle(16 + i, y, 10, p)); } R(16, 2, 1, 9, '#5d5868'); R(17, 2, 8, 4, p[2]); R(17, 2, 8, 1, p[3]); }) },
  crenel: { tab: 'roof', name: L('城垛'), cost: 200, need: { stone: 12 }, at: d => [0, above(d) + 3], img: (d, p, w) => { const n = d.wall[0] + 2; return box(n, 16, () => { fill(w, 1, 8, n - 2, 7); for (let x = 1; x + 7 < n; x += 12) fill(w, x, 1, 8, 8); }); } },
  storey: { tab: 'wall', name: L('加蓋一層樓'), cost: 500, need: { plank: 5, stone: 10 }, at: d => [0, above(d) + 2], img: (d, p, w) => { const [n, h] = [d.wall[0] + 2, { 52: 28, 76: 36, 108: 42 }[d.wall[0]]]; return box(n, h, () => { fill(w, 1, 1, n - 2, h - 2); R(1, h - 4, n - 2, 3, PLANK[1]); R(1, h - 4, n - 2, 1, PLANK[3]); }); } },
  tower: { tab: 'wall', name: L('塔樓'), cost: 500, need: { stone: 20, plank: 3 }, at: d => [d.wall[0] / 2 - 8, -3], img: (d, p, w) => { const h = { 52: 58, 76: 88, 108: 112 }[d.wall[0]], q = COLORS.wall.items[w].pal; return box(30, h, () => { fill(w, 3, 5, 24, h - 6); R(1, 1, 28, 5, q[2]); R(1, 1, 28, 1, q[3]); R(1, 5, 28, 1, q[0]); }); } },
  balcony: { tab: 'wall', name: L('陽台'), cost: 250, need: { plank: 3, ingot: 1 }, at: d => [0, above(d) + 4], img: d => { const n = d.wall[0] + 10; return box(n, 16, () => { R(1, 9, n - 2, 4, PLANK[2]); R(1, 12, n - 2, 3, PLANK[0]); for (let x = 2; x < n - 3; x += 6) { R(x, 2, 2, 8, '#fff6e0'); R(x + 1, 2, 1, 8, '#cdbda0'); } R(1, 1, n - 2, 2, '#fff6e0'); }); } },
  porch: { tab: 'wall', name: L('木平台'), cost: 80, need: { wood: 8 }, at: () => [0, 1], img: d => { const n = d.wall[0] + 12, m = Math.round(n / 2) - 9; return box(n, 13, () => { planks(1, 1, n - 2, 11, PLANK); R(1, 10, n - 2, 2, PLANK[0]); R(m, 1, 18, 11, '#c98544'); for (const q of [3, 7, 10]) R(m, 1 + q, 18, 1, PLANK[0]); }); } },
  door: { tab: 'open', name: L('木門'), cost: 60, need: { wood: 6 }, tint: 'door', at: () => [0, -9], img: (d, p) => box(17, 26, () => { doorway(1, 1, 15, 24); R(3, 3, 11, 22, p[0]); R(4, 4, 4, 8, p[1]); R(9, 4, 4, 8, p[1]); R(11, 15, 2, 2, '#ffd75e'); }) },
  archdoor: { tab: 'open', name: L('拱門'), cost: 150, need: { plank: 2, stone: 3 }, tint: 'door', at: () => [0, -3], img: (d, p) => box(23, 34, () => { for (let y = 1; y < 33; y++) { const w = y < 11 ? Math.round(Math.sqrt(100 - (11 - y) ** 2)) : 10; R(11 - w, y, w * 2 + 1, 1, '#5a2f1a'); if (y > 2 && w > 2) R(13 - w, y, w * 2 - 3, 1, (y - 3) % 7 === 6 ? p[0] : 11 - w ? p[1] : y % 9 < 5 ? p[1] : p[0]); } R(11, 3, 1, 30, '#5a2f1a'); R(8, 19, 2, 2, '#ffd75e'); R(13, 19, 2, 2, '#ffd75e'); }) },
  glassdoor: { tab: 'open', name: L('玻璃門'), cost: 200, need: { plank: 1, glass: 2 }, tint: 'door', at: () => [0, -9], img: (d, p) => box(27, 28, () => { doorway(1, 1, 25, 26); for (const x of [3, 14]) { R(x, 3, 10, 24, p[0]); R(x + 2, 5, 6, 16, '#7cc4dc'); line(x + 3, 14, x + 6, 8, '#e4fbff', 1); R(x + 2, 12, 6, 1, p[1]); } R(11, 15, 1, 3, '#ffd75e'); R(15, 15, 1, 3, '#ffd75e'); }) },
  window: { tab: 'open', name: L('方窗'), cost: 40, need: { wood: 3, glass: 1 }, glow: true, at: d => [d.wall[0] * .3, -19], img: () => box(18, 17, () => pane(3, 3, 12, 11)) },
  widewin: { tab: 'open', name: L('大窗戶'), cost: 90, need: { wood: 4, glass: 2 }, glow: true, at: d => [d.wall[0] * .3, -17], img: () => box(32, 20, () => { pane(3, 3, 26, 14); R(11, 3, 1, 14, '#f3d391'); R(20, 3, 1, 14, '#f3d391'); }) },
  roundwin: { tab: 'open', name: L('圓窗'), cost: 70, need: { wood: 3, glass: 1 }, glow: true, at: d => [0, above(d) - 6], img: () => box(15, 15, () => { blob(7, 7, 6, 6, '#6b3a1e'); blob(7, 7, 5, 5, '#f3d391'); blob(7, 7, 4, 4, '#8fd0ea'); R(7, 3, 1, 9, '#f3d391'); R(3, 7, 9, 1, '#f3d391'); }) },
  archwin: { tab: 'open', name: L('拱窗'), cost: 90, need: { wood: 4, glass: 1 }, glow: true, at: d => [d.wall[0] * .3, -17], img: () => box(17, 24, () => { for (let y = 1; y < 23; y++) { const w = y < 8 ? Math.round(Math.sqrt(49 - (8 - y) ** 2)) : 7; R(8 - w, y, w * 2 + 1, 1, y > 20 ? '#6b3a1e' : '#f3d391'); if (y > 2 && y < 20 && w > 2) R(10 - w, y, w * 2 - 3, 1, '#4a8fc4'); } line(5, 16, 11, 8, '#bdeaf5', 2); R(8, 3, 1, 17, '#f3d391'); R(3, 11, 11, 1, '#f3d391'); }) },
  stained: { tab: 'open', name: L('彩繪玻璃'), cost: 250, need: { glass: 3, ingot: 1, sapphire: 1 }, glow: true, at: d => [0, above(d) - 6], img: () => box(21, 21, () => { blob(10, 10, 9, 9, '#5d5868'); for (let y = 2; y < 19; y++) for (let x = 2; x < 19; x++) { const a = x - 10, b = y - 10, r = Math.hypot(a, b); if (r < 7.6) R(x, y, 1, 1, r < 2.4 ? '#ffe04f' : a === 0 || b === 0 || Math.abs(a) === Math.abs(b) ? '#3a3448' : ['#e8544a', '#4fa3e0', '#67b957', '#b48cff'][Math.floor((Math.atan2(b, a) + Math.PI) / Math.PI * 4) % 4]); } }) },
  chimney: { tab: 'deco', name: L('煙囪'), cost: 100, need: { stone: 8 }, at: d => [d.wall[0] * .32, above(d) - 14], img: () => box(16, 30, stack) },
  smoker: { tab: 'deco', name: L('冒煙的煙囪'), cost: 350, need: { stone: 12, metal: 2 }, smoke: true, at: d => [d.wall[0] * .32, above(d) - 14], img: () => box(16, 30, stack) },
  flowerbox: { tab: 'deco', name: L('窗邊花台'), cost: 60, need: { wood: 4, sand: 2 }, at: d => [d.wall[0] * .3, -13], img: () => box(22, 11, () => { R(1, 5, 20, 5, '#8c4a24'); R(1, 5, 20, 1, '#c98544'); for (let i = 0; i < 6; i++) flower(2 + i * 3, 2 + i % 2, i); }) },
  vine: { tab: 'deco', name: L('爬牆藤蔓'), cost: 150, need: { wood: 5, rope: 1 }, at: d => [-d.wall[0] * .42, -10], img: () => box(18, 34, () => { foliage([[9, 9, 7, 8]], GREEN, 40); foliage([[8, 22, 6, 10]], LIME, 41); for (const [x, y] of [[5, 7], [11, 12], [6, 20], [10, 27]]) R(x, y, 2, 2, x > 8 ? '#fff' : '#ff9ac0'); }) },
  flags: { tab: 'deco', name: L('彩色旗串'), cost: 400, need: { rope: 2, wool: 3 }, at: d => [0, above(d) + 14], img: d => { const n = d.wall[0] + 4; return box(n, 17, () => { for (let x = 1; x < n - 1; x++) { const q = Math.round(2 + Math.sin(x / n * Math.PI) * 6); R(x, q, 1, 1, '#fff6e0'); if (x % 9 === 3 && x < n - 6) for (let k = 0; k < 5; k++) R(x + k / 2, q + 1 + k, 5 - k, 1, ['#e8544a', '#ffd34d', '#4fa3e0', '#67b957'][Math.floor(x / 9) % 4]); } }); } },
  awning: { tab: 'deco', name: L('遮雨棚'), cost: 120, need: { wood: 4, wool: 2 }, tint: 'roof', at: () => [0, -33], img: (d, p) => box(34, 13, () => { for (let i = 0; i < 8; i++) { const col = i % 2 ? '#fff6dc' : p[2]; R(1 + i * 4, 1, 4, 9, col); R(2 + i * 4, 10, 2, 2, col); } R(1, 1, 32, 2, p[3]); R(1, 8, 32, 1, p[1]); }) },
  walllamp: { tab: 'deco', name: L('壁燈'), cost: 120, need: { glass: 1, metal: 1 }, light: 2, at: () => [13, -22], img: () => box(11, 16, () => { R(5, 1, 1, 3, '#3f3a4a'); R(2, 4, 7, 2, '#3f3a4a'); R(3, 6, 5, 6, '#ffe89a'); R(4, 7, 2, 4, '#fffbd6'); R(2, 12, 7, 2, '#3f3a4a'); }) },
  starlamp: { tab: 'deco', name: L('星星燈'), cost: 180, need: { glass: 1, ingot: 1, icecrystal: 2 }, light: 2.2, at: d => [0, above(d)], img: () => box(17, 17, () => { for (let y = 1; y < 16; y++) for (let x = 1; x < 16; x++) { const a = Math.atan2(y - 8.5, x - 8), r = Math.hypot(x - 8, y - 8.5), k = Math.abs(((a + Math.PI / 2) / (Math.PI * .4) % 1 + 1) % 1 - .5) * 2; if (r < 3.4 + k * k * 4.4) R(x, y, 1, 1, r < 3 ? '#fffbd6' : x < 8 ? '#ffe04f' : '#f0b62c'); } }) },
  wreath: { tab: 'deco', name: L('花圈'), cost: 90, need: { wood: 4, rope: 1 }, at: () => [0, -19], img: () => box(15, 15, () => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; blob(7 + Math.cos(a) * 4.4, 7 + Math.sin(a) * 4.4, 1.8, 1.8, GREEN[1 + i % 3]); } for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .3; R(6.5 + Math.cos(a) * 4.4, 6.5 + Math.sin(a) * 4.4, 2, 2, ['#ff7d9c', '#ffe16b', '#fff'][i % 3]); } R(5, 11, 5, 2, '#d8382f'); }) },
  clock: { tab: 'deco', name: L('大時鐘'), cost: 200, need: { plank: 1, ingot: 1, glass: 1 }, at: d => [0, above(d) - 5], img: () => box(17, 17, () => { blob(8, 8, 7, 7, '#a4622f'); blob(8, 8, 5.6, 5.6, '#fffdf4'); for (const [x, y] of [[8, 3], [8, 13], [3, 8], [13, 8]]) R(x, y, 1, 1, INK); R(8, 5, 1, 4, INK); R(8, 8, 4, 1, INK); }) },
  board: { tab: 'deco', name: L('木招牌'), cost: 80, need: { wood: 5 }, at: d => [0, above(d) + 12], img: () => box(26, 13, () => { planks(1, 2, 24, 10, PLANK); R(1, 2, 24, 1, PLANK[3]); R(6, 1, 1, 2, '#5d5868'); R(19, 1, 1, 2, '#5d5868'); ball(8, 7, 2, 2, ['#8c2a2a', '#d8382f', '#ff8a6b']); R(12, 6, 9, 1, '#5a2f1a'); R(12, 8, 6, 1, '#5a2f1a'); }) },
  mailbox: { tab: 'yard', name: L('信箱'), cost: 100, need: { wood: 4, metal: 1 }, at: d => [-d.w * 3, 28], img: () => sprite(14, 24, () => { R(6, 12, 3, 11, BARK[2]); R(2, 4, 10, 8, '#3f78bd'); R(3, 3, 8, 1, '#78aee0'); R(2, 4, 10, 2, '#78aee0'); R(4, 7, 5, 1, '#1d3560'); R(12, 3, 1, 5, '#e8544a'); }, INK) },
  path: { tab: 'yard', name: L('石板小徑'), cost: 150, need: { stone: 6 }, flat: true, at: () => [0, 32], img: () => sprite(22, 32, () => { for (const [x, y] of [[7, 5], [15, 11], [7, 18], [14, 25]]) { blob(x, y + 1, 5, 3, '#6f6258'); blob(x, y, 5, 3, '#b1a392'); R(x - 3, y - 2, 5, 1, '#d6cbb5'); } }) },
  lamp: { tab: 'yard', name: L('路燈'), cost: 180, need: { ingot: 1, glass: 1 }, light: 2.6, at: () => [18, 27], img: () => ART.props.lamp },
  bench: { tab: 'yard', name: L('木長椅'), cost: 200, need: { plank: 3 }, solid: true, at: d => [d.w * 5, 30], img: () => sprite(26, 18, () => { R(2, 3, 22, 4, PLANK[2]); R(2, 3, 22, 1, PLANK[3]); R(2, 9, 22, 4, PLANK[2]); R(2, 9, 22, 1, PLANK[3]); for (const x of [4, 19]) R(x, 3, 3, 14, PLANK[1]); }, INK) },
  garden: { tab: 'yard', name: L('花圃'), cost: 125, need: { wood: 5, sand: 4 }, at: d => [-d.w * 4, 15], img: () => sprite(32, 18, () => { R(1, 9, 30, 7, '#7d4a28'); R(1, 14, 30, 2, '#5f3829'); for (let i = 0; i < 9; i++) { const x = 3 + i * 3; R(x, 7, 1, 6, GREEN[1]); R(x - 1, 9, 3, 1, GREEN[3]); const c = ['#ff7d9c', '#ffe04f', '#ffffff', '#b48cff'][i % 4]; R(x - 1, 4 + i % 2 * 2, 3, 3, c); R(x, 5 + i % 2 * 2, 1, 1, '#c4641f'); } }, INK) },
  planter: { tab: 'yard', name: L('花盆'), cost: 40, need: { wood: 6, sand: 4 }, at: d => [d.w * 3, 14], img: () => CRAFT.PICS.planter },
  gnome: { tab: 'yard', name: L('小矮人'), cost: 150, need: { stone: 5, sand: 3 }, at: d => [-d.w * 3, 24], img: () => box(15, 23, () => { for (let y = 1; y < 10; y++) R(7 - y * .5, y, y + 1, 1, y < 4 ? '#ff7a5a' : '#d8382f'); ball(7, 11, 3.4, 3, ['#c98f6a', '#f0c49a', '#ffe0c0']); R(4, 12, 7, 5, '#fff'); R(6, 17, 3, 1, '#fff'); R(3, 16, 2, 5, '#3f78bd'); R(10, 16, 2, 5, '#3f78bd'); R(5, 17, 5, 4, '#3f78bd'); R(6, 16, 3, 2, '#fff'); R(3, 21, 4, 1, '#5a2f1a'); R(8, 21, 4, 1, '#5a2f1a'); R(5, 10, 1, 1, INK); R(9, 10, 1, 1, INK); }) },
  doghouse: { tab: 'yard', name: L('狗屋'), cost: 800, need: { plank: 5, rope: 1 }, solid: true, at: d => [d.w * 5, 14], img: () => sprite(26, 26, () => { for (let y = 3; y < 14; y++) { const w = (y - 2) * 1.05; for (let i = -w; i <= w; i++) R(13 + i, y, 1, 1, Math.abs(i) > w - 3 ? '#b8402f' : PLANK[2]); } planks(4, 13, 18, 11, PLANK); blob(13, 17, 4, 4, '#3a2118'); R(9, 17, 9, 7, '#3a2118'); ball(13, 19, 3, 3, ['#8a5a35', '#c98f55', '#eec28a']); R(12, 18, 1, 1, INK); R(15, 18, 1, 1, INK); R(13, 20, 2, 1, INK); }, INK) },
  windmill: { tab: 'yard', name: L('大風車'), cost: 900, need: { plank: 6, ingot: 2, rope: 1 }, solid: true, at: d => [-d.w * 5, 14], img: () => [0, 1, 2].map(f => sprite(40, 60, () => { for (let y = 20; y < 58; y++) { const w = 3 + (y - 20) * .13; R(20 - w, y, w * 2, 1, y % 5 === 4 ? '#b9ae9c' : '#f3ebdb'); R(20 + w - 2, y, 2, 1, '#b9ae9c'); } ball(20, 20, 5, 5, ['#8c2a2a', '#b8402f', '#dc6a3e']); R(17, 50, 6, 8, '#5a2f1a'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + f * Math.PI / 6, X = Math.cos(a), Y = Math.sin(a); line(20, 20, 20 + X * 17, 20 + Y * 17, PLANK[0]); for (let q = 5; q < 17; q++) line(20 + X * q, 20 + Y * q, 20 + X * q - Y * 5, 20 + Y * q + X * 5, q % 4 ? '#fff6e0' : '#d5ccc0'); } }, INK)) },
  fountain: { tab: 'yard', name: L('噴水池'), cost: 2500, need: { stone: 30, ingot: 3, glass: 2, icecrystal: 6, sapphire: 2 }, solid: true, at: d => [-d.w * 4, 31], img: () => [0, 1].map(f => sprite(36, 32, () => { blob(17.5, 23, 16, 7, '#85808c'); blob(17.5, 21, 16, 7, '#c9c4c6'); blob(17.5, 21, 13, 5, '#4489d8'); blob(17.5, 20, 9, 3, '#7cc4ea'); R(16, 9, 4, 12, '#a39da6'); blob(17.5, 9, 6, 2, '#c9c4c6'); for (const d of [-1, 1]) for (let i = 0; i < 6; i++) R(17 + d * (i + 1), 4 + i * i * .4 + (f && i % 2), 2, 2, i % 2 ? '#dff5fc' : '#9fd8f0'); R(17, 2 + f, 2, 5, '#dff5fc'); }, INK)) },
};
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), FIRST = { roof: 'red', door: 'teal' }, dims = style => SIZES[style.size];
const cache = new Map(), memo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
function frames(q, style) { // 零件的圖，會動的有好幾張
  if (q.k === 'crop') return [q.m ? GARDEN.pic(q.m) : ART.produce(q.i)];
  const d = PARTS[q.k], pal = d.tint ? COLORS[d.tint].items[q.c || FIRST[d.tint]].pal : null;
  return memo([q.k, style.size, d.tint ? q.c : '', style.wall].join(), () => [].concat(d.img(dims(style), pal, style.wall)));
}
const pic = (q, style, t = 0) => { const f = frames(q, style); return f[Math.floor(t / 180) % f.length]; };
function hold(q, style) { // 不能超出房子的範圍
  const d = dims(style), im = pic(q, style), a = Math.max(0, d.w * 8 - im.width / 2); q.x = Math.round(Math.max(-a, Math.min(a, q.x))); q.y = Math.round(Math.max(Math.min(YARD, im.height - d.top), Math.min(YARD, q.y))); return q;
}
const make = (size, wall, list) => { const s = { v: 2, size, wall, parts: [] }; s.parts = list.map(([k, x, y, c]) => hold({ k, x, y, ...(PARTS[k].tint ? { c: c || FIRST[PARTS[k].tint] } : {}) }, s)); return s; };
const basic = () => make('s', 'wood', [['longroof', 0, -31], ['porch', 0, 1], ['door', 0, -9], ['window', -17, -15], ['window', 17, -15]]);
function clean(d) { // 只留下真的有的東西（存檔和別人傳來的資料都會經過這裡）
  if (!d || typeof d !== 'object') return basic(); if (d.v !== 2) return upgrade(d).style;
  const s = { v: 2, size: own(SIZES, d.size) ? d.size : 's', wall: own(COLORS.wall.items, d.wall) ? d.wall : 'wood', parts: [] };
  (Array.isArray(d.parts) ? d.parts : []).slice(0, MAX).forEach(q => {
    if (!q || typeof q !== 'object' || !Number.isFinite(q.x) || !Number.isFinite(q.y)) return; let o = null;
    if (q.k === 'crop') { if (typeof q.m === 'string') { if (GARDEN.parse(q.m) && q.g >= .1 && q.g <= 5) o = { k: 'crop', m: GARDEN.fix(q.m), g: q.g, ...(typeof q.b === 'string' && q.b ? { b: q.b.slice(0, 10) } : {}) }; } else if (typeof q.i === 'string' && (own(GARDEN.CROPS, q.i) || own(GARDEN.TREES, q.i))) o = { k: 'crop', i: q.i }; }
    else if (typeof q.k === 'string' && own(PARTS, q.k)) { const t = PARTS[q.k].tint; o = { k: q.k, ...(t ? { c: own(COLORS[t].items, q.c) ? q.c : FIRST[t] } : {}) }; }
    if (o) s.parts.push(hold(Object.assign(o, { x: q.x, y: q.y }), s));
  });
  return s;
}

/* ---------- 舊的造型換成零件：樣子盡量一樣，買過的裝飾也都換成對應的零件 ---------- */
const OLD = {
  cabin: (r, d) => [['longroof', 0, -40, r], ['gable', 0, -38, r], ['roundwin', 0, -47], ['porch', 0, 1], ['door', 0, -9, d], ['window', -25, -18], ['window', 25, -18]],
  villa: (r, d) => [['storey', 0, -41], ['longroof', 0, -74, r], ['window', -28, -54], ['window', 0, -54], ['window', 28, -54], ['balcony', 0, -39], ['porch', 0, 1], ['door', 0, -9, d], ['window', -27, -17], ['window', 27, -17]],
  mushroom: (r, d) => [['dome', 0, -36, r], ['archdoor', 0, -3, d], ['window', -24, -15], ['window', 24, -15]],
  castle: (r, d) => [['crenel', 0, -41], ['tower', -40, -3], ['tower', 40, -3], ['cone', -40, -88, r], ['cone', 40, -88, r], ['archwin', -40, -50], ['archwin', 40, -50], ['archdoor', 0, -3, d], ['window', -18, -17], ['window', 18, -17]],
};
const DECO = { mailbox: [['mailbox', -18, 29]], flowerbox: [['flowerbox', -26, -11], ['flowerbox', 26, -11]], path: [['path', 0, 32]], lamp: [['lamp', 18, 27]], bench: [['bench', 41, 30]], garden: [['garden', -27, 15], ['garden', 30, 15]], vine: [['vine', -33, -8]], smoke: [['smoker', 26, -56]], flags: [['flags', 0, -28]], doghouse: [['doghouse', 48, 5]], windmill: [['windmill', -49, 4]], fountain: [['fountain', -39, 31]] };
function upgrade(d, owned = {}) { // 回傳 { style, spare 買過但沒擺出來的零件, owned }
  const pick = (g, or) => typeof d[g] === 'string' && own(COLORS[g].items, d[g]) ? d[g] : or, form = own(OLD, d.form) ? d.form : 'cabin', on = Array.isArray(d.deco) ? d.deco : [], r = pick('roof', 'red'), c = pick('door', 'teal');
  const list = OLD[form](r, c), up = { villa: -34, castle: 0, mushroom: -10 }[form] || 0, smoke = { ...DECO, smoke: [['smoker', 26, -56 + up]] };
  if (form !== 'castle' && (form !== 'mushroom' || on.includes('smoke'))) list.unshift(on.includes('smoke') ? smoke.smoke[0] : ['chimney', 26, -56 + up]); else if (on.includes('smoke')) list.unshift(['smoker', 0, -44]);
  Object.keys(DECO).forEach(k => { if (k !== 'smoke' && on.includes(k)) list.push(...DECO[k]); });
  const spare = {}, give = k => { spare[k] = (spare[k] || 0) + 1; }, keep = { 'size:m': 1 };
  Object.keys(owned).forEach(key => { const [g, k] = key.split(':'); if (g === 'deco') { if (own(DECO, k) && !on.includes(k)) DECO[k].forEach(q => give(q[0])); } else if (g === 'form') { if (k === 'villa' || k === 'castle') keep['size:l'] = 1; if (own(OLD, k) && k !== form) OLD[k](r, c).forEach(q => { if (!['window', 'door', 'porch'].includes(q[0])) give(q[0]); }); } else keep[key] = 1; });
  if (form === 'villa' || form === 'castle') keep['size:l'] = 1;
  return { style: make('m', pick('wall', 'wood'), list), spare, owned: keep };
}
function resize(style, size) { // 換大小：屋頂跟著牆的高度走，左右照比例挪
  const a = dims(style), b = SIZES[size], s = { ...style, size, parts: [] }, lift = b.wall[1] - a.wall[1];
  s.parts = style.parts.map(q => hold({ ...q, x: q.y > 3 ? q.x * b.w / a.w : q.x * b.wall[0] / a.wall[0], y: q.y < 6 - a.wall[1] ? q.y - lift : q.y }, s)); return s;
}

/* ---------- 給遊戲用的：牆、每個零件的位置、擋路的格子 ---------- */
const wall = style => memo('wall' + style.size + style.wall, () => { const [w, h] = dims(style).wall; return box(w + 2, h + 2, () => { fill(style.wall, 1, 1, w, h); R(1, h - 3, w, 4, '#85808c'); R(1, h - 3, w, 1, '#b5afb5'); }); });
const GROUND = 3; // y 超過這裡就算在前院，會依前後順序和人物互相遮住
function solid(style) { // 擋路的東西。門前那一直排永遠留給人走
  const d = dims(style), out = []; style.parts.forEach(q => { if (q.k === 'crop' || !PARTS[q.k].solid || q.y < -8) return; const w = pic(q, style).width / 2 - 5, ty = Math.min(d.h - 1, Math.floor(d.rows + (q.y - 4) / 16));
    for (let tx = Math.floor(d.w / 2 + (q.x - w) / 16); tx <= Math.floor(d.w / 2 + (q.x + w) / 16); tx++) if (tx >= 0 && tx < d.w && tx !== d.w >> 1) out.push([tx, ty]); }); return out;
}
function paint(g, style, t, pickOne) { // 佈置畫面：把整間房子畫在 g 上，回傳每個零件的方框（照畫的順序）
  const d = dims(style), W = d.w * 16, H = d.top + YARD, base = d.top, out = [];
  g.fillStyle = '#8fd0ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#c4ecf6'; for (const [x, y, w] of [[.1, .12, 26], [.62, .07, 34]]) { g.fillRect(x * W, y * H, w, 5); g.fillRect(x * W + 5, y * H - 3, w - 12, 3); }
  g.fillStyle = '#4fad37'; g.fillRect(0, base - 26, W, H); for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? '#43a035' : '#86d44a'; g.fillRect(Math.floor(hash(i, 1, 3) * W), base - 24 + Math.floor(hash(i, 2, 3) * 56), 2, 1); }
  const put = i => { const q = style.parts[i], im = pic(q, style, t), x = Math.round(W / 2 + q.x - im.width / 2), y = base + q.y - im.height; g.drawImage(im, x, y); out.push({ i, im, x, y }); };
  const all = [...style.parts.keys()], flat = i => style.parts[i].k !== 'crop' && PARTS[style.parts[i].k].flat && style.parts[i].y > GROUND, front = all.filter(i => style.parts[i].y > GROUND && !flat(i)).sort((a, b) => style.parts[a].y - style.parts[b].y);
  all.filter(flat).forEach(put); const w = wall(style); g.drawImage(w, W / 2 - w.width / 2, base - 2 - w.height); all.filter(i => style.parts[i].y <= GROUND).forEach(put); front.forEach(put);
  const s = out.find(q => q.i === pickOne); if (s) { g.strokeStyle = '#2a1a1f'; g.lineWidth = 1; g.strokeRect(s.x - .5, s.y - .5, s.im.width + 1, s.im.height + 1); g.strokeStyle = '#fff06a'; g.setLineDash([3, 3]); g.strokeRect(s.x - .5, s.y - .5, s.im.width + 1, s.im.height + 1); g.setLineDash([]); }
  return out;
}
const icon = (k, style) => { const q = PARTS[k], c = q.tint && FIRST[q.tint]; return memo(['icon', k, style.size, style.wall].join(), () => frames({ k, c }, style)[0].toDataURL()); };
const spot = (k, style, n) => { const [x, y] = k === 'crop' ? [0, -2] : PARTS[k].at(dims(style)); return { x: x + (n % 5) * 5 * (x > 0 ? -1 : 1), y }; }; // 剛擺上去的位置，好幾個一樣的會錯開
return { SIZES, COLORS, TABS, PARTS, MAX, YARD, GROUND, FIRST, dims, basic, clean, upgrade, resize, hold, pic, wall, solid, paint, icon, spot };
})();

/* 峇里島風格的建築和擺設，還有各種地板。1 格 = 16 像素。 */
const BALI = (() => {
'use strict';
const { hash } = ART, { sprite, R, blob, ball, line, foliage, GREEN } = ART.tools, INK = '#2a1a1f';
const TH = ['#5a3d1e', '#86622f', '#b58d48', '#d9b66e', '#f3dea2'], ST = ['#3c3b42', '#5b5a5e', '#7f7c76', '#a39e90', '#c9c3b0'], BK = ['#74301f', '#a34a2f', '#c96c42', '#e69866'], BB = ['#6b5d24', '#9f9038', '#cbbb58', '#efe6a6'], WD = ['#4a2717', '#73412a', '#9c6239', '#c68e56'], MO = '#6f9a44', PI = ['#b32a72', '#e5529f', '#ffa6d2'], LF = ['#14503a', '#1f7a3e', '#3fa047', '#7fce55', '#c4ee86'];
const two = f => { f(-1); f(1); };
// 茅草屋頂：edge(j) 是第 j 列的半寬，下緣參差不齊
function thatch(cx, y, h, edge, seed = 1) {
  for (let j = 0; j < h; j++) { const w = edge(j / h); for (let i = Math.ceil(-w); i <= w; i++) { const u = i / w, lay = (j + Math.floor(hash(i, 3, seed) * 3)) % 8; let k = u < -.5 ? 3 : u < .2 ? 2.4 : u < .7 ? 1.7 : 1; k += (hash(i, j >> 2, seed) - .5) * 1.5; if (lay === 7) k -= 1.2; if (lay === 0) k += .6; R(cx + i, y + j, 1, 1, TH[Math.max(0, Math.min(4, Math.round(k)))]); } }
  const w = edge(1); for (let i = Math.ceil(-w); i <= w; i++) { const n = 2 + Math.floor(hash(i, 9, seed) * 3); R(cx + i, y + h, 1, n, TH[i % 3 ? 1 : 2]); R(cx + i, y + h + n - 1, 1, 1, TH[0]); }
}
const post = (x, y, h) => { R(x, y, 3, h, WD[2]); R(x, y, 1, h, WD[3]); R(x + 2, y, 1, h, WD[0]); R(x - 1, y + h - 3, 5, 3, ST[2]); R(x - 1, y + h - 3, 5, 1, ST[4]); };
function carve(x, y, w, h, P = ST, seed = 2) { // 石塊：一塊一塊疊起來，偶爾有青苔
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const row = j >> 2, seam = j % 4 === 3 || (i + (row & 1) * 4) % 8 === 7, q = hash((i + (row & 1) * 4) >> 3, row, seed + x), top = P.length - 1; let k = i / w < .2 ? top - .6 : i / w < .75 ? top - 1.4 : top - 2.2; if (q > .75) k += .7; if (seam) k -= 1; R(x + i, y + j, 1, 1, P[Math.max(0, Math.min(top, Math.round(k)))]); }
}
const bloom = (x, y) => { R(x, y - 1, 2, 4, '#fff6ea'); R(x - 1, y, 4, 2, '#fff6ea'); R(x, y, 2, 2, '#ffce45'); }; // 緬梔花
const leaf = (x, y, a, len, wide, P = LF) => { for (let i = 0; i < len; i++) { const px = x + Math.cos(a) * i, py = y + Math.sin(a) * i * .9 + i * i / (len * 2.1), q = wide * Math.sin(Math.PI * (i + 2) / (len + 3)); R(px, py - q / 2, 2, q, P[i % 4 === 3 ? 1 : 2]); R(px, py - q / 2, 2, 1, P[4]); R(px, py + q / 2, 1, 1, P[0]); } };
const pot = (x, y, w, h) => { for (let j = 0; j < h; j++) { const q = w / 2 - (j / h) ** 2 * 2.4, c = x + w / 2; R(c - q, y + j, q * 2, 1, ST[2]); R(c - q, y + j, 2, 1, ST[4]); R(c + q - 2, y + j, 2, 1, ST[1]); } R(x - 1, y, w + 2, 2, ST[4]); R(x - 1, y + 2, w + 2, 1, ST[1]); for (let i = 2; i < w - 2; i += 3) R(x + i, y + 5, 1, 2, ST[1]); };

const half = s => { // 對開石門的一邊，中間那一面是平的
  const X = (a, w) => s < 0 ? 19 - a - w : 35 + a; // a：離中間多遠
  for (const [y, h, w, P] of [[58, 8, 19, ST], [30, 28, 14, BK], [26, 4, 17, ST], [18, 8, 11, BK], [15, 3, 13, ST], [9, 6, 8, BK], [6, 3, 9, ST], [2, 4, 4, ST]]) { carve(X(0, w), y, w, h, P, y); R(X(0, w), y, w, 1, P[P.length - 1]); R(X(0, w), y + h - 1, w, 1, P[0]); }
  for (const [a, y] of [[17, 23], [13, 12], [9, 3]]) { R(X(a - 2, 3), y, 3, 4, ST[3]); R(X(a - 1, 1), y - 2, 1, 2, ST[4]); } // 翹起來的角
  R(X(4, 6), 35, 6, 16, ST[1]); R(X(5, 4), 36, 4, 14, ST[3]); R(X(6, 2), 39, 2, 8, ST[4]); R(X(5, 4), 42, 4, 2, ST[2]); R(X(11, 3), 56, 3, 2, MO); R(X(2, 4), 64, 4, 1, MO); bloom(X(13, 2), 54);
};
const PICS = {
  bale: sprite(72, 82, () => { // 茅草涼亭
    R(13, 32, 46, 34, '#6d5a3c'); R(13, 32, 46, 7, '#463622'); for (let x = 15; x < 58; x += 6) R(x, 39, 1, 24, '#7f6a48');
    R(6, 66, 60, 4, WD[3]); R(6, 67, 60, 1, WD[2]); R(6, 70, 60, 3, WD[1]); for (let x = 10; x < 66; x += 8) R(x, 67, 1, 6, WD[0]); carve(3, 73, 66, 7, ST, 4); R(3, 73, 66, 1, ST[4]);
    R(16, 58, 40, 6, '#f7efdc'); R(16, 58, 40, 2, '#ffffff'); R(16, 64, 40, 2, '#c9b894'); for (const [x, a, b] of [[18, '#d9a42c', '#ffdc78'], [28, PI[0], PI[1]], [44, '#d9a42c', '#ffdc78']]) { R(x, 52, 8, 7, a); R(x, 52, 7, 5, b); }
    for (const x of [9, 24, 45, 60]) post(x, 32, 38);
    two(s => { for (let i = 0; i < 6; i++) { const x = s < 0 ? 12 + i : 59 - i; R(x, 34, 1, 24 - i * 3, i % 2 ? '#fff6df' : '#e6d8b6'); } R(s < 0 ? 11 : 57, 50, 4, 2, '#e9b83a'); });
    thatch(36, 7, 26, t => 4 + 30 * t ** .8, 5); R(30, 4, 12, 4, TH[1]); R(30, 4, 12, 1, TH[3]); R(28, 2, 3, 4, WD[1]); R(41, 2, 3, 4, WD[1]); R(35, 1, 2, 4, WD[2]);
  }, INK),
  lumbung: sprite(56, 82, () => { // 高腳穀倉：像鐘一樣的圓屋頂，下面是四根柱子
    R(11, 50, 34, 22, '#3f3122'); for (const x of [9, 19, 34, 44]) post(x, 48, 27); carve(4, 75, 48, 5, ST, 6); R(4, 75, 48, 1, ST[4]);
    for (const x of [7, 17, 32, 42]) { R(x, 47, 7, 2, ST[3]); R(x + 1, 49, 5, 1, ST[1]); } R(5, 43, 46, 5, WD[2]); R(5, 43, 46, 1, WD[3]); R(5, 47, 46, 1, WD[0]);
    line(25, 75, 25, 49, WD[3], 1); line(30, 75, 30, 49, WD[2], 1); for (let y = 52; y < 74; y += 4) R(25, y, 6, 1, WD[3]);
    thatch(28, 5, 36, t => 2 + 22 * Math.sin(Math.min(1, t * 1.12) * Math.PI / 2) ** .75 + (t > .88 ? (t - .88) * 16 : 0), 8);
    for (let j = 0; j < 16; j++) { const w = 8 * Math.sqrt(j / 15); R(28 - w, 22 + j, w * 2, 1, j < 2 ? WD[0] : j % 4 === 3 ? WD[1] : WD[2]); } R(24, 29, 8, 9, INK); R(25, 30, 6, 8, '#5a3420'); R(25, 30, 3, 8, WD[1]); blob(28, 25, 1.6, 1.6, '#e9b83a'); R(27, 1, 2, 5, WD[1]);
  }, INK),
  baligate: sprite(54, 68, () => two(half), INK),
  baliwall: sprite(16, 28, () => { // 左右不描邊，排在一起才會連起來
    R(0, 0, 16, 1, INK); R(0, 1, 16, 3, ST[4]); R(0, 4, 16, 2, ST[2]); R(0, 6, 16, 1, ST[0]); for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) { const row = j >> 2; R(i, 7 + j, 1, 1, j % 4 === 3 || (i + (row & 1) * 4) % 8 === 7 ? BK[0] : hash((i + (row & 1) * 4) >> 3, row, 4) > .6 ? BK[2] : BK[1]); }
    R(4, 9, 8, 9, ST[1]); R(5, 10, 6, 7, ST[3]); R(7, 10, 2, 7, ST[4]); R(5, 13, 6, 1, ST[2]); R(0, 21, 16, 6, ST[2]); R(0, 21, 16, 1, ST[4]); R(7, 22, 1, 5, ST[1]); R(15, 22, 1, 5, ST[1]); R(1, 25, 3, 1, MO); R(0, 27, 16, 1, INK);
  }),
  bamboofence: sprite(16, 26, () => { for (let i = 0; i < 4; i++) { const x = i * 4, y = 2 + [0, 2, 1, 3][i]; R(x, y - 1, 4, 1, INK); R(x, y, 4, 25 - y, BB[2]); R(x, y, 1, 25 - y, BB[3]); R(x + 3, y, 1, 25 - y, BB[0]); R(x, y, 4, 1, BB[3]); for (const q of [8, 15, 21]) R(x, q + i % 2 * 2, 4, 1, BB[1]); } for (const y of [9, 19]) { R(0, y, 16, 2, '#8a5a34'); R(0, y, 16, 1, '#b98552'); } R(0, 25, 16, 1, INK); }),
  parasol: sprite(44, 50, () => { R(21, 14, 3, 33, WD[2]); R(21, 14, 1, 33, WD[3]); blob(22, 46, 7, 2.6, ST[2]); blob(22, 45, 6, 2, ST[4]); thatch(22, 5, 14, t => 2 + 17 * t ** .9, 3); R(20, 2, 4, 4, TH[1]); R(20, 2, 4, 1, TH[3]); }, INK),
  rattan: sprite(38, 30, () => { // 竹編沙發
    R(4, 3, 30, 14, BB[1]); for (let y = 4; y < 17; y += 3) for (let x = 5; x < 33; x += 4) { R(x + (y % 2) * 2, y, 2, 2, BB[3]); } R(3, 2, 32, 2, BB[3]); for (const x of [2, 32]) { R(x, 9, 4, 18, BB[2]); R(x, 9, 1, 18, BB[3]); R(x + 3, 9, 1, 18, BB[0]); R(x - 1, 8, 6, 2, BB[3]); }
    R(6, 16, 26, 5, '#fbf3e0'); R(6, 16, 26, 2, '#ffffff'); R(18, 16, 1, 5, '#cdbd98'); R(6, 21, 26, 4, BB[1]); R(6, 24, 26, 1, BB[0]); R(8, 9, 8, 7, '#2f9a94'); R(8, 9, 7, 5, '#62c8bc'); R(22, 9, 8, 7, PI[0]); R(22, 9, 7, 5, PI[1]);
  }, INK),
  lotus: sprite(50, 32, () => { // 荷花池
    blob(25, 17, 24, 13, ST[1]); blob(25, 16, 24, 13, ST[3]); for (let a = 0; a < 18; a++) { const t = a / 18 * 6.283, x = 25 + Math.cos(t) * 22, y = 16 + Math.sin(t) * 11.4; blob(x, y, 3.2, 2.2, ST[2 + a % 3]); } blob(25, 16.5, 19, 9, '#1f6f86'); blob(24, 15.5, 17, 7, '#3b9fb0'); R(14, 12, 7, 1, '#9fe0e4'); R(30, 20, 8, 1, '#9fe0e4');
    for (const [x, y, r] of [[14, 17, 4], [34, 13, 4.4], [25, 21, 4], [22, 11, 3]]) { blob(x, y, r, r * .55, LF[1]); blob(x - .5, y - .4, r - 1, r * .4, LF[3]); R(x, y, r, 1, '#1f6f86'); }
    for (const [x, y] of [[17, 13], [33, 9], [27, 17]]) { R(x - 3, y + 1, 7, 3, PI[1]); R(x - 2, y - 1, 2, 4, PI[2]); R(x + 1, y - 1, 2, 4, PI[2]); R(x, y - 2, 1, 5, '#ffe3f1'); R(x - 1, y + 3, 3, 1, PI[0]); R(x, y + 1, 1, 1, '#ffd34a'); }
  }, INK),
  balilamp: sprite(22, 42, () => { // 石雕燈
    carve(4, 34, 14, 6, ST, 3); R(4, 34, 14, 1, ST[4]); R(7, 25, 8, 9, ST[2]); R(7, 25, 2, 9, ST[4]); R(13, 25, 2, 9, ST[1]); R(3, 22, 16, 3, ST[3]); R(3, 22, 16, 1, ST[4]); R(5, 12, 12, 10, ST[1]); R(7, 13, 8, 9, '#ffb84a'); R(8, 14, 6, 7, '#ffe79a'); R(10, 13, 2, 9, ST[2]); R(7, 17, 8, 1, ST[2]);
    for (let j = 0; j < 7; j++) R(10.5 - j * 1.4, 5 + j, j * 2.8 + 1, 1, ST[j < 2 ? 4 : j % 3 === 2 ? 1 : 3]); R(1, 10, 2, 3, ST[3]); R(19, 10, 2, 3, ST[3]); R(10, 1, 2, 5, ST[3]); R(5, 38, 4, 1, MO); R(14, 35, 3, 1, MO);
  }, INK),
  tikitorch: sprite(16, 46, () => { R(7, 15, 3, 29, BB[2]); R(7, 15, 1, 29, BB[3]); for (const y of [22, 30, 38]) R(7, y, 3, 1, BB[0]); R(4, 11, 8, 6, TH[1]); for (let x = 4; x < 12; x += 2) R(x, 11, 1, 6, TH[3]); R(3, 10, 10, 2, WD[1]); blob(8, 7, 3.2, 4, '#e8602c'); R(7, 1, 2, 4, '#e8602c'); blob(8, 8, 2.2, 2.8, '#ffa83a'); blob(8, 9, 1.2, 1.5, '#fff0a0'); R(4, 43, 9, 2, ST[2]); }, INK),
  frangipani: sprite(42, 50, () => { // 緬梔花樹
    pot(13, 35, 16, 13); line(21, 35, 21, 26, '#9a8a78', 3); line(21, 28, 11, 17, '#9a8a78', 3); line(21, 27, 31, 16, '#9a8a78', 3); line(21, 27, 21, 14, '#b5a592', 2);
    for (const [x, y] of [[10, 14], [31, 13], [21, 9]]) { for (const a of [-2.8, -2.1, -1.57, -1, -.3, .5, 2.6]) leaf(x, y, a, 8, 4); } for (const [x, y] of [[8, 11], [13, 14], [20, 6], [24, 10], [30, 9], [33, 14], [17, 11]]) bloom(x, y); bloom(8, 45); bloom(33, 46);
  }, INK),
  plantain: sprite(44, 54, () => { pot(14, 39, 16, 13); for (const [x, w] of [[19, 3], [23, 3]]) { R(x, 24, w, 15, '#94ab52'); R(x, 24, 1, 15, '#c4d47c'); R(x + w - 1, 24, 1, 15, '#5f7a34'); } for (const [a, n, w] of [[-2.9, 15, 6], [-.2, 15, 6], [-2.35, 19, 7], [-.8, 19, 7], [-1.85, 20, 7], [-1.3, 20, 7], [2.75, 11, 5], [.35, 11, 5]]) leaf(22, 25, a, n, w); R(27, 27, 3, 5, PI[0]); R(27, 27, 2, 3, PI[1]); }, INK),
  penjor: sprite(40, 78, () => { // 迎賓竹飾：彎彎的長竹竿，掛著編織的葉子
    const at = t => [10 + 24 * Math.max(0, t - .45) ** 1.7 * 2.6, 74 - 70 * Math.sin(Math.min(1, t) * 1.5)]; for (let i = 0; i <= 120; i++) { const [x, y] = at(i / 120), w = 3 - i / 60; R(x, y, Math.max(1, w), 2, i % 17 === 0 ? BB[0] : BB[2]); R(x, y, 1, 1, BB[3]); }
    for (let i = 22; i <= 118; i += 12) { const [x, y] = at(i / 120), s = i % 24 < 12 ? 1 : -1; for (let j = 0; j < 7; j++) R(x + 1 + s * (1 + j * .8), y + j, 2, 2, j % 2 ? '#f6edc0' : '#d8c878'); R(x + 1 + s * 6, y + 6, 2, 3, i % 36 ? '#e9b83a' : PI[1]); }
    const [x, y] = at(1); R(x, y, 1, 15, '#d8c878'); for (let j = 0; j < 3; j++) { const q = y + 4 + j * 5; R(x - 2, q, 5, 2, '#f6edc0'); R(x - 1, q + 2, 3, 1, '#d8c878'); } R(x - 1, y + 17, 3, 4, '#e9b83a'); R(6, 71, 11, 5, ST[2]); R(6, 71, 11, 1, ST[4]); R(8, 48, 7, 5, '#fff6df'); R(8, 52, 7, 2, '#e9b83a');
  }, INK),
  stonefrog: sprite(28, 30, () => { // 青蛙石像
    carve(3, 23, 22, 6, ST, 7); R(3, 23, 22, 1, ST[4]); ball(14, 16, 9, 7, ST.slice(1)); ball(6, 19, 4, 4, ST.slice(0, 4)); ball(22, 19, 4, 4, ST.slice(0, 4)); two(s => { ball(14 + s * 5, 7, 3.4, 3.4, ST.slice(1)); R(13 + s * 5, 6, 2, 2, INK); }); R(9, 13, 11, 1, ST[0]); R(8, 12, 1, 1, ST[0]); R(20, 12, 1, 1, ST[0]); blob(14, 18, 4.4, 3, ST[4]); R(8, 21, 3, 2, ST[4]); R(18, 21, 3, 2, ST[4]); R(4, 26, 4, 1, MO); R(18, 24, 5, 1, MO); bloom(20, 2);
  }, INK),
};
/* ---------- 地板：一格一塊，四邊都接得起來 ---------- */
const floor = f => sprite(16, 16, f), px = f => floor(() => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = f(x, y); if (c) R(x, y, 1, 1, c); } });
const pick = (P, k) => P[Math.max(0, Math.min(P.length - 1, Math.round(k)))];
Object.assign(PICS, {
  deckfloor: px((x, y) => { const r = y >> 2, end = x === [3, 11, 7, 15][r]; return y % 4 === 3 ? '#5f3a22' : end ? '#6f452a' : y % 4 === 0 ? '#d09a62' : pick(['#a46c40', '#b57a49', '#c38a55'], hash(x >> 2, y, 21) * 2 + [0, .5, -.3, .3][r]); }),
  brickfloor: px((x, y) => { const r = y >> 2, u = (x + (r & 1) * 4) % 8; return y % 4 === 3 || u === 7 ? '#8d6a58' : y % 4 === 0 ? '#d98560' : pick(['#a94e36', '#bb5e41', '#c96d4c'], hash(((x + (r & 1) * 4) % 16) >> 3, r, 22) * 2.4); }),
  cobblefloor: px((x, y) => { let a = 9, b = 9, n = 0, lit = 0; for (let i = 0; i < 9; i++) { const cx = (i % 3) * 5.33 + 1.6 + hash(i, 1, 23) * 1.8 + (Math.floor(i / 3) % 2) * 2, cy = Math.floor(i / 3) * 5.33 + 1.6 + hash(i, 2, 23) * 1.8; for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) { const u = x - cx - ox, v = y - cy - oy, d = Math.hypot(u, v); if (d < a) { b = a; a = d; n = i; lit = u + v; } else if (d < b) b = d; } } const P = [['#8d8880', '#aaa49a', '#c9c3b6'], ['#97897a', '#b3a592', '#d0c3af'], ['#858a90', '#a1a7ad', '#c0c6ca']][n % 3]; return b - a < .9 ? '#69645f' : P[lit < -1.6 ? 2 : lit < 1.6 ? 1 : 0]; }),
  marblefloor: px((x, y) => x === 15 || y === 15 ? '#c9c3bb' : x === 0 || y === 0 ? '#ffffff' : Math.abs((x * .8 + y + Math.sin(x * .9) * 2) % 13 - 6) < .5 ? '#d4d0d0' : hash(x >> 1, y >> 1, 24) > .8 ? '#f1ede8' : '#f8f5f0'),
  bluefloor: px((x, y) => { const a = Math.min(x, 15 - x), b = Math.min(y, 15 - y), d = 15 - a - b, e = Math.abs(a - b); return a === 0 || b === 0 ? '#c8d6e2' : d === 7 || d === 8 ? '#2f64a8' : d < 3 ? '#f0b84a' : d < 5 ? '#2f64a8' : e === 0 ? '#5b9ad0' : a + b < 4 ? '#2f64a8' : '#f6f8f6'; }),
  checkfloor: px((x, y) => { const dark = (x >> 3) + (y >> 3) & 1, u = x % 8, v = y % 8; return dark ? (u === 0 || v === 0 ? '#5a5a66' : u === 7 || v === 7 ? '#26262e' : '#3a3a46') : u === 0 || v === 0 ? '#ffffff' : u === 7 || v === 7 ? '#cfc8bc' : '#efeae0'; }),
  balifloor: floor(() => { for (const [x, y, w, h] of [[0, 0, 15, 7], [0, 8, 7, 7], [8, 8, 7, 7]]) { R(x, y, w, h, ST[2]); R(x, y, w, 1, ST[4]); R(x, y, 1, h, ST[3]); R(x, y + h - 1, w, 1, ST[1]); R(x + w - 1, y, 1, h, ST[1]); for (let i = 0; i < w * h / 9; i++) R(x + 1 + Math.floor(hash(i, x, 25) * (w - 2)), y + 1 + Math.floor(hash(i, y + 3, 26) * (h - 2)), 1, 1, i % 2 ? ST[3] : ST[1]); } R(2, 7, 2, 1, LF[3]); R(7, 11, 1, 2, LF[3]); R(11, 7, 1, 1, LF[4]); }),
});
return { PICS };
})();

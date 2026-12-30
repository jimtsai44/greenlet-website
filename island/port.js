/* 漁港、漁村和海中地形的圖：房子、漁船、礁岩、海草、沈船、漩渦。 */
const PORT = (() => {
'use strict';
const { hash, noise } = ART, { sprite, R, blob, ball, line, planks, roof, pane, tone, BARK, PLANK } = ART.tools, INK = '#1d2438';
const ROCK = ['#3b4358', '#5c6680', '#8791a6', '#bcc4d0'], CORAL = [['#8f2f52', '#d8507c', '#ff8fae'], ['#a8481a', '#f08a3c', '#ffc27a'], ['#5a3a94', '#9468d0', '#c8a4f4']];
/* ---------- 漁村 ---------- */
const TILES = [['#1c3f5c', '#2c628a', '#4288b4', '#76b8d8'], ['#6a2430', '#96383a', '#c0544a', '#e88868'], ['#1f5548', '#2f7c66', '#4aa386', '#8cd4b4'], ['#6a4a1c', '#98702c', '#c89a44', '#ecc878']];
const WALLS = [['#8a8f98', '#c4cbd0', '#eef0ec', '#ffffff'], ['#7a6248', '#b49672', '#e2c89c', '#fae8c4'], ['#4a7088', '#7ca4b8', '#aed0dc', '#e0f2f6'], ['#8a5a5a', '#bc8c84', '#e8c0b0', '#fce4d8']];
const house = [0, 1, 2, 3].map(i => sprite(58, 66, () => {
  for (const x of [8, 26, 45]) R(x, 54, 5, 9, '#4a2a1c'); planks(6, 28, 46, 28, WALLS[i]); R(6, 55, 46, 2, WALLS[i][0]); roof(1, 57, 6, 30, 11, TILES[i]);
  R(40, 1, 7, 10, '#77717f'); R(40, 1, 7, 2, '#bdb7bf'); // 煙囪
  R(12, 37, 12, 22, '#4a2a1c'); R(14, 39, 8, 20, PLANK[2]); R(14, 39, 8, 1, PLANK[3]); R(20, 48, 1, 2, '#ffd75e'); R(10, 59, 16, 3, PLANK[1]); pane(33, 38, 12, 10);
  ball(28, 21, 4, 4, ['#a83226', '#d94c35', '#fff']); blob(28, 21, 1.6, 1.6, TILES[i][1]); // 救生圈
}, INK));
const boat = [['#e2483c', '#a82a30'], ['#3c8fd0', '#285f98'], ['#f0b03c', '#b87820']].map(([a, b], i) => sprite(76, 66, () => {
  for (let y = 40; y < 58; y++) { const k = (y - 40) * .55, l = 4 + k, r = 73 - k * .7 + (y < 44 ? 1 : 0); R(l, y, r - l, 1, y < 44 ? '#fdf6e6' : y < 51 ? a : y < 54 ? b : '#3b2a3a'); }
  R(3, 38, 71, 3, PLANK[2]); R(3, 38, 71, 1, PLANK[3]); R(68, 33, 5, 6, PLANK[1]);
  R(30, 18, 24, 21, '#e8ecec'); R(30, 18, 3, 21, '#ffffff'); R(51, 18, 3, 21, '#aab4bc'); R(28, 15, 28, 4, a); R(28, 15, 28, 1, '#fff6e0'); R(35, 23, 7, 7, '#4a8fc4'); R(45, 23, 6, 7, '#4a8fc4'); R(35, 23, 3, 2, '#bdeaf5'); R(45, 23, 2, 2, '#bdeaf5');
  R(19, 5, 2, 34, BARK[2]); line(20, 6, 5, 36, '#d8c39a'); line(20, 6, 30, 16, '#d8c39a'); R(21, 6, 9, 5, i === 1 ? '#fff' : '#ffe04f'); R(23, 8, 5, 1, a);
  for (const x of [10, 14]) ball(x, 36, 3, 3, ['#4a6a4a', '#7a9a68', '#a8c488']); for (const x of [16, 34, 52]) ball(x, 48, 2.4, 2.8, ['#2a2a34', '#4a4a58', '#707084']);
}, INK));
const rack = sprite(44, 32, () => { R(4, 4, 3, 26, PLANK[1]); R(37, 4, 3, 26, PLANK[1]); R(2, 5, 40, 3, PLANK[2]); R(2, 5, 40, 1, PLANK[3]); for (let i = 0; i < 6; i++) { const x = 9 + i * 5; R(x, 8, 3, 9, i % 2 ? '#c8d8dc' : '#f0b08c'); R(x, 8, 1, 9, '#fff'); R(x, 17, 3, 2, i % 2 ? '#7f9aa8' : '#c07a58'); } }, INK);
const net = sprite(40, 24, () => { for (let y = 0; y < 18; y++) { const w = 6 + y * .75; for (let x = -w; x < w; x++) if ((x + y + 60 | 0) % 4 === 0 || (x - y + 60 | 0) % 4 === 0) R(20 + x, 4 + y, 1, 1, '#6d8a7a'); } for (const x of [7, 14, 21, 28, 34]) ball(x, 20, 2, 2, ['#a8441c', '#e87a30', '#ffb868']); }, INK);
const crate = sprite(24, 22, () => { planks(2, 8, 20, 12, PLANK); R(2, 8, 20, 1, PLANK[3]); R(3, 5, 18, 4, '#e4f6fb'); for (const [x, c] of [[4, '#5f8dbd'], [10, '#f28d86'], [15, '#5f8dbd']]) { R(x, 4, 5, 3, c); R(x, 4, 5, 1, '#e8f4f8'); } }, INK);
const buoy = sprite(16, 26, () => { ball(8, 18, 6, 5, ['#8f2a30', '#d9483e', '#ff8a70']); R(3, 16, 10, 2, '#fff'); R(7, 5, 2, 9, '#4b4556'); R(5, 2, 6, 4, '#ffe28a'); }, INK);
const anchor = sprite(26, 34, () => { ball(13, 6, 4, 4, ['#4f5a6e', '#7a879c']); blob(13, 6, 2, 2, '#2a3040'); R(12, 9, 3, 19, '#7a879c'); R(12, 9, 1, 19, '#b0bccc'); R(7, 13, 13, 3, '#7a879c'); for (let i = -9; i <= 9; i++) R(13 + i, 28 - i * i * .09, 2, 3, '#5c687c'); R(3, 30, 20, 3, '#a29ca3'); }, INK);
/* ---------- 海中地形 ---------- */
const rocks = [0, 1, 2].map(i => sprite(40, 34, () => { const s = [[[14, 20, 10, 12], [27, 24, 8, 7]], [[20, 23, 13, 8], [12, 18, 6, 7]], [[24, 18, 8, 14], [13, 25, 9, 6]]][i]; for (const [x, y, a, b] of s) ball(x, y, a, b, ROCK); for (let k = 0; k < 5; k++) R(8 + hash(i, k, 43) * 22, 22 + hash(i, k, 44) * 6, 2, 2, k % 2 ? '#4f9a6a' : '#e8dcc8'); for (let x = 3; x < 37; x++) if (hash(x, i, 45) > .25) R(x, 30 + (x % 5 ? 0 : 1), 1, 2, '#d8f4fa'); }, INK));
// 珊瑚和海草：每一格畫一小叢，互相疊在一起就是一大片。顏色比較淡，像在水面下
const coral = Array.from({ length: 6 }, (_, i) => sprite(28, 24, () => { for (let n = 0; n < 3; n++) { const x = 7 + hash(i, n, 151) * 14, y = 11 + hash(i, n, 152) * 7, p = CORAL[(i + n) % 3]; blob(x, y + 1, 6, 3.4, '#2f6ba0'); if (i % 2) for (let k = 0; k < 3; k++) { const h = 3 + hash(i + n, k, 153) * 4; R(x - 3 + k * 2.6, y - h, 2, h + 1, p[1]); R(x - 3 + k * 2.6, y - h, 2, 1, p[2]); } else { blob(x, y - 1, 3.4, 2.2, p[0]); blob(x, y - 1.6, 2.6, 1.5, p[1]); R(x - 1, y - 3, 2, 1, p[2]); } } }));
const kelp = Array.from({ length: 5 }, (_, i) => [0, 1, 2, 3].map(f => sprite(26, 26, () => { for (let n = 0; n < 4; n++) { const x = 5 + hash(i, n, 154) * 15, y = 17 + hash(i, n, 155) * 7, h = 7 + hash(i, n, 156) * 8, p = (i + n) % 4 ? ['#1f6a5c', '#2f9470', '#6cc890'] : ['#4a6a2c', '#7a9a38', '#b4cc60']; for (let k = 0; k < h; k += 2) R(x + Math.sin(f * Math.PI / 2 + n + k * .25) * k * .16, y - k, k > h * .6 ? 1 : 2, 2, p[k > h * .7 ? 2 : k > h * .3 ? 1 : 0]); } })));
function beds(c, X, Y, x1, y1, x2, y2, t, calm) { // 畫面裡的珊瑚和海草
  const { BED, inWorld, index } = WORLD; for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
    if (!inWorld(x, y)) continue; const k = BED[index(x, y)]; if (!k) continue; const q = hash(x, y, 157), dx = (hash(x, y, 158) - .5) * 8, dy = (hash(x, y, 159) - .5) * 6; if (q > .82) continue;
    const im = k === 1 ? coral[Math.floor(q * 97) % 6] : kelp[Math.floor(q * 97) % 5][calm ? 0 : Math.floor(t / 420 + x * .6 + y * .3) & 3]; c.globalAlpha = k === 1 ? .62 : .7; c.drawImage(im, Math.round(x * 16 + 8 - im.width / 2 + dx) - X, Math.round(y * 16 + 8 - im.height / 2 + dy) - Y);
  }
  c.globalAlpha = 1;
}
const wrecks = [sprite(112, 92, () => { // 斜斜沉在水裡的木船，破了一個洞
  for (let i = 0; i < 92; i++) { const x = 8 + i, top = 58 - i * .2 - (i > 74 ? (i - 74) * .7 : 0) + (i < 14 ? (14 - i) * .5 : 0), end = 82; for (let y = Math.round(top); y < end; y++) { const v = y - Math.round(top), hole = Math.hypot((i - 36) / 11, (y - 68) / 7) < 1 + hash(i, y >> 1, 46) * .25; if (hole) { R(x, y, 1, 1, '#1a1a2a'); continue; } R(x, y, 1, 1, v < 2 ? '#a8845c' : v % 7 === 0 ? '#2f2028' : hash(x >> 2, y / 7 | 0, 47) > .72 ? '#4c3a36' : hash(x >> 3, y, 48) > .9 ? '#4f8a5c' : '#6b5044'); } }
  line(44, 52, 34, 8, '#3a2a28', 4); line(45, 52, 35, 8, '#7a5c48', 2); line(22, 22, 52, 15, '#5a4438', 3); for (let y = 0; y < 22; y++) for (let x = 0; x < 20; x++) if (hash(x >> 1, y >> 1, 49) > .2 + y * .022) R(27 + x + y * .15, 21 + y - x * .23, 1, 1, (x + y) % 9 ? '#c8bfa8' : '#968c78');
  line(76, 40, 82, 16, '#5a4438', 3); for (const x of [60, 70, 80]) { R(x, 46 - (x - 60) * .2, 2, 7, '#8a6a4c'); } R(58, 45, 28, 2, '#8a6a4c');
  for (let x = 2; x < 108; x++) if (hash(x, 5, 50) > .22) R(x, 81 + (x % 6 ? 0 : 1), 1, 2 + (x % 3), x % 4 ? '#bfe8f4' : '#f0fbfe');
}, INK),
sprite(124, 92, () => { // 生鏽的鐵殼蒸汽船：船尾沉下去，船頭翹起來
  const deck = i => 74 - i * .38 - (i > 80 ? (i - 80) * .3 : 0);
  line(52, 48, 45, 14, '#2c2a38', 13); line(52, 48, 45, 14, '#5a5664', 10); line(50, 48, 43, 14, '#8a8690', 3); line(47, 25, 45, 16, '#a8442e', 11); blob(44.5, 13, 6, 3, '#1c1a26'); // 煙囪
  for (let i = 0; i < 40; i++) { const x = 36 + i, y = Math.round(deck(i + 28)) - 17; R(x, y, 1, 18, i % 13 > 4 && i % 13 < 10 ? '#1d3048' : '#b9b4a8'); R(x, y, 1, 4, '#d8d2c2'); R(x, y + 11, 1, 7, hash(i >> 1, 3, 63) > .6 ? '#a8623e' : '#958e84'); } // 船艙
  for (let i = 0; i < 108; i++) { const x = 8 + i, top = Math.round(deck(i)), end = 83 - Math.max(0, i - 84) * .9; for (let y = top; y < end; y++) { const v = y - top, rust = hash(x >> 1, 0, 64) > .62 && v < 6 + hash(x >> 1, 1, 64) * 22; R(x, y, 1, 1, v < 2 ? '#c8c0b0' : v < 5 ? '#59677a' : rust ? '#a45a34' : v > 24 ? '#7c3426' : (x + (v >> 3) * 5) % 17 === 0 ? '#2a3444' : '#435268'); } }
  for (let i = 40; i < 100; i += 12) { const y = Math.round(deck(i)) + 11; blob(8 + i, y, 3, 3, '#8a93a0'); blob(8 + i, y, 2, 2, '#14202e'); } // 圓窗
  for (let i = 74; i < 106; i += 6) R(8 + i, Math.round(deck(i)) - 6, 1, 7, '#c8c0b0'); line(82, Math.round(deck(74)) - 6, 113, Math.round(deck(105)) - 6, '#c8c0b0', 1);
  line(98, 34, 94, 6, '#6a6470', 2); line(95, 9, 108, 22, '#8a8690', 1); for (const [x, y, h] of [[20, 69, 7], [60, 78, 5], [84, 72, 8]]) R(x, y, 3, h, '#4f8a5c');
  for (let x = 2; x < 104; x++) if (hash(x, 6, 50) > .22) R(x, 82 + (x % 6 ? 0 : 1), 1, 2 + (x % 3), x % 4 ? '#bfe8f4' : '#f0fbfe');
}, INK),
sprite(124, 96, () => { // 斷成兩半的大帆船：左邊是船尾的樓，右邊只剩一根根肋骨和船頭
  const WD = ['#3a2620', '#5e4032', '#80583e', '#a87a50'], GO = ['#8a6420', '#d8a83c', '#ffe08a'];
  for (let i = 0; i < 8; i++) { const x = 52 + i * 7, h = 36 - Math.abs(i - 1.5) * 3.2; for (const [s, col] of [[-6, WD[0]], [4, WD[2]]]) for (let k = 0; k < h; k++) { const u = k / h; R(x + s + Math.sin(u * 2.6) * (s < 0 ? -3 : 5), 84 - k, 3, 1, u > .9 ? WD[3] : col); } } // 肋骨
  line(48, 82, 104, 80, WD[1], 5); line(48, 80, 104, 78, WD[3], 1);
  for (let k = 0; k < 44; k++) { const x = 98 + (k / 44) ** 2 * 14; R(x, 84 - k, 6 - k * .05, 1, k % 8 ? WD[2] : WD[0]); R(x + 4, 84 - k, 2, 1, WD[3]); } line(108, 44, 121, 34, WD[2], 3); ball(111, 41, 4, 4, GO); // 船頭和金色的船首像
  line(66, 82, 74, 20, WD[0], 5); line(67, 82, 75, 20, WD[2], 3); line(60, 34, 88, 41, WD[1], 3); // 桅杆，掛著破掉的帆
  for (let y = 0; y < 26; y++) for (let x = 0; x < 24; x++) if (hash(x >> 2, 4, 65) * 26 + 6 > y && hash(x >> 1, y >> 1, 66) > .12) R(62 + x - y * .1, 37 + y + x * .25, 1, 1, x % 7 === 0 ? '#b0a48c' : y < 3 ? '#efe6cc' : '#d6cbb0');
  for (let y = 0; y < 60; y++) { const top = 26 + y, l = 7 + y * .16, r = 43 + (y > 36 ? Math.sin(y * 1.7) * 3 : 0); for (let x = Math.round(l); x < r; x++) R(x, top + (x - 25) * -.1, 1, 1, y % 6 === 0 ? WD[0] : x < l + 3 ? WD[3] : hash(x >> 3, y / 6 | 0, 67) > .74 ? WD[1] : hash(x >> 3, y >> 1, 68) > .93 ? '#4f8a5c' : WD[2]); }
  for (const y of [26, 42, 60]) line(6 + (y - 26) * .1, y + 2, 44, y - 2, GO[1], 2); // 金邊
  for (const [y, n] of [[31, 3], [48, 3]]) for (let i = 0; i < n; i++) { const x = 12 + i * 10, yy = y - i; R(x, yy, 7, 9, GO[0]); R(x + 1, yy + 1, 5, 7, '#1c2c40'); R(x + 3, yy + 1, 1, 7, GO[0]); R(x + 1, yy + 1, 2, 2, '#4a7a94'); }
  for (let x = 8; x < 44; x += 5) R(x, 21 - (x - 25) * .1, 2, 6, WD[3]); line(6, 22, 44, 18, WD[3], 2); R(9, 9, 2, 13, WD[0]); ball(9.5, 8, 4, 4.5, GO); // 船尾燈
  for (let x = 2; x < 112; x++) if (hash(x, 7, 50) > .22) R(x, 84 + (x % 6 ? 0 : 1), 1, 2 + (x % 3), x % 4 ? '#bfe8f4' : '#f0fbfe');
}, INK)];
// 海底遺跡：沉在水裡的石板廣場，柱子和石門露出水面
const SAND = ['#5a5470', '#8c8494', '#c4b8a8', '#efe4c8'];
const ruinBed = sprite(140, 104, () => {
  for (let y = 0; y < 104; y++) for (let x = 0; x < 140; x++) { const d = Math.hypot((x - 70) / 66, (y - 52) / 48) + (noise(x / 9, y / 9, 56) - .5) * .5; if (d > 1) continue; const row = Math.floor(y / 8), o = row % 2 * 7, gap = y % 8 === 0 || (x + o) % 14 === 0, v = hash(Math.floor((x + o) / 14), row, 57); if (v < .16 && d > .4) continue; R(x, y, 1, 1, gap ? '#23558c' : v > .8 ? '#6aa8b8' : v > .5 ? '#5a98b0' : '#4a88a8'); }
  for (let a = 0; a < 200; a++) for (const r of [17, 25]) { const t = a / 200 * Math.PI * 2; if (hash(a >> 3, r, 58) > .2) R(70 + Math.cos(t) * r, 54 + Math.sin(t) * r * .7, 2, 1, '#bfe8d8'); }
});
const foam = (a, b, y) => { for (let x = a; x < b; x++) if (hash(x, y, 59) > .22) R(x, y + (x % 5 ? 0 : 1), 1, 2, x % 4 ? '#bfe8f4' : '#f0fbfe'); };
const shaft = (x, y, h) => { R(x, y, 12, h, SAND[2]); R(x, y, 3, h, SAND[3]); R(x + 9, y, 3, h, SAND[1]); for (const i of [4, 7]) R(x + i, y, 1, h, SAND[1]); for (let i = 0; i < 6; i++) if (hash(x, i, 60) > .4) R(x + 1 + hash(i, x, 61) * 8, y + h - 3 - i * 3, 3, 2, '#5c9a6c'); };
const ruins = [
  sprite(76, 78, () => { shaft(8, 26, 46); shaft(56, 26, 46); R(3, 19, 22, 8, SAND[2]); R(3, 19, 22, 2, SAND[3]); R(51, 19, 22, 8, SAND[2]); R(51, 19, 22, 2, SAND[3]); R(1, 8, 48, 11, SAND[2]); R(1, 8, 48, 2, SAND[3]); R(1, 17, 48, 2, SAND[1]); R(54, 10, 20, 9, SAND[2]); R(54, 10, 20, 2, SAND[3]); for (let x = 5; x < 46; x += 8) { R(x, 12, 4, 1, SAND[0]); R(x + 3, 12, 1, 4, SAND[0]); R(x, 15, 4, 1, SAND[0]); } blob(26, 6, 7, 5, SAND[2]); blob(26, 6, 4, 3, '#f0c850'); R(25, 5, 2, 2, INK); for (const [x, y] of [[4, 19], [12, 19], [44, 19], [66, 19]]) line(x, y, x + 1, y + 6, '#5c9a6c', 2); foam(2, 74, 72); }, INK), // 石門，上面有一隻金色的眼睛
  sprite(26, 56, () => { shaft(7, 12, 38); R(2, 5, 22, 8, SAND[2]); R(2, 5, 22, 2, SAND[3]); R(4, 11, 18, 2, SAND[1]); foam(1, 25, 50); }, INK),
  sprite(30, 32, () => { shaft(9, 9, 18); R(9, 7, 4, 3, SAND[2]); R(17, 5, 3, 5, SAND[2]); foam(3, 28, 27); }, INK),
];
const wreckShade = sprite(124, 34, () => { for (let y = 0; y < 34; y++) for (let x = 0; x < 124; x++) if (Math.hypot((x - 62) / 60, (y - 15) / 16) + noise(x / 7, y / 5, 51) * .3 < 1) R(x, y, 1, 1, '#1f4a80'); });
const FRAMES = 14, spin = [];
function whirl(f) { // 兩條旋臂慢慢轉
  return spin[f] || (spin[f] = sprite(92, 66, () => {
    for (let y = 0; y < 66; y++) for (let x = 0; x < 92; x++) {
      const dx = (x - 46) / 44, dy = (y - 33) / 31, d = Math.hypot(dx, dy); if (d + noise(x / 6, y / 6, 52) * .16 > 1.02) continue;
      const v = Math.sin(Math.atan2(dy, dx) * 2 + Math.log(d + .08) * 5.2 - f / FRAMES * Math.PI * 2);
      R(x, y, 1, 1, d < .13 ? '#0c1f48' : v > .82 ? '#eefbff' : v > .5 ? '#9fdcf0' : v > -.1 ? '#3f86cc' : d < .4 ? '#173a78' : '#2a62ae');
    }
  }));
}
// px：回傳畫面上的位置；c 是畫布。平的部分畫在地面上，突出水面的另外排前後
function bed(z, c, X, Y, t, calm) {
  const x = Math.round(z.x * 16) - X, y = Math.round(z.y * 16) - Y, mid = im => c.drawImage(im, x - Math.round(im.width / 2), y - Math.round(im.height / 2));
  if (z.k === 'whirl') { c.globalAlpha = .88; mid(whirl(calm ? 0 : Math.floor(t / 85) % FRAMES)); }
  if (z.k === 'ruin') { // 石板上的圓陣慢慢發光，氣泡從裡面冒上來
    c.globalAlpha = .8; mid(ruinBed); const v = calm ? .5 : .5 + Math.sin(t / 900) * .5; for (const [r, a] of [[26, .1], [18, .14], [9, .2]]) { c.globalAlpha = a * (.5 + v); c.fillStyle = '#8affea'; c.beginPath(); c.ellipse(x, y + 2, r, r * .7, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 12; i++) { const a = calm ? .4 : (t / 2600 + hash(i, 1, 62)) % 1, s = i % 3 ? 1 : 2; c.globalAlpha = .85 * (1 - a); c.fillStyle = '#e4fbff'; c.fillRect(Math.round(x + (hash(i, 2, 62) - .5) * 84 + (calm ? 0 : Math.sin(t / 300 + i) * 2)), Math.round(y + 12 + (hash(i, 3, 62) - .5) * 40 - a * 26), s, s); }
  }
  if (z.k === 'wreck') { c.globalAlpha = .55; c.drawImage(wreckShade, x - 62, y + 2); }
  c.globalAlpha = 1;
}
const STICK = { wreck: [[0, 1.3]], ruin: [[-.3, -.5, 0], [-3, .9, 1], [2.9, .7, 1], [-1.6, 2.4, 2], [1.7, 2.3, 2]] }; // 突出水面的東西：[x, 底部 y, 哪一張]
const parts = z => (STICK[z.k] || []).map(([a, b, i]) => ({ img: z.k === 'ruin' ? ruins[i] : wrecks[z.look], x: z.x + a, y: z.y + b }));
/* ---------- 海上的水族博物館：現代玻璃建築，三片高低不一樣的圓弧屋頂 ---------- */
const GLASS = ['#1b5a8a', '#2f83b6', '#58b0d6', '#93d6ec', '#d2f3fb'], FRAME = ['#9fb4c6', '#dce8ef', '#ffffff'];
const POOLS = [[16, 164, 62, 26], [152, 158, 38, 32]]; // 一樓的兩個魚缸：[x, y, 寬, 高]，裡面的魚每次重畫
const palace = sprite(232, 208, () => {
  // 一片玻璃殼：lean 大於 1 最高點偏右，小於 1 偏左；屋頂和玻璃格線都順著同一條弧線
  const shell = (x0, x1, base, high, lean, cols, rows, seed, deep) => {
    const top = x => high * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) ** lean) ** .5;
    for (let x = x0; x <= x1; x++) {
      const h = Math.round(top(x)), u = (x - x0) / (x1 - x0), c = Math.floor(u * cols), rib = Math.floor((x - 1 - x0) / (x1 - x0) * cols) !== c;
      for (let j = 0; j < h; j++) {
        const v = j / h, r = Math.floor(v * rows), y = base - h + j, bar = j > 0 && Math.floor((j - 1) / h * rows) !== r;
        let n = 3.4 - u * 1.9 - v * 1.3 + (hash(c, r, seed) - .5) * 1.5; if (deep) n -= .5;
        const shine = (x + y * .8 + seed * 9) % 74; if (shine < 9 || shine > 13 && shine < 16) n += 1; // 斜斜的反光
        R(x, y, 1, 1, rib || bar ? (n > 2.4 ? '#f4fcff' : n > 1 ? '#a6d9ec' : '#5f9fc4') : GLASS[Math.max(0, Math.min(4, Math.round(n)))]);
      }
    }
    for (let x = x0; x <= x1; x++) { const h = Math.round(top(x)), side = Math.max(0, Math.round(top(Math.min(x1, x + 1))) - h, Math.round(top(Math.max(x0, x - 1))) - h), n = Math.min(4 + side, h + 2); R(x, base - h - 2, 1, n, FRAME[2]); if (n < h) R(x, base - h - 2 + n, 1, 1, FRAME[0]); } // 白色的屋頂邊
  };
  shell(112, 228, 196, 180, .7, 7, 9, 3, true); // 後面最高的一片，往右邊滑下去
  shell(30, 196, 196, 122, 1.5, 11, 6, 7); // 中間最大的一片，最高點偏右
  shell(4, 88, 196, 62, .8, 6, 4, 5); // 左前方矮的一片
  // 一樓的大玻璃：看得到裡面的水和魚
  const pool = (x, y, w, h) => {
    R(x - 2, y - 2, w + 4, h + 4, FRAME[1]); R(x - 2, y - 2, w + 4, 1, FRAME[2]); for (let j = 0; j < h; j++) R(x, y + j, w, 1, ['#3fa6d6', '#2f8fc4', '#2478ae', '#1c6498'][Math.min(3, Math.floor(j / h * 4))]);
    R(x, y + h - 4, w, 4, '#dcc48c');
    for (let i = 0; i < w / 22; i++) { const sx = x + 4 + i * 21; for (let v = 0; v < 9; v++) R(sx + Math.round(Math.sin(v / 2) * 1), y + h - 5 - v, 2, 1, i % 2 ? '#e0708e' : '#3fae88'); } for (let i = 0; i < 8; i++) R(x + w - 3 - i, y + 2 + i, 2, 1, '#bfeaf8');
  };
  POOLS.forEach(q => pool(...q));
  // 門：白色的弧形雨遮，左邊長、右邊短
  R(94, 152, 44, 46, FRAME[1]); R(98, 156, 36, 42, '#123a5c'); R(99, 157, 17, 41, '#6cc4e4'); R(117, 157, 16, 41, '#4fa9d0'); for (const x of [99, 117]) { R(x + 2, 159, 2, 36, '#d2f3fb'); for (let j = 0; j < 9; j++) R(x + 5 + j, 176 - j, 2, 1, '#d2f3fb'); } R(113, 176, 2, 8, FRAME[2]); R(118, 176, 2, 8, FRAME[2]);
  for (let x = 80; x < 146; x++) { const h = Math.round(11 * Math.sin(Math.PI * ((x - 80) / 66) ** 1.35) ** .7); R(x, 152 - h, 1, 5, FRAME[2]); R(x, 156 - h, 1, 1, FRAME[0]); }
  R(2, 196, 228, 5, FRAME[2]); R(2, 200, 228, 1, '#c4d2dc'); R(2, 201, 228, 5, '#8fa4b6'); R(2, 203, 228, 1, '#7ad8f4'); R(84, 199, 64, 7, '#eef6fa'); R(84, 202, 64, 1, '#a9bccb'); // 平台，邊緣有一條燈
}, '#173a66');
const pearl = sprite(26, 28, () => { R(5, 21, 16, 5, '#b4bfcc'); R(5, 21, 16, 1, '#ffffff'); for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * .3; line(13, 20, 13 + Math.cos(a) * 11, 20 + Math.sin(a) * 13, i % 2 ? '#e88aa8' : '#ffc8d8', 3); } R(4, 19, 18, 3, '#d8708e'); ball(13, 15, 4, 4, ['#c8a0c8', '#f0d4ec', '#fff4fb', '#ffffff']); }, INK); // 含珍珠的貝殼
// 門口魚缸裡的小魚：[顏色][頭朝左或朝右][尾巴]
const MINI = [['#ff9a3c', '#ffd08a'], ['#ffe04f', '#fff6b8'], ['#ff7a9a', '#ffc4d2'], ['#e8f6ff', '#ffffff'], ['#6ce0c0', '#c8fff0']].map(([a, b]) => [0, 1].map(right => [0, 1].map(f => sprite(11, 7, () => {
  const p = (x, y, w, h, k) => R(right ? 11 - x - w : x, y, w, h, k); p(2, 1, 5, 5, a); p(1, 2, 7, 3, a); p(3, 1, 3, 1, b); p(3, 5, 3, 1, b); p(2, 2, 1, 1, INK); p(8, 2 + f, 1, 2, a); p(9, f ? 2 : 1, 1, f ? 4 : 5, a);
}))));
function front(c, x, y, t, calm) { // x, y 是博物館的底部中央在畫面上的位置
  const X = x - 116, Y = y - 208; if (calm) t = 9000;
  POOLS.forEach(([px, py, w, h], n) => {
    c.save(); c.beginPath(); c.rect(X + px, Y + py, w, h - 4); c.clip();
    for (let i = 0; i < (n ? 3 : 5); i++) { // 來回游，每一條快慢不同，到了邊邊會轉身
      const span = w - 13, d = (t * (.007 + hash(i, n, 71) * .007) + hash(i, n, 72) * span * 2) % (span * 2), right = d < span ? 1 : 0;
      c.drawImage(MINI[(i + n * 2) % 5][right][Math.floor(t / 170 + i) % 2], Math.round(X + px + 1 + (right ? d : span * 2 - d)), Math.round(Y + py + 1 + (i + .5) * (h - 13) / (n ? 3 : 5) - 1 + Math.sin(t / 620 + i * 2) * 1.6));
    }
    if (!calm) { c.fillStyle = 'rgba(230,250,255,.8)'; for (let i = 0; i < 3; i++) c.fillRect(Math.round(X + px + 6 + i * w / 3), Math.round(Y + py + h - 6 - (t * .008 + i * 9) % (h - 6)), 1, 1); }
    c.restore();
  });
}
// 館裡的大水槽：底圖畫一次，水裡的魚每次重畫
let deep = null; const TW = 416, TH = 78;
function tankBack() {
  return deep = deep || sprite(TW, TH, () => {
    for (let y = 0; y < TH; y++) R(0, y, TW, 1, ['#5cc0e8', '#46a8dc', '#3690cc', '#2a78b8', '#2064a2', '#1a5490'][Math.min(5, Math.floor(y / 13))]);
    for (let k = 0; k < 11; k++) for (let y = 0; y < 52; y++) R(12 + k * 38 - y * .5, y, 7 + y * .12, 1, 'rgba(210,245,255,.13)');
    for (let x = 0; x < TW; x++) { const h = 7 + noise(x / 26, 3, 91) * 9; R(x, TH - h, 1, h, '#d8c08a'); R(x, TH - h, 1, 1, '#f4e4b4'); }
    for (let i = 0; i < 26; i++) { const x = 8 + i * 16 + hash(i, 1, 92) * 8, q = CORAL[i % 3]; if (i % 4 === 0) ball(x, TH - 8, 9, 7, ROCK); else if (i % 4 === 2) for (let v = 0; v < 26 + hash(i, 2, 92) * 12; v++) R(x + Math.sin(v / 4 + i) * 2, TH - 6 - v, 2, 1, v % 3 ? '#2f9a78' : '#54c49a'); else for (const [dx, h] of [[-5, 9], [0, 15], [5, 11]]) { R(x + dx, TH - 5 - h, 3, h, q[1]); R(x + dx, TH - 5 - h, 1, h, q[2]); R(x + dx - 1, TH - 7 - h, 4, 3, q[2]); } }
  });
}
function lap(i, n, t, calm) { // 第 i 條（共 n 條）游到哪裡：大家排開繞圈，上面往右、下面往左，才不會疊在一起
  const a = (calm ? 0 : t / 7200) + (i + .5) / n * Math.PI * 2, s = Math.sin(a); return { x: TW / 2 - Math.cos(a) * (TW / 2 - 40), y: 36 - 15 * Math.max(-1, Math.min(1, s * 2.6)) + (calm ? 0 : Math.sin(t / 800 + i * 2) * 1.5), right: s > 0 };
}
function tank(c, x, y, t, calm, list) { // x, y 是畫面上的左上角；list 是 [{ im 圖, flip 圖本來就朝右 }]
  c.save(); c.beginPath(); c.rect(x, y, TW, TH); c.clip(); c.drawImage(tankBack(), x, y);
  list.forEach((q, i) => { const p = lap(i, list.length, t, calm), w = q.im.width, h = q.im.height; c.save(); c.translate(Math.round(x + p.x), Math.round(y + p.y)); if (p.right !== q.flip) c.scale(-1, 1); c.drawImage(q.im, -Math.round(w / 2), -Math.round(h / 2)); c.restore(); });
  if (!calm) { c.fillStyle = 'rgba(230,250,255,.8)'; for (let i = 0; i < 14; i++) c.fillRect(x + 20 + i * 29 + Math.round(Math.sin(t / 500 + i) * 2), Math.round(y + TH - 8 - (t * .014 + i * 23) % (TH - 8)), 1 + i % 2, 1 + i % 2); }
  c.restore();
}
return { palace, front, pearl, tank, lap, TW, TH, house, boat, rack, net, crate, buoy, anchor, bed, beds, rocks, parts };
})();

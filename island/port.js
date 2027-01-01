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
/* ---------- 沉在北邊外海的城：損毀的羅馬建築，比岸上的小很多。白天只是水裡的影子，晚上路燈有一點點光 ---------- */
const MARB = ['#55677f', '#8fa3b2', '#c6d1d0', '#f2efe0'], DUSK = '#2c405f', TILED = ['#6d4650', '#9a6258', '#bd8470'];
const worn = (im, n, seed) => { const g = im.getContext('2d'); for (let i = 0; i < n; i++) g.clearRect(Math.floor(hash(i, seed, 411) * im.width), Math.floor(hash(i, seed, 412) * im.height), 1 + Math.floor(hash(i, seed, 413) * 3), 1 + Math.floor(hash(i, seed, 414) * 2)); return im; }; // 海水磨掉的小缺口
const pole = (x, base, h, full) => { R(x, base - h, 4, h, MARB[2]); R(x, base - h, 1, h, MARB[3]); R(x + 3, base - h, 1, h, MARB[1]); R(x - 1, base - 1, 6, 2, MARB[2]); if (full) { R(x - 1, base - h - 1, 6, 2, MARB[3]); R(x - 1, base - h + 1, 6, 1, MARB[1]); } else R(x, base - h - 1, 2, 1, MARB[3]); };
const steps = (x, y, w, n) => { for (let i = 0; i < n; i++) { R(x - i * 2, y + i * 2, w + i * 4, 2, MARB[2]); R(x - i * 2, y + i * 2, w + i * 4, 1, MARB[3]); } };
const hole = (x, y, w, h) => { R(x, y + w / 2, w, h - w / 2, DUSK); blob(x + w / 2, y + w / 2, w / 2, w / 2, DUSK); }; // 拱門的洞
const rubble = (x, y, n, s) => { for (let i = 0; i < n; i++) { const a = x + hash(i, s, 415) * 14, b = y + hash(i, s, 416) * 5; R(a, b, 3, 2, MARB[1]); R(a, b, 3, 1, MARB[3]); } };
const ROMAN = [
  worn(sprite(56, 44, () => { // 神殿：山牆斷了一半
    R(8, 17, 38, 17, MARB[0]); R(11, 20, 32, 14, DUSK); steps(6, 35, 44, 3); [0, 1, 2, 3, 4, 5].forEach(i => pole(7 + i * 7.6, 35, [17, 17, 17, 17, 9, 13][i], i < 4)); R(5, 13, 31, 4, MARB[2]); R(5, 13, 31, 1, MARB[3]); R(5, 16, 31, 1, MARB[1]);
    for (let i = 0; i < 22; i++) { const h = Math.round(i * .5), y = 12 - h; R(5 + i, y, 1, h + 1, i > 4 ? MARB[1] : MARB[2]); R(5 + i, y, 1, 2, MARB[3]); } for (let i = 0; i < 6; i++) R(27 + i, 4 + i * 1.5, 1, 9 - i * 1.5, MARB[1]); rubble(37, 30, 5, 1);
  }, DUSK), 26, 1),
  worn(sprite(50, 36, () => { // 只剩柱子的廣場
    for (let y = 14; y < 32; y++) for (let x = 2; x < 48; x++) if (hash(x >> 2, y >> 2, 417) > .22) R(x, y, 1, 1, (x >> 2) + (y >> 2) & 1 ? MARB[0] : '#6d8096'); [3, 13, 23, 33, 43].forEach((x, i) => pole(x, 15, [12, 5, 12, 8, 3][i], i % 2 === 0 && i < 4)); R(2, 1, 8, 2, MARB[3]); [3, 13, 23, 33, 43].forEach((x, i) => pole(x, 32, [6, 14, 4, 14, 10][i], i === 1 || i === 3)); R(12, 15, 27, 3, MARB[2]); R(12, 15, 27, 1, MARB[3]);
  }, DUSK), 18, 2),
  worn(sprite(40, 36, () => { // 凱旋門：右上角崩了
    R(3, 9, 33, 24, MARB[2]); R(3, 9, 2, 24, MARB[3]); R(33, 9, 3, 24, MARB[1]); R(2, 7, 36, 3, MARB[3]); R(5, 2, 20, 5, MARB[2]); R(5, 2, 20, 1, MARB[3]); for (let x = 8; x < 23; x += 3) R(x, 4, 2, 1, MARB[0]); hole(14, 13, 11, 20); hole(6, 19, 5, 14); hole(28, 19, 5, 14); R(2, 32, 36, 2, MARB[1]); rubble(25, 30, 5, 3);
  }, DUSK), 20, 3),
  worn(sprite(36, 28, () => { // 屋頂破掉的房子
    R(3, 11, 29, 14, MARB[2]); R(3, 11, 29, 1, MARB[3]); R(29, 11, 3, 14, MARB[1]); for (let y = 0; y < 9; y++) for (let x = 2 + (y < 4 ? 4 - y : 0); x < 33 - (y < 4 ? 4 - y : 0); x++) { const gone = Math.hypot((x - 22) / 8, (y - 4) / 5) + (hash(x >> 1, y >> 1, 418) - .5) * .5 < 1; R(x, 3 + y, 1, 1, gone ? DUSK : TILED[x % 3 === 0 ? 0 : y % 3 ? 1 : 2]); } hole(8, 15, 6, 10); R(19, 15, 4, 4, DUSK); R(25, 15, 3, 4, DUSK);
  }, DUSK), 10, 4),
  worn(sprite(36, 28, () => { // 只剩牆的房子
    R(3, 6, 30, 19, MARB[0]); R(6, 9, 24, 13, DUSK); R(3, 5, 30, 2, MARB[3]); R(3, 7, 3, 17, MARB[2]); R(30, 9, 3, 15, MARB[1]); R(17, 8, 2, 9, MARB[1]); R(3, 21, 11, 5, MARB[2]); R(3, 21, 11, 1, MARB[3]); R(20, 22, 13, 4, MARB[2]); R(20, 22, 13, 1, MARB[3]); rubble(9, 14, 4, 5);
  }, DUSK), 12, 5),
  worn(sprite(36, 26, () => { // 倒下來的柱子和空的底座
    pole(4, 22, 16, true); pole(14, 22, 6); R(22, 15, 9, 8, MARB[1]); R(21, 13, 11, 3, MARB[2]); R(21, 13, 11, 1, MARB[3]); for (const [x, y] of [[11, 24], [17, 23], [24, 24]]) { R(x, y - 1, 5, 3, MARB[2]); R(x, y - 1, 5, 1, MARB[3]); } blob(26.5, 10, 2, 3, MARB[2]);
  }, DUSK), 8, 6),
];
const arena = worn(sprite(112, 78, () => { // 圓形競技場：右邊塌下去
  for (let y = 0; y < 78; y++) for (let x = 0; x < 112; x++) { const u = (x - 55.5) / 52, v = (y - 30) / 25, d = Math.hypot(u, v), fall = Math.max(0, u * 1.3 - v * .5 - .1) * 22 + (hash(x >> 2, 3, 419) - .5) * 5 * (u > 0), low = 30 + Math.sqrt(Math.max(0, 1 - u * u)) * 25;
    if (d < .36) R(x, y, 1, 1, (x + y) % 5 ? '#7d8a8c' : MARB[1]); else if (d < .4) R(x, y, 1, 1, MARB[3]); else if (d < 1) { const ring = Math.floor((d - .4) * 13); R(x, y, 1, 1, Math.abs(Math.atan2(v, u) * 8 % 3.14) < .16 ? DUSK : MARB[ring % 2 ? 1 : v > 0 ? 2 : 0]); } // 一圈一圈的座位
    if (Math.abs(u) < 1 && v > 0 && y > low - 1 + Math.max(0, fall) && y < low + 21) { const a = Math.asin(u) * 9, k = Math.abs((a % 1 + 1) % 1 - .5), h = y - low; R(x, y, 1, 1, h < 1 || Math.round(h) === 10 ? MARB[3] : k < .28 && (h > 3 && h < 9 || h > 12) ? DUSK : u > .6 ? MARB[1] : MARB[2]); } } // 外牆兩層拱門
}, DUSK), 60, 7);
const water = [0, 1, 2].map(i => worn(sprite(34, 34, () => { // 水道橋：一段兩個拱，有的斷了
  const top = i === 2 ? 15 : 3; R(0, top, 34, 33 - top, MARB[2]); if (i < 2) { R(0, 3, 34, 2, MARB[3]); R(0, 8, 34, 1, MARB[1]); for (let x = 1; x < 34; x += 7) { R(x, 10, 4, 5, DUSK); R(x + 1, 9, 2, 1, DUSK); } } R(0, 16, 34, 1, MARB[3]); hole(3, 18, 12, 16); hole(20, 18, 12, 16);
}), i ? 22 : 10, 8 + i)); [1, 2].forEach(i => { const g = water[i].getContext('2d'); for (let x = 0; x < 34; x++) { const h = i === 1 ? Math.max(0, x - 15) * 1.1 : 15 + Math.max(0, 14 - x) * .8; g.clearRect(x, 0, 1, Math.round(h + hash(x >> 1, i, 420) * 4)); } });
const CITY = { x: 79, y: -104, w: 89, h: 42, cut: 16, arena: [139, -81], canal: [112, 131, -88] }, cityPart = new Map(), LANE = { w: 3.7, h: 3.1, road: .6 }, SMALL = .64, shift = bx => hash(Math.floor(bx / 2), 7, 424) * LANE.h; // shift：街道左右錯開，不會像格子紙。 一個街區的大小和路寬（格）
const bend = (x, y) => [(noise(x / 9, y / 9, 431) - .5) * 11, (noise(x / 9, y / 9, 432) - .5) * 11]; // 街道彎彎曲曲，不是一格一格
const unbend = (u, v) => { let x = u, y = v; for (let i = 0; i < 5; i++) { const [a, b] = bend(x, y); x = u + a; y = v + b; } return [x, y]; };
const bare = (x, y) => noise(x / 6, y / 6, 433); // 有些地方被沙蓋住了，什麼都看不到
const canalY = x => CITY.canal[2] + Math.sin((x - CITY.canal[0]) / 5) * 1.5;
const mod = (a, b) => ((a % b) + b) % b;
function cityMask(x, y) { // 這裡看得到多少：離岸邊一段距離才開始有，釣魚的遺跡旁邊也沒有
  const { BED, inWorld, index, SEABED, coast } = WORLD, i = Math.floor(x), j = Math.floor(y); if (!inWorld(i, j) || BED[index(i, j)]) return 0;
  const d = -coast(x, y), e = Math.min(x - CITY.x, CITY.x + CITY.w - x, y - CITY.y, CITY.y + CITY.h - y) / 5; if (d < FAR || e <= 0 || SEABED.some(z => Math.hypot(x - z.x, (y - z.y) * 1.25) < z.r + 5.5)) return 0;
  return Math.min(1, .25 + (d - FAR) / 3) * Math.min(1, e);
}
const FAR = 7.5; // 離岸幾格才有
const taken = (x, y, m) => Math.hypot(x - CITY.arena[0], (y - CITY.arena[1]) * 1.3) < 2.9 + m || (x > CITY.canal[0] - 1 && x < CITY.canal[1] + 1 && Math.abs(y - canalY(x) + .8) < .6 + m);
const hazy = new Map(), haze = im => { if (!hazy.has(im)) { const cv = document.createElement('canvas'); cv.width = Math.round(im.width * .55); cv.height = Math.round(im.height * .55); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); hazy.set(im, cv); } return hazy.get(im); }; // 先縮小再放大，邊緣就模糊了
function cityBlock(i, j) { // 一塊一塊畫好，走到附近才畫
  const key = i + ',' + j; if (cityPart.has(key)) return cityPart.get(key); const n = CITY.cut, cv = document.createElement('canvas'), x0 = CITY.x + i * n, y0 = CITY.y + j * n, lamps = [], list = []; cv.width = cv.height = n * 16;
  const g = cv.getContext('2d'), road = LANE.road; g.imageSmoothingQuality = 'high'; let any = false;
  for (let y = 0; y < n * 8; y++) for (let x = 0; x < n * 8; x++) { const X = x0 + x / 8, Y = y0 + y / 8, [da, db] = bend(X, Y), U = X - da, V = Y - db, u = mod(U, LANE.w), v = mod(V - shift(Math.floor(U / LANE.w)), LANE.h); if ((u >= road && v >= road) || hash(Math.floor(X * 2.6 + (Math.floor(Y * 4) & 1) * .5), Math.floor(Y * 4), 421) < .45 || noise(X / 2.5, Y / 2.5, 434) < .5 || bare(X, Y) < .33 || taken(X, Y, .3)) continue; const m = cityMask(X, Y); if (!m) continue; // 石板路，缺了很多塊
    g.globalAlpha = m * .5; g.fillStyle = mod(Math.floor(Y * 8), 2) ? '#7f96ab' : '#a9bcc6'; g.fillRect(x * 2, y * 2, 2, 2); any = true; }
  const put = (im, x, y, flip) => { if (x + 4 < x0 || x - 4 > x0 + n || y < y0 || y - 6 > y0 + n) return; const q = hash(Math.round(x * 9), Math.round(y * 9), 435), m = cityMask(x, y - .8) * (.45 + q * .55); if (m > .15) list.push([y, im, x, m, flip]); };
  const lamp = (x, y, s) => { if (x < x0 || y < y0 || x >= x0 + n || y >= y0 + n) return; const m = cityMask(x, y); if (m > .2) lamps.push([x, y, s, m, hash(Math.round(x * 4), Math.round(y * 4), 404)]); };
  for (let bx = Math.floor((x0 - 9) / LANE.w); bx * LANE.w < x0 + n + 9; bx++) for (let by = Math.floor((y0 - 9) / LANE.h) - 1; by * LANE.h < y0 + n + 9; by++) { const X = bx * LANE.w, Y = by * LANE.h + shift(bx), q = hash(bx, by, 422), [cx, cy] = unbend(X + road + (LANE.w - road) / 2, Y + LANE.h - .25), here = bare(cx, cy);
    if (q > .14 && here > .33 && !taken(cx, cy - .8, 1.1)) { const jx = (hash(bx, by, 425) - .5) * 1.5, jy = (hash(bx, by, 426) - .6) * 1.2, flip = hash(bx, by, 427) > .5; // 大的一棟，或是兩三間小房子
      if (q > .62) { const k = q > .88 ? 0 : q > .74 ? 1 : 2; put(ROMAN[k], cx + jx, cy + jy, flip); if (k === 0) lamp(cx + jx, cy - .6, 0); } else for (const [a, b] of [[-.75, -1.1], [.7, -.95], [-.65, 0], [.75, .1]]) { const h = hash(bx * 4 + a * 8, by * 4 + b * 8, 423); if (h < .34) continue; const wx = cx + a * 1.15 + (h * 17 % 1 - .5) * .9, wy = cy + b + (h * 31 % 1 - .5) * .9; put(ROMAN[3 + Math.floor((h - .34) / .66 * 2.99)], wx, wy, h * 50 % 1 > .5); if (h > .8) lamp(wx - .2, wy - .4, 0); } }
    for (const [a, b] of [[road, road], [2.2, 0], [0, 1.9]]) { const [lx, ly] = unbend(X + a, Y + b); if (bare(lx, ly) > .33 && !taken(lx, ly, .4) && hash(Math.round((X + a) * 3), Math.round((Y + b) * 3), 405) > .45) lamp(lx, ly, 1); } }
  const [ax, ay] = CITY.arena, [c1, c2] = CITY.canal; put(arena, ax, ay + 1.6); for (let k = 0; c1 + k * 1.375 < c2; k++) if (k % 14 !== 4 && k !== 9) put(water[[0, 0, 0, 1, 2, 0, 0, 1, 1, 2, 0, 1, 2, 0][k % 14]], c1 + k * 1.375, canalY(c1 + k * 1.375));
  for (let k = 0; k < 7; k++) lamp(ax - 1.8 + k * .6, ay + 1.3 - Math.abs(k - 3) ** 2 * .07, 0);
  list.sort((a, b) => a[0] - b[0]).forEach(([y, im, x, m, flip]) => { any = true; const w = Math.round(im.width * SMALL), h = Math.round(im.height * SMALL); g.globalAlpha = m; g.save(); g.translate(Math.round((x - x0) * 16), Math.round((y - y0) * 16)); if (flip) g.scale(-1, 1); if (im.width < 60 && !water.includes(im)) g.rotate((hash(Math.round(x * 7), Math.round(y * 7), 436) - .5) * .42); g.drawImage(haze(im), -(w >> 1), -h, w, h); g.restore(); }); // 有的歪了
  const out = any ? { cv, lamps, x0, y0 } : null; cityPart.set(key, out); return out;
}
const cityGlow = [5, 10].map(r => { const cv = document.createElement('canvas'); cv.width = cv.height = r * 2 + 1; const g = cv.getContext('2d'); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / r; if (d >= 1) continue; const a = !x && !y ? 1 : Math.floor((1 - d) ** 1.8 * 7) / 7 * .5; if (!a) continue; g.fillStyle = `rgba(${d < .12 ? '214,250,255' : '96,214,240'},${a})`; g.fillRect(x + r, y + r, 1, 1); } return cv; });
function city(c, X, Y, x1, y1, x2, y2, t, calm, night, clear) { // night 0 到 1；clear：第三部說完以後，比較看得見
  if (x2 < CITY.x || x1 > CITY.x + CITY.w || y2 < CITY.y || y1 > CITY.y + CITY.h) return; const n = CITY.cut, got = [];
  for (let j = Math.max(0, Math.floor((y1 - CITY.y) / n)); CITY.y + j * n < Math.min(y2, CITY.y + CITY.h); j++) for (let i = Math.max(0, Math.floor((x1 - CITY.x) / n)); CITY.x + i * n < Math.min(x2, CITY.x + CITY.w); i++) { const q = cityBlock(i, j); if (q) got.push(q); }
  c.globalAlpha = clear ? .32 : .11; got.forEach(q => c.drawImage(q.cv, q.x0 * 16 - X, q.y0 * 16 - Y));
  if (night > 0) { c.globalCompositeOperation = 'lighter'; got.forEach(q => q.lamps.forEach(([x, y, s, m, h]) => { const im = cityGlow[s], a = calm ? .8 : .72 + .28 * Math.sin(t / 2300 + h * 40); c.globalAlpha = night * m * a * (clear ? .66 : .18); c.drawImage(im, Math.round(x * 16) - X - (im.width >> 1), Math.round(y * 16) - Y - (im.height >> 1)); })); c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = 1;
}
/* ---------- 海上的水族研究所：現代玻璃建築，三片高低不一樣的圓弧屋頂 ---------- */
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
function front(c, x, y, t, calm, fish) { // fish(第幾個魚缸, 左, 上, 寬, 高) 畫裡面的魚
  // x, y 是博物館的底部中央在畫面上的位置
  const X = x - 116, Y = y - 208; if (calm) t = 9000;
  POOLS.forEach(([px, py, w, h], n) => {
    c.save(); c.beginPath(); c.rect(X + px, Y + py, w, h - 4); c.clip();
    fish(n, X + px, Y + py, w, h - 4);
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
return { city, palace, front, pearl, tank, lap, TW, TH, house, boat, rack, net, crate, buoy, anchor, bed, beds, rocks, parts };
})();

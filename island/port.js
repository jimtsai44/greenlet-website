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
const reefBed = sprite(100, 72, () => { for (let i = 0; i < 34; i++) { const a = hash(i, 1, 41) * 6.28, r = Math.sqrt(hash(i, 2, 41)) * .82, x = 50 + Math.cos(a) * r * 48, y = 36 + Math.sin(a) * r * 33, p = CORAL[i % 3]; blob(x, y, 5 + hash(i, 3, 41) * 4, 3 + hash(i, 4, 41) * 2, '#2a5f92'); if (i % 3 < 2) for (let k = 0; k < 4; k++) { R(x - 4 + k * 2.4, y - 2 - hash(i, k, 42) * 4, 2, 5, p[1]); R(x - 4 + k * 2.4, y - 2 - hash(i, k, 42) * 4, 2, 1, p[2]); } else { blob(x, y - 1, 4, 2.6, p[0]); blob(x, y - 2, 3, 1.8, p[1]); R(x - 1, y - 3, 2, 1, p[2]); } } });
const rocks = [0, 1, 2].map(i => sprite(40, 34, () => { const s = [[[14, 20, 10, 12], [27, 24, 8, 7]], [[20, 23, 13, 8], [12, 18, 6, 7]], [[24, 18, 8, 14], [13, 25, 9, 6]]][i]; for (const [x, y, a, b] of s) ball(x, y, a, b, ROCK); for (let k = 0; k < 5; k++) R(8 + hash(i, k, 43) * 22, 22 + hash(i, k, 44) * 6, 2, 2, k % 2 ? '#4f9a6a' : '#e8dcc8'); for (let x = 3; x < 37; x++) if (hash(x, i, 45) > .25) R(x, 30 + (x % 5 ? 0 : 1), 1, 2, '#d8f4fa'); }, INK));
const wreck = sprite(112, 92, () => { // 斜斜沉在水裡的木船，破了一個洞
  for (let i = 0; i < 92; i++) { const x = 8 + i, top = 58 - i * .2 - (i > 74 ? (i - 74) * .7 : 0) + (i < 14 ? (14 - i) * .5 : 0), end = 82; for (let y = Math.round(top); y < end; y++) { const v = y - Math.round(top), hole = Math.hypot((i - 36) / 11, (y - 68) / 7) < 1 + hash(i, y >> 1, 46) * .25; if (hole) { R(x, y, 1, 1, '#1a1a2a'); continue; } R(x, y, 1, 1, v < 2 ? '#a8845c' : v % 7 === 0 ? '#2f2028' : hash(x >> 2, y / 7 | 0, 47) > .72 ? '#4c3a36' : hash(x >> 3, y, 48) > .9 ? '#4f8a5c' : '#6b5044'); } }
  line(44, 52, 34, 8, '#3a2a28', 4); line(45, 52, 35, 8, '#7a5c48', 2); line(22, 22, 52, 15, '#5a4438', 3); for (let y = 0; y < 22; y++) for (let x = 0; x < 20; x++) if (hash(x >> 1, y >> 1, 49) > .2 + y * .022) R(27 + x + y * .15, 21 + y - x * .23, 1, 1, (x + y) % 9 ? '#c8bfa8' : '#968c78');
  line(76, 40, 82, 16, '#5a4438', 3); for (const x of [60, 70, 80]) { R(x, 46 - (x - 60) * .2, 2, 7, '#8a6a4c'); } R(58, 45, 28, 2, '#8a6a4c');
  for (let x = 2; x < 108; x++) if (hash(x, 5, 50) > .22) R(x, 81 + (x % 6 ? 0 : 1), 1, 2 + (x % 3), x % 4 ? '#bfe8f4' : '#f0fbfe');
}, INK);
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
  if (z.k === 'reef') { c.globalAlpha = .82; mid(reefBed); }
  if (z.k === 'ruin') { // 石板上的圓陣慢慢發光，氣泡從裡面冒上來
    c.globalAlpha = .8; mid(ruinBed); const v = calm ? .5 : .5 + Math.sin(t / 900) * .5; for (const [r, a] of [[26, .1], [18, .14], [9, .2]]) { c.globalAlpha = a * (.5 + v); c.fillStyle = '#8affea'; c.beginPath(); c.ellipse(x, y + 2, r, r * .7, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 12; i++) { const a = calm ? .4 : (t / 2600 + hash(i, 1, 62)) % 1, s = i % 3 ? 1 : 2; c.globalAlpha = .85 * (1 - a); c.fillStyle = '#e4fbff'; c.fillRect(Math.round(x + (hash(i, 2, 62) - .5) * 84 + (calm ? 0 : Math.sin(t / 300 + i) * 2)), Math.round(y + 12 + (hash(i, 3, 62) - .5) * 40 - a * 26), s, s); }
  }
  if (z.k === 'wreck') { c.globalAlpha = .55; c.drawImage(wreckShade, x - 62, y + 2); }
  if (z.k === 'grass') for (let i = 0; i < 46; i++) { // 海草隨著水流擺動
    const a = hash(i, z.seed, 53) * 6.28, r = Math.sqrt(hash(i, z.seed, 54)), bx = x + Math.cos(a) * r * 48, by = y + 8 + Math.sin(a) * r * 30, h = 8 + hash(i, z.seed, 55) * 10, p = i % 4 ? ['#1f6a5c', '#2f9470', '#6cc890'] : ['#4a6a2c', '#7a9a38', '#b4cc60'];
    c.globalAlpha = .8; for (let k = 0; k < h; k += 2) { c.fillStyle = p[k > h * .7 ? 2 : k > h * .3 ? 1 : 0]; c.fillRect(Math.round(bx + (calm ? 0 : Math.sin(t / 700 + i + k * .22) * k * .22)), Math.round(by - k), k > h * .6 ? 1 : 2, 2); }
  }
  c.globalAlpha = 1;
}
const STICK = { reef: [[-1.7, .5, 0], [1.5, -.5, 1], [.5, 1.6, 2]], wreck: [[0, 1.3]], ruin: [[-.3, -.5, 0], [-3, .9, 1], [2.9, .7, 1], [-1.6, 2.4, 2], [1.7, 2.3, 2]] }; // 突出水面的東西：[x, 底部 y, 哪一張]
const parts = z => (STICK[z.k] || []).map(([a, b, i]) => ({ img: z.k === 'ruin' ? ruins[i] : z.k === 'wreck' ? wreck : rocks[i], x: z.x + a, y: z.y + b }));
/* ---------- 水晶宮（海上的水族博物館） ---------- */
const ICE = ['#1f5c94', '#3f97cc', '#86d3ee', '#dcf8ff'], GOLD = ['#a87418', '#e2b23a', '#ffe48a'];
const palace = sprite(232, 208, () => {
  const facet = (i, w) => i < w * .2 ? 3 : i < w * .48 ? 2 : i < w * .8 ? 1 : 0;
  const tower = (x, y, w, h) => { // 水晶柱：左邊亮、右邊暗，中間有斜的反光
    for (let i = 0; i < w; i++) R(x + i, y, 1, h, ICE[facet(i, w)]); for (let i = 0; i < w; i++) for (let k = 0; k < h; k += 26) { const v = y + ((k + i * 2) % h); R(x + i, v, 1, 2, i < w * .5 ? '#ffffff' : ICE[Math.min(3, facet(i, w) + 1)]); }
    for (let v = y + 24; v < y + h - 4; v += 30) { R(x - 1, v, w + 2, 3, GOLD[1]); R(x - 1, v, w + 2, 1, GOLD[2]); }
  };
  const spire = (cx, y, r, h) => { for (let j = 0; j < h; j++) { const w = r * j / h; for (let i = Math.ceil(-w); i <= w; i++) R(cx + i, y + j, 1, 1, ICE[i < -w * .55 ? 3 : i < 0 ? 2 : i < w * .55 ? 1 : 0]); } R(cx, y + 2, 1, h - 2, '#eafcff'); R(cx - r - 1, y + h, r * 2 + 3, 3, GOLD[1]); R(cx - r - 1, y + h, r * 2 + 3, 1, GOLD[2]); ball(cx, y - 1, 3, 3, ['#c8a0c8', '#f0d4ec', '#fff4fb', '#ffffff']); };
  const glass = (x, y, w, h) => { blob(x + w / 2, y, w / 2 + 2, w / 2 + 2, GOLD[1]); R(x - 2, y, w + 4, h + 2, GOLD[1]); blob(x + w / 2, y, w / 2, w / 2, '#2a7ab4'); R(x, y, w, h, '#2a7ab4'); R(x, y + h - 5, w, 5, '#e2c684'); for (let i = 0; i < 3; i++) R(x + 2 + i * 3, y + 1 + i, 1, h - 12, 'rgba(220,248,255,.45)'); for (const [u, v] of [[.3, .55], [.68, .3]]) { const fx = x + w * u, fy = y + h * v, c = u < .5 ? '#ff9a3c' : '#ffe04f'; blob(fx, fy, 2.6, 1.8, c); R(fx - 5, fy - 1, 2, 3, c); } R(x + w - 5, y + h - 10, 2, 6, '#ff7a9a'); R(x + w - 7, y + h - 8, 2, 3, '#ff7a9a'); };
  tower(96, 48, 40, 100); spire(116, 8, 24, 38); // 正中間最高的塔
  for (const x of [60, 144]) { tower(x, 78, 28, 80); spire(x + 14, 40, 18, 36); }
  for (const x of [10, 194]) { tower(x, 106, 28, 90); spire(x + 14, 66, 18, 38); }
  for (let i = 0; i < 160; i++) { const k = Math.floor(i / 20) % 2; R(36 + i, 124, 1, 72, ICE[k ? 2 : 1]); if (i % 20 === 0) R(36 + i, 124, 2, 72, '#dcf8ff'); } // 前面的玻璃大廳
  R(33, 119, 166, 6, GOLD[1]); R(33, 119, 166, 2, GOLD[2]); R(33, 124, 166, 1, GOLD[0]); for (let x = 40; x < 196; x += 16) { blob(x, 118, 4, 5, ICE[2]); R(x - 2, 114, 1, 4, '#ffffff'); }
  for (const x of [46, 158]) glass(x, 146, 28, 38); for (const x of [18, 202]) glass(x, 140, 12, 22);
  for (let i = -8; i <= 8; i++) { const a = -Math.PI / 2 + i * .165, l = 32 - Math.abs(i) * .5; line(116, 146, 116 + Math.cos(a) * l, 146 + Math.sin(a) * l, i % 2 ? '#ffb8cc' : '#fff0f4', 5); } // 門上的大貝殼
  ball(116, 139, 6, 6, ['#c8a0c8', '#f0d4ec', '#fff4fb', '#ffffff']);
  R(92, 146, 48, 52, GOLD[1]); R(92, 146, 48, 2, GOLD[2]); R(96, 151, 40, 47, '#123a66'); R(98, 153, 17, 45, '#5fc0e6'); R(117, 153, 17, 45, '#4aa8d6'); for (const x of [98, 117]) { R(x + 2, 155, 2, 40, '#c4f0fc'); for (let j = 0; j < 9; j++) R(x + 5 + j, 172 - j, 2, 1, '#c4f0fc'); } R(112, 175, 2, 6, GOLD[2]); R(118, 175, 2, 6, GOLD[2]);
  for (const [x, n] of [[6, 0], [40, 1], [80, 2], [148, 0], [190, 1], [222, 2]]) for (const [dx, h] of [[-4, 8], [0, 13], [4, 9]]) { R(x + dx, 196 - h, 3, h, CORAL[n][1]); R(x + dx, 196 - h, 1, h, CORAL[n][2]); R(x + dx + 1, 194 - h, 2, 2, CORAL[n][2]); }
  R(2, 196, 228, 6, '#dfe6ec'); R(2, 196, 228, 1, '#ffffff'); R(2, 202, 228, 4, '#8c98ac'); R(84, 199, 64, 7, '#eef6fa'); R(84, 202, 64, 1, '#a9bccb');
}, '#173a66');
const pearl = sprite(26, 28, () => { R(5, 21, 16, 5, '#b4bfcc'); R(5, 21, 16, 1, '#ffffff'); for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * .3; line(13, 20, 13 + Math.cos(a) * 11, 20 + Math.sin(a) * 13, i % 2 ? '#e88aa8' : '#ffc8d8', 3); } R(4, 19, 18, 3, '#d8708e'); ball(13, 15, 4, 4, ['#c8a0c8', '#f0d4ec', '#fff4fb', '#ffffff']); }, INK); // 含珍珠的貝殼
const shark = [0, 1].map(f => sprite(84, 40, () => { // 鯨鯊，頭朝右
  const at = i => Math.max(1, 10 * Math.sin(Math.PI * Math.min(1, (i + 6) / 74)) ** .8);
  for (let i = 0; i < 64; i++) { const h = at(i), y = 20; R(14 + i, y - h, 1, h * 2, '#3f6a94'); R(14 + i, y - h, 1, 2, '#6b98be'); R(14 + i, y + h * .35, 1, h * .65, '#dfeaf0'); }
  for (let i = 0; i < 18; i++) R(24 + i * 2.7, 12 + (i * 5) % 9, 2, 2, '#cfe4f0'); line(15, 20, 5, 8 + f * 3, '#3f6a94', 4); line(15, 20, 7, 30 - f * 3, '#3f6a94', 3); for (let k = 0; k < 7; k++) R(38 + k, 10 - k, 8 - k, 1, '#33597e'); line(54, 26, 45, 35 - f * 2, '#33597e', 4); R(71, 17, 2, 2, INK); R(74, 21, 4, 1, '#28476a');
}, INK));
// 館裡的大水槽：底圖畫一次，水裡的生物每次重畫
let deep = null; const TW = 416, TH = 78;
function tankBack() {
  return deep = deep || sprite(TW, TH, () => {
    for (let y = 0; y < TH; y++) R(0, y, TW, 1, ['#5cc0e8', '#46a8dc', '#3690cc', '#2a78b8', '#2064a2', '#1a5490'][Math.min(5, Math.floor(y / 13))]);
    for (let k = 0; k < 11; k++) for (let y = 0; y < 52; y++) R(12 + k * 38 - y * .5, y, 7 + y * .12, 1, 'rgba(210,245,255,.13)');
    for (let x = 0; x < TW; x++) { const h = 7 + noise(x / 26, 3, 91) * 9; R(x, TH - h, 1, h, '#d8c08a'); R(x, TH - h, 1, 1, '#f4e4b4'); }
    for (let i = 0; i < 26; i++) { const x = 8 + i * 16 + hash(i, 1, 92) * 8, q = CORAL[i % 3]; if (i % 4 === 0) ball(x, TH - 8, 9, 7, ROCK); else if (i % 4 === 2) for (let v = 0; v < 26 + hash(i, 2, 92) * 12; v++) R(x + Math.sin(v / 4 + i) * 2, TH - 6 - v, 2, 1, v % 3 ? '#2f9a78' : '#54c49a'); else for (const [dx, h] of [[-5, 9], [0, 15], [5, 11]]) { R(x + dx, TH - 5 - h, 3, h, q[1]); R(x + dx, TH - 5 - h, 1, h, q[2]); R(x + dx - 1, TH - 7 - h, 4, 3, q[2]); } }
  });
}
function tank(c, x, y, t, calm, art) { // x, y 是畫面上的左上角
  c.save(); c.beginPath(); c.rect(x, y, TW, TH); c.clip(); c.drawImage(tankBack(), x, y); if (calm) t = 40000;
  const swim = (im, speed, py, size, wave = 3) => { const span = TW + size * 2, d = speed > 0 ? (t * speed + py * 97) % span : span - (-t * speed + py * 61) % span; c.drawImage(im, Math.round(x + d - size), Math.round(y + py + Math.sin(t / 900 + py) * wave)); };
  const f = n => Math.floor(t / n) % 2; swim(shark[f(520)], .012, 14, 90, 4); swim(art.ray[f(420)][0], .018, 38, 44); swim(art.turtle[f(520)][1], -.011, 6, 36); swim(art.turtle[f(520)][0], .008, 34, 36); swim(art.dolphin[1][1], -.034, 16, 44, 7);
  for (let g = 0; g < 3; g++) for (let i = 0; i < 7; i++) { const s = [.022, -.026, .016][g], d = s > 0 ? 0 : 1; c.drawImage(art.fish[g][d], Math.round(x + (((t * s + g * 170 + ((i * 37) % 43)) % (TW + 60)) + TW + 60) % (TW + 60) - 30), Math.round(y + [10, 30, 46][g] + (i * 23) % 17 + Math.sin(t / 400 + i) * 1.5)); }
  for (let i = 0; i < 5; i++) c.drawImage(art.jelly[f(700)], x + 34 + i * 82, Math.round(y + 24 + Math.sin(t / 2600 + i * 2) * 15));
  if (!calm) { c.fillStyle = 'rgba(230,250,255,.8)'; for (let i = 0; i < 14; i++) c.fillRect(x + 20 + i * 29 + Math.round(Math.sin(t / 500 + i) * 2), Math.round(y + TH - 8 - (t * .014 + i * 23) % (TH - 8)), 1 + i % 2, 1 + i % 2); }
  c.restore();
}
return { palace, pearl, tank, TW, TH, house, boat, rack, net, crate, buoy, anchor, bed, parts };
})();

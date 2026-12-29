/* 聖誕樹廣場、沙漠和雪地高原的像素圖。1 格 = 16 像素。 */
const TOWN = (() => {
'use strict';
const { hash } = ART, { sprite, R, blob, ball, line } = ART.tools, INK = '#2a1a1f';
const CACTUS = ['#1c5a3a', '#2c7d45', '#47a254', '#83cc6a'], ROCKS = ['#7a3a2c', '#a4543a', '#c9764a', '#e8a066', '#f6c78a'];

/* ---------- 聖誕樹：和兩層樓的房子一樣高 ---------- */
const TW = 100, TH = 134, TX = 50;
const TIERS = [[10, 40, 17], [26, 62, 27], [46, 84, 35], [66, 104, 42], [86, 122, 47]]; // 每一層的 [上, 下, 底部半寬]
const LIGHTS = []; // 燈泡 [x, y, 顏色]，會輪流閃
const BULB = ['#ff5a4a', '#ffd84a', '#5ac8ff', '#ff8ad8', '#8af07a'];
const xmas = sprite(TW, TH, () => {
  R(TX - 6, 118, 12, 13, '#4a2a1c'); R(TX - 6, 118, 4, 13, '#9c6338'); R(TX - 2, 118, 4, 13, '#75452a');
  const P = ['#0b3b34', '#14573a', '#1f7640', '#3a9848', '#6dbd54'];
  TIERS.slice().reverse().forEach(([a, b, w], n) => {
    for (let y = a; y <= b; y++) { // 一層一層的枝葉，下緣是尖尖的
      const k = (y - a) / (b - a), half = 2 + (w - 2) * k ** .85;
      for (let x = -Math.ceil(half) - 2; x <= half + 2; x++) {
        const tip = Math.abs(((x + 60) % 8) - 4) * 1.1, end = b - (Math.abs(x) / w) ** 2 * 5 - tip * (k > .6 ? 1 : 0); if (Math.abs(x) > half + (hash(x, y, n) > .7 ? 1 : 0) || y > end) continue;
        const l = -x / w * .5 + (1 - k) * .45 + hash(x >> 1, y >> 1, n + 9) * .42; let i = l < .05 ? 0 : l < .26 ? 1 : l < .5 ? 2 : l < .78 ? 3 : 4; if (y > end - 2) i = Math.max(0, i - 1);
        R(TX + x, y, 1, 1, P[i]);
      }
    }
    for (let x = -w + 3; x < w - 2; x++) { // 枝頭上的雪
      const tip = Math.abs(((x + 60) % 8) - 4) * 1.1, y = b - (Math.abs(x) / w) ** 2 * 5 - tip; if (hash(x >> 2, n, 31) > .38) { R(TX + x, y - 4, 1, 2, '#f4fbff'); if (hash(x, n, 32) > .5) R(TX + x, y - 2, 1, 1, '#c3dff0'); }
    }
  });
  TIERS.forEach(([a, b, w], n) => { // 彩帶、彩球和燈泡
    const y0 = a + (b - a) * .62, half = w * .66;
    for (let x = -half; x <= half; x++) { const y = y0 + (1 - (x / half) ** 2) * 6 - x * .06; R(TX + x, y, 1, 2, hash(x, n, 40) > .7 ? '#fff2b0' : '#e9b83a'); if (hash(x, n, 41) > .8) R(TX + x, y + 2, 1, 1, '#a86a1c'); }
    const m = 2 + n; for (let i = 0; i < m; i++) { const x = (i + .5) / m * 2 - 1, px = TX + x * half * .95, py = y0 + (1 - x * x) * 6 + 8 - Math.abs(x) * 3; if (n) ball(px, py, 2.8, 2.8, [['#8a1a22', '#d9343a', '#ff8a7a'], ['#8a5a10', '#efb52e', '#fff0a0'], ['#1c3f8a', '#3f7fdc', '#a8d4ff'], ['#7a2a7a', '#d060c8', '#ffc0f2']][(i + n) % 4]); }
    const q = 3 + n; for (let i = 0; i < q; i++) { const x = (i + .3 + (n % 2) * .4) / q * 2 - 1; LIGHTS.push([Math.round(TX + x * w * .8), Math.round(b - 5 - Math.abs(x) * 5 - (i % 2) * 5), BULB[(i + n * 2) % 5]]); }
  });
}, '#082a26');
const star = sprite(21, 21, () => { // 樹頂的星星
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; for (let r = 0; r < 9; r += .5) { const w = (9 - r) * .42; for (let k = -w; k <= w; k += .5) R(10 + Math.cos(a) * r - Math.sin(a) * k, 10 + Math.sin(a) * r + Math.cos(a) * k, 1, 1, k < 0 ? '#fff0a0' : '#ffd030'); } }
  R(9, 8, 2, 2, '#fffbe0');
}, '#8a5a10');
const gift = [['#d9343a', '#ffe28a'], ['#3f7fdc', '#ffffff'], ['#3f9a4a', '#ff8a7a'], ['#b060d0', '#ffe28a']].map(([a, b], i) => sprite(18, 17, () => {
  const w = i % 2 ? 12 : 14, h = i % 2 ? 10 : 8, x = 2, y = 15 - h; R(x, y, w, h, a); R(x, y, w, 2, ART.tools.tone(a, 1.25)); R(x + w - 2, y + 2, 2, h - 2, ART.tools.tone(a, .72)); R(x + w / 2 - 1, y, 3, h, b); R(x, y + h / 2, w, 2, b); blob(x + w / 2 - 2.5, y - 1.5, 2, 1.2, b); blob(x + w / 2 + 2.5, y - 1.5, 2, 1.2, b);
}, INK));
const candy = sprite(16, 34, () => { // 拐杖糖
  const pts = []; for (let y = 32; y > 9; y--) pts.push([4, y]); for (let a = Math.PI; a <= Math.PI * 2.15; a += .2) pts.push([8 + Math.cos(a) * 4, 9 + Math.sin(a) * 5]);
  pts.forEach(([x, y], i) => R(x, y, 3, 1.4, i % 7 < 3 ? '#e0393f' : '#fffaf2')); pts.forEach(([x, y], i) => i % 7 >= 3 && R(x + 2, y, 1, 1, '#d8c8c8')); blob(5.5, 27, 3.5, 1.6, '#3f9a4a'); R(5, 26, 2, 2, '#ffd84a');
}, INK);
const snowman = sprite(24, 32, () => {
  const W = ['#9cc4e0', '#cfe6f4', '#f0f8fc', '#ffffff']; ball(12, 23, 8, 7, W); ball(12, 12, 6, 6, W); R(7, 2, 10, 5, '#3b3b4a'); R(4, 6, 16, 2, '#3b3b4a'); R(7, 5, 10, 1, '#d9343a'); R(9, 11, 2, 2, INK); R(14, 11, 2, 2, INK); R(12, 13, 4, 2, '#ee8a35');
  R(6, 16, 12, 3, '#d9343a'); R(14, 18, 3, 6, '#d9343a'); R(11, 21, 2, 2, INK); R(11, 25, 2, 2, INK); line(3, 20, 0, 16, '#75452a'); line(20, 20, 23, 16, '#75452a');
}, '#4a6a86');

/* ---------- 沙漠 ---------- */
const spines = (x, y, w, h, s) => { for (let j = 1; j < h; j += 3) for (let i = 1; i < w; i += 3) if (hash(x + i, y + j, s) > .3) R(x + i, y + j, 1, 1, '#d8f0a8'); };
const arm = (x, y, w, h, s) => { R(x, y, w, h, CACTUS[1]); R(x, y, Math.ceil(w / 2), h, CACTUS[2]); R(x + 1, y, 1, h, CACTUS[3]); R(x + w - 1, y, 1, h, CACTUS[0]); R(x + 1, y - 1, w - 2, 1, CACTUS[2]); spines(x, y, w, h, s); };
const saguaro = [0, 1, 2].map(v => sprite(34, 48, () => {
  const top = [4, 12, 8][v]; arm(13, top, 8, 46 - top, v); if (v !== 1) { arm(3, 16, 5, 12, v + 4); R(4, 27, 10, 4, CACTUS[1]); R(4, 27, 10, 1, CACTUS[2]); } arm(26, v === 2 ? 12 : 21, 5, v === 2 ? 18 : 12, v + 7); R(20, 30, 10, 4, CACTUS[1]); R(20, 30, 10, 1, CACTUS[2]);
  if (v) { R(14, top - 3, 6, 3, '#ff7aa8'); R(16, top - 4, 2, 2, '#ffe04f'); }
}, '#0c2e22'));
const barrel = sprite(20, 18, () => { ball(10, 10, 7.5, 6.5, CACTUS); for (const x of [5, 8, 11, 14]) R(x, 5, 1, 11, CACTUS[0]); spines(4, 5, 13, 10, 3); R(7, 2, 6, 3, '#ff9a4a'); R(9, 1, 2, 2, '#ffe04f'); }, '#0c2e22');
const mesa = [0, 1].map(v => sprite(v ? 44 : 34, v ? 40 : 26, () => { // 一層一層的紅岩
  const w = v ? 40 : 30, h = v ? 36 : 22; for (let y = 0; y < h; y++) { const k = y / h, half = w / 2 * (.5 + .5 * Math.min(1, k * 1.5)) - Math.floor(hash(y >> 2, v, 50) * 3); for (let x = -half; x < half; x++) { const l = -x / w + hash((x + 50) >> 2, y >> 1, 51) * .3 + (Math.floor(y / 5) % 2 ? .12 : 0) + (y < 3 ? .5 : 0); R(w / 2 + 2 + x, y + 2, 1, 1, ROCKS[l < -.15 ? 0 : l < .15 ? 1 : l < .42 ? 2 : l < .7 ? 3 : 4]); } }
}, '#4a1f1c'));
const skull = sprite(28, 18, () => { const B = '#f6ecd4', D = '#c9b48c'; ball(14, 8, 5, 4.5, [D, B, '#fffaf0']); R(11, 11, 6, 5, B); R(15, 11, 2, 5, D); R(11, 7, 2, 3, INK); R(15, 7, 2, 3, INK); R(12, 14, 1, 1, INK); R(15, 14, 1, 1, INK); line(9, 6, 3, 5, B, 2); line(3, 5, 2, 1, B, 2); line(18, 6, 24, 5, B, 2); line(24, 5, 25, 1, D, 2); }, '#6b5444');
const dry = sprite(26, 24, () => { const c = '#9a6a3c', d = '#6b4426'; line(12, 22, 12, 12, d, 2); [[4, 6], [8, 3], [14, 2], [20, 5], [23, 10], [2, 12]].forEach(([x, y], i) => { line(12, 14, x, y, i % 2 ? c : d); line((12 + x) / 2, (14 + y) / 2, x + (i % 2 ? 3 : -2), y + 3, c); }); }, '#4a2a1c');
const arch = sprite(104, 78, () => { // 天然的岩石拱門
  for (let y = 2; y < 76; y++) for (let x = 2; x < 102; x++) {
    const outer = Math.hypot((x - 52) / 49, (y - 76) / 73) + (hash(x >> 2, y >> 2, 60) - .5) * .05, inner = Math.hypot((x - 50) / 27, (y - 78) / 46); if (outer > 1 || inner < 1) continue;
    const l = (52 - x) / 110 + (Math.floor((y + Math.sin(x / 9) * 2) / 6) % 2 ? .1 : 0) + hash(x >> 1, y >> 1, 61) * .22 + (outer > .93 && y < 50 ? .35 : 0) - (inner < 1.12 ? .3 : 0) + .12; R(x, y, 1, 1, ROCKS[l < -.1 ? 0 : l < .12 ? 1 : l < .34 ? 2 : l < .56 ? 3 : 4]);
  }
}, '#4a1f1c');
const pyramid = sprite(132, 88, () => { // 古老的金字塔
  const S = ['#a8783a', '#c99a50', '#e6bd70', '#f6dc98'];
  for (let y = 3; y < 86; y++) { const half = (y - 1) * .75, row = Math.floor(y / 6); for (let x = -half; x < half; x++) { const right = x > half * .3, brick = y % 6 === 0 || (Math.floor(x) + row * 5 + 200) % 11 === 0; let i = right ? 1 : 3; if (brick) i--; else if (hash((x + 80) >> 1, y >> 1, 65) > .84) i--; R(66 + x, y, 1, 1, S[i]); } }
  R(55, 62, 22, 24, S[0]); R(57, 64, 18, 22, '#3d2a2b'); R(59, 66, 14, 20, '#22161c'); R(53, 58, 26, 5, S[3]); R(53, 62, 26, 1, S[0]); R(63, 48, 7, 5, '#3f8fdc'); R(65, 49, 3, 3, '#ffe28a');
}, '#5a3a1c');
/* ---------- 雪地高原 ---------- */
const snowy = (im, s) => { // 把雪蓋在樹上：每一段枝葉的上緣變白
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const q = cv.getContext('2d'); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, cv.width, cv.height), a = d.data, w = cv.width;
  const lum = (x, y) => y < 0 || x < 0 || x >= w ? 0 : a[(y * w + x) * 4 + 3] ? a[(y * w + x) * 4 + 1] : 0, out = [];
  for (let y = 0; y < cv.height - 14; y++) for (let x = 0; x < w; x++) { if (lum(x, y) < 70) continue; const top = lum(x, y - 1) < 70 || lum(x, y - 2) < 70; if (top || hash(x >> 2, y >> 1, s) > .66) out.push([x, y, top ? 0 : 1]); }
  out.forEach(([x, y, k]) => { const i = (y * w + x) * 4; [a[i], a[i + 1], a[i + 2]] = k ? [214, 232, 244] : [252, 254, 255]; }); q.putImageData(d, 0, 0); return cv;
};
const pine = [0, 1, 2].map(v => snowy(ART.tree('pine', v), 70 + v));
const crystal = [0, 1].map(v => sprite(26, 30, () => { // 冰晶
  const C = ['#4f8fc8', '#7fc0ea', '#b8e6fa', '#f2fcff'];
  (v ? [[8, 14, 4, 13], [16, 5, 5, 22], [21, 17, 3, 10]] : [[12, 3, 5, 24], [5, 13, 4, 14], [19, 11, 4, 16]]).forEach(([x, y, w, h]) => { for (let j = 0; j < h; j++) { const half = Math.min(w, (j + 1) * .8); for (let i = -half; i < half; i++) R(x + i, y + j, 1, 1, C[i < -half * .3 ? 3 : i < half * .25 ? 2 : i < half * .7 ? 1 : 0]); } });
}, '#2a4f80'));
const igloo = sprite(104, 62, () => { // 冰屋
  const C = ['#9dbcd6', '#c4dbec', '#e4f1f9', '#ffffff'];
  for (let y = 3; y < 60; y++) { const half = Math.sqrt(Math.max(0, 1 - ((60 - y) / 57) ** 2)) * 47; for (let x = -half; x < half; x++) { const row = Math.floor(y / 9), line2 = y % 9 === 0 || (Math.floor(x) + (row % 2) * 8 + 160) % 16 === 0, l = -x / 100 + (60 - y) / 90; let i = l > .55 ? 3 : l > .2 ? 2 : l > -.1 ? 1 : 0; if (line2) i = Math.max(0, i - 1); R(50 + x, y, 1, 1, C[i]); } }
  for (let y = 26; y < 60; y++) { const half = Math.sqrt(Math.max(0, 1 - ((60 - y) / 35) ** 2)) * 19; R(50 - half, y, half * 2, 1, (y % 8 === 0) ? C[1] : C[3]); }
  for (let y = 34; y < 60; y++) { const half = Math.sqrt(Math.max(0, 1 - ((60 - y) / 27) ** 2)) * 13; R(50 - half, y, half * 2, 1, y > 54 ? '#4a3a4a' : '#2a2438'); }
  R(47, 44, 6, 7, '#ffb84a'); R(48, 45, 4, 3, '#fff0a0');
}, '#3f5f86');
// 屋頂上的雪：每一直排最上面那幾個點變白，下緣有些冰柱
const capped = (im, seed, deep = 5) => {
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const q = cv.getContext('2d'); q.drawImage(im, 0, 0); const a = q.getImageData(0, 0, cv.width, cv.height).data;
  for (let x = 1; x < cv.width - 1; x++) {
    let y = 0; while (y < cv.height && !a[(y * cv.width + x) * 4 + 3]) y++; if (y > cv.height * .5) continue;
    const n = deep + Math.round(Math.sin(x / 4 + seed) * 1.5 + hash(x >> 1, seed, 120) * 2); q.fillStyle = '#ffffff'; q.fillRect(x, y, 1, n); q.fillStyle = '#c6def0'; q.fillRect(x, y + n - 1, 1, 1); if (hash(x >> 2, seed, 121) > .5) q.fillRect(x, y + n - 2, 1, 1);
  }
  return cv;
};
const cottage = (im, seed) => { // 雪村的房子：屋頂積雪，漁村的救生圈換成冬天的花環
  const cv = capped(im, seed), q = cv.getContext('2d'), cx = 29, cy = 22;
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d > 2 && d < 5.2) { const v = hash(x + 9, y + 9, seed); q.fillStyle = v > .84 ? '#e2433b' : v > .5 ? '#3f9a4a' : '#256a38'; q.fillRect(cx + x, cy + y, 1, 1); } }
  q.fillStyle = '#d9343a'; q.fillRect(cx - 2, cy + 4, 5, 2); q.fillRect(cx - 3, cy + 6, 2, 2); q.fillRect(cx + 2, cy + 6, 2, 2); return cv;
};
const icicles = (x, y, w, s) => { for (let i = 0; i < w; i += 3) { const n = 2 + Math.floor(hash(x + i, s, 122) * 4); R(x + i, y, 2, 1, '#eaf8ff'); R(x + i, y + 1, 1, n, '#b8e6fa'); } };
const snowShop = capped(ART.shopFront(['#3f9a63', '#256a44'], ['#f4fbff', '#b9d2e2'], ['#6a4a38', '#9a7456', '#c49c78', '#e6c8a4'], () => {
  for (const [x, c] of [[14, '#e2433b'], [21, '#f08c2c'], [28, '#ffd84a']]) { R(x, 47, 6, 5, '#a8643c'); R(x, 47, 6, 1, '#d08a58'); R(x + 2, 42, 2, 5, '#3a8a48'); blob(x + 3, 41, 2.4, 2.2, c); } R(37, 45, 8, 7, '#e8d4a8'); R(37, 45, 8, 2, '#c9a86c'); R(40, 48, 2, 2, '#3a8a48'); icicles(4, 31, 72, 1);
}), 1);
const coldLab = capped(ART.shopFront(['#5aa8e0', '#2f6ea8'], ['#ffffff', '#b4d4ea'], ['#5f7f9c', '#8fb4cc', '#c0dcea', '#ecf8fc'], () => {
  R(12, 35, 34, 17, '#23405f'); for (const [x, c, d] of [[15, '#5fe0c0', '#c8fff0'], [23, '#b07cf0', '#ecd8ff']]) { R(x + 2, 42, 2, 4, '#dff2fa'); blob(x + 3, 49, 3.4, 3, '#dff2fa'); blob(x + 3, 50, 2.6, 2, c); R(x + 2, 48, 1, 1, d); } R(41, 39, 3, 13, '#dff2fa'); R(42, 41, 1, 10, '#ff6a7a'); icicles(4, 31, 72, 2);
}), 4);
return { cottage, snowShop, coldLab, pine, crystal, igloo, xmas, star, gift, candy, snowman, LIGHTS, TW, TH, saguaro, barrel, mesa, skull, dry, arch, pyramid };
})();

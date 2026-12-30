/* 望月島的像素圖：全部用程式畫出來，沒有外部圖檔。1 格 = 16 像素。 */
const ART = (() => {
'use strict';
let g; // 目前畫的畫布

/* ---------- 基本工具 ---------- */
function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s + 7, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), f = v => v * v * (3 - 2 * v), fx = f(x - ix), fy = f(y - iy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tone = (h, f) => '#' + rgb(h).map(v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join('');
function R(x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function blob(cx, cy, rx, ry, col) {
  g.fillStyle = col;
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)), a = Math.round(cx - w), b = Math.round(cx + w);
    g.fillRect(a, y, b - a + 1, 1);
  }
}
function ball(cx, cy, rx, ry, pal) { // 有明暗的圓，pal 由暗到亮
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
    const nx = (x - cx) / (rx + .3), ny = (y - cy) / (ry + .3), d = nx * nx + ny * ny;
    if (d > 1) continue;
    const l = -nx * .5 - ny * .65 + Math.sqrt(1 - d) * .6;
    R(x, y, 1, 1, pal[Math.max(0, Math.min(pal.length - 1, Math.floor((l + .3) / 1.25 * pal.length)))]);
  }
}
function line(x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col);
}
function sprite(w, h, draw, edge) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const old = g; g = cv.getContext('2d', { willReadFrequently: true }); draw();
  if (edge) { // 自動描邊
    const im = g.getImageData(0, 0, w, h), d = im.data, solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push([x, y]);
    add.forEach(([x, y]) => R(x, y, 1, 1, edge));
  }
  g = old; return cv;
}
const flip = im => sprite(im.width, im.height, () => { g.translate(im.width, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); });
const cache = {};
const memo = (key, make) => cache[key] || (cache[key] = make());

/* ---------- 樹木 ---------- */
const GREEN = ['#0f4a32', '#1c6b35', '#2f8f35', '#57b53a', '#93d94c'];
const DEEP = ['#0b3b34', '#14573a', '#1f7640', '#3a9848', '#6dbd54'];
const LIME = ['#1d5a2c', '#2f7d2f', '#4da536', '#80c942', '#bbe85e'];
const AMBER = ['#6b2a1c', '#a0411f', '#d06a25', '#ee9a35', '#ffd067'];
const PINK = ['#6d2f76', '#a14a9e', '#cf6fc0', '#eb9ad8', '#ffcbee'];
const INK = '#2a1a1f', BARK = ['#4a2a1c', '#75452a', '#9c6338', '#c18a4f'];
function foliage(lobes, pal, s) { // 一片片疊起來的葉叢
  lobes.forEach(([x, y, rx, ry]) => blob(x, y, rx, ry, pal[0]));
  const x0 = Math.min(...lobes.map(l => l[0] - l[2])), x1 = Math.max(...lobes.map(l => l[0] + l[2]));
  const y0 = Math.min(...lobes.map(l => l[1] - l[3])), y1 = Math.max(...lobes.map(l => l[1] + l[3]));
  let row = 0;
  for (let y = y0 + 2; y < y1; y += 3, row++) for (let x = x0 + (row % 2) * 2.5; x <= x1; x += 5) {
    const px = Math.round(x + hash(x, y, s) * 2 - 1), py = Math.round(y + hash(x, y, s + 1) * 2 - 1);
    let best = 2, lit = 0;
    for (const [lx, ly, rx, ry] of lobes) { const nx = (px - lx) / rx, ny = (py - ly) / ry, d = nx * nx + ny * ny; if (d < best) { best = d; lit = -nx * .45 - ny * .7; } }
    if (best > .92) continue;
    const t = Math.max(1, Math.min(4, Math.round(2.3 + lit * 1.9 + hash(px, py, s + 2) * .9 - .45)));
    blob(px, py + 1, 3, 2, pal[Math.max(0, t - 2)]); blob(px, py, 2.4, 1.6, pal[t - 1]);
    R(px - 2, py - 1, 3, 1, pal[t]); R(px - 1, py, 2, 1, pal[t]);
  }
}
function trunk(cx, y, h, w) {
  R(cx - w / 2, y, w, h, BARK[1]); R(cx - w / 2, y, 2, h, BARK[2]); R(cx + w / 2 - 2, y, 2, h, BARK[0]);
  R(cx - w / 2 - 2, y + h - 3, w + 4, 3, BARK[1]); R(cx - w / 2 - 2, y + h - 3, 3, 1, BARK[2]);
  for (let i = 2; i < h - 2; i += 4) R(cx - 1 + (i % 3), y + i, 1, 3, BARK[0]);
}
const shade = (cx, cy, rx, ry) => blob(cx, cy, rx, ry, 'rgba(20,40,40,.28)');
const tree = (kind, v) => memo(`tree${kind}${v}`, () => {
  const s = v * 31 + 5;
  if (kind === 'pine') return sprite(36, 60, () => {
    trunk(18, 48, 10, 6);
    for (let k = 3; k >= 0; k--) {
      const top = 2 + k * 11, h = 20, max = 7 + k * 3;
      for (let i = 0; i < h; i++) {
        const w = Math.round(max * i / h + 1), y = top + i;
        for (let x = -w; x <= w; x++) {
          const jag = Math.floor(hash(x + 40, k, s) * 4); if (i > h - 1 - jag) continue;
          const q = i > h - 4 - jag ? 0 : x < -w * .35 ? 3 : x < w * .35 ? 2 : 1, n = hash(x + 40, y >> 1, s) > .72 ? 1 : 0;
          R(18 + x, y, 1, 1, DEEP[Math.min(4, q + (q ? n : 0))]);
        }
      }
    }
  }, '#082a2a');
  const pal = { oak: GREEN, deep: DEEP, lime: LIME, pink: PINK, amber: AMBER }[kind];
  return sprite(48, 60, () => { trunk(24, 38, 20, 8); foliage([[13, 27, 11, 10], [35, 27, 11, 10], [24, 16, 15, 13], [24, 28, 15, 10]], pal, s); }, kind === 'pink' ? '#421a4e' : kind === 'amber' ? '#47190f' : '#0a2f2a');
});
const palm = v => memo('palm' + v, () => { const im = sprite(56, 60, () => {
  for (let i = 0; i < 38; i++) { const x = 24 + Math.sin(i / 38 * 1.5) * 8, w = 6 - i / 14; R(x, 57 - i, w, 1, BARK[i % 4 === 0 ? 0 : 2]); R(x, 57 - i, 1, 1, BARK[3]); R(x + w - 1, 57 - i, 1, 1, BARK[1]); }
  for (const [a, len] of [[-2.9, 20], [-.25, 20], [-2.4, 21], [-.75, 21], [-1.9, 17], [-1.2, 17], [2.75, 15], [.4, 15]]) for (let i = 0; i < len; i++) {
    const x = 33 + Math.cos(a) * i, y = 19 + Math.sin(a) * i * .75 + i * i / 26, w = 5 * Math.sin(Math.PI * (i + 3) / (len + 4));
    R(x, y - 1, 2, 2, LIME[4]); R(x, y + 1, 1, w, LIME[i % 3 ? 2 : 0]); R(x + 1, y + 1, 1, w * .7, LIME[3]);
  }
  ball(31, 21, 2.4, 2.4, BARK); ball(36, 22, 2.4, 2.4, BARK);
}, '#0a2f2a'); return v ? flip(im) : im; });
// 果樹：size 0–3 是成長階段，fruit 是成熟的果實
const fruitTree = (size, fruit, kind = fruit) => memo(`ft${size}${fruit || ''}${kind || ''}`, () => sprite(44, 52, () => {
  if (kind === 'banana') { // 香蕉樹：一節一節的粗莖，上面是大片的葉子
    const h = [6, 13, 21, 27][size], w = 3 + size, y = 50 - h, len = [7, 11, 15, 18][size];
    for (let i = 0; i < h; i++) { const q = w + i / h * 2; R(22 - q / 2, y + i, q, 1, i % 5 === 4 ? '#5f7a34' : '#94ab52'); R(22 - q / 2, y + i, 1, 1, '#c4d47c'); R(21 + q / 2, y + i, 1, 1, '#5f7a34'); }
    for (const a of [-2.75, -.4, -2.2, -.95, -1.57, 2.95, .2]) for (let i = 0; i < len; i++) { const x = 22 + Math.cos(a) * i, v = y + 1 + Math.sin(a) * i * .8 + i * i / (len * 1.5), q = (2 + size) * Math.sin(Math.PI * (i + 2) / (len + 3)); R(x, v - q / 2, 2, q, LIME[i % 4 === 3 ? 1 : 2]); R(x, v - q / 2, 2, 1, LIME[4]); R(x, v + q / 2, 1, 1, LIME[0]); }
    if (fruit) for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const x = 22 + s * (5 + i * 2.4), v = y + 6 + r * 4 - i; R(x, v, 2, 4, FRUIT.banana[r === 1 ? 2 : 3]); R(x, v + 3, 2, 1, FRUIT.banana[1]); R(x, v, 1, 1, '#6a5018'); }
    return;
  }
  if (kind === 'kiwifruit' && size > 1) { // 奇異果樹：爬在木架上的藤
    const t = size > 2 ? 18 : 24; for (const x of [6, 35]) { R(x, t, 3, 50 - t, BARK[1]); R(x, t, 1, 50 - t, BARK[2]); } R(3, t, 38, 3, BARK[2]); R(3, t, 38, 1, BARK[3]);
    for (let i = 0; i < 50 - t; i++) R(21 + Math.sin(i / 3) * 1.6, t + i, 3, 1, BARK[i % 4 ? 1 : 0]);
    foliage([[10, t - 1, 9, size * 2.6], [34, t - 1, 9, size * 2.6], [22, t - 3, 13, size * 3]], GREEN, 71 + size);
    if (fruit) for (const [x, d] of [[9, 9], [15, 12], [22, 8], [28, 12], [34, 9], [20, 15]]) { R(x, t + d - 5, 1, 3, GREEN[1]); blob(x, t + d + 1, 3, 3, '#1d3a1c'); ball(x, t + d, 2.4, 2.8, FRUIT.kiwifruit); } return;
  }
  const r = [4, 8, 12, 15][size], h = [8, 12, 15, 17][size], y = 50 - h;
  if (size) trunk(22, y, h, size + 3); else R(21, y, 2, h, BARK[1]);
  foliage(size < 2 ? [[22, y - r * .4, r, r]] : [[22 - r * .6, y - r * .3, r * .75, r * .7], [22 + r * .6, y - r * .3, r * .75, r * .7], [22, y - r * .95, r, r * .9]], LIME, 60 + size);
  if (fruit) for (const [x, dy] of [[11, -2], [32, -3], [22, -20], [21, -5], [14, -13], [30, -14]]) { blob(x, y + dy + 1, 3, 3, '#1d5a2c'); if (fruit === 'durian') { HEADS.durian(x, y + dy, 3.4); continue; } ball(x, y + dy, 2.4, 2.4, FRUIT[fruit]); }
}, '#0a2f2a'));
const FRUIT = { apple: ['#7d1626', '#b92430', '#e2433b', '#ff8a6b'], orange: ['#a8481a', '#dd701f', '#f7992f', '#ffcf6b'], peach: ['#b54c56', '#e87d6c', '#ffae88', '#ffdcb0'], banana: ['#a8781a', '#dcae2a', '#fbdc48', '#fff6a8'], kiwifruit: ['#4a3420', '#75573a', '#9c7a50', '#c8a878'], durian: ['#4a5218', '#7c8a26', '#aebc44', '#e4ec92'] };

/* ---------- 作物 ---------- */
const RED = ['#7d1626', '#bb2331', '#e63f3c', '#ff9a7a'], ORANGE = ['#96401a', '#cf641e', '#f08c2c', '#ffc05a'], WHITE = ['#a79aa0', '#d8cfcb', '#f6f1e6', '#ffffff'], YELLOW = ['#a8681a', '#dba02a', '#f6cc3f', '#fff08a'], HEAD = ['#2f7d2f', '#5dac38', '#8fd04a', '#c9ef7c'];
function fan(cx, by, n, len, pal = GREEN) {
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - .5) * 2.3, x = cx + Math.sin(a) * len * .75, y = by - Math.cos(a) * len;
    line(cx, by, x, y, pal[1], 2); line((cx + x) / 2, (by + y) / 2, x, y, pal[i % 2 ? 3 : 2], 2); R(x, y, 1, 1, pal[4]);
  }
}
const BLUE = ['#1f2a66', '#35489c', '#5a78cf', '#a9c4f5'], CANE = ['#2f6b2a', '#57a03a', '#96cf55', '#d3f08c'], GLOW = ['#3f3a78', '#6a68b8', '#a9b4ee', '#eef2ff'], VINE = ['#3d1a56', '#6a2f8c', '#9a55c0', '#d8a0ec'], SUN = ['#a8641a', '#e09a1c', '#ffc928', '#fff08a'], BEAN = ['#0f5a3c', '#1f9a5a', '#4fd880', '#c0ffb8'];
function bloom(cx, cy, r, pal, n = 9) { for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y), a = Math.atan2(x, -y), q = Math.cos(a * n); if (d > r * (.72 + .28 * q)) continue; R(cx + x, cy + y, 1, 1, pal[q > .45 ? (x + y < 0 ? 3 : 2) : q > -.3 ? 2 : 1]); } } // 花瓣
const HOT = ['#8a1418', '#c8241f', '#f0402c', '#ff9a6a'], SPEAR = ['#3f6a34', '#5f9a44', '#93c862', '#d8f0a0'], CACTUS = ['#1f5a38', '#3a8a48', '#6cb858', '#a4dc80'], PEAR = ['#7a1648', '#b82a68', '#e8508c', '#ffa8c4'], LUMEN = ['#0c6a5c', '#18b48c', '#5cf0b8', '#e4fff0'];
function cactusBall(x, y, a, b, bloomed) { ball(x, y, a, b, CACTUS); for (let i = -2; i < 3; i++) for (let j = 0; j < b * 2 - 2; j++) { const v = y - b + 1 + j, u = x + i * a * .4 * Math.sqrt(Math.max(0, 1 - ((v - y) / b) ** 2)); if (j % 2) R(u, v, 1, 1, '#ffe88a'); else R(u, v, 1, 1, CACTUS[0]); } if (bloomed) { R(x - 2, y - b - 1, 5, 2, '#ffd34d'); R(x - 1, y - b - 2, 1, 1, '#fff08a'); R(x + 1, y - b - 2, 1, 1, '#fff08a'); } }
function rose(x, y, r) { ball(x, y, r, r * .92, RED); for (let i = 0; i < 16; i++) { const a = i * .62, q = r * .8 * (1 - i / 17); R(x + Math.cos(a) * q, y + Math.sin(a) * q, 1, 1, i % 3 ? '#8a1428' : '#ff9a9c'); } }
function glowCap(x, y, r, foot) { R(x - 1, y, 2, foot - y, '#c8f8e4'); R(x, y, 1, foot - y, '#7ad8b8'); ball(x, y, r, r * .8, LUMEN); R(x - r + 1, y + 1, r * 2 - 1, 1, LUMEN[1]); R(x - 1, y - r * .5, 1, 1, '#ffffff'); if (r > 2.8) R(x + 1, y - 1, 1, 1, '#ffffff'); }
/* 稜彩和超凡的作物：HEADS 畫花或果實，r 是半徑，圖示和田裡共用 */
const RARE = {
  anthurium: ['#8a1024', '#c81e38', '#f0405a', '#ffa0ac'], datura: ['#6a4a9a', '#a888d0', '#e0d0f4', '#ffffff'], truffle: ['#2a1c18', '#4a342a', '#6e5240', '#a88a6c'], saffron: ['#4a2488', '#7a48c4', '#a87ce8', '#dcc4ff'],
  phoenix: ['#a81c10', '#e8501c', '#ff9a2c', '#fff08a'], moonorchid: ['#4a68a8', '#86a8dc', '#c4dcf8', '#ffffff'], dragonfruit: ['#0c4a44', '#16806c', '#34b890', '#ffe07a'], dreamlotus: ['#a0408c', '#dc78bc', '#f8b4dc', '#ffeefa'], mermaidtear: ['#10588c', '#2494c4', '#6cd4ec', '#eafcff'], durian: FRUIT.durian,
};
const fill2 = (cx, cy, r, pal, inside) => { for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const u = x / r, v = y / r; if (!inside(u, v)) continue; const l = -u * .5 - v * .6; R(cx + x, cy + y, 1, 1, pal[l > .5 ? 3 : l > -.1 ? 2 : l > -.6 ? 1 : 0]); } };
const petals = (cx, cy, r, n, w, pal, turn = 0) => { for (let i = 0; i < n; i++) { const a = turn + i * Math.PI * 2 / n; for (let d = 1; d <= r; d += .5) { const t = d / r, h = w * Math.sin(Math.PI * Math.min(1, t * .85 + .1)); for (let q = -h; q <= h; q += .5) R(Math.round(cx + Math.sin(a) * d + Math.cos(a) * q), Math.round(cy - Math.cos(a) * d + Math.sin(a) * q), 1, 1, pal[t > .8 ? 3 : Math.abs(q) > h - .8 ? 1 : 2]); } } };
const HEADS = {
  anthurium(x, y, r) { const p = RARE.anthurium; fill2(x, y, r, p, (u, v) => { const a = u * 1.15, b = -v * 1.1 + .1; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0; }); line(x, y + r * .2, x + r * .35, y - r * .7, '#dba02a', 2); R(x + r * .35, y - r * .8, 1, 1, '#fff08a'); },
  datura(x, y, r) { const p = RARE.datura; for (let i = 0; i <= r * 2; i++) { const t = i / (r * 2), w = t < .55 ? r * (.14 + t * .3) : r * (.3 + (t - .55) * 1.6); for (let q = -w; q <= w; q++) R(x + q, y - r + i, 1, 1, p[q < -w * .4 ? 3 : q > w * .5 ? 1 : 2]); } for (let i = -r; i <= r; i += Math.max(2, r / 2)) R(x + i, y + r, 1, 1, p[0]); R(x - 1, y - r, 2, Math.max(1, r * .4), GREEN[2]); },
  truffle(x, y, r) { const p = RARE.truffle; ball(x, y, r, r * .85, p); for (let i = 0; i < r * 3; i++) R(x + (hash(i, 3, 41) - .5) * r * 1.7, y + (hash(i, 5, 41) - .5) * r * 1.3, 1, 1, p[i % 2 ? 0 : 3]); if (r > 4) { blob(x + 2, y + 1, r * .5, r * .45, '#d8c0a0'); for (let i = 0; i < 5; i++) R(x + i, y - 1 + i * 7 % 4, 1, 1, '#6e5240'); } },
  saffron(x, y, r) { petals(x, y, r, 6, r * .32, RARE.saffron); for (const [a, b] of [[-1, -1], [0, -1.4], [1, -1]]) line(x, y, x + a * r * .4, y + b * r * .4, '#f0402c'); R(x, y, 1, 1, '#ffd34d'); },
  phoenix(x, y, r) { const p = RARE.phoenix; for (let i = -2; i <= 2; i++) { const a = i * .5, l = r * (i ? 1.7 - Math.abs(i) * .25 : 1.9); for (let d = 0; d <= l; d += .5) { const w = r * .3 * Math.sin(Math.PI * Math.min(1, d / l * .9 + .1)); for (let q = -w; q <= w; q += .5) R(Math.round(x + Math.sin(a) * d + Math.cos(a) * q), Math.round(y + r * .8 - Math.cos(a) * d + Math.sin(a) * q), 1, 1, p[d > l * .8 ? 3 : d > l * .45 ? 2 : 1]); } } ball(x, y + r * .7, r * .3, r * .3, ['#a8641a', '#ffd34d', '#fff8d0']); },
  moonorchid(x, y, r) { petals(x, y, r, 5, r * .38, RARE.moonorchid); fill2(x, y, r * .42, ['#c89a2a', '#f0cc50', '#ffe98a', '#ffffff'], (u, v) => Math.hypot(u, v) < 1.02 && Math.hypot(u - .5, v + .2) > .7); },
  dragonfruit(x, y, r) { const p = RARE.dragonfruit; ball(x, y, r * .82, r, p); for (let j = -Math.floor(r) + 1; j < r; j += 2) for (let i = -Math.floor(r); i < r; i += 3) { const a = i + (j & 2 ? 1 : 0); if (Math.hypot(a / (r * .82), j / r) < .85) { R(x + a, y + j, 1, 1, '#ffe07a'); R(x + a + 1, y + j + 1, 1, 1, p[0]); } } R(x - 1, y - r - 1, 1, 2, '#e8502c'); R(x + 1, y - r - 1, 1, 2, '#ff9a2c'); },
  dreamlotus(x, y, r) { const p = RARE.dreamlotus; petals(x, y + r * .25, r, 7, r * .28, [p[0], p[0], p[1], p[2]], .2); petals(x, y + r * .15, r * .72, 6, r * .26, p); ball(x, y + r * .15, r * .24, r * .24, ['#dba02a', '#ffe07a', '#fffbe0']); },
  mermaidtear(x, y, r) { fill2(x, y, r, RARE.mermaidtear, (u, v) => v > .1 ? Math.hypot(u, (v - .1) * 1.1) < .85 : Math.abs(u) < .85 * (1 - (.1 - v) / 1.1) ** .8); R(x - r * .35, y, Math.max(1, r * .25), Math.max(1, r * .4), '#ffffff'); if (r > 4) ball(x + 1, y + 2, 1.6, 1.6, ['#d8b8d8', '#fff0fa', '#ffffff']); },
  durian(x, y, r) { const p = RARE.durian; ball(x, y, r, r * .95, p); for (let j = -Math.floor(r); j <= r; j += 2) for (let i = -Math.floor(r); i <= r; i += 2) { const a = i + (j & 2 ? 1 : 0), d = Math.hypot(a, j) / r; if (d < 1) { R(x + a, y + j, 1, 1, p[3]); R(x + a, y + j + 1, 1, 1, p[0]); } else if (d < 1.25) R(x + a, y + j, 1, 1, p[1]); } R(x, y - r - 2, 2, 3, BARK[1]); },
};
const produce = kind => memo('p' + kind, () => sprite(16, 16, () => {
  if (RARE[kind]) { if (['anthurium', 'saffron', 'moonorchid', 'phoenix'].includes(kind)) { line(8, 11, 8, 15, GREEN[2]); } return HEADS[kind](8, kind === 'phoenix' ? 7 : 8, kind === 'phoenix' ? 5.4 : 6.4); }
  const top = y => fan(8, y, 4, 4);
  ({
    radish() { top(6); ball(8, 9, 3.6, 3.6, WHITE); R(8, 13, 1, 2, WHITE[1]); },
    lettuce() { ball(8, 9, 6, 5, HEAD); line(8, 6, 8, 13, '#d9f79a'); line(5, 7, 7, 10, HEAD[1]); line(11, 7, 9, 10, HEAD[1]); },
    carrot() { top(5); for (let i = 0; i < 9; i++) { const w = 3 - i / 3.4; R(8 - w, 6 + i, w * 2 + 1, 1, ORANGE[2]); R(8 - w, 6 + i, 1, 1, ORANGE[3]); R(8 + w, 6 + i, 1, 1, ORANGE[1]); } R(7, 8, 2, 1, ORANGE[1]); R(8, 11, 1, 1, ORANGE[0]); },
    strawberry() { for (let i = 0; i < 9; i++) { const w = i < 3 ? 4 : 4 - (i - 2) * .6; R(8 - w, 5 + i, w * 2 + 1, 1, RED[2]); R(8 + w, 5 + i, 1, 1, RED[1]); } R(5, 6, 2, 1, RED[3]); for (const [x, y] of [[6, 8], [9, 7], [8, 10], [11, 9]]) R(x, y, 1, 1, '#ffe07a'); R(5, 4, 7, 1, GREEN[2]); R(7, 2, 2, 3, GREEN[3]); },
    tomato() { ball(8, 9, 5.4, 4.8, RED); R(5, 4, 7, 1, GREEN[2]); R(8, 2, 1, 3, GREEN[1]); },
    corn() { for (let y = 2; y < 13; y++) for (let x = 6; x < 11; x++) if (y > 2 || (x > 6 && x < 10)) R(x, y, 1, 1, YELLOW[(x + y) % 2 ? 2 : x < 8 ? 3 : 1]); line(4, 8, 7, 14, GREEN[3], 2); line(12, 8, 9, 14, GREEN[2], 2); },
    pumpkin() { ball(8, 9, 6.4, 4.8, ORANGE); for (const x of [5, 8, 11]) line(x, 6, x, 12, ORANGE[1]); R(8, 2, 2, 3, GREEN[1]); },
    blueberry() { for (const [x, y] of [[5, 10], [11, 10], [8, 7], [8, 12]]) { ball(x, y, 2.8, 2.8, BLUE); R(x, y - 1, 1, 1, '#1f2a66'); } R(8, 2, 1, 3, GREEN[1]); R(9, 3, 3, 1, GREEN[3]); },
    watermelon() { ball(8, 9, 6.6, 5.6, ['#14502a', '#2f8a3a', '#6cbf4a', '#b6e67a']); for (const x of [4, 8, 12]) { line(x, 5, x + (x - 8) * .2, 13, '#14502a'); } R(8, 1, 1, 3, GREEN[1]); },
    bamboo() { for (const [x, t] of [[3, 4], [7, 1], [11, 5]]) { R(x, t, 3, 14 - t, CANE[2]); R(x, t, 1, 14 - t, CANE[3]); for (let y = t + 3; y < 13; y += 4) R(x, y, 3, 1, CANE[0]); } line(10, 4, 14, 2, GREEN[3], 2); },
    mushroom() { R(6, 8, 4, 6, '#e6e4f2'); R(9, 8, 1, 6, '#b4b0d0'); ball(8, 6, 6.4, 4.6, GLOW); R(1, 8, 14, 1, GLOW[0]); for (const [x, y] of [[5, 5], [9, 3], [11, 6]]) R(x, y, 2, 1, '#fff'); },
    grape() { for (const [x, y] of [[4, 6], [8, 6], [12, 6], [6, 9], [10, 9], [8, 12]]) ball(x, y, 2.3, 2.3, VINE); R(8, 1, 1, 4, BARK[1]); R(9, 2, 4, 2, GREEN[3]); },
    sunflower() { bloom(8, 8, 6.6, SUN); ball(8, 8, 3, 3, ['#3f2414', '#6a3d1c', '#8f5a2c']); },
    beanstalk() { for (let i = 0; i < 13; i++) R(6 + Math.sin(i / 2.2) * 3, 1 + i, 3, 1, BEAN[i % 3 ? 1 : 2]); for (const [x, y] of [[3, 5], [12, 8], [5, 12]]) { ball(x, y, 2.4, 1.8, BEAN); R(x, y - 1, 1, 1, '#fff'); } },
    starflower() { bloom(8, 8, 6.8, ['#3a4ab0', '#7a8cf0', '#c8d4ff', '#ffffff'], 5); ball(8, 8, 2, 2, ['#e8a830', '#ffe07a', '#fff8d0']); },
    apple() { ball(8, 9, 5, 5, FRUIT.apple); R(8, 2, 1, 4, BARK[1]); R(9, 3, 3, 1, GREEN[3]); },
    orange() { ball(8, 9, 5, 5, FRUIT.orange); R(8, 3, 1, 2, GREEN[1]); R(9, 3, 3, 1, GREEN[3]); },
    pepper() { for (let i = 0; i < 10; i++) { const w = i < 2 ? 2.4 : 2.6 - i * .22, x = 6.5 + i * i * .06; R(x - w / 2, 4 + i, w + 1, 1, HOT[2]); R(x - w / 2, 4 + i, 1, 1, HOT[3]); R(x + w / 2, 4 + i, 1, 1, HOT[1]); } R(4, 3, 6, 2, GREEN[2]); line(7, 3, 9, 1, GREEN[1]); },
    asparagus() { for (const [x, t] of [[3, 4], [10, 3], [7, 1]]) { R(x, t + 1, 3, 13 - t, SPEAR[2]); R(x, t + 1, 1, 13 - t, SPEAR[3]); R(x + 1, t, 1, 1, '#8a6a9c'); R(x, t + 1, 3, 2, SPEAR[1]); R(x + 1, t + 2, 1, 1, '#a88ab8'); for (let y = t + 5; y < 13; y += 4) R(x + y % 2, y, 2, 1, SPEAR[0]); } R(2, 10, 12, 2, '#e8b04a'); },
    goldcactus() { cactusBall(8, 9, 6.4, 5.4, true); },
    pearcactus() { ball(8, 9, 4.2, 5.4, PEAR); R(6, 3, 5, 1, PEAR[0]); for (const [x, y] of [[6, 7], [10, 8], [7, 11], [10, 12]]) { R(x, y, 1, 1, '#fff0c0'); } R(6, 2, 1, 1, '#ffd34d'); R(8, 2, 1, 1, '#ffd34d'); R(10, 2, 1, 1, '#ffd34d'); },
    redrose() { R(8, 9, 1, 6, GREEN[1]); line(9, 13, 12, 11, GREEN[3], 2); line(7, 12, 4, 10, GREEN[2], 2); rose(8, 6, 4.6); },
    glowshroom() { glowCap(5, 9, 3, 14); glowCap(11, 10, 2.6, 14); glowCap(8, 5, 4.6, 14); },
    banana() { for (const [a, b] of [[0, 1], [3, 0], [6, -1]]) for (let i = 0; i < 10; i++) { const x = 3 + a * .8 + Math.sin(i / 9 * Math.PI) * -2 + i * .55, y = 3 + b * .5 + i; R(x, y, 3, 1, FRUIT.banana[2]); R(x, y, 1, 1, FRUIT.banana[3]); R(x + 2, y, 1, 1, FRUIT.banana[1]); if (i === 9) R(x, y, 2, 1, '#6a5018'); } R(4, 2, 7, 2, '#7a8a34'); R(6, 1, 2, 1, '#5f6a28'); },
    kiwifruit() { ball(6, 8, 5, 5.4, FRUIT.kiwifruit); blob(10.5, 10, 4.4, 4.4, '#75573a'); blob(10.5, 10, 3.5, 3.5, '#86c440'); blob(10.5, 10, 1.3, 1.3, '#f2f6c8'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; R(10.5 + Math.cos(a) * 2.3, 10 + Math.sin(a) * 2.3, 1, 1, '#23301a'); } },
    peach() { ball(8, 9, 5, 5, FRUIT.peach); line(8, 5, 7, 10, FRUIT.peach[1]); R(8, 2, 1, 3, BARK[1]); R(9, 3, 3, 1, GREEN[3]); },
  })[kind]();
}, INK));
// 16×28，底部對齊格子底部；stage 0–4，4 是可收成
const crop = (kind, stage) => memo(`c${kind}${stage}`, () => sprite(16, 28, () => {
  if (stage === 0) { for (const [x, y] of [[4, 19], [10, 18], [7, 23], [12, 23]]) { R(x, y, 2, 1, '#f3e3ad'); R(x, y + 1, 2, 1, '#4b2a1c'); } return; }
  if (stage === 1) { fan(8, 23, 2, 5, LIME); R(8, 20, 1, 4, LIME[2]); return; }
  const big = stage > 2, ripe = stage === 4;
  if (RARE[kind]) { // 稜彩和超凡：葉子、花苞，成熟時開三朵
    const p = RARE[kind], low = kind === 'truffle' || kind === 'dreamlotus', leaf = kind === 'moonorchid' || kind === 'mermaidtear' ? ['#0c4a4a', '#1a7a70', '#38a890', '#7adcc0', '#c0fff0'] : kind === 'phoenix' ? ['#5a2a18', '#7a4a20', '#a87a2c', '#d8b050', '#fff0a0'] : GREEN, at = low ? [[4, 20], [12, 19], [8, 13]] : [[4, 15], [12, 13], [8, 6]];
    if (!low) for (const [x, y] of big ? at : [[8, 14]]) line(8, 24, x, y, leaf[1], big ? 1 : 2);
    if (kind === 'dreamlotus') { blob(8, 22, 8, 2.4, '#2c8a9c'); blob(8, 21, big ? 7 : 5, 2, leaf[2]); } else fan(8, 24, big ? 6 : 4, big ? 8 : 6, leaf);
    if (ripe) for (const [x, y] of at) HEADS[kind](x, y, 3.4); else if (big) for (const [x, y] of at) ball(x, y, 1.6, 2, p);
    return;
  }
  if (kind === 'radish' || kind === 'carrot') {
    if (ripe) ball(8, 22, 3.4, 3, kind === 'radish' ? WHITE : ORANGE);
    fan(8, ripe ? 20 : 23, big ? 7 : 5, big ? 11 : 7, kind === 'radish' ? GREEN : LIME);
  } else if (kind === 'lettuce') {
    ball(8, 21, big ? 6 : 4, big ? 4.5 : 3, HEAD); if (ripe) { ball(8, 19, 5, 4, HEAD); line(8, 17, 8, 23, '#d9f79a'); line(4, 19, 6, 22, HEAD[0]); line(12, 19, 10, 22, HEAD[0]); }
  } else if (kind === 'strawberry') {
    foliage([[8, 20, big ? 7 : 4, big ? 5 : 3]], GREEN, 3); if (ripe) for (const [x, y] of [[3, 21], [8, 18], [12, 22], [7, 23]]) { ball(x, y, 1.6, 1.8, RED); R(x, y - 2, 1, 1, '#fff'); }
  } else if (kind === 'tomato') {
    R(8, big ? 4 : 11, 1, 21, BARK[3]); foliage([[8, big ? 15 : 19, big ? 6 : 4, big ? 9 : 5]], GREEN, 4); if (ripe) for (const [x, y] of [[4, 13], [11, 11], [7, 18], [12, 20]]) ball(x, y, 2, 2, RED);
  } else if (kind === 'corn') {
    const t = big ? 3 : 12; R(7, t, 2, 24 - t, LIME[1]); for (let y = t + 3, i = 0; y < 22; y += 4, i++) { const d = i % 2 ? 1 : -1; line(8, y + 3, 8 + d * 5, y, LIME[3], 2); R(8 + d * 6, y + 1, 1, 2, LIME[2]); }
    if (big) R(6, 1, 4, 2, YELLOW[1]); if (ripe) for (const [x, y] of [[3, 9], [10, 13]]) { R(x, y, 3, 6, YELLOW[2]); R(x, y, 1, 6, YELLOW[3]); R(x + 2, y + 1, 1, 5, YELLOW[1]); R(x, y + 5, 3, 2, LIME[2]); }
  } else if (kind === 'blueberry') {
    foliage([[8, big ? 17 : 20, big ? 7 : 4, big ? 7 : 4]], DEEP, 9); if (ripe) for (const [x, y] of [[4, 15], [10, 12], [7, 19], [12, 19], [4, 21]]) { ball(x, y, 1.8, 1.8, BLUE); R(x - 1, y - 1, 1, 1, '#d8e6ff'); }
  } else if (kind === 'watermelon') {
    foliage([[8, 21, big ? 7 : 5, big ? 4 : 3]], GREEN, 11); if (ripe) { ball(8, 18, 7, 6, ['#14502a', '#2f8a3a', '#6cbf4a', '#b6e67a']); for (const x of [3, 6, 10, 13]) line(x, 14, x + (x - 8) * .2, 22, '#14502a'); }
  } else if (kind === 'bamboo') {
    for (const [x, t] of big ? [[2, 8], [7, 2], [11, 6]] : [[4, 15], [9, 12]]) { R(x, t, 3, 24 - t, CANE[ripe ? 2 : 1]); R(x, t, 1, 24 - t, CANE[3]); for (let y = t + 4; y < 23; y += 5) R(x, y, 3, 1, CANE[0]); line(x + 2, t + 3, x + 5, t + 1, GREEN[3]); }
  } else if (kind === 'mushroom') {
    for (const [x, y, r] of big ? [[8, 12, 6], [4, 19, 3], [13, 20, 3]] : [[8, 19, 3]]) { R(x - 1, y, 3, 24 - y, '#e6e4f2'); ball(x, y, r, r * .72, GLOW); if (ripe) R(x - 1, y - 2, 2, 1, '#fff'); }
  } else if (kind === 'pepper') {
    R(8, big ? 9 : 15, 1, big ? 15 : 9, GREEN[1]); foliage([[8, big ? 13 : 18, big ? 6.5 : 4, big ? 6 : 3.6]], GREEN, 21); if (ripe) for (const [x, y] of [[3, 13], [8, 16], [12, 12], [6, 9], [11, 18]]) { R(x, y, 2, 4, HOT[2]); R(x, y, 1, 3, HOT[3]); R(x + 1, y + 4, 1, 1, HOT[1]); R(x, y - 1, 2, 1, LIME[4]); }
  } else if (kind === 'asparagus') {
    for (const [x, t] of big ? ripe ? [[1, 9], [5, 4], [9, 7], [12, 11]] : [[2, 13], [6, 9], [11, 12]] : [[5, 18], [9, 16]]) { R(x, t, 3, 24 - t, SPEAR[2]); R(x, t, 1, 24 - t, SPEAR[3]); R(x, t, 3, 3, SPEAR[1]); R(x + 1, t - 1, 1, 1, '#8a6a9c'); R(x + 1, t + 1, 1, 1, '#a88ab8'); for (let y = t + 6; y < 23; y += 5) R(x + y % 2, y, 2, 1, SPEAR[0]); }
  } else if (kind === 'goldcactus') {
    cactusBall(8, big ? 17 : 20, big ? 6.6 : 3.6, big ? 6 : 3.4, ripe);
  } else if (kind === 'pearcactus') {
    const pads = big ? [[8, 19, 4, 4.6], [4, 12, 3.2, 4], [12, 11, 3.2, 4]] : [[8, 20, 3, 3.6]]; for (const [x, y, a, b] of pads) { ball(x, y, a, b, CACTUS); for (const [i, j] of [[-1, -2], [1, 0], [-1, 2]]) R(x + i, y + j, 1, 1, '#fff0c0'); }
    if (ripe) for (const [x, y] of [[3, 7], [6, 8], [11, 6], [14, 8], [12, 17]]) { ball(x, y, 1.6, 2, PEAR); R(x, y - 2, 1, 1, '#ffd34d'); }
  } else if (kind === 'redrose') {
    R(8, big ? 9 : 15, 1, big ? 15 : 9, GREEN[1]); foliage([[8, big ? 18 : 20, big ? 6 : 4, big ? 5 : 3]], DEEP, 23); if (ripe) { rose(8, 7, 4.2); rose(3, 13, 2.8); rose(13, 14, 2.8); } else if (big) for (const [x, y] of [[8, 9], [4, 14], [12, 15]]) { ball(x, y, 1.6, 2, RED); R(x - 1, y + 1, 3, 1, GREEN[3]); }
  } else if (kind === 'glowshroom') {
    if (!big) glowCap(8, 19, 3, 24); else { glowCap(3, 18, 2.6, 24); glowCap(13, 17, 2.8, 24); glowCap(8, 11, ripe ? 5.6 : 4.4, 24); if (ripe) for (const [x, y] of [[2, 10], [14, 8], [8, 3]]) R(x, y, 1, 1, LUMEN[2]); }
  } else if (kind === 'grape') {
    R(2, 6, 1, 18, BARK[2]); R(13, 6, 1, 18, BARK[2]); R(1, 7, 14, 1, BARK[3]); foliage([[8, big ? 10 : 16, big ? 7 : 4, 5]], GREEN, 13); if (ripe) for (const [x, y] of [[4, 13], [6, 13], [5, 15], [5, 17], [10, 14], [12, 14], [11, 16], [11, 18]]) ball(x, y, 1.4, 1.4, VINE);
  } else if (kind === 'sunflower') {
    R(7, big ? 9 : 14, 2, big ? 15 : 10, GREEN[2]); line(8, 19, 13, 16, GREEN[3], 2); line(8, 21, 3, 18, GREEN[3], 2); if (ripe) { bloom(8, 8, 7, SUN); ball(8, 8, 3, 3, ['#3f2414', '#6a3d1c', '#8f5a2c']); } else if (big) ball(8, 8, 3.4, 3.4, LIME);
  } else if (kind === 'beanstalk') {
    for (let i = 0; i < (big ? 22 : 11); i++) { R(7 + Math.sin(i / 2.4) * 3, 23 - i, 2, 1, BEAN[1]); R(7 - Math.sin(i / 2.4) * 3, 23 - i, 2, 1, BEAN[2]); if (i % 5 === 3) R(i % 2 ? 1 : 12, 22 - i, 3, 2, BEAN[2]); } if (ripe) for (const [x, y] of [[3, 7], [12, 11], [4, 17]]) { ball(x, y, 2.4, 2, ['#c08a1a', '#ffd23a', '#fff6b0']); R(x, y - 1, 1, 1, '#fff'); }
  } else if (kind === 'starflower') {
    R(8, big ? 9 : 15, 1, big ? 15 : 9, '#3d8f8a'); line(8, 19, 13, 17, '#5fc4b4', 2); line(8, 21, 3, 19, '#5fc4b4', 2); if (ripe) { bloom(8, 8, 7.4, ['#3a4ab0', '#7a8cf0', '#c8d4ff', '#ffffff'], 5); ball(8, 8, 2, 2, ['#e8a830', '#ffe07a', '#fff8d0']); } else if (big) ball(8, 8, 2.6, 3.4, ['#3a4ab0', '#7a8cf0', '#c8d4ff']);
  } else {
    foliage([[8, 21, big ? 7 : 5, big ? 4 : 3]], LIME, 6); if (ripe) { ball(8, 19, 6, 5, ORANGE); for (const x of [5, 8, 11]) line(x, 16, x, 22, ORANGE[1]); R(8, 12, 2, 3, GREEN[1]); }
  }
}, stage ? '#0d3326' : null));
const soil = wet => memo('soil' + wet, () => sprite(16, 16, () => {
  const p = wet ? ['#4a2a22', '#5f3829', '#724631'] : ['#7d4a28', '#9c6033', '#b87a42'];
  R(0, 0, 16, 16, p[1]); for (let y = 1; y < 16; y += 4) { R(0, y, 16, 1, p[2]); R(0, y + 2, 16, 1, p[0]); }
  for (let i = 0; i < 14; i++) R(hash(i, 1) * 16, hash(i, 2) * 16, 1, 1, p[i % 2 * 2]);
}));

// 農田外圍的泥土，比田地每邊多 6 像素
const plotBase = (w, h) => memo(`base${w}x${h}`, () => sprite(w * 16 + 16, h * 16 + 16, () => {
  const W = w * 16 + 16, H = h * 16 + 16;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - 1 - x, H - 1 - y) - noise(x / 4, y / 4, 33) * 5; if (e < 0) continue; const n = hash(x, y, 7); R(x, y, 1, 1, e < 1 ? '#b97a34' : n > .95 ? '#b97a34' : n < .03 ? '#fbe29a' : '#dfa84e'); }
}));

/* ---------- 建築 ---------- */
const TILE = ['#5f1a24', '#8c2a2a', '#b8402f', '#dc6a3e'], VIOLET = ['#2b1d4a', '#453070', '#624795', '#8a6cc0'], PLANK = ['#6b3a1e', '#a4622f', '#c98544', '#e8b065'];
function shingle(x, y, y0, pal) {
  const v = y - y0, row = Math.floor(v / 5), lx = (x + (row % 2) * 4) % 8, ly = v % 5;
  return pal[ly === 4 || lx === 0 ? 0 : ly === 0 ? 3 : hash(Math.floor((x + (row % 2) * 4) / 8), row, 9) > .6 ? 1 : 2];
}
function roof(x0, x1, y0, y1, inset, pal) {
  for (let y = y0; y <= y1; y++) {
    const k = inset * (1 - (y - y0) / (y1 - y0)), a = Math.round(x0 + k), b = Math.round(x1 - k);
    for (let x = a; x <= b; x++) R(x, y, 1, 1, x < a + 2 ? pal[3] : x > b - 2 ? pal[0] : shingle(x, y, y0, pal));
  }
  R(x0 + inset, y0, x1 - x0 - inset * 2, 2, pal[3]); R(x0, y1 - 1, x1 - x0 + 1, 2, pal[0]);
}
function planks(x, y, w, h, pal, upright) {
  R(x, y, w, h, pal[2]);
  const n = upright ? w : h;
  for (let i = 0; i < n; i += 5) if (upright) { R(x + i, y, 1, h, pal[0]); R(x + i + 1, y, 1, h, pal[3]); } else { R(x, y + i, w, 1, pal[3]); R(x, y + i + 4, w, 1, pal[0]); }
  for (let i = 0; i < w * h / 45; i++) { const a = x + Math.floor(hash(i, x, 3) * (w - 4)), b = y + Math.floor(hash(i, y, 4) * (h - 3)); R(a, b, upright ? 1 : 4, upright ? 3 : 1, pal[1]); }
}
function pane(x, y, w, h) { R(x - 2, y - 2, w + 4, h + 4, '#6b3a1e'); R(x - 1, y - 1, w + 2, h + 2, '#f3d391'); R(x, y, w, h, '#4a8fc4'); line(x + 1, y + h - 3, x + h - 3, y + 1, '#bdeaf5', 2); R(x + w / 2, y, 1, h, '#f3d391'); R(x, y + h / 2, w, 1, '#f3d391'); }
const barn = memo('barn', () => sprite(92, 94, () => {
  const wall = ['#5a1620', '#8c2430', '#b2353a', '#d3564c'], half = y => y < 22 ? 8 + (y - 4) * 1.35 : Math.min(42, 32 + (y - 22) * .45);
  for (let y = 4; y < 90; y++) {
    const w = Math.round(y < 46 ? half(y) : 38);
    for (let x = 46 - w; x <= 46 + w; x++) {
      const e = w - Math.abs(x - 46), band = y < 46 && (e < 7 || y < 11);
      R(x, y, 1, 1, band ? shingle(x, y, 4, VIOLET) : e < 9 && y < 46 ? '#f2e3c4' : wall[(x + 200) % 6 === 0 ? 0 : (x + 200) % 6 === 1 ? 3 : hash(x, y >> 2, 8) > .85 ? 1 : 2]);
    }
  }
  R(38, 22, 17, 17, '#f2e3c4'); R(40, 24, 13, 13, '#4b2620'); R(40, 32, 13, 5, '#dba63a'); R(42, 30, 9, 2, '#f3cf62');
  R(22, 52, 49, 38, '#f2e3c4');
  for (const x of [25, 48]) { R(x, 55, 20, 35, wall[1]); line(x, 55, x + 18, 88, '#f2e3c4', 2); line(x + 18, 55, x, 88, '#f2e3c4', 2); }
  R(8, 86, 76, 4, '#85808c'); for (let x = 8; x < 84; x += 7) R(x, 86, 1, 4, '#56525f'); R(24, 86, 45, 4, wall[0]);
}, INK));
const greenhouse = memo('greenhouse', () => sprite(76, 88, () => {
  const roofY = x => 28 - (36 - Math.abs(x - 38)) * .68;
  for (let x = 2; x < 75; x++) for (let y = Math.round(roofY(x)); y < 80; y++) R(x, y, 1, 1, (x + y) % 23 < 5 ? '#c9f1f2' : (x + y) % 23 < 7 ? '#a7e0e8' : y < 30 ? '#7cc4dc' : '#5caac8');
  for (let i = 0; i < 6; i++) foliage([[9 + i * 11.5, 66 - (i % 3) * 5, 6, 9]], i % 2 ? GREEN : LIME, i);
  for (const [x, y] of [[9, 60], [32, 58], [44, 66], [66, 54]]) ball(x, y, 2, 2, i2(x));
  const f = ['#8f5a34', '#e6b777', '#fff0c8'];
  for (let x = 2; x < 76; x += 12) { const t = roofY(x); R(x, t, 2, 80 - t, f[1]); R(x, t, 1, 80 - t, f[2]); }
  for (const y of [28, 46, 64]) { R(2, y, 73, 2, f[1]); R(2, y, 73, 1, f[2]); }
  for (let x = 1; x < 75; x++) { const y = roofY(x); R(x, y - 2, 1, 3, f[1]); R(x, y - 2, 1, 1, f[2]); }
  R(29, 50, 19, 32, f[0]); R(31, 52, 15, 30, '#8fd6e0'); R(38, 52, 1, 30, f[1]); line(32, 62, 37, 55, '#e6fbfb', 1); line(40, 66, 45, 59, '#e6fbfb', 1); R(36, 68, 1, 3, '#ffd75e');
  R(1, 78, 28, 7, '#8d8791'); R(48, 78, 27, 7, '#8d8791'); for (let x = 1; x < 74; x += 6) if (x < 28 || x > 47) { R(x, 78, 1, 7, '#5d5868'); R(x, 78, 5, 1, '#bdb7bf'); }
  R(49, 46, 26, 24, f[0]); R(51, 48, 22, 19, '#2f4a3a'); R(48, 66, 28, 4, f[1]); R(48, 66, 28, 1, f[2]); // 研究所的窗口
}, INK));
function i2(x) { return x % 2 ? RED : YELLOW; }
const silo = memo('silo', () => sprite(30, 84, () => {
  const p = ['#7b2430', '#a93c36', '#cb5b41', '#e98a59'];
  for (let y = 22; y < 80; y++) for (let x = 3; x < 27; x++) { const q = x < 7 ? 2 : x < 13 ? 3 : x < 21 ? 2 : 1, b = y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 3) % 6 === 0; R(x, y, 1, 1, p[b ? Math.max(0, q - 1) : q]); }
  ball(15, 21, 13, 15, ['#5d5868', '#8d8791', '#bdb7bf', '#eeeae6']); R(3, 22, 24, 3, '#5d5868'); R(14, 3, 3, 4, '#8d8791');
  for (const y of [40, 58, 76]) { R(3, y, 24, 2, '#5d5868'); R(6, y, 8, 1, '#bdb7bf'); }
}, INK));
const stall = memo('stall', () => sprite(76, 66, () => {
  for (const x of [5, 67]) { R(x, 14, 4, 46, PLANK[1]); R(x, 14, 1, 46, PLANK[3]); }
  planks(9, 20, 58, 20, ['#4a2a1c', '#5d3621', '#6f4329', '#7f5033']);
  planks(3, 42, 70, 20, PLANK); R(1, 38, 74, 5, PLANK[3]); R(1, 42, 74, 1, PLANK[0]);
  ['radish', 'tomato', 'carrot', 'orange', 'lettuce'].forEach((k, i) => { if (i === 2) return; R(5 + i * 13.5, 34, 13, 6, PLANK[1]); R(5 + i * 13.5, 34, 13, 1, PLANK[3]); g.drawImage(produce(k), Math.round(4 + i * 13.5), 22); });
  for (let i = 0; i < 8; i++) { const x = 2 + i * 9, a = i % 2 ? '#fff3d6' : '#d6483b', b = i % 2 ? '#dcc6a4' : '#9c2b32'; R(x, 4, 9, 16, a); R(x, 4, 9, 2, i % 2 ? '#fff' : '#f07a5c'); R(x + 1, 20, 7, 2, a); R(x, 16, 9, 1, b); R(x + 8, 4, 1, 16, b); }
}, INK));

const tent = memo('tent', () => sprite(52, 44, () => {
  for (let y = 4; y < 40; y++) { const w = (y - 2) * .62; for (let x = -w; x <= w; x++) { const s = Math.floor((x + 40) / 6) % 2; R(26 + x, y, 1, 1, x > w * .35 ? (s ? '#b98a4a' : '#c96a3a') : (s ? '#f0d49a' : '#ef9358')); } }
  for (let y = 16; y < 40; y++) { const w = (y - 14) * .32; R(24 - w, y, w * 2, 1, '#3b2a2a'); } R(23, 2, 2, 6, BARK[1]); line(4, 39, 1, 42, BARK[2], 2); line(47, 39, 50, 42, BARK[2], 2);
  R(34, 22, 6, 6, '#7a9cc8'); R(34, 22, 6, 1, '#e8dcc0'); R(16, 38, 14, 3, '#8fb0d8');
}, INK));
const fire = memo('fire', () => sprite(20, 24, () => { for (const x of [2, 6, 11, 15]) ball(x + 1, 20, 2, 2, ['#4f4b5e', '#77717f', '#a29ca3', '#cfcac8']); line(4, 18, 15, 14, BARK[1], 2); line(4, 14, 15, 18, BARK[2], 2); blob(10, 11, 4, 6, '#e8602c'); blob(10, 12, 3, 4, '#ffa83a'); blob(10, 14, 1.6, 2.4, '#fff0a0'); }, INK));
// 站在櫥窗裡的店員：只畫上半身
const bust = (kind, frame) => memo(`k${kind}${frame}`, () => { const cv = document.createElement('canvas'); cv.width = 22; cv.height = 19; cv.getContext('2d').drawImage(beast(kind, false, frame), 0, -1 - frame); return cv; });
/* ---------- 食物店、材料店、羊舍和城堡 ---------- */
const shopFront = (a, b, wall, goods) => sprite(80, 78, () => {
  planks(6, 20, 68, 54, wall); R(6, 70, 68, 5, '#77717f'); for (let x = 6; x < 74; x += 7) R(x, 70, 1, 5, '#4f4b5e');
  R(11, 34, 36, 20, '#4a2a1c'); R(9, 52, 40, 4, PLANK[3]); R(9, 55, 40, 1, PLANK[0]); goods();
  R(54, 38, 15, 33, '#5a2f1a'); R(56, 40, 11, 31, PLANK[2]); R(58, 43, 7, 9, '#ffe28a'); R(64, 57, 2, 2, '#ffd75e');
  for (let y = 4; y < 16; y++) R(4 + (15 - y) * .5, y, 72 - (15 - y), 1, y % 4 === 0 ? tone(a[1], .7) : a[1]);
  for (let i = 0; i < 8; i++) { const x = 4 + i * 9, q = i % 2 ? b : a; R(x, 16, 9, 12, q[0]); R(x, 16, 9, 2, tone(q[0], 1.15)); R(x + 1, 28, 7, 3, q[0]); R(x, 25, 9, 1, q[1]); R(x + 8, 16, 1, 12, q[1]); }
}, INK);
const foodShop = shopFront(['#ef8a3a', '#b35a22'], ['#fff3d6', '#dcc6a4'], ['#8a5a35', '#c79a62', '#e2bd84', '#f7dcaa'], () => { for (const [x, y] of [[15, 48], [15, 43]]) ball(x, y, 3.4, 2.8, ['#8f5524', '#c07f38', '#e0a855', '#f8d58c']); R(41, 41, 5, 10, '#fdfbf4'); R(41, 44, 5, 3, '#7ab6e2'); });
const matShop = shopFront(['#4f8fc0', '#2c5c8c'], ['#e8eef2', '#a9bccb'], ['#4a3a34', '#74605a', '#94807a', '#b8a49a'], () => { for (const y of [40, 44, 48]) { R(13, y, 6, 3, BARK[2]); blob(13, y + 1, 1.6, 1.6, '#e8b065'); } ball(43, 49, 3.4, 3, ['#4f4b5e', '#77717f', '#a29ca3', '#cfcac8']); R(41, 37, 5, 7, '#8fd6ea'); R(41, 37, 5, 1, '#fff'); });
const fishShop = shopFront(['#2f9aa8', '#1c6474'], ['#fdf6e6', '#c4d4d4'], ['#5a7484', '#8cacb8', '#bcd6da', '#eaf6f4'], () => { R(12, 46, 34, 7, '#e4f6fb'); for (const [x, y, c] of [[13, 44, '#5f8dbd'], [21, 45, '#f28d86'], [38, 44, '#d8382f']]) { ball(x + 3, y + 3, 4, 2.4, [tone(c, .7), c, '#e8f4f8']); R(x + 7, y + 1, 2, 4, c); } });
const shedOf = (wall, tiles, hen) => sprite(66, 60, () => {
  planks(7, 24, 52, 32, wall, true); roof(1, 65, 4, 28, 10, tiles); R(22, 34, 22, 22, '#3b2a2a'); R(20, 32, 26, 3, PLANK[3]); R(20, 32, 3, 24, PLANK[2]); R(43, 32, 3, 24, PLANK[1]);
  for (let i = 0; i < 18; i++) R(24 + hash(i, 1, 5) * 16, 50 + hash(i, 2, 5) * 5, 4, 1, YELLOW[i % 2 * 3]);
  if (hen) { R(28, 10, 11, 11, '#f2e3c4'); ball(33, 16, 4, 3, WHITE); R(36, 12, 3, 3, WHITE[2]); R(37, 10, 2, 2, RED[2]); R(39, 13, 2, 1, YELLOW[1]); for (const x of [29, 34]) ball(x, 49, 2, 2.4, WHITE); }
}, INK);
const shed = shedOf(['#5d6b3a', '#7f9450', '#a3b86a', '#c9d98e'], TILE), coop = shedOf(['#8a5a35', '#c9a060', '#e8cf90', '#fff0c0'], ['#23456b', '#33689a', '#4a90c4', '#7dc0e8'], true);
const castle = memo('castle', () => sprite(208, 230, () => { // 象牙白的石牆、藍灰色的尖塔，左右對稱；門在正中間
  const W = ['#8d8794', '#b9b1b6', '#dfd8d2', '#f8f3ea'], B = ['#28305a', '#3d4f8c', '#5a73b4', '#93abdc'], G = ['#a86a1c', '#e9b83a', '#ffe48a'], M = 104;
  const wall = (x, y, w, h, round) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, row = Math.floor(j / 7), seam = j % 7 === 6 || (i + (row % 2) * 7) % 14 === 13; let k = round ? (u < .14 ? 2.6 : u < .42 ? 3.2 : u < .66 ? 2.4 : u < .84 ? 1.6 : 1) : u > .93 ? 1.6 : 2.6; if (seam && hash(i >> 2, row, x) > .45) k -= .8; R(x + i, y + j, 1, 1, W[Math.max(0, Math.min(3, Math.round(k)))]); } };
  const band = (x, y, w) => { R(x - 1, y, w + 2, 1, '#ffffff'); R(x - 1, y + 1, w + 2, 2, W[2]); R(x - 1, y + 3, w + 2, 1, W[0]); };
  const ledge = (x, y, w) => { band(x - 1, y, w + 2); for (let i = 1; i < w; i += 4) R(x + i, y + 4, 2, 2, W[1]); }; // 屋簷下的小托座
  const rail = (x, y, w) => { R(x, y - 6, w, 2, '#ffffff'); R(x, y - 4, w, 1, W[1]); for (let i = 1; i < w - 1; i += 4) { R(x + i, y - 3, 2, 3, W[3]); R(x + i + 1, y - 3, 1, 3, W[1]); } band(x, y, w); }; // 欄杆
  const finial = (cx, y) => { R(cx, y - 7, 1, 7, G[1]); blob(cx, y - 2, 1.6, 1.6, G[1]); R(cx - 1, y - 3, 1, 1, G[2]); };
  const spire = (cx, y, r, h, flag) => { for (let j = 0; j < h; j++) { const w = r * (j / h) ** 1.22 + .4; for (let i = Math.ceil(-w); i <= w; i++) { const u = i / w; R(cx + i, y + j, 1, 1, B[Math.max(0, (u < -.45 ? 3 : u < .15 ? 2 : u < .65 ? 1 : 0) - ((j + (i & 1)) % 5 === 4 && u > -.7 ? 1 : 0))]); } } R(cx - r - 1, y + h, r * 2 + 3, 1, G[1]); R(cx - r, y + h + 1, r * 2 + 1, 1, B[0]); finial(cx, y); if (flag) for (let i = 0; i < 9; i++) R(cx + 1 + i, y - 7 + Math.floor(i / 4), 1, 4 - Math.floor(i / 3), i % 5 ? '#c23a52' : '#e8667a'); };
  const win = (cx, y, w, h) => { const r = w / 2; for (let j = -2; j < h + 1; j++) { const k = j < r ? Math.sqrt(Math.max(0, 1 - ((r - j) / (r + 2)) ** 2)) * (r + 1.5) : r + 1.5; R(cx - k, y + j, k * 2, 1, W[3]); } for (let j = 0; j < h; j++) { const k = j < r ? Math.sqrt(1 - ((r - j) / r) ** 2 * .96) * r : r; R(cx - k, y + j, k * 2, 1, j < h * .4 ? '#3c5a92' : j < h * .7 ? '#5f86bc' : '#ffdf9a'); } R(cx - .5, y, 1, h, W[3]); if (h > 12) R(cx - r, y + h * .5, w, 1, W[3]); R(cx - r - 2, y + h, w + 4, 2, '#ffffff'); R(cx - r - 2, y + h + 2, w + 4, 1, W[0]); };
  const pair = f => { f(-1); f(1); }, at = (s, x, w) => s < 0 ? M - x - w : M + x; // 左右各畫一個，x 是離中線多遠
  // 後面的主樓和中央高塔
  wall(M - 13, 54, 26, 60, true); ledge(M - 13, 54, 26); spire(M, 10, 17, 43, true); win(M, 66, 7, 15); band(M - 13, 88, 26);
  pair(s => { const x = at(s, 30, 16); wall(x, 84, 16, 60, true); ledge(x, 84, 16); spire(x + 8, 48, 12, 35); win(x + 8, 96, 5, 12); });
  wall(M - 34, 108, 68, 40); for (let j = 0; j < 19; j++) { const w = 27 + j * .5; for (let i = -w; i <= w; i++) R(M + i, 90 + j, 1, 1, B[Math.max(0, (i < -w * .5 ? 3 : i < w * .3 ? 2 : 1) - ((j + (i >> 2) % 2) % 5 === 4 ? 1 : 0))]); } R(M - 27, 89, 54, 2, G[1]); band(M - 36, 108, 72);
  pair(s => { const x = M + s * 21; R(x - 5, 95, 10, 13, W[3]); for (let j = 0; j < 7; j++) R(x - j, 89 + j, j * 2 + 1, 1, B[j % 3 ? 2 : 3]); win(x, 98, 4, 8); win(x, 118, 6, 13); });
  // 前面的長廊
  wall(24, 150, 160, 74); rail(24, 146, 160); band(24, 218, 160); band(24, 184, 160);
  pair(s => { for (const d of [34, 52]) { win(M + s * d, 157, 8, 20); win(M + s * d, 192, 8, 19); } });
  // 兩邊的圓塔
  pair(s => { const x = at(s, 70, 28); wall(x, 116, 28, 108, true); ledge(x, 116, 28); spire(x + 14, 68, 19, 47, true); band(x, 146, 28); band(x, 184, 28); band(x, 218, 28); win(x + 14, 125, 6, 14); win(x + 14, 156, 7, 18); win(x + 14, 193, 7, 17); });
  // 正中間的門樓：尖頂、玫瑰窗和新月
  wall(M - 23, 136, 46, 88); for (let j = 0; j < 26; j++) { const w = j * 1.02 + 1; R(M - w, 112 + j, w * 2, 1, W[j % 7 === 6 ? 1 : 3]); R(M - w - 2, 112 + j, 3, 1, B[2]); R(M + w, 112 + j, 3, 1, B[1]); } finial(M, 112); band(M - 25, 138, 50);
  blob(M - .5, 131, 6.5, 6.5, G[1]); blob(M - .5, 131, 5.4, 5.4, '#2f4684'); blob(M - .5, 131, 3.4, 3.4, G[2]); blob(M + 1, 130, 2.8, 2.8, '#2f4684');
  pair(s => { const x = at(s, 17, 5); R(x, 142, 5, 76, W[3]); R(x + 4, 142, 1, 76, W[1]); R(x - 1, 142, 7, 2, '#ffffff'); }); win(M, 146, 9, 21); pair(s => win(M + s * 11, 150, 4, 15)); rail(M - 17, 178, 34);
  // 大門和台階
  blob(M - .5, 199, 14, 14, W[0]); R(M - 14, 199, 28, 25, W[0]); blob(M - .5, 199, 13, 13, '#ffffff'); R(M - 13, 199, 26, 25, '#ffffff'); blob(M - .5, 200, 10.6, 10.6, INK); R(M - 11, 200, 22, 24, INK); blob(M - .5, 201, 9.6, 9.6, '#5a3324'); R(M - 10, 201, 20, 23, '#5a3324'); for (const x of [M - 8, M - 4, M + 3, M + 7]) R(x, 195, 1, 28, '#7d4a30'); R(M - .5, 191, 1, 33, INK); for (const y of [205, 216]) R(M - 10, y, 20, 1, G[1]); R(M - 3, 210, 2, 3, G[2]); R(M + 1, 210, 2, 3, G[2]); R(M - 2, 185, 4, 3, G[1]);
  // 深藍色的長旗，上面是金色的新月
  pair(s => { const x = M + s * 43 - 4; R(x - 1, 155, 10, 1, G[1]); R(x, 156, 8, 42, '#2c3f7c'); R(x, 156, 1, 42, '#4a63ac'); R(x + 7, 156, 1, 42, G[1]); for (let i = 0; i < 4; i++) R(x + i, 198 + i, 8 - i * 2, 1, '#2c3f7c'); blob(x + 3.5, 168, 2.8, 2.8, G[2]); blob(x + 4.8, 167.2, 2.3, 2.3, '#2c3f7c'); });
  // 牆角爬著玫瑰
  pair(s => { for (let i = 0; i < 70; i++) { const a = hash(i, 1, 77), b = hash(i, 2, 77) ** 1.8, x = M + s * (62 + a * 13 - b * 5), y = 222 - b * 44; blob(x, y, 1.8, 1.5, GREEN[1 + i % 3]); if (i % 5 === 0) { R(x, y - 1, 2, 2, i % 2 ? '#f07a98' : '#ffd6de'); } } });
  R(1, 222, 206, 6, W[1]); R(1, 222, 206, 1, '#ffffff'); R(1, 226, 206, 2, W[0]); R(M - 18, 222, 36, 2, '#ffffff'); R(M - 20, 224, 40, 2, W[3]); R(M - 22, 226, 44, 2, W[2]);
}, INK));

/* ---------- 小物 ---------- */
const props = {
  lamp: sprite(12, 34, () => { R(5, 12, 2, 20, '#4b4556'); R(3, 30, 6, 3, '#4b4556'); R(3, 4, 6, 8, '#ffe28a'); R(4, 5, 2, 5, '#fffbd6'); R(2, 3, 8, 2, '#6d6479'); R(4, 1, 4, 2, '#4b4556'); }, INK),
  scarecrow: sprite(22, 34, () => { R(10, 16, 2, 16, BARK[1]); R(2, 14, 18, 3, BARK[2]); R(6, 13, 10, 10, '#c2483f'); for (let i = 6; i < 16; i += 3) R(i, 13, 1, 10, '#7f2a34'); R(1, 14, 3, 3, YELLOW[2]); R(18, 14, 3, 3, YELLOW[2]); ball(11, 9, 4, 4, ['#b98b52', '#e0b878', '#f3d79c']); R(9, 9, 1, 1, INK); R(13, 9, 1, 1, INK); R(3, 5, 16, 2, YELLOW[1]); R(7, 1, 8, 4, YELLOW[2]); R(7, 4, 8, 1, '#a4532f'); }, INK),
  barrel: sprite(16, 20, () => { planks(2, 3, 12, 15, PLANK, true); R(1, 6, 14, 2, '#6d6479'); R(1, 13, 14, 2, '#6d6479'); blob(8, 3, 5.5, 2, PLANK[0]); }, INK),
  hay: sprite(20, 16, () => { R(2, 3, 16, 11, YELLOW[1]); for (let i = 0; i < 26; i++) R(2 + hash(i, 1, 5) * 14, 3 + hash(i, 2, 5) * 10, 3, 1, YELLOW[i % 2 * 3]); R(6, 3, 1, 11, '#a4532f'); R(13, 3, 1, 11, '#a4532f'); }, INK),
  rock: sprite(18, 14, () => { ball(9, 8, 7, 5, ['#4f4b5e', '#77717f', '#a29ca3', '#cfcac8']); }, INK),
  ore: sprite(20, 16, () => { ball(10, 9, 8, 6, ['#3d3a4e', '#5e5a6c', '#85808e', '#b3aeb6']); for (const [x, y] of [[5, 7], [10, 5], [8, 11], [14, 9]]) { R(x, y, 3, 2, '#e9a24a'); R(x, y, 1, 1, '#fff2c0'); R(x + 2, y + 1, 1, 1, '#a8602a'); } }, INK),
  sandpile: sprite(20, 13, () => { for (let y = 2; y < 11; y++) { const w = (y - 1) * .95; R(10 - w, y, w * 2, 1, y < 5 ? '#fff0bd' : '#f0cf86'); R(10 + w * .3, y, w * .7, 1, '#d6aa5e'); } R(7, 7, 1, 1, '#b98b4a'); R(11, 5, 1, 1, '#b98b4a'); }, '#a8783a'),
  stump: sprite(18, 16, () => { R(3, 6, 12, 8, BARK[1]); R(3, 6, 3, 8, BARK[2]); R(2, 12, 14, 2, BARK[0]); blob(8.5, 5, 6, 3, '#e8b065'); blob(8.5, 5, 3.4, 1.6, '#b9783c'); }, INK),
  log: sprite(28, 16, () => { R(4, 5, 20, 8, BARK[1]); R(4, 5, 20, 2, BARK[3]); R(4, 11, 20, 2, BARK[0]); for (let i = 7; i < 22; i += 5) R(i, 8, 3, 1, BARK[0]); blob(4, 9, 2.4, 4, '#e8b065'); blob(4, 9, 1, 2, '#b9783c'); R(12, 3, 7, 2, GREEN[3]); }, INK),
  shell: sprite(12, 11, () => { ball(5.5, 5, 4, 3.6, ['#c77a88', '#efa9ab', '#ffd9cd', '#fff4e6']); for (const x of [3, 5, 8]) line(x, 2, 5.5, 8, '#c77a88'); R(4, 8, 4, 1, '#c77a88'); }, '#7a4048'),
  bench: sprite(34, 24, () => { R(2, 3, 30, 3, PLANK[3]); R(2, 5, 30, 1, PLANK[1]); R(2, 8, 30, 3, PLANK[2]); R(2, 10, 30, 1, PLANK[0]); R(1, 13, 32, 4, PLANK[2]); R(1, 13, 32, 1, PLANK[3]); R(1, 16, 32, 1, PLANK[0]); for (const x of [3, 28]) { R(x, 2, 3, 21, '#4b4556'); R(x, 2, 1, 21, '#77717f'); } }, INK),
  starfish: sprite(14, 14, () => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; line(6, 6, 6 + Math.cos(a) * 4.6, 6 + Math.sin(a) * 4.6, '#ee6f45', 2); } R(6, 5, 2, 2, '#ffb27a'); R(6, 2, 1, 1, '#ffb27a'); }, '#8a2f22'),
  driftwood: sprite(24, 12, () => { line(2, 7, 20, 6, '#b59a80', 3); line(2, 7, 20, 6, '#dcc8ae', 1); line(13, 6, 18, 2, '#b59a80', 2); }, '#6b5444'),
  bush: sprite(28, 22, () => foliage([[9, 13, 8, 7], [19, 13, 8, 7], [14, 9, 9, 8]], GREEN, 77), '#0a2f2a'),
  fenceH: sprite(16, 20, () => { R(0, 6, 16, 3, PLANK[2]); R(0, 8, 16, 1, PLANK[0]); R(0, 12, 16, 3, PLANK[2]); R(0, 14, 16, 1, PLANK[0]); R(5, 2, 5, 17, PLANK[1]); R(5, 2, 2, 17, PLANK[3]); R(5, 2, 5, 1, '#f7d08a'); R(9, 3, 1, 16, PLANK[0]); }),
  fenceV: sprite(16, 20, () => { R(6, 0, 3, 20, PLANK[2]); R(8, 0, 1, 20, PLANK[0]); R(5, 2, 5, 17, PLANK[1]); R(5, 2, 2, 17, PLANK[3]); R(5, 2, 5, 1, '#f7d08a'); R(9, 3, 1, 16, PLANK[0]); }),
  sign: sprite(24, 24, () => { R(11, 12, 3, 11, BARK[1]); planks(2, 3, 20, 10, PLANK); }, INK),
  bubble: sprite(24, 26, () => { R(3, 1, 18, 20, '#fffbea'); R(1, 3, 22, 16, '#fffbea'); R(10, 21, 4, 2, '#fffbea'); R(11, 23, 2, 1, '#fffbea'); }, '#7a4a2b'),
  bang: sprite(16, 16, () => { R(7, 2, 3, 7, '#e8742c'); R(7, 2, 1, 7, '#ffb04f'); R(7, 11, 3, 3, '#e8742c'); }, '#7a2f14'),
  look: sprite(16, 16, () => { line(10, 10, 13, 13, '#b5652c', 3); blob(6, 6, 5, 5, '#5a7fa8'); blob(6, 6, 3, 3, '#bfe6f7'); R(4, 4, 2, 2, '#ffffff'); }, '#2c3a56'), // 放大鏡
  coin: sprite(16, 16, () => { blob(7, 7, 5, 5, '#e09a1c'); blob(7, 7, 4, 4, '#ffcf3a'); R(6, 4, 2, 6, '#b8741a'); }, '#7a4a12'),
  heart: sprite(12, 11, () => { blob(3.5, 4, 2, 2, '#f0476a'); blob(8, 4, 2, 2, '#f0476a'); for (let i = 0; i < 5; i++) R(2 + i, 5 + i, 9 - i * 2, 1, '#f0476a'); R(3, 3, 1, 1, '#ffc0cf'); }, '#6e1836'),
};
[['flowerP', '#ff86ab'], ['flowerY', '#ffe04f'], ['flowerW', '#ffffff'], ['flowerB', '#7fa8ff']].forEach(([k, col]) => {
  props[k] = sprite(14, 14, () => { for (const [x, y] of [[3, 6], [10, 5], [6, 10]]) { R(x, y, 1, 4, GREEN[1]); R(x - 1, y + 2, 1, 1, GREEN[3]); R(x - 1, y - 2, 3, 3, tone(col, .78)); R(x - 1, y - 2, 2, 2, col); R(x, y - 1, 1, 1, '#c4641f'); } });
});

/* ---------- 人物與動物 ---------- */
const SHIRTS = ['#d94f43', '#3c7fc4', '#eaa62c', '#4f9a45', '#8b58b4', '#e2779f', '#2e8f8a', '#f2efe6', '#3b3b4a', '#b5d04a', '#9a5a34', '#7fc4e8'];
const HAIRS = ['#3a2630', '#7d4526', '#d59a3a', '#b7b3bd', '#b04427', '#f0d878', '#5a7fc4', '#d772a0', '#4f9a6a', '#8a5fc0', '#f4f0ea', '#e87a34'];
const SKINS = ['#ffd9b3', '#eeb488', '#c4834f', '#87532f', '#f8e4d0', '#5f3822'];
const PANTS = ['#3d5a9b', '#5a4034', '#3a3a48', '#4f7a4a', '#a84a5a', '#c9b98a', '#8b58b4', '#e9e4da'];
// 造型的選項：colors 是顏色，names 是樣式。新選項請加在最後面，舊存檔才不會變
const LOOK = {
  skin: { title: L('膚色'), colors: SKINS }, cut: { title: L('髮型'), names: [L('短髮'), L('長髮'), L('馬尾'), L('雙馬尾'), L('丸子頭'), L('捲髮'), L('刺刺頭'), L('平頭')] }, hair: { title: L('髮色'), colors: HAIRS },
  outfit: { title: L('衣服樣式'), names: [L('吊帶褲'), L('T 恤'), L('條紋衫'), L('洋裝'), L('圍巾'), L('背心')] }, shirt: { title: L('衣服顏色'), colors: SHIRTS }, pants: { title: L('褲子顏色'), colors: PANTS },
  hat: { title: L('帽子和頭飾'), names: [L('不戴'), L('草帽'), L('棒球帽'), L('毛帽'), L('貓耳朵'), L('兔耳朵'), L('花圈'), L('皇冠')] }, face: { title: L('臉上'), names: [L('沒有'), L('眼鏡'), L('墨鏡'), L('鬍子'), L('雀斑')] },
};
const lookKey = look => Object.keys(LOOK).map(k => look[k] || 0).join('-');
const TOP = 4; // 頭上多留 4 格像素給帽子
const person = (look, dir, frame) => memo(`me${lookKey(look)}${dir}${frame}`, () => {
  if (dir === 'left') return flip(person(look, 'right', frame));
  return sprite(18, 28 + TOP, () => {
    g.save(); g.translate(0, TOP);
    const { cut = 0, outfit = 0, hat = 0, face = 0 } = look, right = dir === 'right', down = dir === 'down', dress = outfit === 3;
    const h = HAIRS[look.hair || 0], s = SKINS[look.skin || 0], t = SHIRTS[look.shirt || 0], hd = tone(h, .7), hl = tone(h, 1.35), sd = tone(s, .82), td = tone(t, .72), tl = tone(t, 1.2), jean = PANTS[look.pants || 0], leg = dress ? s : jean;
    const a = frame === 1 ? 2 : 0, b = frame === 3 ? 2 : 0, o = frame % 2; // o 是走路時的上下起伏
    if (right) { R(6 - a / 2, 20, 3, 5 - a / 2, leg); R(9 + b / 2, 20, 3, 5 - b / 2, tone(leg, .8)); R(6 - a / 2, 24 - a / 2, 4, 2, '#5a3322'); R(9 + b / 2, 24 - b / 2, 4, 2, '#5a3322'); }
    else { R(5, 20, 3, 5 - a, leg); R(10, 20, 3, 5 - b, leg); R(5, 24 - a, 3, 2, '#5a3322'); R(10, 24 - b, 3, 2, '#5a3322'); }
    R(5, 13 + o, 8, 7, t); R(5, 13 + o, 2, 6, tl); R(5, 19 + o, 8, 1, td);
    if (outfit === 2) for (const y of [14, 16, 18]) R(5, y + o, 8, 1, look.shirt === 7 ? '#3c7fc4' : '#f7f2e6');
    if (outfit === 5 && dir !== 'up') { if (right) R(11, 13 + o, 2, 7, '#f7f2e6'); else { R(7, 13 + o, 4, 7, '#f7f2e6'); R(8, 15 + o, 1, 1, td); R(8, 17 + o, 1, 1, td); } }
    if (dress) { R(4, 18 + o, 10, 3, t); R(3, 21 + o, 12, 1, td); R(5, 17 + o, 8, 1, '#f7f2e6'); }
    const bare = outfit === 1 ? s : td; // T 恤是短袖
    if (right) { const x = 7 + (a - b) / 2; R(x, 14 + o, 3, 4, td); if (outfit === 1) R(x, 16 + o, 3, 2, s); R(x, 18 + o, 3, 1, s); }
    else {
      R(3, 13 + o, 2, 5, td); R(13, 13 + o, 2, 5, td); R(3, 16 + o, 2, 2, bare); R(13, 16 + o, 2, 2, bare); R(3, 18 + o - a / 2, 2, 1, s); R(13, 18 + o - b / 2, 2, 1, s);
      if (down && !outfit) { R(6, 16 + o, 6, 4, jean); R(6, 13 + o, 1, 3, jean); R(11, 13 + o, 1, 3, jean); }
    }
    // 頭髮
    if (cut === 7) { R(4, 3 + o, 10, 9, s); R(4, 2 + o, 10, dir === 'up' ? 8 : 5, h); R(3, 4 + o, 12, 3, h); R(6, 2 + o, 5, 1, hl); }
    else {
      if (cut === 3 && !right) for (const x of [0, 15]) { R(x, 7 + o, 3, 8, h); R(x, 14 + o, 3, 1, hd); R(x ? 14 : 2, 6 + o, 2, 2, '#e2433b'); }
      if (cut === 2 && right) { R(1, 6 + o, 3, 8, h); R(1, 13 + o, 2, 2, hd); R(2, 5 + o, 2, 2, '#e2433b'); }
      if (cut === 5) for (const [x, y] of [[2, 3], [14, 3], [1, 6], [15, 6], [2, 9], [14, 9], [4, 1], [8, 0], [12, 1]]) R(x, y + o, 2, 3, h);
      if (cut === 6) for (const [x, y] of [[3, 0], [6, -2], [9, -1], [12, 0]]) { R(x, y + o, 2, 4, h); R(x, y + o, 1, 2, hl); }
      if (cut === 4) { R(6, -2 + o, 6, 4, h); R(7, -2 + o, 3, 1, hl); R(6, 1 + o, 6, 1, hd); }
      R(4, 2 + o, 10, 11, h); R(3, 4 + o, 12, 7, h); R(4, 11 + o, 10, 1, hd); R(6, 2 + o, 5, 1, hl); R(4, 4 + o, 3, 1, hl);
    }
    if (down) { R(5, 6 + o, 8, 6, s); R(5, 6 + o, 8, 1, sd); R(6, 12 + o, 6, 1, sd); R(8, 5 + o, 2, 2, cut === 7 ? s : h); R(6, 8 + o, 1, 2, INK); R(11, 8 + o, 1, 2, INK); R(5, 10 + o, 1, 1, '#ee8d7a'); R(12, 10 + o, 1, 1, '#ee8d7a'); }
    if (right) { R(8, 6 + o, 6, 6, s); R(8, 6 + o, 6, 1, sd); R(12, 8 + o, 1, 2, INK); R(11, 10 + o, 1, 1, '#ee8d7a'); R(7, 8 + o, 2, 2, sd); }
    if (cut === 1) { if (down) for (const x of [3, 13]) { R(x, 9 + o, 2, 8, h); R(x, 17 + o, 2, 1, hd); } else { R(3, 10 + o, right ? 5 : 12, 8, h); R(3, 17 + o, right ? 5 : 12, 1, hd); } }
    if (cut === 2 && dir === 'up') { R(7, 6 + o, 4, 2, '#e2433b'); R(7, 8 + o, 4, 9, hd); } if (cut === 2 && down) { R(14, 5 + o, 3, 6, h); R(14, 5 + o, 1, 2, '#e2433b'); }
    if (cut === 3 && right) { R(4, 8 + o, 3, 8, h); R(4, 8 + o, 3, 1, '#e2433b'); R(4, 15 + o, 3, 1, hd); }
    if (outfit === 4) { R(4, 12 + o, 10, 2, '#e2433b'); for (const x of [5, 8, 11]) R(x, 12 + o, 1, 2, '#f7f2e6'); if (dir === 'up') R(6, 14 + o, 2, 4, '#b82f30'); else R(10, 14 + o, 2, 4, '#b82f30'); }
    // 臉上
    if (face === 1) { const f = '#6a3a24'; if (down) { for (const x of [5, 10]) { R(x, 7 + o, 3, 1, f); R(x, 10 + o, 3, 1, f); R(x, 8 + o, 1, 2, f); R(x + 2, 8 + o, 1, 2, f); R(x + 1, 8 + o, 1, 2, INK); } R(8, 8 + o, 2, 1, f); } if (right) { R(11, 7 + o, 3, 1, f); R(11, 10 + o, 3, 1, f); R(11, 8 + o, 1, 2, f); R(8, 8 + o, 3, 1, f); } }
    if (face === 2) { if (down) { R(5, 8 + o, 3, 2, '#23232f'); R(10, 8 + o, 3, 2, '#23232f'); R(8, 8 + o, 2, 1, '#23232f'); R(5, 8 + o, 1, 1, '#7a86a8'); R(10, 8 + o, 1, 1, '#7a86a8'); } if (right) { R(10, 8 + o, 4, 2, '#23232f'); R(8, 8 + o, 2, 1, '#23232f'); } }
    if (face === 3) { if (down) { R(5, 10 + o, 8, 1, hd); R(6, 11 + o, 6, 3, hd); R(8, 11 + o, 2, 1, '#c4574a'); } if (right) { R(10, 10 + o, 4, 3, hd); R(13, 11 + o, 1, 1, '#c4574a'); } }
    if (face === 4) { const f = tone(s, .68); if (down) for (const [x, y] of [[6, 10], [5, 11], [7, 11], [11, 10], [10, 11], [12, 11]]) R(x, y + o, 1, 1, f); if (right) for (const [x, y] of [[10, 10], [12, 10], [11, 11]]) R(x, y + o, 1, 1, f); }
    // 頭上
    if (hat === 1) { R(1, 4 + o, 16, 2, '#dcb050'); R(1, 4 + o, 16, 1, '#f0cf74'); R(4, 0 + o, 10, 4, '#f5da8c'); R(4, 3 + o, 10, 1, '#d94f43'); }
    if (hat === 2) { R(4, 1 + o, 10, 4, t); R(5, 0 + o, 8, 1, tl); R(8, 0 + o, 2, 1, td); if (down) R(4, 5 + o, 10, 1, td); if (right) R(12, 4 + o, 5, 2, td); }
    if (hat === 3) { R(4, 0 + o, 10, 4, '#3c7fc4'); R(4, 1 + o, 10, 1, '#f7f2e6'); R(3, 4 + o, 12, 2, '#f7f2e6'); R(7, -2 + o, 4, 2, '#f7f2e6'); }
    if (hat === 4) for (const x of right ? [4, 9] : [3, 11]) { R(x, 0 + o, 4, 3, h); R(x + 1, -1 + o, 2, 1, h); R(x + 1, 1 + o, 2, 2, '#f0a8b8'); }
    if (hat === 5) for (const x of right ? [5, 9] : [4, 11]) { R(x, -3 + o, 3, 6, '#faf4f4'); R(x + 1, -2 + o, 1, 4, '#f0a8b8'); }
    if (hat === 6) { R(3, 3 + o, 12, 2, '#4f9a45'); [['#f2a0b8', 3], ['#ffe03a', 6], ['#ffffff', 9], ['#e2779f', 12]].forEach(([col, x]) => R(x, 2 + o, 2, 2, col)); }
    if (hat === 7) { R(4, 1 + o, 10, 3, '#f2c23a'); for (const x of [4, 8, 12]) R(x, -1 + o, 2, 2, '#f2c23a'); R(4, 1 + o, 10, 1, '#ffe88a'); R(8, 2 + o, 2, 1, '#d9363a'); }
    g.restore();
  }, INK);
});
const sitting = look => memo(`sit${lookKey(look)}`, () => sprite(18, 26 + TOP, () => { g.save(); g.translate(0, TOP); const lap = look.outfit === 3 ? SHIRTS[look.shirt || 0] : PANTS[look.pants || 0], leg = tone(look.outfit === 3 ? SKINS[look.skin || 0] : lap, .77); g.drawImage(person(look, 'down', 0), 0, 0, 18, 20 + TOP, 0, -TOP, 18, 20 + TOP); R(4, 19, 10, 3, lap); R(4, 22, 3, 2, leg); R(11, 22, 3, 2, leg); R(4, 23, 4, 2, '#5a3322'); R(10, 23, 4, 2, '#5a3322'); g.restore(); }, INK));
const FURRY = {
  turtle: [['#4a6a3a', '#6f9450', '#9cbf72', '#cfe6a4'], '#c9b48a', '#eef2c8'],
  rabbit: [['#b9a9b4', '#ddd0d6', '#f7f0f0', '#ffffff'], '#e2779f', '#ffffff'], cat: [['#a8541c', '#d97a28', '#f5a044', '#ffc878'], '#3c7fc4', '#fff0d8'],
  bear: [['#4a2a1c', '#6d4228', '#8d5a38', '#b27b4c'], '#eaa62c', '#e0b888'], frog: [['#2c6e45', '#46984a', '#6fc058', '#a8e07c'], '#8b58b4', '#d4f0a8'], fox: [['#7d2f1a', '#b84a22', '#e06a2c', '#ff9a50'], '#4f9a45', '#fff4e4'],
  squirrel: [['#5a2c1a', '#8a4a26', '#b56a35', '#e09a5a'], '#5fa04a', '#ffe8c4'], panda: [['#a9a4b0', '#dcd8da', '#faf8f2', '#ffffff'], '#ef8a3a', '#ffffff'], raccoon: [['#4a4752', '#6f6c7a', '#9a97a4', '#c8c5ce'], '#4f8fc0', '#eeeae6'],
  mole: [['#3a3240', '#574b5c', '#776a7c', '#9a8c9c'], '#4f9a45', '#e8cdb8'], dog: [['#8a5a24', '#bd8436', '#e2ab55', '#ffd48a'], '#a8323a', '#fff4e0'], otter: [['#4a3020', '#6d4a30', '#946844', '#bd9166'], '#2f7f8a', '#f0dcc0'], walrus: [['#5a3a34', '#85584a', '#ae7c68', '#d0a48c'], '#28406c', '#f0d8c4'], penguin: [['#1c2438', '#323e5a', '#4c5c80', '#7c8cac'], '#e0607c', '#ffffff'], seal: [['#6a7488', '#949eb0', '#bcc6d2', '#e8eef2'], '#2f9aa8', '#ffffff'],
  tiger: [['#a85a14', '#d97f1c', '#f7a634', '#ffd070'], '#3a68c8', '#fff4e0'],
  seal: [['#4c5a78', '#7486a4', '#a2b2c8', '#d6e0ea'], '#2f7fb8', '#f4f8fa'],
  polar: [['#a8a294', '#d8d2c2', '#f6f2e6', '#ffffff'], '#eef4f8', '#fffaf0'],
};
const beast = (kind, left, frame) => memo(`b${kind}${left}${frame}`, () => {
  if (left) return flip(beast(kind, false, frame));
  const f = frame ? 1 : 0;
  if (kind === 'duck') return sprite(20, 24, () => { R(7, 20 - f, 3, 2, '#f08a2c'); R(12, 19 + f, 3, 2, '#f08a2c'); ball(10, 15, 6, 5.4, ['#b9b3c4', '#e3deda', '#fffdf2', '#ffffff']); ball(7, 15, 3, 3, ['#b9b3c4', '#d8d2d0', '#efe9e2']); ball(11, 7, 4.6, 4.6, ['#c9c3cc', '#efeae2', '#fffdf2', '#ffffff']); R(14, 7, 4, 2, '#f7a433'); R(14, 9, 3, 1, '#c96a1f'); R(12, 5, 1, 2, INK); R(6, 11, 9, 2, '#3c7fc4'); R(6, 12, 3, 3, '#2d5f9b'); }, INK);
  if (kind === 'hedgehog') return sprite(22, 24, () => { R(7, 20 - f, 3, 2, '#8d5a35'); R(13, 19 + f, 3, 2, '#8d5a35'); ball(10, 13, 8, 8, ['#3a2321', '#5f3a2a', '#865538', '#b27b4c']); for (let i = 0; i < 12; i++) { const a = Math.PI * (.55 + i * .1); line(10 + Math.cos(a) * 7, 13 + Math.sin(a) * 7, 10 + Math.cos(a) * 9, 13 + Math.sin(a) * 9, i % 2 ? '#5f3a2a' : '#b27b4c'); } ball(14, 14, 4.6, 5.2, ['#c99a68', '#f0cf9c', '#ffe6bd']); R(13, 11, 1, 2, INK); R(17, 11, 1, 2, INK); R(18, 14, 2, 2, INK); R(8, 3, 5, 2, GREEN[3]); R(7, 4, 3, 1, GREEN[2]); }, INK);
  if (kind === 'owl') return sprite(22, 30, () => { const p = ['#4a3a5a', '#6d5a80', '#94809f', '#c4b0c8'], o = f; R(8, 25, 2, 2, '#f0a02c'); R(13, 25, 2, 2, '#f0a02c'); ball(11, 18 + o, 7, 7.5, p); ball(11, 19 + o, 4, 5, ['#c9b48e', '#ecdcb8', '#fff4d8']); for (const y of [17, 20]) for (const x of [9, 12]) R(x, y + o, 1, 1, p[1]); ball(11, 9 + o, 7, 6, p); for (const x of [4, 15]) { R(x, 2 + o, 3, 3, p[1]); R(x + (x < 9 ? 0 : 2), 1 + o, 1, 2, p[0]); } for (const x of [8, 14]) { blob(x, 9 + o, 3, 3, '#e0b040'); blob(x, 9 + o, 2, 2, '#fffbea'); R(x, 9 + o, 1, 2, INK); } R(10, 9 + o, 2, 1, '#e0b040'); R(10, 12 + o, 2, 2, '#f0a02c'); }, INK);
  if (FURRY[kind]) return sprite(22, 30, () => {
    const [p, shirt, belly] = FURRY[kind], sd = tone(shirt, .72), o = f;
    R(7, 23, 3, 4 - f, p[1]); R(12, 23, 3, 3 + f, p[1]); R(6, 16 + o, 10, 8, shirt); R(6, 16 + o, 2, 7, tone(shirt, 1.2)); R(6, 23 + o, 10, 1, sd); R(4, 17 + o, 2, 5, sd); R(16, 17 + o, 2, 5, sd); R(4, 21 + o, 2, 2, p[2]); R(16, 21 + o, 2, 2, p[2]);
    if (kind === 'rabbit') for (const x of [7, 12]) { R(x, 1 + o, 3, 8, p[2]); R(x + 1, 2 + o, 1, 6, '#f7a9b8'); }
    if (kind === 'cat' || kind === 'fox' || kind === 'dog') for (const x of [5, 13]) for (let i = 0; i < 5; i++) { R(x + 2 - i / 2, 2 + i + o, 1 + i, 1, p[kind === 'fox' && i < 2 ? 0 : 2]); if (i > 2) R(x + 2, 2 + i + o, 1, 1, '#f7a9b8'); }
    if (kind === 'bear' || kind === 'polar') for (const x of [6, 16]) { ball(x, 5 + o, 2.4, 2.4, p); R(x, 5 + o, 1, 1, belly); }
    if (kind === 'fox' || kind === 'cat') line(4, 23, 1, 17 + o, p[1], 2);
    if (kind === 'turtle') { ball(4, 18 + o, 4, 5.5, ['#4a3424', '#7a5636', '#a67c4c', '#d0a868']); R(3, 16 + o, 2, 1, '#4a3424'); R(2, 19 + o, 3, 1, '#4a3424'); } // 龜殼
    if (kind === 'squirrel') { ball(3, 16 + o, 3, 6, p); for (const x of [6, 14]) { R(x, 4 + o, 3, 4, p[2]); R(x + 1, 2 + o, 1, 3, p[1]); } }
    if (kind === 'panda') for (const x of [5, 16]) ball(x, 5 + o, 2.4, 2.4, ['#1f1a24', '#2f2934', '#453d4c']);
    if (kind === 'raccoon') for (const x of [6, 16]) { ball(x, 5 + o, 2.2, 2.6, p); R(x, 5 + o, 1, 2, belly); }
    if (kind === 'otter' || kind === 'tiger') for (const x of [6, 16]) { ball(x, 5 + o, 2, 2, p); R(x, 5 + o, 1, 1, belly); }
    ball(11, 11 + o, 7, 5.6, p);
    if (kind === 'panda') for (const x of [8, 15]) R(x, 9 + o, 3, 4, '#3a323f');
    if (kind === 'raccoon') { R(6, 9 + o, 12, 4, '#3a3742'); R(11, 8 + o, 2, 4, belly); }
    if (kind === 'frog') for (const x of [7, 15]) { ball(x, 6 + o, 2.8, 2.8, p); R(x, 5 + o, 2, 2, '#fff'); R(x + 1, 5 + o, 1, 2, INK); }
    else { const e = kind === 'panda' || kind === 'raccoon' ? '#ffffff' : INK; R(9, 10 + o, 1, 2, e); R(15, 10 + o, 1, 2, e); }
    blob(12.5, 13.5 + o, 3, 1.6, belly); if (kind === 'frog') R(10, 13 + o, 6, 1, '#2c6e45'); else R(12, 12 + o, 2, 1, kind === 'rabbit' ? '#e87d8c' : INK);
    if (kind === 'cat') for (const x of [8, 11, 14]) R(x, 6 + o, 1, 2, p[0]);
    R(7, 13 + o, 1, 1, '#ee8d7a'); R(17, 13 + o, 1, 1, '#ee8d7a');
    if (kind === 'walrus') { for (const x of [10, 14]) R(x, 14 + o, 2, 5, '#fff8e8'); R(5, 5 + o, 13, 2, '#1c2844'); R(5, 1 + o, 12, 4, '#ffffff'); R(5, 4 + o, 12, 1, '#28406c'); R(10, 2 + o, 3, 2, '#ffd75e'); } // 船長帽
    if (kind === 'turtle') { R(8, 8 + o, 3, 1, '#ffffff'); R(14, 8 + o, 3, 1, '#ffffff'); R(10, 15 + o, 6, 3, '#ffffff'); R(11, 18 + o, 4, 1, '#ffffff'); R(5, 3 + o, 13, 2, '#28406c'); R(7, 1 + o, 9, 3, '#3f6aa8'); } // 毛帽、白眉毛和鬍子
    if (kind === 'penguin') { R(12, 12 + o, 5, 2, '#f7a433'); R(12, 14 + o, 4, 1, '#c96a1f'); R(5, 4 + o, 12, 4, '#e0607c'); R(6, 3 + o, 10, 2, '#f58ca0'); for (const x of [7, 11, 14]) R(x, 5 + o, 1, 1, '#fff'); R(7, 17 + o, 8, 6, '#fff6e0'); } // 頭巾和圍裙
    if (kind === 'seal') { for (const x of [7, 16]) { R(x, 13 + o, 2, 1, '#4a5468'); R(x, 15 + o, 2, 1, '#4a5468'); } R(5, 5 + o, 13, 2, '#fdf6e6'); R(7, 2 + o, 9, 4, '#ffffff'); R(7, 5 + o, 9, 1, '#2f9aa8'); }
    if (kind === 'mole') { R(11, 11 + o, 4, 3, '#f09aa8'); R(3, 6 + o, 17, 2, '#e8c46a'); R(6, 3 + o, 11, 4, '#f5da8c'); R(6, 6 + o, 11, 1, '#4f9a45'); } // 園丁的草帽
    if (kind === 'dog') { R(5, 4 + o, 13, 4, '#9fb6c8'); R(6, 3 + o, 11, 2, '#e2eef5'); R(5, 7 + o, 13, 1, '#6a8199'); R(10, 0 + o, 3, 3, '#d9363a'); } // 守門員的頭盔
    if (kind === 'otter') { R(3, 6 + o, 17, 2, '#5a7a4a'); R(6, 3 + o, 11, 4, '#7f9f62'); R(14, 4 + o, 2, 2, '#e2433b'); } // 釣魚帽
    if (kind === 'tiger') { R(5, 7 + o, 13, 2, '#e2433b'); for (const [x, y] of [[5, 10], [5, 12], [16, 10]]) R(x, y + o, 2, 1, p[0]); R(9, 17 + o, 5, 4, '#fff'); R(11, 18 + o, 1, 2, INK); } // 頭帶和號碼布
    if (kind === 'polar') { R(7, 9 + o, 5, 4, '#2c6f98'); R(13, 9 + o, 5, 4, '#2c6f98'); R(8, 10 + o, 3, 2, '#c8f0ff'); R(14, 10 + o, 3, 2, '#c8f0ff'); R(9, 10 + o, 1, 2, INK); R(15, 10 + o, 1, 2, INK); R(12, 10 + o, 1, 1, '#2c6f98'); R(10, 17 + o, 2, 7, '#4f9ac8'); R(7, 19 + o, 2, 3, '#3f7fdc'); } // 護目鏡和實驗袍
  }, INK);
  if (kind === 'human') return sprite(22, 30, () => { g.drawImage(person({ shirt: 1, hair: 4, skin: 1 }, 'right', f), 2, 1 - TOP); R(10, 12 + f, 6, 3, '#8a3a1c'); R(5, 5 + f, 11, 2, '#e8dcc0'); R(4, 6 + f, 2, 4, '#c9b98e'); R(7, 15 + f, 4, 2, '#e8dcc0'); }, INK);
  if (kind === 'chicken') return sprite(18, 18, () => { R(7, 14, 1, 3 - f, '#e08a2c'); R(10, 14, 1, 2 + f, '#e08a2c'); ball(8, 10, 5.4, 4.4, ['#b9a9a4', '#e8dfd2', '#fffaf0', '#fff']); R(2, 6, 3, 4, '#e8dfd2'); ball(12, 6, 2.8, 3, ['#d8cfc6', '#fffaf0', '#fff']); R(15, 6, 2, 1, '#f0a02c'); R(11, 1, 3, 2, '#d93a3a'); R(14, 8, 1, 2, '#d93a3a'); R(13, 5, 1, 1, INK); }, INK);
  if (kind === 'pig') return sprite(24, 20, () => { const p = ['#b85a70', '#e58a98', '#f9b3b6', '#ffd6d2']; R(5, 14, 3, 4 - f, p[0]); R(15, 14, 3, 3 + f, p[0]); ball(10, 10, 8, 6, p); ball(17, 9, 4.4, 4.4, p); R(19, 9, 3, 3, p[1]); R(20, 10, 1, 1, p[0]); R(14, 3, 3, 3, p[1]); R(18, 7, 1, 1, INK); R(1, 7, 2, 2, p[1]); }, INK);
  if (kind === 'kangaroo') return sprite(30, 34, () => { const p = ['#8a5230', '#b87a48', '#d99e66', '#f2c894'], b = '#f8e2c0';
    for (let i = 0; i < 12; i++) R(10 - i, 23 + i * .55 - f, 3, 3 - i / 6, p[i % 4 ? 1 : 0]);
    ball(12, 22 - f, 6, 6.4, p); ball(16, 15 - f, 4, 6, p); blob(17, 19 - f, 2.6, 4.4, b); ball(11, 25 - f, 4, 3.4, p); R(10, 28 - f, 3, 3 + f, p[1]); R(10, 31, 9, 2, p[1]); R(10, 32, 9, 1, p[0]);
    R(19, 14 - f, 2, 5, p[1]); R(20, 18 - f, 2, 2, p[0]); for (const x of [17, 21]) { R(x, 1 - f + 1, 2, 6, p[2]); R(x + (x > 18 ? 0 : 1), 3 - f + 1, 1, 3, '#f0a8a0'); }
    ball(20, 9 - f, 4, 3.6, p); R(22, 9 - f, 5, 3, p[2]); R(22, 11 - f, 4, 1, b); R(26, 9 - f, 1, 2, INK); R(21, 8 - f, 1, 2, INK);
    ball(17, 20 - f, 2.4, 2, p); R(16, 19 - f, 1, 1, INK); R(18, 19 - f, 1, 1, INK); R(15, 17 - f, 1, 2, p[2]); R(19, 17 - f, 1, 2, p[2]); R(14, 21 - f, 6, 1, p[0]); }, INK);
  if (kind === 'camel' || kind === 'packcamel') return sprite(46, 42, () => { const p = ['#7a4a28', '#a86f3c', '#cf9552', '#f0c488'];
    for (const [x, d, c] of [[10, f, 0], [25, 1 - f, 0], [13, 1 - f, 1], [28, f, 1]]) { R(x, 25, 3, 13 - d, p[c]); R(x, 30, 4, 2, p[c]); R(x - 1, 38 - d, 5, 2, '#4b3226'); }
    line(7, 20, 5, 27, p[0], 2); R(4, 27, 3, 3, '#4b3226'); ball(19, 21, 13, 7, p); ball(18, 13, 6.5, 6, p); R(14, 9, 7, 1, p[3]);
    for (let i = 0; i <= 10; i++) ball(30 + i * .75, 23 - i * 1.55 + (i < 4 ? (4 - i) * .4 : 0), 3 - i * .07, 3, p);
    ball(38, 6, 4, 3.4, p); R(39, 5, 6, 4, p[2]); R(40, 8, 5, 1, p[1]); R(44, 6, 1, 1, INK); R(38, 4, 2, 2, INK); R(38, 3, 3, 1, p[0]); R(35, 1, 2, 3, p[1]);
    if (kind === 'packcamel') { R(12, 12, 14, 3, '#f2c84a'); R(11, 15, 16, 9, '#b8323c'); for (let x = 12; x < 27; x += 3) { R(x, 18, 1, 2, '#ffe28a'); R(x, 24, 1, 2, '#f2c84a'); } ball(14, 24, 4.4, 4.6, ['#4a2a1c', '#75452a', '#9c6338', '#c18a4f']); ball(24, 24, 4.4, 4.6, ['#2f4a3a', '#4a7a52', '#74a868', '#a8d088']); R(13, 7, 11, 5, '#5a7fc4'); R(13, 9, 11, 1, '#ffe28a'); R(35, 6, 8, 1, '#d9343a'); R(39, 3, 1, 6, '#d9343a'); } }, INK);
  if (kind === 'trader') return sprite(22, 30, () => { g.drawImage(person({ shirt: 6, hair: 1, skin: 2 }, 'right', f), 2, 1 - TOP); // 旅行商人：頭巾、長袍和背包
    R(4, 14 + f, 4, 9, '#75452a'); R(4, 14 + f, 4, 2, '#c18a4f'); R(7, 15 + f, 9, 10, '#7a3aa8'); R(7, 15 + f, 2, 10, '#9c5cc8'); R(7, 24 + f, 9, 1, '#f2c84a'); R(7, 19 + f, 9, 1, '#f2c84a'); R(12, 16 + f, 3, 5, '#eab48a'); R(12, 16 + f, 3, 2, '#7a3aa8');
    R(5, 3 + f, 12, 5, '#f4ecd8'); R(6, 1 + f, 10, 3, '#fffaf0'); R(5, 6 + f, 12, 1, '#cdbf9e'); R(4, 7 + f, 3, 7, '#e0d4b4'); R(13, 3 + f, 3, 3, '#d9343a'); R(14, 4 + f, 1, 1, '#ffe28a'); }, INK);
  if (kind === 'kiwi') return sprite(24, 20, () => { const p = ['#4a3222', '#6f4e34', '#94704c', '#bd966a'];
    R(8, 14, 2, 4 - f, '#c88a4a'); R(12, 14, 2, 3 + f, '#c88a4a'); R(8, 17 - f, 4, 1, '#c88a4a'); R(12, 16 + f, 4, 1, '#c88a4a');
    ball(9, 10, 7, 5.6, p); for (let i = 0; i < 16; i++) R(3 + hash(i, 1, 77) * 12, 6 + hash(i, 2, 77) * 8, 1, 2, p[i % 2 ? 0 : 3]);
    ball(15, 7, 3.2, 3.2, p); R(16, 6, 1, 1, INK); line(18, 8, 22, 12, '#f0dcb4', 1); R(18, 7, 1, 1, '#f0dcb4'); }, INK);
  if (kind === 'sheep') return sprite(28, 24, () => { const p = ['#b8aeb8', '#ddd6d4', '#faf6ee', '#ffffff']; for (const x of [6, 9, 15, 18]) R(x, 17, 2, 5 - (x % 2 ? f : 0), '#4b3a3a'); for (const [x, y] of [[6, 11], [11, 8], [16, 11], [11, 13], [7, 8], [16, 8]]) ball(x, y, 5, 4.4, p); ball(21, 10, 3.6, 4.4, ['#3a2c30', '#5a454a', '#7a6264']); R(17, 6, 5, 3, p[2]); R(18, 9, 2, 3, '#4b3a3a'); R(22, 9, 1, 2, '#fff'); R(23, 9, 1, 2, INK); }, INK);
  return sprite(32, 26, () => { const p = ['#a59aa6', '#ddd5cf', '#fbf6ea', '#ffffff']; for (const x of [6, 10, 18, 22]) R(x, 18, 3, 5 - (x % 4 ? f : 0), p[1]); for (const x of [6, 10, 18, 22]) R(x, 22, 3, 2, '#4b3a3a'); ball(14, 13, 11, 7, p); blob(9, 11, 3, 3, '#5a3a33'); blob(17, 15, 3, 2, '#5a3a33'); blob(18, 8, 3, 1, '#5a3a33'); R(2, 9, 1, 8, p[1]); ball(25, 9, 4.4, 5, p); R(23, 12, 7, 3, '#f0a9a4'); R(28, 13, 1, 1, '#a35a5e'); R(20, 4, 2, 2, '#5a3a33'); R(22, 2, 1, 2, '#e8d9a0'); R(27, 2, 1, 2, '#e8d9a0'); R(26, 8, 1, 2, INK); }, INK);
});

/* ---------- 地面 ---------- */
// 畫一塊 N×N 像素的地面，左上角在世界像素座標 (X, Y)。
// type(格) 是格子種類；water、coast(x,y) 是離水岸、海岸的距離（格），負的在水裡
const OCEAN = [['#58c4dc', '#8fe0ea', '#46b0d2'], ['#3f9fdc', '#63b8e8', '#358fd0'], ['#3a83d2', '#5299de', '#3274c4'], ['#3270c2', '#4583d0', '#2a62b2']];
function cells(x, y, sx, sy, s) { // 石塊紋理：回傳 [離邊緣, 石塊亂數, 在石塊中的位置]
  const cx = Math.floor(x / sx), cy = Math.floor(y / sy); let a = 99, b = 99, id = 0, dy = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const px = (cx + i + .2 + hash(cx + i, cy + j, s) * .6) * sx, py = (cy + j + .2 + hash(cx + i, cy + j, s + 1) * .6) * sy, q = Math.hypot((x - px) / sx, (y - py) / sy);
    if (q < a) { b = a; a = q; id = hash(cx + i, cy + j, s + 2); dy = (y - py) / sy + (x - px) / sx * .5; } else if (q < b) b = q;
  }
  return [b - a, id, dy];
}
const hexes = {};
// 石橋：上面鋪石板，兩邊有矮牆，面南的一邊看得到橋拱
const BLOCK = ['#5c6880', '#8c98ac', '#b4bfcc', '#dfe6ec'];
function stoneBridge(x, y, w, h) {
  for (let i = 0; i < w; i++) { // 橋拱
    const u = i % 48 - 23.5, arch = Math.abs(u) < 17 ? Math.round(5 + 11 * (1 - Math.sqrt(1 - (u / 17) ** 2))) : 99;
    for (let j = 0; j < 17; j++) R(x + i, y + h + j, 1, 1, j >= arch ? (j > 13 ? '#2f6fb8' : '#1f4a86') : j === arch - 1 ? BLOCK[3] : j % 6 === 5 || (i + (Math.floor(j / 6) % 2) * 6) % 12 === 0 ? BLOCK[0] : BLOCK[1]);
    if (Math.abs(u) >= 17) R(x + i, y + h + 16, 1, 2, i % 5 < 3 ? '#d4f3f8' : '#8fdcec');
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const row = Math.floor(j / 8), o = (row % 2) * 8, q = Math.floor((i + o) / 16); R(x + i, y + j, 1, 1, j % 8 === 7 || (i + o) % 16 === 15 ? '#8b94a4' : j % 8 === 0 ? '#e6ebef' : hash(q, row, 61) > .6 ? '#c3ccd6' : '#d0d8e0'); }
  for (const e of [y - 2, y + h - 5]) { R(x, e, w, 5, BLOCK[1]); R(x, e, w, 2, BLOCK[3]); R(x, e + 5, w, 1, 'rgba(30,45,80,.28)'); for (let q = 0; q < w; q += 24) { R(x + q, e - 5, 6, 10, BLOCK[2]); R(x + q, e - 5, 6, 2, '#ffffff'); R(x + q + 5, e - 3, 1, 8, BLOCK[0]); } }
}
// 海上的廣場：淺藍色石板，四周鑲金邊，南邊是石頭基座
function seaPlaza(x, y, w, h) {
  for (let j = 0; j < 14; j++) for (let i = 0; i < w; i++) R(x + i, y + h + j, 1, 1, j % 7 === 6 || (i + (Math.floor(j / 7) % 2) * 9) % 18 === 0 ? BLOCK[0] : j < 1 ? BLOCK[3] : BLOCK[1]);
  for (let i = -2; i < w + 2; i += 5) R(x + i, y + h + 13 + (i % 2 ? 1 : 0), 3, 2, '#d4f3f8');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (x + i) % 32, v = (y + j) % 32, d = Math.abs(u - 15.5) + Math.abs(v - 15.5); R(x + i, y + j, 1, 1, u === 0 || v === 0 ? '#93bdd2' : d < 5 ? '#6fb6dc' : d < 6.6 ? '#e9c866' : (u < 16) === (v < 16) ? '#d9edf5' : '#c8e2ee'); }
  R(x, y, w, 3, BLOCK[2]); R(x, y, w, 1, '#ffffff'); R(x, y + h - 3, w, 3, BLOCK[2]); R(x, y + h - 3, w, 1, '#ffffff'); R(x, y, 3, h, BLOCK[2]); R(x, y, 1, h, '#ffffff'); R(x + w - 3, y, 3, h, BLOCK[1]); R(x + 4, y + 4, w - 8, 1, '#e9c866'); R(x + 4, y + h - 5, w - 8, 1, '#e9c866'); R(x + 4, y + 4, 1, h - 8, '#e9c866'); R(x + w - 5, y + 4, 1, h - 8, '#e9c866');
}
function ground(X, Y, N, { type, water, coast, bridges, snow = () => -1 }) {
  const M = 8, n = N + M * 2, G = 4, gw = n / G + 2, wa = new Float32Array(gw * gw), co = new Float32Array(gw * gw); // 距離每 4 像素算一次，中間內插
  for (let j = 0; j < gw; j++) for (let i = 0; i < gw; i++) { const x = (X - M + i * G) / 16, y = (Y - M + j * G) / 16, s = coast(x, y); co[j * gw + i] = s; wa[j * gw + i] = s < -6 ? s : water(x, y, s); }
  const mix = (a, i, j) => { i = Math.max(0, i); j = Math.max(0, j); const u = Math.floor(i / G), v = Math.floor(j / G), p = i / G - u, q = j / G - v, k = v * gw + u; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + gw] * (1 - p) + a[k + gw + 1] * p) * q; };
  return sprite(N, N, () => {
    const im = g.createImageData(n, n), d = im.data, kind = new Array(n * n);
    const put = (i, hex) => { const c = hexes[hex] || (hexes[hex] = rgb(hex)); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = X - M + i, y = Y - M + j, wob = (noise(x / 9, y / 9, 1) - .5) * .28, sd = mix(wa, i, j) + wob;
      let k = 'W', col;
      if (sd >= 0) {
        k = type(Math.floor((x + (noise(x / 4, y / 4, 2) - .5) * 7) / 16), Math.floor((y + (noise(x / 4, y / 4, 3) - .5) * 7) / 16));
        if (k !== 'C' && sd < .3) k = 'A';
      }
      kind[j * n + i] = k;
      if (k === 'W') {
        const sea = mix(co, i, j), up = q => mix(wa, i, j - q) + wob >= 0, south = sd > -.7 && mix(wa, i, j - 4) - mix(wa, i, j + 4) > .27; // 只有面南的岸看得到土壁
        if (south && up(4)) col = hash(x >> 1, y, 4) > .6 ? '#8a5a35' : '#a8713f';
        else if (south && up(6)) col = '#2a5aa8';
        else if (sd > -.13) col = '#d4f3f8'; else if (sd > -.3) col = '#8fdcec';
        else if (sea < 1.4 + noise(x / 7, y / 5, 17) * 1.6) { // 海：離岸越遠越深
          const s = sea + noise(x / 26, y / 18, 12) * 2 + noise(x / 9 + y / 14, y / 6, 15) * 1.6 - 1.8, wx = x + noise(y / 6, x / 40, 16) * 14, foam = Math.abs(sea + 1 + noise(x / 11, y / 11, 13) * .5) < .06 && noise(x / 15, y / 15, 14) > .4, c = OCEAN[s > -2 ? 0 : s > -4.5 ? 1 : s > -8 ? 2 : 3];
          col = foam ? '#c9f0f6' : noise(wx / 16, y / 4, 5) > .7 ? c[1] : noise(wx / 20, y / 6, 6) > .64 ? c[2] : c[0];
        } else col = noise(x / 14, y / 5, 5) > .66 ? '#5aa2e4' : noise(x / 18, y / 7, 6) > .62 ? '#3a78cc' : '#4489d8';
      } else if (k === 'S') { const [e, id, v] = cells(x, y, 9, 7, 11); col = e < .13 ? '#6f6258' : v < -.28 ? '#cdbfa8' : ['#a3968a', '#b1a392', '#978b84', '#baab95'][Math.floor(id * 4)]; }
      else if (k === 'C') { const [e, id, v] = cells(x, y, 12, 10, 21); col = snow(x / 16, y / 16) > -.06 ? (e < .1 ? '#3c4a68' : v < -.22 ? '#f4fafd' : v < 0 ? '#a9bdd4' : id > .5 ? '#8398b4' : '#72879f') : e < .1 ? '#3d2a2b' : v < -.3 ? '#c99a56' : v < 0 ? '#a57840' : id > .5 ? '#87602f' : '#7a532d'; }
      else if (k === 'D' || k === 'A') { const h = hash(x, y, 7), m = noise(x / 10, y / 10, 8), A = k === 'A'; col = A && sd < .55 && sd >= .3 && mix(co, i, j) < 1 ? '#dcb469' : h > .965 ? (A ? '#cf9f55' : '#b97a34') : h < .02 ? '#fbe29a' : m > .62 ? (A ? '#f6d88f' : '#e9b75c') : A ? '#eec977' : '#dfa84e'; }
      else if (k === 'N') { const m = noise(x / 18, y / 11, 23), w = noise(x / 7, y / 5, 24), h = hash(x, y, 25); col = h > .988 ? '#b9d0e4' : h < .02 ? '#ffffff' : m > .62 ? '#ffffff' : m < .32 ? (w > .6 ? '#d3e3f0' : '#dfebf5') : w > .72 ? '#e2edf6' : '#eef5fa'; } // 雪地
      else if (k === 'I') { const [e, id] = cells(x, y, 30, 22, 26), d2 = (x + y * 2) % 37, h = hash(x >> 2, y >> 2, 27); col = e < .035 ? '#e6f7fd' : d2 < 4 && h > .45 ? '#cdeefa' : id > .5 ? '#9fd6ee' : '#92cce8'; } // 結冰的湖
      else if (k === 'E') { // 沙漠：風吹出來的沙紋
        const w = Math.sin(y / 3.1 + Math.sin(x / 19) * 2.4 + noise(x / 24, y / 24, 18) * 9), m = noise(x / 22, y / 15, 19), h = hash(x, y, 20); col = h > .985 ? '#b9743a' : h < .012 ? '#ffe9b0' : w > .86 && m > .4 ? '#ffdc92' : w < -.9 && m > .4 ? '#d79a50' : m > .66 ? '#f3bf70' : m < .3 ? '#e2a65a' : '#ebb365';
      }
      else { const m = noise(x / 13, y / 13, 9), h = hash(x, y, 10); col = h > .95 ? '#3a9130' : m > .6 ? '#5cb83a' : m < .3 ? '#43a035' : '#4fad37'; }
      put((j * n + i) * 4, col);
    }
    // 草地邊緣：下緣加深、上緣加亮
    for (let j = 1; j < n - 3; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i; if (kind[q] !== 'G') continue;
      if (kind[q + n * 2] !== 'G') { put(q * 4, kind[q + n] !== 'G' ? '#1f6430' : '#2f8a30'); if (hash((X + i) >> 1, 3, (Y + j) >> 3) > .5 && kind[q + n] !== 'G') put((q + n) * 4, '#1f6430'); }
      else if (kind[q - n] !== 'G') put(q * 4, '#86d44a');
    }
    g.putImageData(im, -M, -M); g.translate(-X, -Y);
    const at = (x, y) => kind[(y - Y + M) * n + x - X + M];
    for (let ty = Y / 16 - 1; ty <= (Y + N) / 16; ty++) for (let tx = X / 16 - 1; tx <= (X + N) / 16; tx++) for (let q = 0; q < 2; q++) { // 草叢與小石子
      const x = tx * 16 + Math.floor(hash(tx, ty, 30 + q) * 16), y = ty * 16 + Math.floor(hash(tx, ty, 32 + q) * 16);
      if (x < X - 4 || y < Y - 4 || x >= X + N + 4 || y >= Y + N + 4) continue;
      const k = at(x, y), v = hash(x, y, 34);
      if (k === 'G' && at(x, y + 2) === 'G') { const col = v < .66 ? '#2f8a30' : '#86d44a'; R(x, y, 1, 3, col); R(x - 2, y - 1, 1, 3, col); R(x + 2, y - 1, 1, 3, col); R(x - 1, y + 2, 3, 1, col); }
      if ((k === 'D' && v < .25) || (k === 'E' && v < .12)) { R(x, y, 3, 2, '#a98c70'); R(x, y, 2, 1, '#dbc7a6'); }
    }
    for (const [bx, by, bw, bh, upright, stone] of bridges) {
      const x = bx * 16, y = by * 16, W2 = bw * 16, H2 = bh * 16;
      if (x > X + N + 8 || y > Y + N + 8 || x + W2 < X - 8 || y + H2 < Y - 32) continue;
      if (stone) { (stone === 'plaza' ? seaPlaza : stoneBridge)(x, y, W2, H2); continue; }
      R(x, y + H2, W2, 3, 'rgba(20,40,90,.45)'); planks(x, y, W2, H2, PLANK, !upright);
      if (upright) for (const e of [x, x + W2 - 3]) { R(e, y - 2, 3, H2 + 3, PLANK[1]); R(e, y - 2, 1, H2 + 3, PLANK[3]); for (let q = y - 5; q < y + H2; q += 14) { R(e - 1, q, 5, 7, PLANK[1]); R(e - 1, q, 5, 2, '#f7d08a'); } }
      else for (const e of [y, y + H2 - 3]) { R(x - 2, e, W2 + 4, 3, PLANK[1]); R(x - 2, e, W2 + 4, 1, PLANK[3]); for (let q = x - 2; q < x + W2; q += 14) { R(q, e - 4, 4, 8, PLANK[1]); R(q, e - 4, 4, 2, '#f7d08a'); } }
    }
  });
}
const shadowOf = (rx, ry) => memo(`sh${rx}${ry}`, () => sprite(rx * 2 + 3, ry * 2 + 3, () => shade(rx + 1, ry + 1, rx, ry)));
/* 畫面上按鈕的圖示：深色外框，放在半透明的圓底上 */
const UI = {
  gear: sprite(17, 17, () => { for (let i = 0; i < 8; i++) { const n = i * Math.PI / 4; blob(8 + Math.cos(n) * 5.6, 8 + Math.sin(n) * 5.6, 1.5, 1.5, '#b8c4d2'); } ball(8, 8, 5, 5, ['#7d8a9a', '#a4b0c0', '#d2dce6', '#ffffff']); blob(8, 8, 2, 2, INK); }, INK),
  task: sprite(17, 18, () => { R(3, 3, 11, 12, '#ffeec0'); R(3, 3, 2, 12, '#fff9e2'); R(12, 3, 2, 12, '#e6c484'); for (const y of [1, 14]) { R(2, y, 13, 3, '#d9964a'); R(2, y, 13, 1, '#f3bd76'); } R(5, 6, 6, 1, '#9a6a3a'); R(5, 8, 7, 1, '#9a6a3a'); R(5, 10, 4, 1, '#9a6a3a'); }, INK),
  chat: sprite(18, 17, () => { R(3, 2, 12, 10, '#ffffff'); R(2, 3, 14, 8, '#ffffff'); R(2, 10, 14, 1, '#c8dcea'); R(5, 12, 4, 1, '#ffffff'); R(5, 13, 2, 2, '#ffffff'); for (const x of [5, 8, 11]) R(x, 6, 2, 2, '#6a7f96'); }, INK),
  menu: sprite(17, 17, () => { for (const y of [2, 7, 12]) { R(2, y, 13, 3, '#e4cfa4'); R(2, y, 13, 1, '#fff3d6'); } }, INK), // 三條米色的木條
  shut: sprite(17, 17, () => { line(3, 3, 13, 13, '#e4cfa4', 3); line(13, 3, 3, 13, '#fff3d6', 3); }, INK),
  map: sprite(18, 16, () => { R(2, 3, 5, 10, '#b4cf8c'); R(7, 2, 4, 10, '#98b872'); R(11, 3, 5, 10, '#b4cf8c'); R(3, 8, 4, 3, '#86b4cc'); R(8, 5, 2, 1, '#c98d50'); line(9, 6, 13, 9, '#c0564a'); R(13, 5, 2, 2, '#c0564a'); }, INK),
  build: sprite(17, 17, () => { line(4, 14, 10, 6, '#a4622f', 3); R(6, 2, 9, 5, '#a4b0c0'); R(6, 2, 9, 2, '#dce6ee'); R(13, 3, 2, 5, '#7d8a9a'); }, INK),
  craft: sprite(17, 17, () => { R(2, 8, 13, 3, '#c98544'); R(2, 8, 13, 1, '#e8b065'); R(3, 11, 2, 4, '#8a5228'); R(12, 11, 2, 4, '#8a5228'); ball(6, 5, 2.6, 2.6, ['#5f8aa8', '#a4cadc', '#ffffff']); R(10, 3, 3, 5, '#b8604e'); R(10, 3, 3, 1, '#e0a090'); }, INK),
  bag: sprite(17, 18, () => { R(6, 1, 5, 3, '#8a5228'); R(3, 4, 11, 12, '#c07a4a'); R(3, 4, 2, 12, '#dca070'); R(3, 8, 11, 2, '#8a4420'); R(7, 8, 3, 4, '#ead08a'); R(4, 12, 9, 3, '#a8623a'); }, INK),
  coin: sprite(16, 16, () => { ball(8, 8, 6, 6, ['#a8641a', '#dba02a', '#f8cf45', '#fff4b0']); R(7, 5, 2, 6, '#a8641a'); }, INK),
};
return { RARE, UI, hash, noise, tools: { sprite, flip, R, blob, ball, line, planks, roof, shingle, pane, foliage, tone, BARK, PLANK, GREEN, LIME }, palm, tree, fruitTree, produce, crop, soil, plotBase, barn, foodShop, matShop, fishShop, shed, coop, castle, sitting, greenhouse, silo, stall, props, LOOK, person, beast, bust, tent, fire, ground, shadowOf, SHIRTS, HAIRS, SKINS };
})();

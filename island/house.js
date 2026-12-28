/* 小屋的造型、顏色和裝飾，以及它們的價格。
   小屋佔地 7×6 格：房子在上面 4 列的中間 5 格，下面 2 列是前院。 */
const HOUSE = (() => {
'use strict';
const { sprite, R, blob, ball, line, planks, roof, shingle, pane, foliage, tone, BARK, PLANK, GREEN, LIME } = ART.tools, hash = ART.hash, INK = '#2a1a1f';

/* ---------- 商品：想調整價格，改 cost 就好 ---------- */
const CATALOG = {
  form: { label: '造型', items: { cabin: { name: '小木屋', cost: 0 }, villa: { name: '兩層樓房', cost: 1500 }, mushroom: { name: '蘑菇屋', cost: 2500 }, castle: { name: '小城堡', cost: 6000 } } },
  roof: { label: '屋頂', items: {
    red: { name: '紅色屋頂', cost: 0, pal: ['#5f1a24', '#8c2a2a', '#b8402f', '#dc6a3e'] }, blue: { name: '藍色屋頂', cost: 200, pal: ['#1d3560', '#2c5590', '#3f78bd', '#78aee0'] },
    green: { name: '綠色屋頂', cost: 200, pal: ['#1c4a35', '#2c6e45', '#449658', '#86c874'] }, pink: { name: '粉紅屋頂', cost: 300, pal: ['#7d2f58', '#b14d7c', '#dc7da2', '#f8b4c8'] },
    violet: { name: '紫色屋頂', cost: 300, pal: ['#2b1d4a', '#453070', '#624795', '#8a6cc0'] }, gold: { name: '金色屋頂', cost: 2000, pal: ['#8a5210', '#c08420', '#edb932', '#fff08a'] } } },
  wall: { label: '牆面', items: {
    wood: { name: '原木牆', cost: 0, pal: PLANK }, white: { name: '白木牆', cost: 250, pal: ['#a59a94', '#d5ccc0', '#f3ebdb', '#fffdf5'] }, pink: { name: '粉紅木牆', cost: 350, pal: ['#b06a72', '#d99a9b', '#f3c3bd', '#ffe0d6'] },
    brick: { name: '紅磚牆', cost: 500, pal: ['#6f2f28', '#9c4a38', '#bd6248', '#dd8a64'] }, stone: { name: '石牆', cost: 600, pal: ['#5d5868', '#85808c', '#a39da6', '#c9c4c6'] } } },
  door: { label: '門', items: { teal: { name: '青綠門', cost: 0, pal: ['#2f7f86', '#56a9a8'] }, red: { name: '紅門', cost: 80, pal: ['#a8322f', '#d8574a'] }, yellow: { name: '黃門', cost: 80, pal: ['#d09a26', '#f5cc55'] }, blue: { name: '藍門', cost: 80, pal: ['#2f5aa0', '#5b8ad0'] } } },
  deco: { label: '裝飾', many: true, items: {
    mailbox: { name: '信箱', cost: 100 }, flowerbox: { name: '窗邊花台', cost: 120 }, path: { name: '石板小徑', cost: 150 }, lamp: { name: '門口路燈', cost: 180 }, bench: { name: '木長椅', cost: 200 }, garden: { name: '門前花圃', cost: 250 },
    vine: { name: '爬牆藤蔓', cost: 300 }, smoke: { name: '煙囪炊煙', cost: 350 }, flags: { name: '彩色旗串', cost: 400 }, doghouse: { name: '狗屋', cost: 800 }, windmill: { name: '大風車', cost: 900 }, fountain: { name: '噴水池', cost: 2500 } } },
};
const PARTS = ['form', 'roof', 'wall', 'door'];
const basic = () => ({ form: 'cabin', roof: 'red', wall: 'wood', door: 'teal', deco: [] });
const has = (group, id) => Object.prototype.hasOwnProperty.call(CATALOG[group].items, id);
function clean(d) { // 只留下目錄裡真的有的東西（存檔和別人傳來的資料都會經過這裡）
  const s = basic(); if (!d || typeof d !== 'object') return s;
  PARTS.forEach(p => { if (typeof d[p] === 'string' && has(p, d[p])) s[p] = d[p]; });
  if (Array.isArray(d.deco)) s.deco = Object.keys(CATALOG.deco.items).filter(id => d.deco.includes(id));
  return s;
}

/* ---------- 房子本體 ---------- */
function tex(id, x, y) { // 牆面紋理
  const p = CATALOG.wall.items[id].pal, mod = (a, n) => ((a % n) + n) % n;
  if (id === 'brick') { const row = Math.floor(y / 4); return p[mod(y, 4) === 3 || mod(x + (row % 2) * 4, 8) === 0 ? 0 : mod(y, 4) === 0 ? 3 : hash(Math.floor((x + (row % 2) * 4) / 8), row, 5) > .6 ? 1 : 2]; }
  if (id === 'stone') { const row = Math.floor(y / 6), o = hash(row, 1, 6) * 9 | 0, c = Math.floor((x + o) / 9); return p[mod(y, 6) === 5 || mod(x + o, 9) === 0 ? 0 : mod(y, 6) === 0 ? 3 : hash(c, row, 7) > .5 ? 2 : 1]; }
  return p[mod(y, 5) === 4 ? 0 : mod(y, 5) === 0 ? 3 : hash(x >> 2, y, 8) > .93 ? 1 : 2];
}
function fill(id, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) R(x + i, y + j, 1, 1, tex(id, x + i, y + j)); R(x, y, 1, h, CATALOG.wall.items[id].pal[3]); R(x + w - 2, y, 2, h, CATALOG.wall.items[id].pal[1]); }
function door(x, y, pal, h = 22) { R(x - 2, y - 2, 15, h + 2, '#5a2f1a'); R(x, y, 11, h, pal[0]); R(x + 1, y + 1, 4, 8, pal[1]); R(x + 6, y + 1, 4, 8, pal[1]); R(x + 8, y + 12, 2, 2, '#ffd75e'); }
// 每種造型回傳：w,h 畫布大小；chim 煙囪口；wins 窗戶 [x,y,寬]；vine 藤蔓 [x,y,rx,ry]；flags [x0,x1,y]
const FORMS = {
  cabin: { w: 92, h: 100, chim: [71, 4], wins: [[15, 64, 12], [66, 64, 12]], vine: [[12, 56, 6, 12], [14, 72, 5, 10]], flags: [6, 86, 56], draw(s, r, d) {
    R(66, 6, 10, 24, '#8d8791'); for (let y = 6; y < 30; y += 4) { R(66, y, 10, 1, '#5d5868'); R(68 + y % 8, y, 1, 4, '#5d5868'); } R(64, 4, 14, 3, '#b5afb5');
    fill(s.wall, 8, 50, 76, 36); roof(2, 89, 16, 54, 16, r);
    for (let y = 26; y < 58; y++) { const w = Math.round((y - 26) * .72) + 2; for (let x = 46 - w; x <= 46 + w; x++) { const e = Math.abs(x - 46); R(x, y, 1, 1, e > w - 5 ? r[e > w - 1 ? 0 : x < 46 ? 3 : 1] : tex(s.wall, x, y)); } }
    blob(46, 44, 4, 4, '#6b3a1e'); blob(46, 44, 3, 3, '#8fd0ea'); R(46, 41, 1, 7, '#f3d391'); R(43, 44, 7, 1, '#f3d391');
    door(41, 65, d); porch(86);
  } },
  villa: { w: 96, h: 132, chim: [74, 4], wins: [[13, 58, 12], [42, 58, 12], [71, 58, 12], [15, 96, 12], [69, 96, 12]], vine: [[12, 78, 6, 16], [14, 100, 5, 12], [20, 56, 6, 6]], flags: [8, 88, 88], draw(s, r, d) {
    R(69, 6, 10, 24, '#8d8791'); for (let y = 6; y < 30; y += 4) { R(69, y, 10, 1, '#5d5868'); R(71 + y % 8, y, 1, 4, '#5d5868'); } R(67, 4, 14, 3, '#b5afb5');
    fill(s.wall, 8, 46, 80, 72); roof(2, 93, 14, 50, 20, r);
    R(4, 80, 88, 4, PLANK[2]); R(4, 83, 88, 2, PLANK[0]); for (let x = 5; x < 90; x += 6) { R(x, 73, 2, 8, '#fff6e0'); R(x + 1, 73, 1, 8, '#cdbda0'); } R(4, 72, 88, 2, '#fff6e0'); // 陽台
    door(43, 96, d); porch(118);
  } },
  mushroom: { w: 100, h: 112, chim: [70, 12], wins: [[25, 74, 10], [65, 74, 10]], vine: [[24, 78, 5, 12], [28, 92, 5, 8]], flags: [20, 80, 66], draw(s, r, d) {
    for (let y = 54; y < 108; y++) { const w = Math.round(28 + ((y - 60) / 22) ** 2 * 1.6); for (let x = 50 - w; x <= 50 + w; x++) R(x, y, 1, 1, x > 48 + w ? '#8a7a70' : tex(s.wall, x, y)); }
    R(66, 10, 8, 16, '#8d8791'); R(64, 9, 12, 3, '#b5afb5');
    for (let y = 8; y <= 62; y++) { const v = (62 - y) / 54, w = Math.round(47 * Math.sqrt(Math.max(0, 1 - v * v))); for (let x = 50 - w; x <= 50 + w; x++) { const l = -((x - 50) / 47) * .6 + v * .9 - .1 + (hash(x >> 1, y >> 1, 4) - .5) * .12; R(x, y, 1, 1, y > 57 ? '#f3dfba' : r[l > .85 ? 3 : l > .25 ? 2 : l > -.2 ? 1 : 0]); } }
    for (const [x, y, a] of [[30, 30, 6], [54, 20, 7], [72, 40, 6], [47, 44, 5], [18, 48, 4], [84, 52, 3]]) { blob(x, y + 1, a, a * .8, '#d9cbb0'); blob(x, y, a, a * .75, '#fff8e6'); }
    door(45, 84, d, 24); R(38, 106, 25, 4, '#a39da6'); R(38, 106, 25, 1, '#d5d0d2');
  } },
  castle: { w: 112, h: 140, chim: [40, 58], wins: [[14, 78, 9], [89, 78, 9], [35, 84, 10], [67, 84, 10]], vine: [[32, 90, 5, 16], [12, 110, 6, 12]], flags: [28, 84, 76], draw(s, r, d) {
    const p = CATALOG.wall.items[s.wall].pal;
    fill(s.wall, 26, 66, 60, 70); for (let x = 26; x < 86; x += 12) { fill(s.wall, x, 58, 7, 9); R(x, 58, 7, 1, p[3]); }
    for (const x of [6, 82]) {
      fill(s.wall, x, 50, 24, 86); R(x - 2, 48, 28, 5, p[2]); R(x - 2, 48, 28, 1, p[3]); R(x - 2, 52, 28, 1, p[0]);
      for (let y = 10; y < 48; y++) { const w = Math.round((y - 9) * .4); for (let i = -w; i <= w; i++) R(x + 12 + i, y, 1, 1, i < -w * .4 ? r[3] : shingle(x + 12 + i, y, 10, r)); }
      R(x + 12, 2, 1, 9, '#5d5868'); R(x + 13, 2, 8, 4, r[2]); R(x + 13, 2, 8, 1, r[3]);
    }
    for (let y = 104; y < 136; y++) { const w = y < 114 ? Math.sqrt(100 - (114 - y) ** 2) : 10; R(56 - w - 2, y - 2, w * 2 + 5, 3, '#5a2f1a'); }
    door(51, 114, d); R(26, 132, 23, 4, p[0]); R(64, 132, 22, 4, p[0]);
  } },
};
function porch(y) { const w = y > 100 ? 88 : 84; planks(4, y, w, 11, PLANK); R(4, y + 9, w, 2, PLANK[0]); const c = w / 2 - 4; R(c, y, 17, 12, '#c98544'); for (const q of [3, 7, 11]) R(c, y + q, 17, 1, PLANK[0]); }
const cache = new Map();
function body(style) {
  const key = PARTS.map(p => style[p]).join() + ['flowerbox', 'vine', 'flags'].map(d => +style.deco.includes(d)).join('');
  if (!cache.has(key)) {
    const f = FORMS[style.form], r = CATALOG.roof.items[style.roof].pal, d = CATALOG.door.items[style.door].pal;
    cache.set(key, sprite(f.w, f.h, () => {
      f.draw(style, r, d);
      if (style.deco.includes('vine')) f.vine.forEach((v, i) => { foliage([v], i % 2 ? LIME : GREEN, 40 + i); R(v[0], v[1], 2, 2, '#ff9ac0'); R(v[0] - 3, v[1] + 5, 2, 2, '#fff'); });
      f.wins.forEach(([x, y, w]) => {
        pane(x, y, w, 11);
        if (style.deco.includes('flowerbox')) { R(x - 3, y + 14, w + 6, 4, '#8c4a24'); for (let i = 0; i < w / 2; i++) { R(x - 2 + i * 2.6, y + 12, 2, 2, GREEN[3]); R(x - 2 + i * 2.6, y + 11, 2, 2, ['#ff7d9c', '#ffe16b', '#fff'][i % 3]); } }
      });
      if (style.deco.includes('flags')) { const [a, b, y] = f.flags; for (let x = a; x < b; x++) { const q = Math.round(y + Math.sin((x - a) / (b - a) * Math.PI) * 6); R(x, q, 1, 1, '#fff6e0'); if ((x - a) % 9 === 2) for (let k = 0; k < 5; k++) R(x + k / 2, q + 1 + k, 5 - k, 1, ['#e8544a', '#ffd34d', '#4fa3e0', '#67b957'][Math.floor((x - a) / 9) % 4]); } }
    }, INK));
  }
  return cache.get(key);
}

/* ---------- 前院的物件：x, y 是在 7×6 範圍裡的位置（底部中央） ---------- */
const bed = sprite(32, 18, () => { R(1, 9, 30, 7, '#7d4a28'); R(1, 14, 30, 2, '#5f3829'); for (let i = 0; i < 9; i++) { const x = 3 + i * 3; R(x, 7, 1, 6, GREEN[1]); R(x - 1, 9, 3, 1, GREEN[3]); const c = ['#ff7d9c', '#ffe04f', '#ffffff', '#b48cff'][i % 4]; R(x - 1, 4 + i % 2 * 2, 3, 3, c); R(x, 5 + i % 2 * 2, 1, 1, '#c4641f'); } }, INK);
const ITEMS = {
  mailbox: { x: 2.35, y: 5.8, img: sprite(14, 24, () => { R(6, 12, 3, 11, BARK[2]); R(2, 4, 10, 8, '#3f78bd'); R(3, 3, 8, 1, '#78aee0'); R(2, 4, 10, 2, '#78aee0'); R(4, 7, 5, 1, '#1d3560'); R(12, 3, 1, 5, '#e8544a'); }, INK) },
  path: { x: 3.5, y: 6, flat: true, img: sprite(22, 32, () => { for (const [x, y] of [[7, 5], [15, 11], [7, 18], [14, 25]]) { blob(x, y + 1, 5, 3, '#6f6258'); blob(x, y, 5, 3, '#b1a392'); R(x - 3, y - 2, 5, 1, '#d6cbb5'); } }) },
  lamp: { x: 4.6, y: 5.7, light: true, img: ART.props.lamp },
  bench: { x: 6.1, y: 5.9, solid: [[6, 5]], img: sprite(26, 18, () => { R(2, 3, 22, 4, PLANK[2]); R(2, 3, 22, 1, PLANK[3]); R(2, 9, 22, 4, PLANK[2]); R(2, 9, 22, 1, PLANK[3]); for (const x of [4, 19]) R(x, 3, 3, 14, PLANK[1]); }, INK) },
  garden: { x: 1.8, y: 4.95, img: bed, x2: 5.35 },
  doghouse: { x: 6.5, y: 4.3, solid: [[6, 3]], img: sprite(26, 26, () => { for (let y = 3; y < 14; y++) { const w = (y - 2) * 1.05; for (let i = -w; i <= w; i++) R(13 + i, y, 1, 1, Math.abs(i) > w - 3 ? '#b8402f' : PLANK[2]); } planks(4, 13, 18, 11, PLANK); blob(13, 17, 4, 4, '#3a2118'); R(9, 17, 9, 7, '#3a2118'); ball(13, 19, 3, 3, ['#8a5a35', '#c98f55', '#eec28a']); R(12, 18, 1, 1, INK); R(15, 18, 1, 1, INK); R(13, 20, 2, 1, INK); }, INK) },
  windmill: { x: .45, y: 4, solid: [[0, 3]], img: [0, 1, 2].map(f => sprite(40, 60, () => { for (let y = 20; y < 58; y++) { const w = 3 + (y - 20) * .13; R(20 - w, y, w * 2, 1, y % 5 === 4 ? '#b9ae9c' : '#f3ebdb'); R(20 + w - 2, y, 2, 1, '#b9ae9c'); } ball(20, 20, 5, 5, ['#8c2a2a', '#b8402f', '#dc6a3e']); R(17, 50, 6, 8, '#5a2f1a'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + f * Math.PI / 6, X = Math.cos(a), Y = Math.sin(a); line(20, 20, 20 + X * 17, 20 + Y * 17, PLANK[0]); for (let q = 5; q < 17; q++) line(20 + X * q, 20 + Y * q, 20 + X * q - Y * 5, 20 + Y * q + X * 5, q % 4 ? '#fff6e0' : '#d5ccc0'); } }, INK)) },
  fountain: { x: 1.05, y: 5.95, solid: [[0, 5], [1, 5]], img: [0, 1].map(f => sprite(36, 32, () => { blob(17.5, 23, 16, 7, '#85808c'); blob(17.5, 21, 16, 7, '#c9c4c6'); blob(17.5, 21, 13, 5, '#4489d8'); blob(17.5, 20, 9, 3, '#7cc4ea'); R(16, 9, 4, 12, '#a39da6'); blob(17.5, 9, 6, 2, '#c9c4c6'); for (const d of [-1, 1]) for (let i = 0; i < 6; i++) R(17 + d * (i + 1), 4 + i * i * .4 + (f && i % 2), 2, 2, i % 2 ? '#dff5fc' : '#9fd8f0'); R(17, 2 + f, 2, 5, '#dff5fc'); }, INK)) },
};
// 前院物件清單：[{ img, x, y, flat, light }]，t 用來播動畫
function yard(style, t = 0) {
  const out = [];
  style.deco.forEach(id => { const q = ITEMS[id]; if (!q) return; const img = Array.isArray(q.img) ? q.img[Math.floor(t / 180) % q.img.length] : q.img; out.push({ img, x: q.x, y: q.y, flat: q.flat, light: q.light }); if (q.x2) out.push({ img, x: q.x2, y: q.y }); });
  return out;
}
const solid = style => style.deco.flatMap(id => (ITEMS[id] && ITEMS[id].solid) || []);
const chimney = style => { const f = FORMS[style.form]; return [3.5 + (f.chim[0] - f.w / 2) / 16, 4 - (f.h - f.chim[1]) / 16]; };
function preview(style) { // 佈置畫面裡的預覽圖
  const cv = document.createElement('canvas'); cv.width = 152; cv.height = 182;
  const g = cv.getContext('2d'), put = (img, x, y) => g.drawImage(img, Math.round(20 + x * 16 - img.width / 2), Math.round(78 + y * 16 - img.height));
  g.fillStyle = '#8fd0ea'; g.fillRect(0, 0, 152, 100); g.fillStyle = '#4fad37'; g.fillRect(0, 100, 152, 82);
  for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? '#43a035' : '#86d44a'; g.fillRect(Math.floor(hash(i, 1, 3) * 150), 102 + Math.floor(hash(i, 2, 3) * 78), 2, 1); }
  const list = yard(style); list.filter(q => q.flat).forEach(q => put(q.img, q.x, q.y));
  list.filter(q => !q.flat).concat({ img: body(style), x: 3.5, y: 4 }).sort((a, b) => a.y - b.y).forEach(q => put(q.img, q.x, q.y));
  return cv;
}
return { W: 7, H: 6, CATALOG, PARTS, basic, clean, has, body, yard, solid, chimney, preview };
})();

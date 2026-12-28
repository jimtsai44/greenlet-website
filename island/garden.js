/* 作物、稀有度、補貨和突變。想調整價格、時間或機率，改這裡就好。 */
const GARDEN = (() => {
'use strict';
const { sprite, R, ball, line, GREEN } = ART.tools, MIN = 60e3, HOUR = 60 * MIN, INK = '#2a1a1f';

/* ---------- 稀有度：odds 每次補貨有貨的機率, lo–hi 有貨時的數量 ---------- */
const RARITY = [
  { name: '普通', col: '#6b5a4a', odds: 1, lo: 20, hi: 40 },
  { name: '優良', col: '#2f6b24', odds: 1, lo: 8, hi: 16 },
  { name: '稀有', col: '#1f5fa0', odds: .6, lo: 4, hi: 8 },
  { name: '傳說', col: '#8a5600', odds: .25, lo: 2, hi: 4 },
  { name: '神話', col: '#7a3aa8', odds: .1, lo: 1, hi: 3 },
  { name: '神聖', col: '#a8281f', odds: .05, lo: 1, hi: 2 },
  { name: '稜彩', col: '#a02a74', odds: .02, lo: 1, hi: 1 },
  { name: '超凡', col: '#23233f', odds: .007, lo: 1, hi: 1 },
];
const RESTOCK = 5 * MIN; // 多久補貨一次

/* ---------- 作物：rare 稀有度, cost 種子價, grow 成長時間（土是濕的時候）, again 有寫的收成後會繼續結果, n 每次數量, price 單顆賣價 ---------- */
const CROPS = {
  radish:     { name: '蘿蔔',   rare: 0, cost: 5,    grow: 15 * MIN,  n: 1, price: 9 },
  lettuce:    { name: '萵苣',   rare: 0, cost: 10,   grow: 30 * MIN,  n: 1, price: 19 },
  carrot:     { name: '胡蘿蔔', rare: 0, cost: 15,   grow: 1 * HOUR,  n: 2, price: 16 },
  strawberry: { name: '草莓',   rare: 0, cost: 60,   grow: 2 * HOUR,  again: 90 * MIN, n: 2, price: 8 },
  corn:       { name: '玉米',   rare: 1, cost: 60,   grow: 8 * HOUR,  n: 2, price: 85 },
  blueberry:  { name: '藍莓',   rare: 1, cost: 150,  grow: 3 * HOUR,  again: 2 * HOUR, n: 3, price: 10 },
  pumpkin:    { name: '南瓜',   rare: 2, cost: 90,   grow: 12 * HOUR, n: 1, price: 280 },
  tomato:     { name: '番茄',   rare: 2, cost: 300,  grow: 4 * HOUR,  again: 3 * HOUR, n: 3, price: 20 },
  watermelon: { name: '西瓜',   rare: 3, cost: 500,  grow: 12 * HOUR, n: 1, price: 1400 },
  bamboo:     { name: '竹子',   rare: 3, cost: 800,  grow: 10 * HOUR, n: 2, price: 1100 },
  mushroom:   { name: '月光菇', rare: 4, cost: 2000, grow: 12 * HOUR, n: 1, price: 6000 },
  grape:      { name: '葡萄',   rare: 5, cost: 8000, grow: 8 * HOUR,  again: 4 * HOUR, n: 3, price: 250 },
  sunflower:  { name: '向日葵', rare: 5, cost: 15000, grow: 10 * HOUR, again: 5 * HOUR, n: 2, price: 600 },
  beanstalk:  { name: '魔豆',   rare: 6, cost: 60000, grow: 12 * HOUR, again: 6 * HOUR, n: 3, price: 1200 },
  starflower: { name: '星光花', rare: 7, cost: 250000, grow: 12 * HOUR, again: 6 * HOUR, n: 1, price: 12000 },
};
const TREES = {
  apple:  { name: '蘋果', rare: 1, cost: 120, grow: 4 * HOUR,  again: 2 * HOUR, n: 3, price: 30 },
  orange: { name: '橘子', rare: 2, cost: 200, grow: 8 * HOUR,  again: 4 * HOUR, n: 3, price: 45 },
  peach:  { name: '桃子', rare: 3, cost: 320, grow: 12 * HOUR, again: 6 * HOUR, n: 3, price: 70 },
};
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const block = () => Math.floor(Date.now() / RESTOCK);
function stock(k, { odds, lo, hi }) { // 用時間算出來的，所以家人同一時間看到的進貨一樣
  let s = 0; for (const ch of k) s = (s * 31 + ch.charCodeAt(0)) | 0;
  const b = block(); return ART.hash(b, s, 501) < odds ? lo + Math.floor(ART.hash(b, s, 502) * (hi - lo + 1)) : 0;
}

/* ---------- 突變：編號寫成「作物|大小|顏色|形狀」 ---------- */
const DROP = .05, INHERIT = .3; // 收成一株普通作物掉突變種子的機率；收成突變作物時再掉一顆的機率
const SIZE = { // w 重量是一般的幾倍, scale 畫多大
  mini:  { name: '迷你', odds: 40, w: [.35, .6], scale: .62 },
  giant: { name: '巨大', odds: 46, w: [1.6, 2.2], scale: 1.7 },
  titan: { name: '超巨大', odds: 14, w: [2.6, 3.4], scale: 2.5 },
};
const COLOR = { // x 價錢倍率
  frost:   { name: '冰霜', odds: 42, x: 3, pal: ['#23508c', '#4f9bd8', '#a6e0f7', '#f2fdff'] },
  shadow:  { name: '暗夜', odds: 32, x: 5, pal: ['#1d1030', '#4a2a78', '#8a55c4', '#dcb4ff'] },
  gold:    { name: '金色', odds: 20, x: 10, pal: ['#7a4a08', '#c98a12', '#f7c62f', '#fff3a0'] },
  rainbow: { name: '彩虹', odds: 6, x: 25 },
};
const SHAPE = {
  twin:   { name: '雙胞', odds: 45, x: 2 },
  square: { name: '方形', odds: 30, x: 3 },
  heart:  { name: '愛心', odds: 18, x: 5 },
  star:   { name: '星形', odds: 7, x: 9 },
};
const TRAITS = { ...SIZE, ...COLOR, ...SHAPE };
const STD = { radish: .2, lettuce: .5, carrot: .25, strawberry: .03, corn: .4, blueberry: .02, pumpkin: 6, tomato: .2, watermelon: 8, bamboo: 3, mushroom: .3, grape: .6, sunflower: 1.2, beanstalk: 2, starflower: .8 }; // 一般重量（公斤）
const known = {};
function parse(id) { // 看不懂的一律回傳 null
  if (typeof id !== 'string' || id.length > 60) return null; if (has(known, id)) return known[id];
  const [k, s, c, f, more] = id.split('|'), ok = (o, v) => v === '' || (v !== undefined && has(o, v));
  if (more !== undefined || !has(CROPS, k) || !ok(SIZE, s) || !ok(COLOR, c) || !ok(SHAPE, f) || !(s || c || f)) return null;
  return known[id] = { k, s, c, f };
}
const join = o => [o.k, o.s, o.c, o.f].join('|');
function draw(set) { let n = Math.random() * Object.values(set).reduce((a, d) => a + d.odds, 0); for (const k in set) if ((n -= set[k].odds) < 0) return k; return Object.keys(set)[0]; }
function roll(k) { // 新的突變：至少一種變化，運氣好會同時有兩三種
  const o = { k, s: '', c: '', f: '' };
  while (!(o.s || o.c || o.f)) { if (Math.random() < .4) o.s = draw(SIZE); if (Math.random() < .3) o.c = draw(COLOR); if (Math.random() < .25) o.f = draw(SHAPE); }
  return join(o);
}
function breed(id) { // 突變作物的下一代：多半一樣，有時再多一種或換一種變化
  const o = { ...parse(id) }; if (Math.random() < .35) { const [p, set] = [['s', SIZE], ['c', COLOR], ['f', SHAPE]][Math.floor(Math.random() * 3)]; o[p] = draw(set); }
  return join(o);
}
const weigh = id => { const { s } = parse(id), [a, b] = s ? SIZE[s].w : [.85, 1.2]; return Math.round((a + Math.random() * (b - a)) * 100) / 100; };
const name = id => { const { k, s, c, f } = parse(id); return [s, c, f].filter(Boolean).map(t => TRAITS[t].name).join('') + CROPS[k].name; };
// 價錢 = 一株的賣價 × 重量倍率的平方 × 顏色倍率 × 形狀倍率。迷你的反過來，越輕越值錢
function value(id, w) {
  const { k, s, c, f } = parse(id), d = CROPS[k], size = s === 'mini' ? 1 / w : w * w;
  return Math.max(1, Math.round(d.price * d.n * size * (c ? COLOR[c].x : 1) * (f ? SHAPE[f].x : 1)));
}
const kilos = (id, w) => { const n = STD[parse(id).k] * w; return n < 1 ? `${Math.max(1, Math.round(n * 1000))} 公克` : `${n.toFixed(1)} 公斤`; };

/* ---------- 突變的樣子 ---------- */
const PAL = { radish: ['#a79aa0', '#d8cfcb', '#f6f1e6', '#ffffff'], lettuce: ['#2f7d2f', '#5dac38', '#8fd04a', '#c9ef7c'], carrot: ['#96401a', '#cf641e', '#f08c2c', '#ffc05a'], strawberry: ['#7d1626', '#bb2331', '#e63f3c', '#ff9a7a'], corn: ['#a8681a', '#dba02a', '#f6cc3f', '#fff08a'], blueberry: ['#1f2a66', '#35489c', '#5a78cf', '#a9c4f5'], pumpkin: ['#96401a', '#cf641e', '#f08c2c', '#ffc05a'], tomato: ['#7d1626', '#bb2331', '#e63f3c', '#ff9a7a'], watermelon: ['#14502a', '#2f8a3a', '#6cbf4a', '#b6e67a'], bamboo: ['#2f6b2a', '#57a03a', '#96cf55', '#d3f08c'], mushroom: ['#3f3a78', '#6a68b8', '#a9b4ee', '#eef2ff'], grape: ['#3d1a56', '#6a2f8c', '#9a55c0', '#d8a0ec'], sunflower: ['#a8641a', '#e09a1c', '#ffc928', '#fff08a'], beanstalk: ['#0f5a3c', '#1f9a5a', '#4fd880', '#c0ffb8'], starflower: ['#3a4ab0', '#7a8cf0', '#c8d4ff', '#ffffff'] };
const memo = {}, keep = (key, make) => memo[key] || (memo[key] = make());
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function hsl(h, l) { const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - .8 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
function tint(im, color) { // 換顏色：保留明暗和黑色外框
  if (!color) return im;
  const cv = canvas(im.width, im.height), q = cv.getContext('2d'); q.drawImage(im, 0, 0);
  const data = q.getImageData(0, 0, cv.width, cv.height), d = data.data, pal = color !== 'rainbow' && COLOR[color].pal.map(rgb);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; if (l < .17) continue;
    const x = i / 4 % cv.width, y = Math.floor(i / 4 / cv.width), v = pal ? pal[l < .36 ? 0 : l < .56 ? 1 : l < .78 ? 2 : 3] : hsl(((x + y) / 13) % 1, .32 + l * .5);
    [d[i], d[i + 1], d[i + 2]] = v;
  }
  q.putImageData(data, 0, 0); return cv;
}
function zoom(im, n) { if (n === 1) return im; const cv = canvas(Math.max(6, Math.round(im.width * n)), Math.max(6, Math.round(im.height * n))), q = cv.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(im, 0, 0, cv.width, cv.height); return cv; }
function shaped(k, f) {
  if (!f) return ART.produce(k);
  if (f === 'twin') { const im = ART.produce(k), cv = canvas(24, 17), q = cv.getContext('2d'); q.drawImage(im, 8, 0); q.drawImage(im, 0, 1); return cv; }
  const p = PAL[k], inside = {
    square: (x, y) => Math.abs(x) < .92 && Math.abs(y) < .92,
    heart: (x, y) => { const a = x * 1.18, b = -y * 1.15 + .12; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0; },
    star: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, -y), t = Math.abs(((a / (Math.PI * .4)) % 1 + 1.5) % 1 - .5) * 2; return r < .5 + (1 - t) * .56; },
  }[f];
  return sprite(20, 21, () => {
    for (let y = 0; y < 17; y++) for (let x = 0; x < 18; x++) { const u = (x - 8.5) / 8, v = (y - 8.5) / 8; if (!inside(u, v)) continue; const l = -u * .5 - v * .6 + (k === 'watermelon' && x % 5 < 2 ? -.5 : k === 'corn' && (x + y) % 2 ? -.3 : 0); R(x + 1, y + 3, 1, 1, p[l > .45 ? 3 : l > -.15 ? 2 : l > -.6 ? 1 : 0]); }
    R(9, 1, 2, 4, GREEN[1]); R(5, 2, 4, 2, GREEN[3]); R(11, 2, 4, 2, GREEN[2]);
  }, INK);
}
const pic = id => keep('p' + id, () => { const { k, s, c, f } = parse(id); return zoom(tint(shaped(k, f), c), s ? SIZE[s].scale : 1); });
const icon = id => keep('i' + id, () => { const { k, c, f } = parse(id); return tint(shaped(k, f), c).toDataURL(); });
const plant = (id, stage) => keep('c' + id + stage, () => { const { k, s, c } = parse(id); return zoom(tint(ART.crop(k, Math.min(3, stage)), c), stage < 2 ? 1 : s === 'mini' ? .75 : s ? 1.25 : 1); });
return { RARITY, RESTOCK, CROPS, TREES, block, stock, DROP, INHERIT, SIZE, COLOR, SHAPE, TRAITS, parse, roll, breed, weigh, name, value, kilos, pic, icon, plant, PAL };
})();

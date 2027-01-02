/* 作物、稀有度、補貨和突變。想調整價格、時間或機率，改這裡就好。 */
const GARDEN = (() => {
'use strict';
const { sprite, R, ball, line, GREEN } = ART.tools, MIN = 60e3, HOUR = 60 * MIN, INK = '#2a1a1f';

/* ---------- 稀有度：odds 每次補貨有貨的機率, lo–hi 有貨時的數量 ---------- */
const RARITY = [
  { name: L('普通'), col: '#6b5a4a', odds: 1, lo: 20, hi: 40 },
  { name: L('優良'), col: '#2f6b24', odds: 1, lo: 8, hi: 16 },
  { name: L('稀有'), col: '#1f5fa0', odds: .6, lo: 4, hi: 8 },
  { name: L('傳說'), col: '#8a5600', odds: .25, lo: 2, hi: 4 },
  { name: L('神話'), col: '#7a3aa8', odds: .1, lo: 1, hi: 3 },
  { name: L('神聖'), col: '#a8281f', odds: .05, lo: 1, hi: 2 },
  { name: L('稜彩'), col: '#a02a74', odds: .02, lo: 1, hi: 1 },
  { name: L('超凡'), col: '#23233f', odds: .007, lo: 1, hi: 1 },
  { name: L('夢幻'), col: '#0f6a78', odds: .5, lo: 1, hi: 1 }, // 只有獅身人面像小店賣
];
const RESTOCK = 30 * MIN, MORE = 3, TICK = 5 * MIN; // 多久補貨一次；每次進貨是下面寫的幾倍。TICK 是資料庫安全規則認得的時間，跟 database.rules.json 一樣，不能自己改

/* ---------- 作物：rare 稀有度, cost 種子價, grow 成長時間（土是濕的時候）, again 有寫的收成後會繼續結果, n 每次數量, times 最多可以採收幾次, price 單顆賣價, base 調整前的賣價（成就獎金照這個算）, was 改成單次採收前的價值（旅行商人的種子照這個算） ---------- */
const CROPS = {
  radish:     { name: L('蘿蔔'),   rare: 0, cost: 5,    grow: 15 * MIN,  n: 1, price: 9 },
  lettuce:    { name: L('萵苣'),   rare: 0, cost: 10,   grow: 30 * MIN,  n: 1, price: 19 },
  carrot:     { name: L('胡蘿蔔'), rare: 0, cost: 15,   grow: 1 * HOUR,  n: 2, price: 16 },
  strawberry: { name: L('草莓'),   rare: 0, cost: 60,   grow: 2 * HOUR,  again: 90 * MIN, n: 3, times: 4, base: 8, price: 16 },
  pepper:     { name: L('辣椒'),   rare: 1, cost: 130,  grow: 4 * HOUR,  again: 150 * MIN, n: 3, times: 5, base: 13, price: 26 },
  corn:       { name: L('玉米'),   rare: 1, cost: 60,   grow: 8 * HOUR,  n: 2, price: 85 },
  blueberry:  { name: L('藍莓'),   rare: 1, cost: 150,  grow: 3 * HOUR,  again: 2 * HOUR, n: 3, times: 6, base: 10, price: 20 },
  pumpkin:    { name: L('南瓜'),   rare: 2, cost: 90,   grow: 12 * HOUR, n: 1, price: 280 },
  tomato:     { name: L('番茄'),   rare: 2, cost: 300,  grow: 4 * HOUR,  again: 3 * HOUR, n: 3, times: 6, base: 20, price: 40 },
  asparagus:  { name: L('蘆筍'),   rare: 2, cost: 240,  grow: 6 * HOUR,  again: 3 * HOUR, n: 3, times: 6, base: 19, price: 38 },
  watermelon: { name: L('西瓜'),   rare: 3, cost: 500,  grow: 12 * HOUR, n: 1, price: 1400 },
  bamboo:     { name: L('竹子'),   rare: 3, cost: 800,  grow: 10 * HOUR, n: 2, price: 1100 },
  goldcactus: { name: L('金鯱仙人掌'), rare: 3, cost: 600, grow: 14 * HOUR, n: 1, price: 1650 },
  pearcactus: { name: L('梨果仙人掌'), rare: 3, cost: 1500, grow: 10 * HOUR, again: 5 * HOUR, n: 3, times: 6, base: 110, price: 220 },
  mushroom:   { name: L('月光菇'), rare: 4, cost: 2000, grow: 12 * HOUR, n: 1, price: 6000 },
  redrose:    { name: L('玫瑰花'), rare: 4, cost: 4000, grow: 10 * HOUR, again: 5 * HOUR, n: 3, times: 8, base: 200, price: 375 },
  glowshroom: { name: L('螢光菇'), rare: 5, cost: 6000, grow: 12 * HOUR, n: 1, price: 11000 },
  grape:      { name: L('葡萄'),   rare: 5, cost: 8000, grow: 8 * HOUR,  again: 4 * HOUR, n: 3, times: 10, base: 250, price: 500 },
  sunflower:  { name: L('向日葵'), rare: 5, cost: 15000, grow: 10 * HOUR, again: 5 * HOUR, n: 3, times: 13, base: 400, price: 770 },
  beanstalk:  { name: L('魔豆'),   rare: 6, cost: 60000, grow: 12 * HOUR, again: 6 * HOUR, n: 3, times: 15, base: 1200, price: 2400 },
  starflower: { name: L('星光花'), rare: 7, cost: 250000, grow: 48 * HOUR, n: 1, was: 36000, base: 4000, price: 75000 },
  anthurium:  { name: L('火鶴花'), rare: 6, cost: 45000, grow: 10 * HOUR, again: 5 * HOUR, n: 3, times: 15, base: 900, price: 1800 },
  datura:     { name: L('曼陀羅'), rare: 6, cost: 75000, grow: 12 * HOUR, again: 6 * HOUR, n: 3, times: 15, base: 1500, price: 3000 },
  truffle:    { name: L('黑松露'), rare: 6, cost: 90000, grow: 16 * HOUR, again: 8 * HOUR, n: 2, times: 15, base: 2700, price: 5400 },
  saffron:    { name: L('番紅花'), rare: 6, cost: 110000, grow: 12 * HOUR, again: 6 * HOUR, n: 5, times: 15, base: 1250, price: 2500 },
  phoenix:    { name: L('鳳凰花'), rare: 7, cost: 300000, grow: 52 * HOUR, n: 1, was: 43200, base: 4800, price: 90000 },
  moonorchid: { name: L('月光蘭'), rare: 7, cost: 350000, grow: 56 * HOUR, n: 1, was: 49200, base: 8200, price: 105000 },
  dragonfruit: { name: L('龍鱗果'), rare: 7, cost: 420000, grow: 60 * HOUR, n: 1, was: 56700, base: 6300, price: 126000 },
  dreamlotus: { name: L('幻夢蓮'), rare: 7, cost: 500000, grow: 66 * HOUR, n: 1, was: 67500, base: 7500, price: 150000 },
  mermaidtear: { name: L('人魚淚'), rare: 7, cost: 680000, grow: 72 * HOUR, n: 1, was: 81000, base: 9000, price: 204000 },
  cloudpeach: { name: L('雲綿桃'), rare: 8, cost: 900000, grow: 78 * HOUR, n: 1, was: 108000, base: 10000, price: 270000 },
  aurorapear: { name: L('極光梨'), rare: 8, cost: 1100000, grow: 84 * HOUR, n: 1, was: 132000, base: 11000, price: 330000 },
  galaxyberry: { name: L('星河莓'), rare: 8, cost: 1300000, grow: 90 * HOUR, n: 1, was: 156000, base: 12000, price: 390000 },
  dewmelon:   { name: L('月露瓜'), rare: 8, cost: 1600000, grow: 96 * HOUR, n: 1, was: 192000, base: 13000, price: 480000 },
  rainbowfig: { name: L('彩虹無花果'), rare: 8, cost: 2000000, grow: 108 * HOUR, n: 1, was: 240000, base: 15000, price: 600000 },
};
const TREES = {
  apple:  { name: L('蘋果'), rare: 1, cost: 120, grow: 4 * HOUR,  again: 2 * HOUR, n: 3, times: 10, price: 30 },
  orange: { name: L('橘子'), rare: 2, cost: 200, grow: 8 * HOUR,  again: 4 * HOUR, n: 3, times: 10, price: 45 },
  peach:  { name: L('桃子'), rare: 3, cost: 320, grow: 12 * HOUR, again: 6 * HOUR, n: 3, times: 10, price: 70 },
  banana: { name: L('香蕉'), rare: 3, cost: 400, grow: 12 * HOUR, again: 5 * HOUR, n: 3, times: 10, price: 65 },
  kiwifruit: { name: L('奇異果'), rare: 4, cost: 800, grow: 12 * HOUR, again: 6 * HOUR, n: 3, times: 10, price: 100 },
  durian: { name: L('榴槤'), rare: 6, cost: 120000, grow: 16 * HOUR, again: 8 * HOUR, n: 3, times: 10, base: 1100, price: 7200 },
};
const ALL = { ...CROPS, ...TREES };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const tick = () => Math.floor((typeof NET === 'undefined' ? Date.now() : NET.serverNow()) / TICK), SLOTS = RESTOCK / TICK, block = () => Math.floor(tick() / SLOTS); // 用伺服器的時間，手機時間不準也會一起補貨
function stock(k, { odds, lo, hi, exact }) { // exact：就是這個數量，不用再乘
  if (!exact) { lo *= MORE; hi *= MORE; }
  // 用時間算出來的，所以家人同一時間看到的進貨一樣
  let s = 0; for (const ch of k) s = (s * 31 + ch.charCodeAt(0)) | 0;
  const b = block(); return ART.hash(b, s, 501) < odds ? lo + Math.floor(ART.hash(b, s, 502) * (hi - lo + 1)) : 0;
}

/* ---------- 突變：編號寫成「作物|大小|顏色|形狀|金屬.寒冰.烈焰.聖光.轟雷」，沒有的留空 ---------- */
const DROP = .1, INHERIT = .1; // 收成一株普通作物，掉隨機突變種子的機率；收成突變作物，掉同一種突變種子的機率
const SIZE = { // w 重量是一般的幾倍, scale 畫多大
  mini:  { name: L('迷你'), odds: 40, w: [.35, .6], scale: .62 },
  giant: { name: L('巨大'), odds: 46, w: [1.6, 2.2], scale: 1.7 },
  titan: { name: L('超巨大'), odds: 14, w: [2.6, 3.4], scale: 2.5 },
};
const COLOR = { // x 價錢倍率
  jade:   { name: L('翡翠'), x: 2, pal: ['#0f5a48', '#1f9a76', '#5fd8a8', '#d0ffe6'] },
  azure:  { name: L('天藍'), x: 2, pal: ['#1f4f9a', '#3f86d8', '#7fc0f8', '#d8f0ff'] },
  violet: { name: L('紫晶'), x: 3, pal: ['#4a1f80', '#7d3fc0', '#b07aec', '#ecd4ff'] },
  rose:   { name: L('玫瑰'), x: 2, pal: ['#8a1f52', '#cf3f80', '#f57aac', '#ffd0e4'] },
  coral:  { name: L('珊瑚'), x: 2, pal: ['#a03a30', '#e0644c', '#ff9478', '#ffd8c4'] },
  lemon:  { name: L('檸檬'), x: 2, pal: ['#8a8010', '#c8c020', '#eeec4a', '#fdffc0'] },
  snow:   { name: L('雪白'), x: 3, pal: ['#8f93a8', '#c4c8d6', '#eceef4', '#ffffff'] },
  mint:   { name: L('薄荷'), x: 2, pal: ['#3f8f80', '#6fc8b4', '#a8ecd8', '#ecfff8'] },
  choco:  { name: L('巧克力'), x: 2, pal: ['#3a1c10', '#6a3a22', '#96603c', '#d0a078'] },
  ink:    { name: L('墨黑'), x: 3, pal: ['#23232c', '#3c3c4a', '#5c5c70', '#a8a8c0'] },
  peachy: { name: L('蜜桃'), x: 2, pal: ['#b0604a', '#e89a78', '#ffc4a4', '#fff0e0'] },
  ruby:   { name: L('赤紅'), x: 2, pal: ['#6a0f1c', '#b01c2c', '#ec3c44', '#ff9c94'] },
  teal:   { name: L('孔雀'), x: 3, pal: ['#0c4458', '#14788c', '#2cb4c0', '#a0f0ec'] },
  lilac:  { name: L('丁香'), x: 2, pal: ['#6a5a9a', '#9c8ad0', '#ccbcf4', '#f4ecff'] },
  amber:  { name: L('琥珀'), x: 2, pal: ['#7a3a08', '#b8641a', '#ec9a3a', '#ffdc9c'] },
  shadow: { name: L('暗夜'), x: 5, pal: ['#1d1030', '#4a2a78', '#8a55c4', '#dcb4ff'] },
};
const SHAPE = {
  twin:   { name: L('雙胞'), odds: 45, x: 2 },
  square: { name: L('方形'), odds: 30, x: 3 },
  round:  { name: L('甜甜圈'), odds: 26, x: 3 },
  gem:    { name: L('菱形'), odds: 24, x: 3 },
  cloud:  { name: L('雲朵'), odds: 22, x: 4 },
  heart:  { name: L('愛心'), odds: 18, x: 5 },
  moon:   { name: L('月牙'), odds: 14, x: 6 },
  cat:    { name: L('貓耳'), odds: 12, x: 6 },
  star:   { name: L('星形'), odds: 7, x: 9 },
};
const METAL = { silver: { name: L('銀色'), x: 5, pal: ['#55606e', '#8d9aa8', '#c6d2dc', '#ffffff'] }, gold: { name: L('金色'), x: 10, pal: ['#7a4a08', '#c98a12', '#f7c62f', '#fff3a0'] }, rainbow: { name: L('彩虹'), x: 25 } }; // 後面的會蓋過前面的
const MAGIC = { ice: { name: L('寒冰'), x: 4 }, fire: { name: L('烈焰'), x: 4 }, holy: { name: L('聖光'), x: 14 }, bolt: { name: L('轟雷'), x: 10 } }; // 這四種可以同時有。轟雷只有被雷打中，或月靈用轟雷能量工作時才會出現
const TRAITS = { ...SIZE, ...COLOR, ...SHAPE, ...METAL, ...MAGIC };
const TYPES = { color: L('變色'), shape: L('變形'), silver: L('銀'), gold: L('金'), rainbow: L('彩虹'), ice: L('寒冰'), fire: L('烈焰'), holy: L('聖光'), bolt: L('轟雷') };
// 每種作物各有 21 種突變：8 種顏色、3 種大小、3 種形狀，加上銀、金、彩虹、寒冰、烈焰、聖光、轟雷
const OWN = {
  radish:     ['jade azure violet ruby lemon ink teal shadow', 'heart twin moon'],
  lettuce:    ['azure violet rose coral lemon snow ruby shadow', 'cloud heart round'],
  carrot:     ['violet ruby snow lemon jade rose ink shadow', 'twin star gem'],
  strawberry: ['snow peachy lemon azure violet choco mint shadow', 'heart star cat'],
  corn:       ['azure ruby violet snow jade rose ink shadow', 'twin square star'],
  blueberry:  ['rose snow mint amber ruby lemon peachy shadow', 'round cloud moon'],
  pumpkin:    ['snow jade azure violet ink rose teal shadow', 'square cat heart'],
  tomato:     ['lemon choco violet jade azure peachy ink shadow', 'square heart star'],
  watermelon: ['lemon ruby ink snow violet azure amber shadow', 'square gem heart'],
  bamboo:     ['violet amber snow teal rose lemon ink shadow', 'twin gem moon'],
  mushroom:   ['ruby amber jade rose teal lemon coral shadow', 'cloud cat star'],
  grape:      ['jade ruby azure snow amber rose teal shadow', 'gem heart moon'],
  sunflower:  ['ruby violet snow azure rose choco teal shadow', 'round heart star'],
  beanstalk:  ['azure violet amber rose snow lemon ruby shadow', 'moon twin cloud'],
  starflower: ['rose jade amber ruby teal lilac coral shadow', 'star moon cat'],
  apple:      ['jade lemon violet azure snow ink teal shadow', 'heart square cat'],
  orange:     ['ruby jade violet azure snow rose choco shadow', 'round star square'],
  peach:      ['ruby jade violet azure snow amber mint shadow', 'heart moon cloud'],
  pepper:     ['jade lemon violet azure snow choco ink shadow', 'twin heart moon'],
  asparagus:  ['violet snow rose lemon azure amber ink shadow', 'twin gem star'],
  goldcactus: ['rose azure violet snow coral teal ink shadow', 'round star heart'],
  pearcactus: ['lemon jade azure snow coral amber ink shadow', 'cat twin cloud'],
  redrose:    ['snow lemon peachy azure violet lilac ink shadow', 'heart moon star'],
  glowshroom: ['ruby amber rose azure violet lemon coral shadow', 'cloud cat gem'],
  banana:     ['ruby jade azure violet rose choco snow shadow', 'moon twin heart'],
  kiwifruit:  ['lemon ruby azure violet rose snow amber shadow', 'round heart square'],
  anthurium:  ['snow peachy violet jade choco lilac lemon shadow', 'heart twin star'],
  datura:     ['rose azure lemon ruby jade coral amber shadow', 'star moon cloud'],
  truffle:    ['snow ruby amber violet teal rose azure shadow', 'gem heart square'],
  saffron:    ['rose snow azure ruby lemon teal coral shadow', 'star round twin'],
  phoenix:    ['azure violet snow jade rose lemon teal shadow', 'star heart cat'],
  moonorchid: ['rose violet lemon mint coral ruby amber shadow', 'moon star cat'],
  dragonfruit: ['ruby violet amber azure snow rose ink shadow', 'gem cat moon'],
  dreamlotus: ['azure jade lemon ruby snow teal amber shadow', 'round star cloud'],
  mermaidtear: ['rose violet lemon coral ruby snow jade shadow', 'gem moon heart'],
  cloudpeach: ['azure violet lemon mint ruby amber teal shadow', 'cloud heart round'],
  aurorapear: ['rose violet lemon ruby snow amber azure shadow', 'star twin moon'],
  galaxyberry: ['rose jade lemon ruby snow teal coral shadow', 'star gem heart'],
  dewmelon:   ['rose violet lemon jade ruby coral azure shadow', 'moon round square'],
  rainbowfig: ['azure jade snow ruby choco amber teal shadow', 'gem cat star'],
  durian:     ['ruby jade violet azure snow choco amber shadow', 'heart star round'],
};
for (const k in OWN) OWN[k] = { color: OWN[k][0].split(' '), form: OWN[k][1].split(' ') };
const LIST = Object.fromEntries(Object.entries(OWN).map(([k, o]) => [k, [...o.color, ...Object.keys(SIZE), ...o.form, ...Object.keys(METAL), ...Object.keys(MAGIC)]]));
const STD = { radish: .2, lettuce: .5, carrot: .25, strawberry: .03, corn: .4, blueberry: .02, pumpkin: 6, tomato: .2, watermelon: 8, bamboo: 3, mushroom: .3, grape: .6, sunflower: 1.2, beanstalk: 2, starflower: .8, apple: .25, orange: .2, peach: .25, pepper: .03, asparagus: .15, goldcactus: 5, pearcactus: .15, redrose: .05, glowshroom: .25, banana: .15, kiwifruit: .1, anthurium: .06, datura: .08, truffle: .3, saffron: .02, phoenix: .4, moonorchid: .12, dragonfruit: 1.5, dreamlotus: .5, mermaidtear: .1, cloudpeach: .3, aurorapear: .4, galaxyberry: .1, dewmelon: 5, rainbowfig: .2, durian: 3 }; // 一般重量（公斤）
const OLD = { frost: ['', 'ice'], gold: ['gold'], rainbow: ['rainbow'] }; // 舊版的冰霜、金色、彩虹放在顏色那一格
const known = new Map();
function parse(id) { // 看不懂的一律回傳 null
  if (typeof id !== 'string' || id.length > 80) return null; if (known.has(id)) return known.get(id);
  let [k, s, c, f, e = '', more] = id.split('|'); const ok = (o, v) => v === '' || (v !== undefined && has(o, v)), list = e ? e.split('.') : [];
  if (c !== undefined && has(OLD, c)) { const [m, g] = OLD[c]; list.push(m || g); c = ''; }
  if (more !== undefined || !has(ALL, k) || !ok(SIZE, s) || !ok(COLOR, c) || !ok(SHAPE, f) || !list.every(t => has(METAL, t) || has(MAGIC, t)) || !(s || c || f || list.length)) return null;
  const o = { k, s, c, f, m: Object.keys(METAL).filter(t => list.includes(t)).pop() || '', g: Object.keys(MAGIC).filter(t => list.includes(t)) }; known.set(id, o); return o;
}
const join = o => [o.k, o.s, o.c, o.f, [o.m, ...o.g].filter(Boolean).join('.')].join('|');
const fix = id => { const o = parse(id); return o ? join(o) : ''; }; // 舊編號換成新的寫法
const traits = id => { const o = parse(id); return o ? [o.s, o.m, ...o.g, o.c, o.f].filter(Boolean) : []; };
const typeOf = t => has(COLOR, t) ? 'color' : has(SIZE, t) || has(SHAPE, t) ? 'shape' : t;
const types = id => [...new Set(traits(id).map(typeOf))];
const one = a => a[Math.floor(Math.random() * a.length)];
function draw(set, keys = Object.keys(set)) { let n = Math.random() * keys.reduce((a, k) => a + set[k].odds, 0); for (const k of keys) if ((n -= set[k].odds) < 0) return k; return keys[0]; }
// 在一株作物上再疊一種突變。k 作物, id 現在的突變（沒有就空白）, type 哪一類, size 指定大小。那一格已經有了就不變
function add(k, id, type, size) {
  const o = id && parse(id) ? { ...parse(id) } : { k, s: '', c: '', f: '', m: '', g: [] }, rank = Object.keys(METAL);
  if (type === 'color') { if (o.c) return id; o.c = one(OWN[k].color); }
  else if (type === 'shape') { if (o.s && o.f) return id; if (!o.s && (o.f || size || Math.random() < .5)) o.s = size || draw(SIZE); else o.f = draw(SHAPE, OWN[k].form); }
  else if (has(METAL, type)) { if (rank.indexOf(type) <= rank.indexOf(o.m)) return id; o.m = type; }
  else { if (o.g.includes(type)) return id; o.g = Object.keys(MAGIC).filter(t => t === type || o.g.includes(t)); }
  return join(o);
}
const only = (k, t) => join({ k, s: has(SIZE, t) ? t : '', c: has(COLOR, t) ? t : '', f: has(SHAPE, t) ? t : '', m: has(METAL, t) ? t : '', g: has(MAGIC, t) ? [t] : [] }); // 只有一種突變的樣子，圖鑑用
const LUCK = { color: { odds: 40 }, shape: { odds: 36 }, silver: { odds: 8 }, ice: { odds: 5 }, fire: { odds: 5 }, gold: { odds: 4 }, rainbow: { odds: 1 }, holy: { odds: 1 } };
function roll(k) { let id = add(k, '', draw(LUCK)); while (Math.random() < .2) id = add(k, id, draw(LUCK)); return id; } // 普通作物掉的種子：隨機一種突變，運氣好會有兩三種

/* ---------- 環境：作物生長時，身邊的狀況會造成突變。
   數字是「從種下到成熟都處在這個狀況」時，出現那一類突變的機率；只遇到一半時間，機率就是一半 ---------- */
const FACTORS = {
  sun:   { name: L('大晴天'), tip: L('白天沒有下雨'), odds: { color: .07, gold: .012, holy: .004 } },
  night: { name: L('夜晚'), tip: L('島上天黑的時候'), odds: { silver: .025, ice: .025, color: .03 } },
  rain:  { name: L('下雨'), tip: L('下小雨或大雨，下得越多越容易'), odds: { shape: .5, color: .3, rainbow: .03, ice: .1 } },
  storm: { name: L('打雷'), tip: L('下大雨會打雷'), odds: { silver: .6, gold: .25, holy: .2 } },
  snowfall: { name: L('下雪'), tip: L('雪地高原不會下雨，別的地方下雨時，這裡會下雪'), odds: { ice: .3, silver: .06, color: .1 } },
  // 地形：odds 是地形本身帶來的突變，mul 是把其他原因的機率變成幾倍
  lawn:     { name: L('草原'), tip: L('一般的草地，比較容易變色'), odds: { color: .08 }, mul: { color: 1.3 }, easy: L('變色') },
  desert:   { name: L('沙漠'), tip: L('小鎮東北邊的沙漠，很容易變成烈焰和金，很難變成寒冰'), odds: { fire: .12, gold: .02 }, mul: { fire: 3, gold: 2, shape: .7, ice: .2 }, easy: L('烈焰、金') },
  snowland: { name: L('雪原'), tip: L('左上角的雪地高原，很容易變成寒冰和銀，很難變成烈焰'), odds: { ice: .14, silver: .05 }, mul: { ice: 3, silver: 2, color: .7, fire: .2 }, easy: L('寒冰、銀') },
  shore:    { name: L('水邊'), tip: L('離河、湖或海 3 格以內，比較容易變形和變成彩虹'), odds: { shape: .12, rainbow: .006 }, mul: { shape: 1.6, rainbow: 3, fire: .5 }, easy: L('變形、彩虹') },
  dry:   { name: L('沒澆水'), tip: L('土是乾的'), odds: { shape: .1, fire: .02 }, size: 'mini' },
  fire:  { name: L('旁邊有營火'), tip: L('離營火 3 格以內'), odds: { fire: .16, color: .04 } },
  // 突變道具：只影響周圍 1 格的作物。同一種擺再多個，效果都一樣
  prism:      { name: L('彩虹稜鏡'), tip: L('放在作物旁邊 1 格'), odds: { rainbow: .06, color: .2 } },
  icebox:     { name: L('冰晶座'), tip: L('放在作物旁邊 1 格'), odds: { ice: .3 } },
  brazier:    { name: L('小火盆'), tip: L('放在作物旁邊 1 格'), odds: { fire: .3 } },
  pinwheel:   { name: L('造型風車'), tip: L('放在作物旁邊 1 格'), odds: { shape: .4 } },
  moonmirror: { name: L('月光鏡'), tip: L('放在作物旁邊 1 格'), odds: { silver: .2, gold: .07 } },
  starlamp:   { name: L('星光燈'), tip: L('放在作物旁邊 1 格'), odds: { holy: .08 } },
  boltrod:    { name: L('避雷針'), tip: L('放在作物旁邊 1 格，打雷時會打中旁邊的作物'), odds: {} },
  hive:       { name: L('蜜蜂箱'), tip: L('放在作物周圍 3 格內，配種成功的機率變成 4 倍'), odds: {} },
  // 月靈用這種能量工作的時候才有，跟突變道具差不多
  moon_color: { name: L('月靈的能量'), moon: true, odds: { color: .2 } },
  moon_shape: { name: L('月靈的能量'), moon: true, odds: { shape: .4 } },
  moon_ice: { name: L('月靈的能量'), moon: true, odds: { ice: .3 } },
  moon_fire: { name: L('月靈的能量'), moon: true, odds: { fire: .3 } },
  moon_silver: { name: L('月靈的能量'), moon: true, odds: { silver: .2 } },
  moon_gold: { name: L('月靈的能量'), moon: true, odds: { gold: .07 } },
  moon_bolt: { name: L('月靈的能量'), moon: true, odds: { bolt: .07 } },
  long:  { name: L('長滿 24 小時'), tip: L('只有成長時間超過 24 小時的作物才有。長滿 24 小時的時候，有三成機會多一種突變'), odds: Object.fromEntries(Object.entries(LUCK).map(([t, q]) => [t, q.odds / 100])) },
  grow:  { name: L('快長肥料'), odds: { shape: .1 }, size: 'giant' },
  dye:   { name: L('彩色肥料'), odds: { color: .5, rainbow: .012 } },
  frost: { name: L('冰霜肥料'), odds: { ice: .35 } },
  ember: { name: L('火炭肥料'), odds: { fire: .35 } },
  shine: { name: L('閃亮肥料'), odds: { silver: .2, gold: .06, rainbow: .008 } },
  puff:  { name: L('鼓鼓肥料'), odds: { shape: .6 }, size: 'giant' },
  spiral: { name: L('螺旋肥料'), odds: { shape: .9, color: .2 } },
  coral: { name: L('珊瑚肥料'), odds: { color: .8, rainbow: .035 } },
  spike: { name: L('火刺肥料'), odds: { fire: .7, color: .1 } },
  volt:  { name: L('雷電肥料'), odds: { silver: .5, gold: .18, holy: .03 } },
  deep:  { name: L('深海燈油'), odds: { holy: .12, ice: .2 } },
  // 高級肥料：在肥料熔煉爐裡做
  swift: { name: L('高級快長肥料'), odds: { shape: .5, color: .3 }, size: 'giant' },
  golden: { name: L('高級黃金肥料'), odds: { gold: .5, silver: .5 } },
  prismatic: { name: L('高級彩虹肥料'), odds: { rainbow: .3, color: .8 } },
  sacred: { name: L('高級聖光肥料'), odds: { holy: .35, rainbow: .05 } },
  inferno: { name: L('高級烈焰肥料'), odds: { fire: 1.4, color: .2 } },
  glacier: { name: L('高級寒冰肥料'), odds: { ice: 1.2, silver: .2 } },
  wonder: { name: L('高級變形肥料'), odds: { shape: 1.8, color: .6 } },
};
const RATE = .2; // 生長時的突變機率整體倍率：1 是原本的機率，.2 就是 20%
const LONG = { after: 24 * HOUR, odds: .3 }; // 成長時間超過 after 的作物，長滿 after 時多抽一次突變
function extra(k, id) { if (Math.random() >= LONG.odds) return id; for (let i = 0; i < 20; i++) { const next = add(k, id, draw(LUCK)); if (next !== id) return next; } return id; }
const TONIC = 3, ELDER = 6, LUCKY = 3, FAST = .35, SWIFT = .6, NEAR = 3, FEW = .5; // FEW：一次結好幾顆的作物，每顆各自突變，機率打對折，所以通常只有少數幾顆會變
// 生長劑讓機率變幾倍（ELDER 是遠古生長劑）；LUCKY 是吃了好運料理的倍率；快長肥料讓剩下的時間少多少，SWIFT 是高級的；營火要在幾格以內
function nature(k, id, list, part, boost = 1) { // 過了一小段生長時間（part 是佔全部的幾成），看看有沒有突變。回傳 [新編號, 原因]
  let why = ''; const mul = Object.assign({}, ...list.map(n => FACTORS[n].mul));
  for (const n of list) for (const [type, p] of Object.entries(FACTORS[n].odds)) if (Math.random() < p * part * RATE * boost * (mul[type] || 1)) { const next = add(k, id, type, type === 'shape' && Math.random() < .5 ? FACTORS[n].size : ''); if (next !== id) { id = next; why = n; } }
  return [id, why];
}
const weigh = id => { const { s } = parse(id), [a, b] = s ? SIZE[s].w : [.85, 1.2]; return Math.round((a + Math.random() * (b - a)) * 100) / 100; };
/* ---------- 隔壁配種：兩株相鄰的同一種突變作物都成熟時，採收其中一株，有機率掉「混合種子」 ---------- */
const CROSS = .15, COMMON = [5, .5], HIVE = 4, TWIN = 3; // 配種成功的機率；田和盆栽裡，稀有度（rare）比 COMMON 第一個數字低的（神聖以下，不含神聖），再乘上第二個數字；旁邊有蜜蜂箱時變幾倍；種在同一個配種盆栽裡變幾倍
function mix(a, b) { // 把兩邊的突變合在一起。沒有比兩邊都多，就回傳空白
  const p = parse(a), q = parse(b); if (!p || !q || p.k !== q.k) return ''; const both = (u, v) => u && v ? one([u, v]) : u || v, rank = Object.keys(METAL);
  const id = join({ k: p.k, s: both(p.s, q.s), c: both(p.c, q.c), f: both(p.f, q.f), m: rank.indexOf(p.m) > rank.indexOf(q.m) ? p.m : q.m, g: Object.keys(MAGIC).filter(t => p.g.includes(t) || q.g.includes(t)) });
  return traits(id).length > Math.max(traits(a).length, traits(b).length) ? id : '';
}
/* ---------- 組合配方：同時有這幾種突變，就有專屬的名字和外觀，價錢再乘 x 倍。符合好幾種時，用需要最多種的那一個 ---------- */
const COMBOS = {
  aurora:  { name: L('極光'), need: ['ice', 'fire'], x: 1.8, pal: ['#6affc8', '#b88aff'] },
  thunder: { name: L('雷神'), need: ['gold', 'bolt'], x: 2, pal: ['#fff27a', '#ffb02a'] },
  angel:   { name: L('天使'), need: ['silver', 'holy'], x: 1.8, pal: ['#ffffff', '#ffe9a0'] },
  unicorn: { name: L('獨角獸'), need: ['rainbow', 'holy'], x: 2, pal: ['#ffb4e6', '#b4e6ff'] },
  sun:     { name: L('太陽'), need: ['gold', 'fire'], x: 1.8, pal: ['#ffd23a', '#ff6a1f'] },
  blizzard: { name: L('暴風雪'), need: ['ice', 'bolt'], x: 1.8, pal: ['#d8f6ff', '#5a9cff'] },
  crystal: { name: L('水晶'), need: ['silver', 'ice'], x: 1.5, pal: ['#c8f2ff', '#e6d8ff'] },
  phantom: { name: L('幽靈'), need: ['shadow', 'ice'], x: 1.6, pal: ['#a08aff', '#e0f4ff'] },
  galaxy:  { name: L('銀河'), need: ['shadow', 'silver'], x: 1.6, pal: ['#8a5ae0', '#ffffff'] },
  treasure: { name: L('藏寶箱'), need: ['mini', 'gold'], x: 1.6, pal: ['#ffe27a', '#5fd8a8'] },
  king:    { name: L('國王'), need: ['titan', 'gold'], x: 2, pal: ['#ffd23a', '#c8324a'] },
  candy:   { name: L('糖果屋'), need: ['mini', 'rainbow'], x: 1.7, pal: ['#ff8ac8', '#8af0d0'] },
  dragon:  { name: L('火龍'), need: ['titan', 'fire'], x: 1.7, pal: ['#ff4a2a', '#ffc83a'] },
  demon:   { name: L('魔王'), need: ['shadow', 'fire', 'bolt'], x: 2, pal: ['#c81e4a', '#7a2ae0'] },
  myth:    { name: L('創世'), need: ['ice', 'fire', 'holy', 'bolt'], x: 2, pal: ['#fff6c0', '#ff9ad8'] },
};
const combos = new Map(), ORDER = Object.keys(COMBOS).sort((a, b) => COMBOS[b].need.length - COMBOS[a].need.length || COMBOS[b].x - COMBOS[a].x);
const comboOf = list => list.length > 1 && ORDER.find(q => COMBOS[q].need.every(t => list.includes(t))) || '';
const combo = id => { if (!combos.has(id)) { const list = traits(id); combos.set(id, comboOf(list)); } return combos.get(id); }; // 是哪一種組合，沒有就空白
const sample = q => { const has2 = t => COMBOS[q].need.includes(t), pick = o => Object.keys(o).find(has2) || ''; return join({ k: 'pumpkin', s: pick(SIZE), c: pick(COLOR), f: pick(SHAPE), m: pick(METAL), g: Object.keys(MAGIC).filter(has2) }); }; // 圖鑑用的樣子
const name = id => { const q = combo(id), rest = q ? traits(id).filter(t => !COMBOS[q].need.includes(t)) : traits(id), all = [...(q ? [COMBOS[q].name] : []), ...rest.map(t => TRAITS[t].name), ALL[parse(id).k].name]; return EN ? all.map((s, i) => i ? s.toLowerCase() : s).join(' ') : all.join(''); };
const times = id => 2 ** Math.max(0, traits(id).length - 1); // 突變越多越值錢：第 2 種開始，每多一種就翻一倍
// 價錢 = 一株的賣價 × 重量倍率的平方 × 形狀倍率 × 其他突變加起來的倍率 × 翻倍 × 組合的倍率。迷你的反過來，越輕越值錢
function value(id, w) {
  const { k, s, c, f, m, g } = parse(id), d = ALL[k], size = s === 'mini' ? 1 / w : w * w, more = [c, m, ...g].filter(Boolean).reduce((a, t) => a + TRAITS[t].x - 1, 1);
  return Math.max(1, Math.round(d.price * d.n * size * more * (f ? SHAPE[f].x : 1) * times(id) * (combo(id) ? COMBOS[combo(id)].x : 1)));
}
const kilos = (id, w) => { const n = STD[parse(id).k] * w; return n < 1 ? L`${Math.max(1, Math.round(n * 1000))} 公克` : L`${n.toFixed(1)} 公斤`; };

/* ---------- 突變的樣子 ---------- */
const PAL = { apple: ['#7d1626', '#b92430', '#e2433b', '#ff8a6b'], orange: ['#a8481a', '#dd701f', '#f7992f', '#ffcf6b'], peach: ['#b54c56', '#e87d6c', '#ffae88', '#ffdcb0'], radish: ['#a79aa0', '#d8cfcb', '#f6f1e6', '#ffffff'], lettuce: ['#2f7d2f', '#5dac38', '#8fd04a', '#c9ef7c'], carrot: ['#96401a', '#cf641e', '#f08c2c', '#ffc05a'], strawberry: ['#7d1626', '#bb2331', '#e63f3c', '#ff9a7a'], corn: ['#a8681a', '#dba02a', '#f6cc3f', '#fff08a'], blueberry: ['#1f2a66', '#35489c', '#5a78cf', '#a9c4f5'], pumpkin: ['#96401a', '#cf641e', '#f08c2c', '#ffc05a'], tomato: ['#7d1626', '#bb2331', '#e63f3c', '#ff9a7a'], watermelon: ['#14502a', '#2f8a3a', '#6cbf4a', '#b6e67a'], bamboo: ['#2f6b2a', '#57a03a', '#96cf55', '#d3f08c'], mushroom: ['#3f3a78', '#6a68b8', '#a9b4ee', '#eef2ff'], grape: ['#3d1a56', '#6a2f8c', '#9a55c0', '#d8a0ec'], sunflower: ['#a8641a', '#e09a1c', '#ffc928', '#fff08a'], beanstalk: ['#0f5a3c', '#1f9a5a', '#4fd880', '#c0ffb8'], starflower: ['#3a4ab0', '#7a8cf0', '#c8d4ff', '#ffffff'], pepper: ['#8a1418', '#c8241f', '#f0402c', '#ff9a6a'], asparagus: ['#3f6a34', '#5f9a44', '#93c862', '#d8f0a0'], goldcactus: ['#1f5a38', '#3a8a48', '#6cb858', '#ffe88a'], pearcactus: ['#7a1648', '#b82a68', '#e8508c', '#ffa8c4'], redrose: ['#6a0f24', '#a81c34', '#dc3448', '#ff8a90'], glowshroom: ['#0c6a5c', '#18b48c', '#5cf0b8', '#e4fff0'], banana: ['#a8781a', '#dcae2a', '#fbdc48', '#fff6a8'], kiwifruit: ['#4a3420', '#75573a', '#9c7a50', '#c8a878'], ...ART.RARE };
const memo = {}, keep = (key, make) => memo[key] || (memo[key] = make());
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function hsl(h, l) { const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - .8 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
function tint(im, c, m) { // 換顏色：保留明暗和黑色外框。顏色和金屬都有的時候，金屬變成斜斜的條紋
  if (!c && !m) return im;
  const cv = canvas(im.width, im.height), q = cv.getContext('2d'); q.drawImage(im, 0, 0);
  const data = q.getImageData(0, 0, cv.width, cv.height), d = data.data, base = c && COLOR[c].pal.map(rgb), shiny = m && m !== 'rainbow' && METAL[m].pal.map(rgb);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; if (l < .17) continue;
    const x = i / 4 % cv.width, y = Math.floor(i / 4 / cv.width), n = l < .36 ? 0 : l < .56 ? 1 : l < .78 ? 2 : 3, metal = m && (!c || (x + y) % 7 < 4);
    [d[i], d[i + 1], d[i + 2]] = !metal ? base[n] : shiny ? shiny[(x - y + 60) % 9 === 0 ? 3 : n] : hsl(((x + y) / 13) % 1, .32 + l * .5);
  }
  q.putImageData(data, 0, 0); return cv;
}
const PAD = 7;
function magic(im, g) { // 寒冰、烈焰、聖光：畫在作物外圍，可以同時有
  if (!g.length) return im;
  const w = im.width + PAD * 2, h = im.height + PAD, cv = canvas(w, h), q = cv.getContext('2d'); q.drawImage(im, PAD, PAD);
  const src = q.getImageData(0, 0, w, h).data, full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0, px = (x, y, col, a = 1, b = 1) => { q.fillStyle = col; q.fillRect(x, y, a, b); };
  const top = x => { for (let y = 0; y < h; y++) if (full(x, y)) return y; return -1; }; let first = h; for (let x = 0; x < w; x++) { const y = top(x); if (y >= 0) first = Math.min(first, y); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (full(x, y)) { if (g.includes('ice') && ART.hash(x, y, 91) < .3) px(x, y, ART.hash(x, y, 92) < .4 ? 'rgba(255,255,255,.85)' : 'rgba(150,220,255,.75)'); continue; }
    const edge = full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1); if (!edge) continue;
    if (g.includes('fire')) px(x, y, y % 3 ? '#ff8a2a' : '#ffc94a'); else if (g.includes('ice')) px(x, y, (x + y) % 3 ? '#a8e4ff' : '#ffffff'); else if (g.includes('bolt')) px(x, y, (x + y) % 3 ? '#ffe14a' : '#8f74ff'); else px(x, y, '#fff3b0');
  }
  if (g.includes('ice')) for (let x = 0; x < w; x += 3) { let y = h - 1; while (y >= 0 && !full(x, y)) y--; if (y > first + 3 && y < h - 1) px(x, y + 1, '#d8f6ff', 1, 1 + x % 2); }
  if (g.includes('fire')) for (let x = PAD; x < w - PAD; x += 3) { const y = top(x); if (y < 0) continue; const n = 2 + Math.floor(ART.hash(x, 1, 93) * 4); px(x, y - n, '#ffc94a', 1, n); px(x - 1, y - n + 2, '#ff6a1f', 1, n - 1); px(x + 1, y - n + 2, '#ff6a1f', 1, n - 1); }
  if (g.includes('holy')) { const m = w >> 1, y = Math.max(1, first - 5), r = Math.max(4, Math.min(9, Math.round(im.width / 4))); px(m - r + 1, y - 1, '#ffe97a', r * 2 - 1); px(m - r + 1, y + 1, '#e8b830', r * 2 - 1); px(m - r, y, '#ffe97a'); px(m + r, y, '#ffe97a'); }
  if (g.includes('bolt')) [[4, 0, 3], [3, 1, 3], [2, 2, 3], [1, 3, 5], [3, 4, 2], [2, 5, 2], [1, 6, 2], [1, 7, 1]].forEach(([a, b, n]) => { const x = w - 9 + a, y = Math.max(0, first - 5) + b; px(x - 1, y, '#4a2f9a', n + 2); px(x, y, b < 3 ? '#fffbd0' : '#ffe14a', n); }); // 右上角的閃電
  return cv;
}
function crown(im, id) { // 組合配方的外觀：雙色外框和閃亮的星星
  const q = combo(id); if (!q) return im; const [a, b] = COMBOS[q].pal, w = im.width + 6, h = im.height + 3, cv = canvas(w, h), g = cv.getContext('2d'); g.drawImage(im, 3, 3);
  const src = g.getImageData(0, 0, w, h).data, full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 120;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!full(x, y) && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) { g.fillStyle = (x + y >> 1) % 3 ? a : b; g.fillRect(x, y, 1, 1); }
  for (const [x, y] of [[2, Math.round(h * .55)], [w - 3, Math.round(h * .35)], [Math.round(w * .3), 2]]) { g.fillStyle = b; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); }
  return cv;
}
function zoom(im, n) { if (n === 1) return im; const cv = canvas(Math.max(6, Math.round(im.width * n)), Math.max(6, Math.round(im.height * n))), q = cv.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(im, 0, 0, cv.width, cv.height); return cv; }
function shaped(k, f) {
  if (!f) return ART.produce(k);
  if (f === 'twin') { const im = ART.produce(k), cv = canvas(24, 17), q = cv.getContext('2d'); q.drawImage(im, 8, 0); q.drawImage(im, 0, 1); return cv; }
  const p = PAL[k], inside = {
    square: (x, y) => Math.abs(x) < .92 && Math.abs(y) < .92,
    heart: (x, y) => { const a = x * 1.18, b = -y * 1.15 + .12; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0; },
    round: (x, y) => { const r = Math.hypot(x, y); return r < 1.02 && r > .36; },
    gem: (x, y) => Math.abs(x) * .95 + Math.abs(y) * .95 < 1,
    cloud: (x, y) => [[-.5, .25, .48], [.5, .25, .48], [0, -.25, .62], [0, .35, .5]].some(([a, b, r]) => Math.hypot(x - a, y - b) < r),
    moon: (x, y) => Math.hypot(x, y) < 1.02 && Math.hypot(x - .52, y + .22) > .78,
    cat: (x, y) => Math.hypot(x, (y - .18) * 1.15) < .88 || (y < 0 && y > -1.05 && Math.abs(Math.abs(x) - .56) < (y + 1.05) * .5),
    star: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, -y), t = Math.abs(((a / (Math.PI * .4)) % 1 + 1.5) % 1 - .5) * 2; return r < .5 + (1 - t) * .56; },
  }[f];
  return sprite(20, 21, () => {
    for (let y = 0; y < 17; y++) for (let x = 0; x < 18; x++) { const u = (x - 8.5) / 8, v = (y - 8.5) / 8; if (!inside(u, v)) continue; const l = -u * .5 - v * .6 + (k === 'watermelon' && x % 5 < 2 ? -.5 : k === 'corn' && (x + y) % 2 ? -.3 : 0); R(x + 1, y + 3, 1, 1, p[l > .45 ? 3 : l > -.15 ? 2 : l > -.6 ? 1 : 0]); }
    if (f === 'cat') { R(6, 11, 2, 2, INK); R(12, 11, 2, 2, INK); R(9, 14, 2, 1, INK); }
    if (f !== 'cat') { R(9, 1, 2, 4, GREEN[1]); R(5, 2, 4, 2, GREEN[3]); R(11, 2, 4, 2, GREEN[2]); }
  }, INK);
}
const pic = id => keep('p' + id, () => { const { k, s, c, f, m, g } = parse(id); return crown(magic(zoom(tint(shaped(k, f), c, m), s ? SIZE[s].scale : 1), g), id); });
const icon = id => keep('i' + id, () => { const { k, c, f, m, g } = parse(id); return crown(magic(tint(shaped(k, f), c, m), g), id).toDataURL(); });
const plant = (id, stage) => keep('c' + id + stage, () => { const { k, s, c, m, g } = parse(id); return magic(zoom(tint(ART.crop(k, Math.min(3, stage)), c, m), stage < 2 ? 1 : s === 'mini' ? .75 : s ? 1.25 : 1), stage < 4 ? g : []); });
const fruit = id => keep('f' + id, () => { const im = pic(id), { s } = parse(id); return zoom(im, Math.min(1, ({ mini: 10, giant: 21, titan: 25 }[s] || 16) / Math.max(im.width, im.height))); }); // 掛在樹上或植株上的突變果實
return { STD, fruit, LONG, extra, FEW, CROSS, COMMON, HIVE, TWIN, mix, COMBOS, combo, comboOf, sample, RARITY, RESTOCK, CROPS, TREES, block, tick, SLOTS, stock, DROP, INHERIT, FACTORS, RATE, TONIC, ELDER, LUCKY, FAST, SWIFT, NEAR, SIZE, COLOR, SHAPE, METAL, MAGIC, TRAITS, TYPES, LIST, has, parse, fix, traits, types, typeOf, only, add, nature, roll, weigh, name, value, times, kilos, pic, icon, plant, PAL };
})();

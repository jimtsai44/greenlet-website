/* 牧場產物、食物、釣魚、商店價格和村民的工作。想調整價格或機率，改這裡就好。 */
const LIFE = (() => {
'use strict';
const { sprite, R, blob, ball, line, BARK, PLANK } = ART.tools, INK = '#2a1a1f', MIN = 60e3;

/* ---------- 牧場：every 平均多久掉一個；掉在地上 GONE 之後會消失 ---------- */
const GONE = 10 * MIN;
const LAY = { chicken: { k: 'egg', every: 25 * MIN }, cow: { k: 'milk', every: 40 * MIN }, sheep: { k: 'wool', every: 40 * MIN } };
const FARMED = { egg: { name: '雞蛋', price: 8 }, milk: { name: '牛奶', price: 14 } };

/* ---------- 魚：where 海裡或淡水, odds 機率比重, night 只在晚上 ---------- */
const FISH = {
  sardine:  { name: '沙丁魚', price: 5, where: 'sea', odds: 40 },
  mackerel: { name: '竹筴魚', price: 8, where: 'sea', odds: 28 },
  bream:    { name: '鯛魚', price: 16, where: 'sea', odds: 14 },
  squid:    { name: '花枝', price: 20, where: 'sea', odds: 12, night: true },
  tuna:     { name: '鮪魚', price: 60, where: 'sea', odds: 3 },
  crucian:  { name: '鯽魚', price: 5, where: 'fresh', odds: 40 },
  carp:     { name: '鯉魚', price: 9, where: 'fresh', odds: 28 },
  trout:    { name: '鱒魚', price: 16, where: 'fresh', odds: 14 },
  eel:      { name: '鰻魚', price: 24, where: 'fresh', odds: 12, night: true },
  gold:     { name: '黃金鯉', price: 80, where: 'fresh', odds: 2 },
};
function catchFish(where, hour) {
  const night = hour < 5 || hour >= 19, list = Object.entries(FISH).filter(([, d]) => d.where === where && (!d.night || night));
  let n = Math.random() * list.reduce((a, [, d]) => a + d.odds, 0);
  for (const [k, d] of list) if ((n -= d.odds) < 0) return k;
  return list[0][0];
}

/* ---------- 食物店：boost 吃了的效果, mins 維持幾分鐘 ---------- */
const BOOST = { walk: '走路變快', gather: '採集每次多 1 個', fish: '魚比較快上鉤' };
const MEALS = {
  bread: { name: '麵包', cost: 20, boost: ['walk'], mins: 10 },
  soup:  { name: '蔬菜湯', cost: 35, boost: ['gather'], mins: 10 },
  bento: { name: '烤魚飯', cost: 45, boost: ['fish'], mins: 10 },
  cake:  { name: '草莓蛋糕', cost: 90, boost: ['walk', 'gather', 'fish'], mins: 15 },
};
/* ---------- 營火料理：cost 材料（anyfish 是任何一種魚）, price 拿到食物店的賣價 ---------- */
const DISHES = {
  grillfish: { name: '烤魚', cost: { anyfish: 1, wood: 1 }, price: 14, boost: ['fish'], mins: 15 },
  omelet:    { name: '蘿蔔煎蛋', cost: { egg: 2, radish: 2 }, price: 48, boost: ['walk'], mins: 15 },
  jampie:    { name: '草莓派', cost: { strawberry: 4, egg: 1, milk: 1 }, price: 80, boost: ['walk', 'gather'], mins: 20 },
  grillcorn: { name: '烤玉米', cost: { corn: 1, wood: 1 }, price: 105, boost: ['gather'], mins: 20 },
  stew:      { name: '海鮮濃湯', cost: { anyfish: 2, milk: 1, carrot: 2 }, price: 85, boost: ['fish', 'gather'], mins: 20 },
  applepie:  { name: '蘋果派', cost: { apple: 3, egg: 1, milk: 1 }, price: 155, boost: ['walk', 'fish'], mins: 25 },
  pumpkinpie: { name: '南瓜派', cost: { pumpkin: 1, egg: 2, milk: 1 }, price: 400, boost: ['walk', 'gather', 'fish'], mins: 30 },
};
const EATS = { ...MEALS, ...DISHES }, ALL = { ...FARMED, ...FISH, ...EATS };

/* ---------- 材料店：[買價, 賣價] ---------- */
const TRADE = { wood: [8, 3], stone: [8, 3], sand: [8, 3], metal: [30, 12], wool: [25, 10], rope: [60, 22], plank: [30, 10], glass: [45, 15], ingot: [90, 34] };

/* ---------- 村民的工作：白天會隨機去做；也可以由玩家拜託，WORK 之後帶回 give ---------- */
const WORK = 30 * MIN;
const JOBS = {
  water:  { at: 'yourField', act: 'water', doing: '幫你的田澆水', tell: '我把水壺裝得滿滿的。澆水要慢慢來，土才喝得到。', give: { coins: 20 } },
  wood:   { at: 'southWood', act: 'chop', doing: '劈柴', tell: '這根木頭的年輪好漂亮，我數到二十三圈。', give: { wood: 8 } },
  stone:  { at: 'cliff', act: 'mine', doing: '在山崖下敲石頭', tell: '敲石頭要聽聲音，清脆的那種最好用。', give: { stone: 7 } },
  sand:   { at: 'southPier', act: 'dig', doing: '在海灘挖沙', tell: '我剛挖到一個貝殼，又把它埋回去了。', give: { sand: 8 } },
  milk:   { at: 'ranch', act: 'basket', doing: '在牧場擠牛奶', tell: '乳牛說今天的草特別甜，所以牛奶也特別甜。', give: { milk: 2 } },
  trade:  { at: 'trade', act: 'sell', doing: '在交易所幫作物量體重', tell: '這顆好重！等一下，是我的手也放上去了。', give: { coins: 60 } },
  egg:    { at: 'coop', act: 'basket', doing: '在雞舍撿雞蛋', tell: '撿雞蛋的時候要先跟母雞說謝謝。', give: { egg: 4 } },
  wool:   { at: 'sheep', act: 'shear', doing: '幫綿羊梳毛', tell: '綿羊被梳毛的時候會瞇眼睛，你看。', give: { wool: 3 } },
  fish:   { at: 'eastPier', act: 'fish', doing: '釣今天的晚餐', tell: '噓，浮標剛剛動了一下。', give: { mackerel: 3 } },
  cook:   { at: 'foodShop', act: 'sell', doing: '在食物店當店員', tell: '歡迎光臨！麵包剛出爐，小心燙。', give: { bread: 1, soup: 1 } },
  store:  { at: 'matShop', act: 'sell', doing: '在材料店整理貨架', tell: '木頭放左邊，石頭放右邊，我站中間。', give: { plank: 3 } },
  castle: { at: 'castle', act: 'broom', doing: '打掃城堡前面的庭院', tell: '城堡好大，掃完一圈，第一片葉子又掉下來了。', give: { coins: 60 } },
  plaza:  { at: 'plaza', act: 'broom', doing: '打掃廣場', tell: '掃乾淨一點，大家走起來才舒服。', give: { coins: 40 } },
  flower: { at: 'eastLake', act: 'water', doing: '照顧湖邊的花', tell: '這些花沒有人種，可是總要有人照顧。', give: { coins: 50 } },
};

/* ---------- 圖 ---------- */
const fishPic = (pal, long = 0, more) => sprite(20, 14, () => {
  ball(9 - long / 2, 7, 6 + long, 4 - long * .6, pal); for (let i = 0; i < 4; i++) R(15 + i, 6 - i, 1, 3 + i * 2, pal[1]); R(4 - long, 6, 1, 2, INK); R(7, 2, 5, 2, pal[1]); if (more) more();
}, INK);
const bag = col => sprite(16, 18, () => { R(3, 5, 10, 11, '#e8cf9a'); R(3, 5, 2, 11, '#fff0c8'); R(11, 5, 2, 11, '#bd985a'); R(4, 2, 8, 3, '#d9b676'); R(3, 5, 10, 1, '#8a5a2c'); blob(8, 11, 3, 3, col); }, INK);
const PICS = {
  egg: sprite(14, 16, () => { ball(7, 9, 5, 6, ['#c9a184', '#ecd0b2', '#fbeedb', '#ffffff']); }, INK),
  milk: sprite(14, 20, () => { R(3, 8, 8, 10, '#fdfbf4'); R(9, 8, 2, 10, '#cfd6df'); R(5, 4, 4, 4, '#e8eef2'); R(4, 2, 6, 3, '#4d86c6'); R(3, 11, 8, 3, '#7ab6e2'); }, INK),
  wool: sprite(20, 16, () => { for (const [x, y] of [[6, 9], [13, 9], [9, 6], [10, 11]]) ball(x, y, 5, 4, ['#b8aeb8', '#e2dcd8', '#faf6ee', '#ffffff']); line(6, 9, 9, 7, '#c9c0c4'); line(12, 10, 15, 8, '#c9c0c4'); }, INK),
  rope: sprite(18, 16, () => { for (let i = 0; i < 3; i++) { blob(9, 5 + i * 3.4, 7, 2.8, '#8a5a2c'); blob(9, 4.4 + i * 3.4, 6.4, 2.2, '#d9b06a'); for (let x = 3; x < 15; x += 3) R(x, 4 + i * 3.4, 1, 2, '#a4753a'); } blob(9, 4, 3, 1.2, '#8a5a2c'); }, INK),
  rod: sprite(18, 18, () => { line(2, 15, 14, 3, BARK[2], 2); R(2, 13, 4, 3, BARK[0]); line(15, 3, 15, 11, '#e8f4f8'); R(14, 11, 3, 3, '#e2433b'); R(6, 11, 3, 3, '#9fb6c8'); }, INK),
  sardine: fishPic(['#33598a', '#5f8dbd', '#a9cfe2', '#eefaff'], 1), mackerel: fishPic(['#2b5f5a', '#4d9084', '#b6d9c0', '#f6fff0'], 1), bream: fishPic(['#8f2f44', '#cf5866', '#f28d86', '#ffd0c0']),
  squid: sprite(20, 16, () => { ball(7, 7, 6, 4, ['#a87c98', '#d9b0c4', '#f7dfe4', '#ffffff']); for (const y of [4, 6, 8, 10]) line(12, y, 18, y + (y % 4 ? 2 : -1), '#d9b0c4'); R(10, 6, 2, 2, INK); }, INK),
  tuna: sprite(26, 18, () => { ball(11, 9, 9, 6, ['#22365c', '#3c5a8c', '#8ea9c8', '#eef4fa']); for (let i = 0; i < 5; i++) R(20 + i, 8 - i, 1, 3 + i * 2, '#3c5a8c'); R(4, 7, 2, 2, INK); R(9, 1, 5, 3, '#e8b63a'); R(9, 14, 4, 3, '#e8b63a'); }, INK),
  crucian: fishPic(['#4a4a3a', '#7c7a58', '#b8b48a', '#eee9c8']), carp: fishPic(['#6b4322', '#a56f35', '#d8a45a', '#f7dca0'], 0, () => { R(2, 9, 1, 2, '#6b4322'); }), trout: fishPic(['#4c5a48', '#7f9670', '#d9b8a0', '#fff0dc'], 1, () => { for (const x of [7, 9, 12]) R(x, 6, 1, 1, '#c9433b'); }),
  eel: sprite(22, 14, () => { for (let x = 2; x < 20; x++) { const y = 7 + Math.sin(x / 3) * 3; R(x, y, 1, 4, '#4a4456'); R(x, y + 3, 1, 1, '#d8cfae'); } R(3, 9, 1, 1, '#fff'); }, INK),
  gold: fishPic(['#a8681a', '#dba02a', '#f8cf45', '#fff4b0'], 0, () => { R(7, 5, 2, 2, '#fff'); R(11, 7, 2, 2, '#fff'); }),
  bread: sprite(20, 14, () => { ball(10, 8, 8, 5, ['#8f5524', '#c07f38', '#e0a855', '#f8d58c']); for (const x of [6, 10, 14]) line(x, 5, x - 2, 8, '#f8e2ae'); }, INK),
  soup: sprite(20, 16, () => { blob(10, 7, 8, 3, '#f6efe0'); blob(10, 7, 6.5, 2, '#e88a34'); R(6, 6, 2, 1, '#57b53a'); R(11, 7, 2, 1, '#ffe04f'); for (let y = 8; y < 14; y++) R(2 + (y - 8), y, 16 - (y - 8) * 2, 1, y < 10 ? '#4d86c6' : '#3568a4'); }, INK),
  bento: sprite(20, 16, () => { R(2, 4, 16, 10, '#7d2a2a'); R(3, 5, 14, 8, '#fdfbf4'); R(10, 5, 7, 8, '#c98544'); R(11, 6, 5, 2, '#8a4f24'); R(11, 9, 5, 2, '#8a4f24'); R(5, 8, 3, 3, '#e2433b'); }, INK),
  cake: sprite(18, 18, () => { R(3, 8, 12, 8, '#fff6ea'); R(3, 11, 12, 2, '#f2a0b0'); R(3, 15, 12, 1, '#d9b98a'); R(2, 7, 14, 3, '#ffffff'); ball(9, 5, 3, 3, ['#7d1626', '#bb2331', '#e63f3c', '#ff9a7a']); R(8, 1, 2, 2, '#57b53a'); }, INK),
  grillfish: sprite(24, 18, () => { line(1, 14, 22, 4, '#8a5a2c', 2); ball(11, 9, 6, 4, ['#5a2f14', '#96581f', '#d08a34', '#f8c878']); for (let i = 0; i < 3; i++) R(16 + i, 6 - i, 1, 3 + i * 2, '#96581f'); for (const x of [8, 11, 14]) R(x, 7, 1, 4, '#4a2413'); R(7, 8, 1, 1, '#fff'); }, INK),
  omelet: sprite(22, 16, () => { blob(11, 10, 9, 4, '#f6efe0'); blob(11, 8, 7, 3.4, '#f6cc3f'); blob(10, 7, 5, 2, '#fff08a'); R(7, 9, 2, 2, '#ffffff'); R(12, 8, 2, 2, '#e63f3c'); R(14, 10, 2, 1, '#57b53a'); }, INK),
  grillcorn: sprite(20, 20, () => { line(3, 17, 7, 13, '#8a5a2c', 2); for (let i = 0; i < 9; i++) { R(6 + i, 11 - i, 5, 4, i % 2 ? '#f6cc3f' : '#dba02a'); if (i % 3 === 0) R(7 + i, 12 - i, 2, 2, '#7a3a08'); } }, INK),
  stew: sprite(22, 18, () => { blob(11, 7, 9, 4, '#8a4a2c'); blob(11, 7, 7.5, 2.8, '#f8e0b0'); R(7, 6, 4, 2, '#f28d86'); R(13, 7, 2, 2, '#f08c2c'); R(10, 9, 2, 1, '#57b53a'); for (let y = 9; y < 16; y++) R(2 + (y - 9) * .8, y, 18 - (y - 9) * 1.6, 1, y < 11 ? '#b8683c' : '#8a4a2c'); }, INK),
  ...Object.fromEntries([['jampie', '#e63f3c', '#ff9a7a'], ['applepie', '#e8b84a', '#fff0a8'], ['pumpkinpie', '#e07a24', '#ffb85a']].map(([k, a, b]) => [k, sprite(24, 16, () => { blob(12, 9, 10, 5, '#b8742c'); blob(12, 7, 10, 4.4, '#e8b064'); blob(12, 7, 8, 3.2, a); for (const x of [7, 12, 17]) R(x, 4, 1, 6, '#f8d58c'); R(5, 7, 14, 1, '#f8d58c'); R(9, 5, 2, 1, b); R(14, 8, 2, 1, b); }, INK)])),
  chair: sprite(16, 24, () => { R(3, 2, 10, 3, PLANK[2]); R(3, 2, 10, 1, PLANK[3]); R(3, 7, 10, 2, PLANK[2]); R(3, 2, 2, 20, PLANK[1]); R(11, 2, 2, 20, PLANK[0]); R(2, 12, 12, 4, PLANK[2]); R(2, 12, 12, 1, PLANK[3]); R(2, 15, 12, 1, PLANK[0]); }, INK),
  coins: sprite(16, 16, () => { ball(8, 8, 6, 6, ['#a8641a', '#dba02a', '#f8cf45', '#fff4b0']); R(7, 5, 2, 6, '#a8641a'); }, INK),
};
const SEEDS = { blueberry: '#5a78cf', watermelon: '#2f8a3a', bamboo: '#96cf55', mushroom: '#a9b4ee', grape: '#9a55c0', sunflower: '#ffc928', beanstalk: '#1f9a5a', starflower: '#7a8cf0', radish: '#e63f3c', lettuce: '#57b53a', carrot: '#f08c2c', strawberry: '#bb2331', tomato: '#dc4a36', corn: '#f8cf45', pumpkin: '#cf641e', apple: '#b92430', orange: '#f7992f', peach: '#ffae88' };
Object.entries(SEEDS).forEach(([k, col]) => { PICS['seed_' + k] = bag(col); });
// 工作時拿的東西
const ACTS = {
  water: sprite(22, 18, () => { R(3, 6, 10, 9, '#6a8199'); R(3, 6, 10, 2, '#9fb6c8'); line(13, 11, 18, 6, '#6a8199', 2); line(5, 5, 11, 5, '#3f5268'); for (const [x, y] of [[18, 10], [20, 13], [17, 14]]) R(x, y, 1, 2, '#7fd0f0'); }, INK),
  guard: sprite(12, 36, () => { line(6, 34, 6, 8, BARK[2], 2); for (let y = 1; y < 9; y++) R(7 - y * .4, y, Math.max(1, y * .8), 1, y < 4 ? '#e2eef5' : '#9fb6c8'); R(4, 9, 6, 2, '#d9363a'); }, INK),
  mine: sprite(24, 22, () => { ball(9, 16, 7, 5, ['#4f4b5e', '#77717f', '#a29ca3', '#cfcac8']); line(12, 16, 19, 6, BARK[2], 2); line(13, 4, 21, 9, '#a29ca3', 2); }, INK),
  dig: sprite(24, 24, () => { for (let y = 14; y < 22; y++) R(9 - (y - 13), y, (y - 13) * 2, 1, '#f3d58e'); line(20, 3, 13, 15, BARK[2], 2); R(10, 14, 5, 5, '#a29ca3'); }, INK),
  shear: sprite(18, 18, () => { ball(8, 12, 6, 4, ['#b8aeb8', '#e2dcd8', '#faf6ee', '#fff']); line(8, 8, 14, 2, '#9fb6c8', 2); line(12, 8, 16, 4, '#6a8199', 2); }, INK),
  sell: sprite(20, 16, () => { R(1, 8, 18, 6, PLANK[2]); R(1, 8, 18, 1, PLANK[3]); ball(6, 6, 3, 2.4, ['#8f5524', '#c07f38', '#e0a855', '#f8d58c']); ball(13, 6, 3, 2.4, ['#7d1626', '#b92430', '#e2433b', '#ff8a6b']); }, INK),
  broom: sprite(18, 28, () => { line(14, 2, 7, 19, BARK[2], 2); for (let y = 18; y < 27; y++) R(7 - (y - 17) * .6, y, 5 + (y - 18) * .5, 1, y % 2 ? '#e0b04a' : '#c08a30'); R(5, 18, 6, 2, '#a4532f'); }, INK),
};
return { GONE, LAY, FARMED, FISH, catchFish, BOOST, MEALS, DISHES, EATS, ALL, TRADE, WORK, JOBS, PICS, ACTS };
})();

/* 島上的時間：每 8 小時輪一次，白天 5 小時、晚上 3 小時。
   START 是幾點天亮（用裝置的時鐘）：7 就是早上 7 點、下午 3 點和晚上 11 點天亮，中午 12 點、晚上 8 點和凌晨 4 點天黑。想改時段就改這個數字。
   hour() 回傳島上的鐘點（0 到 24）：6 點天亮、19 點天黑，村民的行程、魚、音樂和突變都看這個。 */
const CLOCK = (() => {
'use strict';
const START = 7, DAY = 5, NIGHT = 3, LEN = DAY + NIGHT; // LEN：島上的一天是幾小時，要能整除 24，每天的時段才會一樣
const pass = t => { const d = new Date(t), h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; return ((h - START) % LEN + LEN) % LEN; }; // 天亮後過了幾小時
const hour = (t = Date.now()) => { const p = pass(t); return p < DAY ? 6 + p * 13 / DAY : (19 + (p - DAY) * 11 / NIGHT) % 24; };
const night = (t = Date.now()) => pass(t) >= DAY;
const left = (t = Date.now()) => { const p = pass(t); return (p < DAY ? DAY - p : LEN - p) * 3600e3; }; // 再多久換日夜
const dawn = t => t + left(t) + (night(t) ? 0 : NIGHT) * 3600e3; // t 之後的下一次天亮
const dusk = at => at - NIGHT * 3600e3; // 這次天亮以前的那一次天黑
return { hour, night, left, dawn, dusk, LEN };
})();
/* 牧場產物、食物、釣魚、商店價格和村民的工作。想調整價格或機率，改這裡就好。 */
const LIFE = (() => {
'use strict';
const { sprite, R, blob, ball, line, BARK, PLANK } = ART.tools, INK = '#2a1a1f', MIN = 60e3;

/* ---------- 牧場：every 平均多久掉一個；掉在地上 GONE 之後會消失 ---------- */
const GONE = 10 * MIN;
const LAY = { chicken: { k: 'egg', every: 12.5 * MIN }, cow: { k: 'milk', every: 20 * MIN }, sheep: { k: 'wool', every: 20 * MIN } };
const FARMED = { egg: { name: L('雞蛋'), price: 8, cost: 20 }, milk: { name: L('牛奶'), price: 14, cost: 35 } }; // cost：食物店賣的價錢

/* ---------- 魚：at 在哪些地方釣得到和機率比重（open 一般海面, reef 礁岩區, whirl 漩渦, grass 海草區, wreck 沈船, ruin 海底遺跡, fresh 河和湖）, night 只在晚上, only 只在 river 河流或 lake 池塘湖泊, long 身體細長，要畫寬幾倍才看得清楚, size 指定大小（沒寫就照重量和價格算） ---------- */
const ZONES = { open: L('一般海面'), reef: L('礁岩區'), whirl: L('漩渦'), grass: L('海草區'), wreck: L('沈船'), ruin: L('海底遺跡'), fresh: L('河和湖') };
const SEAS = Object.keys(ZONES).filter(z => z !== 'fresh'), sea = (n, more) => ({ ...Object.fromEntries(SEAS.map(z => [z, n])), ...more }); // sea(n)：所有海域一樣多。常見的魚到處都有，特殊地形的稀有魚才不會太好釣
const FISH = {
  sardine:  { name: L('沙丁魚'), price: 5, kg: .12, at: sea(40) },
  mackerel: { name: L('竹筴魚'), price: 8, kg: .3, at: sea(28) },
  shrimp:   { name: L('蝦子'), price: 10, kg: .05, at: sea(14) },
  bream:    { name: L('鯛魚'), price: 16, kg: 1.8, at: sea(14) },
  squid:    { name: L('花枝'), price: 20, kg: .6, at: sea(12), night: true },
  clown:    { name: L('小丑魚'), price: 22, kg: .03, at: { reef: 12 } },
  crab:     { name: L('梭子蟹'), price: 26, kg: .4, at: { grass: 9, wreck: 8 } },
  seahorse: { name: L('海馬'), price: 28, kg: .02, at: { grass: 8 } },
  puffer:   { name: L('河豚'), price: 30, kg: 1.2, at: { reef: 6, grass: 5 } },
  parrot:   { name: L('鸚哥魚'), price: 35, kg: 3, at: { reef: 7, ruin: 6 } },
  octopus:  { name: L('章魚'), price: 40, kg: 4, at: { wreck: 8, reef: 1.5, ruin: 6 } },
  lionfish: { name: L('獅子魚'), price: 45, kg: .8, at: { reef: 5 } },
  grouper:  { name: L('石斑魚'), price: 55, kg: 12, at: { wreck: 4, reef: 1, ruin: 4 } },
  tuna:     { name: L('鮪魚'), price: 60, kg: 30, at: sea(5) },
  lobster:  { name: L('龍蝦'), price: 70, kg: 2, at: { reef: 1.5, wreck: 2, ruin: 2.5 } },
  sunfish:  { name: L('翻車魚'), price: 90, kg: 600, at: { whirl: 3, open: .8 } },
  nautilus: { name: L('鸚鵡螺'), price: 120, kg: 1.1, at: { wreck: 1, whirl: 1, ruin: 1 } },
  angler:   { name: L('安康魚'), price: 130, kg: 20, at: { whirl: 1.5, wreck: 1, ruin: 1 }, night: true },
  marlin:   { name: L('旗魚'), price: 150, kg: 160, at: { open: 1 } },
  oarfish:  { name: L('皇帶魚'), price: 300, kg: 90, at: { whirl: .4 } },
  coelacanth: { name: L('腔棘魚'), price: 500, kg: 60, at: { wreck: .25, ruin: .25 } },
  kingcrab: { name: L('帝王蟹'), price: 260, kg: 5, at: { wreck: .3, reef: .3, ruin: .3 } },
  bluefin:  { name: L('黑鮪魚'), price: 450, kg: 250, at: { open: .3 } },
  giantsquid: { name: L('大王烏賊'), price: 600, kg: 180, at: { whirl: .2, wreck: .2, open: .15, ruin: .2 }, night: true },
  ancient:  { name: L('古腔棘魚'), price: 3000, kg: 75, at: { ruin: .15 } },
  ray:      { name: L('魟魚'), price: 160, kg: 45, at: { open: .8 } },
  flounder: { name: L('比目魚'), price: 90, kg: 4, at: { open: 1.5 }, size: 'mid' },
  glowshrimp: { name: L('螢光蝦'), price: 75, kg: .03, at: { grass: 1.5, reef: 1.5 }, size: 'small', long: 1.6 },
  crucian:  { name: L('鯽魚'), price: 5, kg: .4, at: { fresh: 34 } },
  carp:     { name: L('鯉魚'), price: 9, kg: 4, at: { fresh: 24 } },
  crayfish: { name: L('小龍蝦'), price: 12, kg: .06, at: { fresh: 14 } },
  catfish:  { name: L('鯰魚'), price: 14, kg: 3, at: { fresh: 12 } },
  trout:    { name: L('鱒魚'), price: 16, kg: 1.5, at: { fresh: 12 } },
  ayu:      { name: L('香魚'), price: 20, kg: .1, at: { fresh: 9 } },
  eel:      { name: L('鰻魚'), price: 24, kg: .6, at: { fresh: 12 }, night: true },
  eleceel:  { name: L('電鰻'), price: 75, kg: 12, at: { fresh: 4 } },
  gold:     { name: L('黃金鯉'), price: 80, kg: 5, at: { fresh: 2 } },
  sturgeon: { name: L('鱘龍魚'), price: 350, kg: 80, at: { fresh: .7 } },
  guppy:    { name: L('孔雀魚'), price: 75, kg: .02, at: { fresh: 1.5 }, only: 'lake', size: 'small' },
  arapaima: { name: L('巨古舌魚'), price: 800, kg: 120, at: { fresh: .15 }, only: 'river' }, // 比重跟古腔棘魚一樣
};
// 售價：上面的 price 是原價，龍蝦（70）以上賣 5 倍，帝王蟹（260）以上賣 10 倍。base 留著原價，稀有魚的機率、每日收購和成就獎金都照原價算，不會跟著變
Object.values(FISH).forEach(d => { d.base = d.price; d.price *= d.base >= 260 ? 10 : d.base >= 70 ? 5 : 1; });
/* ---------- 魚缸：max 幾隻, big 大型魚最多幾隻, sea 和 fresh 是能養到原價多少的魚（不分淡水和海水）。圖在 room.js，材料在 craft.js ----------
   缸裡的一隻是 { k 種類, w 重量, e [哪一天, 吃了幾公斤, { 作物的特性: 吃了幾公斤 }] }，養出來的還有 z、n、x、r，寫在 fry.js */
const TANKS = { tankS: { max: 9, big: 0, sea: 30, fresh: 24 }, tankM: { max: 12, big: 0, sea: 55, fresh: 80 }, tankL: { max: 20, big: 5, sea: 1e9, fresh: 1e9 } };
const sort = k => FISH[k] ? k : k.split('_')[0], bigFish = k => FISH[sort(k)].kg >= 20; // 20 公斤以上算大型魚
const canKeep = (t, k) => { const d = FISH[sort(k)]; if (d.size) return t === 'tankL' || d.size === 'small' || t === 'tankM' && d.size === 'mid'; return d.base <= (d.at.fresh ? TANKS[t].fresh : TANKS[t].sea); };
const sizeOf = k => FISH[sort(k)].size ? FISH[sort(k)].size : bigFish(k) ? 'big' : canKeep('tankS', k) ? 'small' : 'mid', weighAny = k => GRAND[k] ? weigh(k) : +(FISH[k].kg * (.75 + Math.random() * .5)).toPrecision(3); // 放進魚缸時，普通的魚也量一次重量
const noRoom = (t, f, k) => f.length >= TANKS[t].max ? 'full' : bigFish(k) && f.filter(q => bigFish(q.k)).length >= TANKS[t].big ? 'big' : '';
const cleanTank = (t, d) => (Array.isArray(d) ? d : []).reduce((f, q) => { if (q && typeof q === 'object' && typeof q.k === 'string' && Object.prototype.hasOwnProperty.call(CATCH, q.k) && canKeep(t, q.k) && !noRoom(t, f, q.k)) f.push({ k: q.k, ...(typeof q.w === 'number' && q.w > 0 && q.w < 1e4 ? { w: q.w } : {}), ...(Array.isArray(q.e) && Number.isInteger(q.e[0]) && typeof q.e[1] === 'number' && q.e[1] > 0 && q.e[1] <= 8 ? { e: [q.e[0], q.e[1], ...(q.e[2] && typeof q.e[2] === 'object' ? [Object.fromEntries(Object.entries(q.e[2]).filter(([t, n]) => Object.prototype.hasOwnProperty.call(GARDEN.TRAITS, t) && typeof n === 'number' && n > 0 && n <= 8).slice(0, 40))] : [])] } : {}), ...(Array.isArray(q.s) && Number.isInteger(q.s[0]) && typeof q.s[1] === 'number' && q.s[1] > 0 && q.s[1] <= 8 ? { s: [q.s[0], q.s[1], ...(q.s[2] && typeof q.s[2] === 'object' ? [Object.fromEntries(Object.entries(q.s[2]).filter(([t, n]) => Object.prototype.hasOwnProperty.call(GARDEN.TRAITS, t) && typeof n === 'number' && n > 0 && n <= 8).slice(0, 40))] : [])] } : {}), ...(Number.isInteger(q.d) && q.d > 0 ? { d: q.d } : {}), ...FRY.clean(q) }); return f; }, []);
const cleanFood = d => { const known = c => typeof c === 'string' && (c.startsWith('m:') ? !!GARDEN.parse(c.slice(2)) : Object.prototype.hasOwnProperty.call(GARDEN.CROPS, c) || Object.prototype.hasOwnProperty.call(GARDEN.TREES, c)), food = (Array.isArray(d) ? d : []).filter(o => o && known(o.c) && o.g > 0 && o.g < 100 && o.t > 0 && o.t < 1e15).slice(-40).map(o => ({ c: o.c, g: +(+o.g).toFixed(4), t: +o.t })); return food.length ? { food } : {}; }; // 魚缸裡沒吃完的作物
const LURE = 2.5; // 吃了容易釣到稀有魚的食物時，原價 40 島幣以上的魚機率變幾倍
const RARE = 75; // 原價幾島幣以上算稀有魚，超級釣竿會讓這些魚的機率變 3 倍
function catchFish(zone, hour, lure, times = 1, water = '') { // water：河和湖是哪一種（river 或 lake）
  const night = hour < 6 || hour >= 19, list = Object.entries(FISH).filter(([, d]) => d.at[zone] && (!d.night || night) && (!d.only || d.only === water)).map(([k, d]) => [k, d.at[zone] * (lure && d.base >= 40 ? LURE : 1)]);
  const sum = q => q.reduce((a, [, w]) => a + w, 0), rare = list.filter(([k]) => FISH[k].base >= RARE), p = sum(rare) / sum(list), to = Math.min(.7, p * times);
  if (times > 1 && p > 0 && p < to) rare.forEach(q => { q[1] *= to * (1 - p) / (p * (1 - to)); }); // 調整比重，讓稀有魚的機率剛好是 times 倍
  let n = Math.random() * sum(list);
  for (const [k, w] of list) if ((n -= w) < 0) return k;
  return list[0][0];
}

/* ---------- 特別的魚：釣起來的時候決定。x 是價格幾倍，odds 是機率。背包裡的代號是「魚_種類」，例如 tuna_gold、tuna_big_gold ---------- */
const GRADE = { big: { x: 2, odds: .1 }, gold: { x: 8, odds: .02 }, holy: { x: 16, odds: .005 }, alt: { x: 4, odds: .08 } }; // 體型大、金色、發白光、換了顏色。新的要加在最後面，舊存檔的代號才不會變
// 每種魚有自己的稱呼：[大的, 換顏色的, 金色的, 發白光的, 換成什麼色相]
const WORDS = {
  sardine: [L('壯碩'), L('櫻花'), L('秋穗'), L('鱗光'), 340],
  mackerel: [L('領隊'), L('薰衣'), L('麥浪'), L('晨霧'), 270],
  shrimp: [L('長鬚'), L('青瓷'), L('麥芽'), L('玻璃'), 165],
  bream: [L('宴席'), L('湖水'), L('福氣'), L('初雪'), 195],
  squid: [L('寬袍'), L('墨紫'), L('夕照'), L('珍珠'), 280],
  clown: [L('團長'), L('藍調'), L('獎盃'), L('白紗'), 215],
  crab: [L('鐵鉗'), L('磚紅'), L('銅鑼'), L('貝白'), 8],
  seahorse: [L('駿馬'), L('松針'), L('騎士'), L('神駒'), 140],
  puffer: [L('氣球'), L('粉撲'), L('燈籠'), L('棉絮'), 335],
  parrot: [L('歌王'), L('晚霞'), L('金嗓'), L('白羽'), 15],
  octopus: [L('船錨'), L('海溝'), L('船長'), L('白霧'), 225],
  lionfish: [L('鬃王'), L('青銅'), L('驕陽'), L('霜鬃'), 175],
  grouper: [L('磐石'), L('青苔'), L('礦脈'), L('白堊'), 110],
  tuna: [L('遠洋'), L('緋紅'), L('旭日'), L('北極'), 355],
  lobster: [L('將軍'), L('靛藍'), L('戰甲'), L('骨瓷'), 225],
  sunfish: [L('飛碟'), L('青梅'), L('正午'), L('滿月'), 155],
  nautilus: [L('迴廊'), L('星雲'), L('羅盤'), L('螺鈿'), 270],
  angler: [L('深淵'), L('磷火'), L('提燈'), L('燈塔'), 130],
  marlin: [L('長槍'), L('朱砂'), L('冠軍'), L('白帆'), 8],
  oarfish: [L('龍王'), L('紫綢'), L('錦緞'), L('流星'), 285],
  coelacanth: [L('祖父'), L('鐵鏽'), L('古幣'), L('化石'), 18],
  kingcrab: [L('霸主'), L('松石'), L('權杖'), L('冰山'), 160],
  bluefin: [L('重砲'), L('烏梅'), L('頭獎'), L('浪花'), 310],
  giantsquid: [L('海怪'), L('綠潮'), L('海盜'), L('蒼白'), 140],
  ancient: [L('太古'), L('火山'), L('神殿'), L('黎明'), 5],
  ray: [L('斗篷'), L('暮紫'), L('金盤'), L('月暈'), 285],
  flounder: [L('門板'), L('苔痕'), L('金箔'), L('雪片'), 120],
  glowshrimp: [L('長槳'), L('莓紅'), L('稻浪'), L('冰糖'), 335],
  crucian: [L('圓胖'), L('藍布'), L('稻草'), L('豆腐'), 210],
  carp: [L('龍門'), L('丹頂'), L('節慶'), L('白玉'), 355],
  crayfish: [L('拳王'), L('牛仔'), L('銅鈴'), L('瓷娃'), 215],
  catfish: [L('泥沼'), L('芋頭'), L('奶油'), L('麵粉'), 275],
  trout: [L('激流'), L('楓葉'), L('銀杏'), L('溪霧'), 15],
  ayu: [L('頭目'), L('紫藤'), L('蜂蜜'), L('清泉'), 265],
  eel: [L('長龍'), L('墨綠'), L('蒲燒'), L('絲帶'), 150],
  eleceel: [L('高壓'), L('霓虹'), L('燈泡'), L('白熾'), 315],
  gold: [L('富翁'), L('青花'), L('金磚'), L('柳絮'), 220],
  sturgeon: [L('元老'), L('藏青'), L('金鱗'), L('冰川'), 230],
  guppy: [L('舞裙'), L('夜曲'), L('金粉'), L('羽紗'), 140],
  arapaima: [L('河神'), L('烏木'), L('寶藏'), L('月白'), 265],
};
const word = (k, g) => WORDS[k][['big', 'alt', 'gold', 'holy'].indexOf(g)], ORDER = ['big', 'alt', 'gold', 'holy'], words = (k, g) => ORDER.filter(q => g.split('_').includes(q)).map(q => word(k, q));
const MIXES = Object.keys(GRADE).reduce((all, g) => [...all, ...all.map(q => [...q, g])], [[]]).slice(1).sort((a, b) => a.length - b.length).map(q => q.join('_')), times = g => g.split('_').reduce((a, q) => a * GRADE[q].x, 1); // 可以疊加，價格把倍率相乘
const grade = (up = {}) => Object.keys(GRADE).filter(g => Math.random() < GRADE[g].odds * (up[g] || 1)).join('_'); // 每一種各自抽，都抽中就疊在一起
const titled = (k, g, name) => EN ? `${words(k, g).join(' ')} ${name.toLowerCase()}` : words(k, g).join('') + name;
const GRAND = Object.fromEntries(Object.entries(FISH).flatMap(([k, d]) => MIXES.map(g => [`${k}_${g}`, { name: titled(k, g, d.name), price: d.price * times(g), of: k, grade: g }])));
const CATCH = { ...FISH, ...GRAND };
const weigh = k => { const { of, grade } = GRAND[k]; return +(FISH[of].kg * (.75 + Math.random() * .5) * (/big/.test(grade) ? 2 + Math.random() : 1)).toPrecision(3); }; // 特別的魚多重（公斤），巨大的是 2 到 3 倍

/* ---------- 食物店：boost 吃了的效果, mins 維持幾分鐘 ---------- */
const BOOST = { walk: L('走路變快'), gather: L('採集每次多 1 個'), fish: L('魚比較快上鉤'), lure: L('容易釣到稀有的魚'), mutate: L('作物容易突變'), glow: L('晚上身邊會發光') };
const MEALS = {
  bread: { name: L('麵包'), cost: 20, boost: ['walk'], mins: 10 },
  soup:  { name: L('蔬菜湯'), cost: 35, boost: ['gather'], mins: 10 },
  bento: { name: L('烤魚飯'), cost: 45, boost: ['fish'], mins: 10 },
  cake:  { name: L('草莓蛋糕'), cost: 90, boost: ['walk', 'gather', 'fish'], mins: 15 },
};
const SNACKS = { onigiri: { name: L('海苔飯糰'), cost: 60, boost: ['lure'], mins: 15 } }; // 只有漁市場賣
/* ---------- 營火料理：cost 材料（anyfish 是任何一種漁獲）, price 拿到食物店的賣價 ---------- */
const DISHES = {
  grillfish: { name: L('烤魚'), cost: { anyfish: 1, wood: 2 }, price: 14, boost: ['fish'], mins: 15 },
  omelet:    { name: L('蘿蔔煎蛋'), cost: { egg: 2, radish: 2 }, price: 48, boost: ['walk'], mins: 15 },
  jampie:    { name: L('草莓派'), cost: { strawberry: 4, egg: 1, milk: 1 }, price: 80, boost: ['walk', 'gather'], mins: 20 },
  grillcorn: { name: L('烤玉米'), cost: { corn: 1, wood: 2 }, price: 105, boost: ['gather'], mins: 20 },
  stew:      { name: L('海鮮濃湯'), cost: { anyfish: 2, milk: 1, carrot: 2 }, price: 85, boost: ['fish', 'gather'], mins: 20 },
  applepie:  { name: L('蘋果派'), cost: { apple: 3, egg: 1, milk: 1 }, price: 155, boost: ['walk', 'fish'], mins: 25 },
  pumpkinpie: { name: L('南瓜派'), cost: { pumpkin: 1, egg: 2, milk: 1 }, price: 400, boost: ['walk', 'gather', 'fish'], mins: 30 },
  friedshrimp: { name: L('炸蝦'), cost: { shrimp: 3, egg: 1 }, price: 60, boost: ['walk'], mins: 20 },
  takoyaki:  { name: L('章魚燒'), cost: { octopus: 1, egg: 1, lettuce: 1 }, price: 85, boost: ['gather'], mins: 25 },
  unagi:     { name: L('蒲燒鰻魚'), cost: { eel: 1, wood: 2 }, price: 42, boost: ['walk', 'gather'], mins: 20 },
  sashimi:   { name: L('綜合生魚片'), cost: { tuna: 1, bream: 1 }, price: 115, boost: ['fish', 'lure'], mins: 25 },
  marlinsteak: { name: L('旗魚排'), cost: { marlin: 1, wood: 2 }, price: 210, boost: ['walk', 'fish', 'lure'], mins: 30 },
  seafoodrice: { name: L('海鮮燉飯'), cost: { shrimp: 2, crab: 1, tomato: 2 }, price: 130, boost: ['mutate'], mins: 30 },
  lobsterfeast: { name: L('焗烤龍蝦'), cost: { lobster: 1, milk: 1 }, price: 130, boost: ['mutate', 'gather'], mins: 60 },
  lanternpot: { name: L('安康魚燈籠鍋'), cost: { angler: 1, carrot: 2 }, price: 230, boost: ['glow', 'lure', 'mutate'], mins: 60 },
};
const EATS = { ...MEALS, ...SNACKS, ...DISHES }, ALL = { ...FARMED, ...CATCH, ...EATS };

/* ---------- 材料店：[買價, 賣價] ---------- */
const TRADE = { wood: [8, 3], stone: [8, 3], sand: [8, 3], metal: [30, 12], wool: [25, 10], rope: [60, 22], plank: [30, 10], glass: [45, 15], ingot: [90, 34] };

/* ---------- 村民的工作：白天會隨機去做；也可以由玩家拜託，WORK 之後帶回 give ---------- */
const WORK = 30 * MIN;
const JOBS = {
  water:  { at: 'yourField', act: 'water', doing: L('幫你的田澆水'), tell: L('我把水壺裝得滿滿的。澆水要慢慢來，土才喝得到。'), give: { coins: 20 } },
  wood:   { at: 'southWood', act: 'chop', doing: L('劈柴'), tell: L('這根木頭的年輪好漂亮，我數到二十三圈。'), give: { wood: 8 } },
  stone:  { at: 'cliff', act: 'mine', doing: L('在山崖下敲石頭'), tell: L('敲石頭要聽聲音，清脆的那種最好用。'), give: { stone: 7 } },
  sand:   { at: 'southPier', act: 'dig', doing: L('在海灘挖沙'), tell: L('我剛挖到一個貝殼，又把它埋回去了。'), give: { sand: 8 } },
  milk:   { at: 'ranch', act: 'basket', doing: L('在牧場擠牛奶'), tell: L('乳牛說今天的草特別甜，所以牛奶也特別甜。'), give: { milk: 2 } },
  trade:  { at: 'trade', act: 'sell', doing: L('在研究所幫作物量體重'), tell: L('這顆好重！等一下，是我的手也放上去了。'), give: { coins: 60 } },
  egg:    { at: 'coop', act: 'basket', doing: L('在雞舍撿雞蛋'), tell: L('撿雞蛋的時候要先跟母雞說謝謝。'), give: { egg: 4 } },
  wool:   { at: 'sheep', act: 'shear', doing: L('幫綿羊梳毛'), tell: L('綿羊被梳毛的時候會瞇眼睛，你看。'), give: { wool: 3 } },
  fish:   { at: 'eastPier', act: 'fish', doing: L('釣今天的晚餐'), tell: L('噓，浮標剛剛動了一下。'), give: { mackerel: 3 } },
  harbor: { at: 'harbor', act: 'basket', doing: L('在漁港幫忙搬漁獲'), tell: L('每一箱都好重，可是螃蟹會自己動，不知道算不算幫忙。'), give: { shrimp: 2, mackerel: 2 } },
  cook:   { at: 'foodShop', act: 'sell', doing: L('在食物店當店員'), tell: L('歡迎光臨！麵包剛出爐，小心燙。'), give: { bread: 1, soup: 1 } },
  store:  { at: 'matShop', act: 'sell', doing: L('在材料店整理貨架'), tell: L('木頭放左邊，石頭放右邊，我站中間。'), give: { plank: 3 } },
  castle: { at: 'castle', act: 'broom', doing: L('打掃城堡前面的庭院'), tell: L('城堡好大，掃完一圈，第一片葉子又掉下來了。'), give: { coins: 60 } },
  plaza:  { at: 'plaza', act: 'broom', doing: L('打掃廣場'), tell: L('掃乾淨一點，大家走起來才舒服。'), give: { coins: 40 } },
  flower: { at: 'eastLake', act: 'water', doing: L('照顧湖邊的花'), tell: L('這些花沒有人種，可是總要有人照顧。'), give: { coins: 50 } },
};

/* ---------- 圖 ---------- */
const bag = col => sprite(16, 18, () => { R(3, 5, 10, 11, '#e8cf9a'); R(3, 5, 2, 11, '#fff0c8'); R(11, 5, 2, 11, '#bd985a'); R(4, 2, 8, 3, '#d9b676'); R(3, 5, 10, 1, '#8a5a2c'); blob(8, 11, 3, 3, col); }, INK);
const rodPic = (stick, grip, reel, bob, shine) => sprite(18, 18, () => { line(2, 15, 14, 3, stick, 2); R(2, 13, 4, 3, grip); line(15, 3, 15, 11, '#e8f4f8'); R(14, 11, 3, 3, bob); R(6, 11, 3, 3, reel); if (shine) { R(9, 8, 1, 1, '#fff'); R(12, 5, 1, 1, '#fff'); } }, INK);
const PICS = {
  egg: sprite(14, 16, () => { ball(7, 9, 5, 6, ['#c9a184', '#ecd0b2', '#fbeedb', '#ffffff']); }, INK),
  milk: sprite(14, 20, () => { R(3, 8, 8, 10, '#fdfbf4'); R(9, 8, 2, 10, '#cfd6df'); R(5, 4, 4, 4, '#e8eef2'); R(4, 2, 6, 3, '#4d86c6'); R(3, 11, 8, 3, '#7ab6e2'); }, INK),
  wool: sprite(20, 16, () => { for (const [x, y] of [[6, 9], [13, 9], [9, 6], [10, 11]]) ball(x, y, 5, 4, ['#b8aeb8', '#e2dcd8', '#faf6ee', '#ffffff']); line(6, 9, 9, 7, '#c9c0c4'); line(12, 10, 15, 8, '#c9c0c4'); }, INK),
  rope: sprite(18, 16, () => { for (let i = 0; i < 3; i++) { blob(9, 5 + i * 3.4, 7, 2.8, '#8a5a2c'); blob(9, 4.4 + i * 3.4, 6.4, 2.2, '#d9b06a'); for (let x = 3; x < 15; x += 3) R(x, 4 + i * 3.4, 1, 2, '#a4753a'); } blob(9, 4, 3, 1.2, '#8a5a2c'); }, INK),
  rod: rodPic(BARK[2], BARK[0], '#9fb6c8', '#e2433b'), rod2: rodPic('#6f8fb0', '#2f4560', '#e8eef2', '#3f9a5a'), rod3: rodPic('#f4c22e', '#8a3fa0', '#5fd0f0', '#e2433b', true),
  hand: sprite(14, 14, () => { R(4, 3, 2, 6, '#ffd9b3'); R(6, 2, 2, 7, '#ffd9b3'); R(8, 2, 2, 7, '#ffe6cc'); R(10, 4, 2, 6, '#ffd9b3'); R(4, 8, 8, 4, '#ffd9b3'); R(2, 7, 2, 3, '#eeb488'); R(3, 9, 2, 2, '#eeb488'); R(5, 11, 6, 1, '#eeb488'); for (const x of [6, 8, 10]) R(x, 4, 1, 4, '#c98a5e'); }, INK),
  up_walk: sprite(14, 14, () => { R(4, 1, 4, 7, '#a4532f'); R(4, 7, 8, 4, '#c8703f'); R(4, 1, 4, 2, '#f0d8a8'); R(3, 11, 10, 2, '#4a2a1c'); R(9, 8, 1, 2, '#f0d8a8'); }, INK),
  up_gather: sprite(14, 14, () => { R(2, 6, 7, 6, BARK[2]); R(2, 6, 7, 2, BARK[3] || '#c08a50'); blob(9, 10, 2.4, 2.4, '#e8c890'); R(9, 1, 2, 6, '#5cae3a'); R(7, 3, 6, 2, '#5cae3a'); }, INK),
  up_fish: sprite(14, 14, () => { ball(7, 8, 4.4, 4.4, ['#b8c4cc', '#dfe8ec', '#ffffff', '#ffffff']); R(3, 4, 8, 4, '#e2433b'); R(6, 1, 2, 3, '#4a2a1c'); }, INK),
  up_lure: sprite(16, 14, () => { ball(6, 7, 5, 3.6, ['#a86a08', '#dca01c', '#f8d048', '#fff3a0']); for (let i = 0; i < 3; i++) R(11 + i, 6 - i, 1, 3 + i * 2, '#dca01c'); R(3, 6, 1, 2, INK); }, INK),
  up_mutate: sprite(14, 14, () => { R(6, 6, 2, 7, '#3f8a3a'); ball(4, 5, 3, 2.4, ['#8a3fa0', '#b45fd0', '#d88cf0', '#f4c8ff']); ball(10, 4, 3, 2.4, ['#1c7a9a', '#38a8c8', '#6cd4ea', '#c8f6ff']); }, INK),
  up_glow: sprite(14, 14, () => { ball(7, 6, 4.4, 4.4, ['#d89018', '#f4c22e', '#ffe878', '#fffbd0']); R(5, 10, 4, 3, '#7a8894'); }, INK),
  // 魚的圖在 fish.js
  onigiri: sprite(18, 18, () => { for (let y = 3; y < 16; y++) { const w = (y - 1) * .5; R(9 - w, y, w * 2, 1, y < 6 ? '#ffffff' : '#f4f2ea'); } R(6, 10, 6, 6, '#23382c'); R(8, 6, 2, 2, '#e8485c'); }, INK),
  friedshrimp: sprite(24, 18, () => { blob(12, 13, 10, 3, '#f6efe0'); for (const y of [5, 9]) { ball(11, y, 7, 2.4, ['#a8641a', '#dba02a', '#f8cf60', '#fff0b8']); R(18, y - 2, 3, 4, '#e8485c'); } R(3, 12, 5, 2, '#6cbf4a'); }, INK),
  takoyaki: sprite(24, 16, () => { R(2, 9, 20, 5, '#c98544'); R(2, 9, 20, 1, '#ffe0a8'); for (const x of [6, 12, 18]) { ball(x, 7, 3.2, 3.2, ['#7a3c14', '#b8682a', '#e8a04c']); R(x - 2, 4, 4, 2, '#5a2814'); R(x - 1, 4, 1, 1, '#fff0b8'); R(x + 1, 5, 1, 1, '#6cbf4a'); } }, INK),
  unagi: sprite(24, 16, () => { R(2, 5, 20, 9, '#2a1a1f'); R(3, 6, 18, 7, '#fffdf4'); for (const x of [4, 13]) { R(x, 6, 7, 6, '#8a4418'); R(x, 7, 7, 1, '#d08a34'); R(x, 10, 7, 1, '#d08a34'); } }, INK),
  sashimi: sprite(24, 16, () => { blob(12, 9, 10, 5, '#4a6a8a'); blob(12, 8, 9, 4, '#e8f0f4'); for (const [x, c] of [[5, '#e8485c'], [9, '#e8485c'], [13, '#ffb0a0'], [17, '#ffb0a0']]) { R(x, 5, 3, 6, c); R(x, 7, 3, 1, '#ffe0d8'); } R(3, 9, 3, 2, '#6cbf4a'); }, INK),
  marlinsteak: sprite(24, 16, () => { blob(12, 9, 10, 5, '#f6efe0'); ball(12, 8, 7, 4, ['#7a4a2a', '#c08050', '#f0c090', '#ffe8cc']); for (const x of [8, 12, 16]) line(x, 5, x - 2, 10, '#6a3a1c'); R(17, 10, 4, 2, '#ffe04f'); }, INK),
  seafoodrice: sprite(24, 18, () => { blob(12, 10, 10, 5, '#3a3440'); blob(12, 9, 9, 4, '#f8c84a'); for (const [x, y, c] of [[6, 7, '#ee8060'], [12, 6, '#ee8060'], [16, 9, '#e8485c'], [9, 10, '#6cbf4a'], [14, 11, '#6cbf4a']]) R(x, y, 3, 2, c); }, INK),
  lobsterfeast: sprite(28, 18, () => { blob(14, 11, 12, 5, '#f6efe0'); ball(14, 9, 8, 4, ['#8f1c24', '#d8382f', '#ff7050', '#ffc0a0']); R(9, 7, 10, 3, '#ffe28a'); R(11, 6, 5, 1, '#fff6c8'); ball(4, 8, 2.6, 3, ['#8f1c24', '#d8382f']); ball(24, 8, 2.6, 3, ['#8f1c24', '#d8382f']); }, INK),
  lanternpot: sprite(24, 22, () => { blob(12, 9, 10, 4, '#6a4a3a'); blob(12, 9, 8.6, 3, '#ffd35c'); R(6, 8, 4, 2, '#5e5270'); R(14, 8, 3, 2, '#f08c2c'); for (let y = 11; y < 20; y++) R(2 + (y - 11) * .6, y, 20 - (y - 11) * 1.2, 1, y < 13 ? '#c84a34' : '#8f2a30'); ball(12, 3, 2.4, 2.4, ['#f7c62f', '#fff3a0', '#ffffff']); }, INK),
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
FINE.keys.forEach(k => { let im; Object.defineProperty(PICS, k, { enumerable: true, get: () => im = im || FINE.pic(k) }); });
const SEEDS = { blueberry: '#5a78cf', watermelon: '#2f8a3a', bamboo: '#96cf55', mushroom: '#a9b4ee', grape: '#9a55c0', sunflower: '#ffc928', beanstalk: '#1f9a5a', starflower: '#7a8cf0', radish: '#e63f3c', lettuce: '#57b53a', carrot: '#f08c2c', strawberry: '#bb2331', tomato: '#dc4a36', corn: '#f8cf45', pumpkin: '#cf641e', apple: '#b92430', orange: '#f7992f', peach: '#ffae88', pepper: '#f0402c', asparagus: '#93c862', goldcactus: '#ffd34d', pearcactus: '#e8508c', redrose: '#a81c34', glowshroom: '#5cf0b8', banana: '#fbdc48', kiwifruit: '#9c7a50', ...Object.fromEntries(Object.entries(ART.RARE).map(([k, p]) => [k, p[2]])) };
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
/* 特別的魚用原本的圖改：巨大放大，黃金、聖光和異色換顏色。用到的時候才畫 */
const TINT = { gold: ['#7a4a08', '#c4860f', '#f4c22e', '#fff3a0'], holy: ['#8a7ac8', '#c8c0f4', '#f4f0ff', '#ffffff'], gold_holy: ['#c4860f', '#f8cf4a', '#fff6c0', '#ffffff'] };
function altered(d, to) { // 整條換成另一個色系：原本顏色的差別留一些，灰白的地方也染上顏色
  const read = i => { const r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo; return { h: !c ? 0 : 60 * (hi === r ? ((g - b) / c + 6) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4), s: !c ? 0 : c / Math.max(1, 255 - Math.abs(hi + lo - 255)), l: (hi + lo) / 510 }; };
  let x = 0, y = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const q = read(i); if (q.l > .15) { x += Math.cos(q.h * Math.PI / 180) * q.s; y += Math.sin(q.h * Math.PI / 180) * q.s; } } const mean = Math.atan2(y, x) * 180 / Math.PI;
  return i => { const { h, s, l } = read(i); if (l > .94) return [d[i], d[i + 1], d[i + 2]]; const off = ((h - mean + 540) % 360) - 180, hue = (to + (s < .2 ? 0 : off * .35) + 360) % 360, m = Math.max(.55, Math.min(.85, s)) * Math.min(l, 1 - l); return [0, 8, 4].map(n => { const k = (n + hue / 30) % 12; return Math.round(255 * (l - m * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }); };
}
function dressed(k, g, same) { // same：巨大的也不放大
  const im = PICS[k], big = !same && /big/.test(g) ? 1.6 : 1, alt = /alt/.test(g), hue = g.split('_').filter(q => TINT[q]).join('_'), cv = document.createElement('canvas'); cv.width = Math.round(im.width * big); cv.height = Math.round(im.height * big);
  const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0, cv.width, cv.height); if (!hue && !alt) return cv;
  const rgb = hue && TINT[hue].map(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16))), d = c.getImageData(0, 0, cv.width, cv.height), tint = alt && altered(d.data.slice(), WORDS[k][4]);
  const lights = []; for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] && d.data[i] + d.data[i + 1] + d.data[i + 2] > 110) lights.push(d.data[i] * .3 + d.data[i + 1] * .59 + d.data[i + 2] * .11); const half = Math.min(140, lights.sort((a, b) => a - b)[lights.length >> 1]);
  for (let i = 0; i < d.data.length; i += 4) { const p = d.data, l = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; if (p[i + 3] && !(p[i] === 42 && p[i + 1] === 26 && p[i + 2] === 31)) (hue && !(alt && l < half) ? rgb[l < 80 ? 0 : l < 125 ? 1 : l < 190 ? 2 : 3] : tint(i)).forEach((v, j) => { p[i + j] = v; }); } // 異色又是黃金或聖光：暗的地方留異色
  c.putImageData(d, 0, 0); return cv;
}
const minis = {}, mini = (k, wide, im = PICS[k], edge = INK) => { // 島上用的小圖：把魚縮小，再描一次邊。wide 是要多寬（不含描邊），edge 是邊的顏色
  wide = wide || Math.round((im.width - 2) / 1.5); const id = k + wide; if (minis[id]) return minis[id]; const W = im.width - 2, H = im.height - 2, f = Math.max(1, W / wide), w = Math.max(3, Math.round(W / f)), h = Math.max(3, Math.round(H / f)), d = im.getContext('2d').getImageData(1, 1, W, H).data;
  return minis[id] = sprite(w + 2, h + 2, () => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sum = [0, 0, 0]; let n = 0, all = 0, ink = 0; for (let j = Math.floor(y * H / h); j < Math.max(Math.floor(y * H / h) + 1, (y + 1) * H / h); j++) for (let i = Math.floor(x * W / w); i < Math.max(Math.floor(x * W / w) + 1, (x + 1) * W / w); i++) { all++; const q = (j * W + i) * 4; if (!d[q + 3]) continue; if (d[q] === 42 && d[q + 1] === 26 && d[q + 2] === 31) { ink++; continue; } n++; for (const c of [0, 1, 2]) sum[c] += d[q + c]; }
    if (ink && n + ink === all && ink >= all * .45) R(x + 1, y + 1, 1, 1, INK); else if (n >= all * .4) R(x + 1, y + 1, 1, 1, 'rgb(' + sum.map(v => Math.round(v / n)) + ')'); }
  }, edge);
};
const plainBig = {}, fine = k => FINE.large(GRAND[k] && /big/.test(GRAND[k].grade) ? plainBig[k] = plainBig[k] || dressed(GRAND[k].of, GRAND[k].grade, true) : PICS[k]); // 魚缸放大看用的。巨大的魚照重量放大，圖不用先放大
const heavy = q => { const kg = FISH[sort(q.k)].kg; return Math.max(.7, Math.min(1.7, Math.sqrt((q.w || kg) / kg))); }; // 比同一種魚的一般重量大多少倍：越重的畫得越大
const long = k => FISH[sort(k)].long || 1, span = q => long(q.k) * 37 * Math.pow(FISH[sort(q.k)].kg / .1, .118) * heavy(q); // 放大看時畫多寬。不同魚種也照重量分大小，但差距縮小，小蝦才看得見
Object.keys(GRAND).forEach(k => { let im; Object.defineProperty(PICS, k, { get: () => im = im || dressed(GRAND[k].of, GRAND[k].grade) }); });
return { altered: (d, k) => altered(d, WORDS[k][4]), fine, mini, heavy, long, span, sizeOf, weighAny, TANKS, sort, bigFish, canKeep, noRoom, cleanTank, cleanFood, weigh, word, words, RARE, GRADE, MIXES, grade, GRAND, CATCH, GONE, LAY, FARMED, FISH, ZONES, catchFish, BOOST, MEALS, SNACKS, DISHES, EATS, ALL, TRADE, WORK, JOBS, PICS, ACTS };
})();

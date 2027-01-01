/* 望月島的地圖。單位是格；農場在原點附近，座標可以是負的。 */
const WORLD = (() => {
'use strict';
const { hash, noise } = ART;
const X0 = -64, Y0 = -146, W = 290, H = 226; // 整個世界，包含四周的海
const within = (x, y, [a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h;
const index = (x, y) => (y - Y0) * W + (x - X0);
const inWorld = (x, y) => x >= X0 && y >= Y0 && x < X0 + W && y < Y0 + H;
const eachTile = fn => { for (let y = Y0; y < Y0 + H; y++) for (let x = X0; x < X0 + W; x++) fn(x, y, index(x, y)); };

/* ---------- 農場 ---------- */
const OLD_TREES = [[24, 16], [27, 16], [30, 16], [24, 19], [27, 19], [30, 19]];
const FARM = [0, -1, 37, 31];
const STONE = [[4, 12, 32, 2], [7, 9, 2, 3], [21, 9, 2, 3], [27, 9, 2, 3], [21, 14, 2, 8], [22, 22, 1, 2], [8, 17, 2, 3], [9, 19, 3, 2],
  [76, 42, 17, 9], [93, 42, 4, 3], [36, 10, 14, 2], [14, 7, 5, 5], [13, 8, 7, 3], [80, 6, 9, 3], [83, 9, 3, 3], [162, -48, 9, 3], [165, -45, 3, 3], [-20, -119, 7, 3]]; // 商店街、聖誕樹廣場、涼亭廣場、城堡庭院、雪山頂的觀景台
const DIRT = [[0, 23, 10, 7]];

/* ---------- 海岸、河流、湖泊 ---------- */
function lineDist(x, y, pts) {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], bx = pts[i][0] - ax, by = pts[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by)));
    d = Math.min(d, Math.hypot(x - ax - bx * t, y - ay - by * t));
  }
  return d;
}
const RIVER = [[-60, 15], [-20, 16], [-13, 14.5], [-7, 16.5], [-1, 15.5], [5, 15.3], [11, 16], [16, 18], [19.5, 21.5], [20.5, 25], [20.5, 34], [22.5, 40], [19, 47], [20, 80]];
const LAKES = [[176, 4, 5, 3.4], [46, -92, 5, 3.6], [66, -2, 6, 4.5], [28, -30, 5.5, 4], [74, 27, 4, 3], [88, -44, 5.5, 3.6], [44, -54, 5, 3.4]]; // 前兩個在玫瑰平原和北方森林；[88, -44] 是沙漠綠洲
// 東南邊伸進海裡的漁港半島，和原本的海岸接在一起
function cape(x, y) {
  const dx = Math.abs(x - 84) / 15, dy = Math.abs(y - 41) / 9.5; if (dx > 2.8 || dy > 3.4) return -99;
  return (1 - (dx ** 2.4 + dy ** 2.4) ** (1 / 2.4)) * 9.5 + (noise(x / 6, y / 6, 75) - .5) * 4;
}
// 東北角：沙漠所在的大片陸地
function corner(x, y) {
  const dx = Math.abs(x - 96) / 33, dy = Math.abs(y + 47) / 28; if (dx > 1.8 || dy > 1.8) return -99;
  return (1 - (dx ** 2.3 + dy ** 2.3) ** (1 / 2.3)) * 28 + (noise(x / 14, y / 14, 78) - .5) * 12 + (noise(x / 6, y / 6, 79) - .5) * 4;
}
// 西北角：雪地高原所在的陸地
function peak(x, y) {
  const dx = Math.abs(x + 15) / 27, dy = Math.abs(y + 68) / 23; if (dx > 1.9 || dy > 1.9) return -99;
  return (1 - (dx ** 2.3 + dy ** 2.3) ** (1 / 2.3)) * 24 + (noise(x / 14, y / 14, 101) - .5) * 12 + (noise(x / 6, y / 6, 102) - .5) * 4;
}
// 後來長出來的土地：東邊的玫瑰平原、北邊的森林、往北延伸的雪山，還有它們和舊島相接的地方。舊島的陸地一格都不會少
const lobe = (x, y, cx, cy, rx, ry, k) => { const dx = Math.abs(x - cx) / rx, dy = Math.abs(y - cy) / ry; return dx > 1.9 || dy > 1.9 ? -99 : (1 - (dx ** 2.3 + dy ** 2.3) ** (1 / 2.3)) * k; };
const rough = (d, x, y, a, p, seed, b, q) => d < -60 ? d : d + (noise(x / a, y / a, seed) - .5) * p + (noise(x / b, y / b, seed + 1) - .5) * q;
const east2 = (x, y) => rough(lobe(x, y, 168, -25, 38.5, 41, 30), x, y, 14, 13, 121, 6, 5);
const north2 = (x, y) => rough(lobe(x, y, 52, -90, 25.5, 26.5, 23), x, y, 13, 10, 124, 6, 4);
const peak2 = (x, y) => rough(lobe(x, y, -15, -99, 26, 27, 25), x, y, 14, 11, 131, 6, 4);
const mid2 = (x, y) => rough(lobe(x, y, 17, -85, 17, 15, 15), x, y, 10, 6, 133, 5, 3);
function neck(x, y) { if (x < 34 || x > 164 || y < -96 || y > 20) return -99; const d = lineDist(x, y, [[124, -2], [132, -5], [142, -8]]), e = lineDist(x, y, [[56, -60], [57, -74]]); return Math.min(d, e) > 20 ? -99 : e < d ? 8 - e + (noise(x / 7, y / 7, 126) - .5) * 4 : 7 - d + (noise(x / 7, y / 7, 123) - .5) * 4; }
const coast = (x, y) => Math.max(coast0(x, y), peak2(x, y), mid2(x, y), east2(x, y), neck(x, y), north2(x, y));
// 離海岸的距離，負的在海裡。幾個不同頻率的波疊起來，形成自然的海灣和岬角
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function coast0(x, y) { // 一開始就有的島
  const dx = (x - 38) / (x > 38 ? 57 + 22 * smooth((26 - y) / 30) : 57), dy = y / (52 + 27 * smooth(-y / 26)), // 北邊和東邊的陸地比較寬
     a = Math.atan2(dy, dx), r = (Math.abs(dx) ** 2.2 + Math.abs(dy) ** 2.2) ** (1 / 2.2);
  const edge = .95 + .06 * Math.sin(2 * a + .6) + .05 * Math.sin(3 * a + 1.9) + .045 * Math.sin(5 * a + .4) + .03 * Math.sin(8 * a + 2) + .02 * Math.sin(13 * a + 1);
  return Math.max(cape(x, y), corner(x, y), peak(x, y), (edge - r) * 52 + (noise(x / 17, y / 17, 70) - .5) * 17 + (noise(x / 8, y / 8, 71) - .5) * 6 + (noise(x / 4, y / 4, 72) - .5) * 1.6);
}
function waterEdge(x, y, sea = coast(x, y)) { // 離任何水岸的距離
  let d = Math.min(sea, lineDist(x, y, RIVER) - 1.15);
  for (const [lx, ly, rx, ry] of LAKES) if (Math.abs(x - lx) < 12 && Math.abs(y - ly) < 10) d = Math.min(d, (Math.hypot((x - lx) / rx, (y - ly) / ry) - 1) * ry + (noise(x / 3, y / 3, 73) - .5) * 1.4);
  return d;
}
// 東北角的沙漠：大於 0 就是，邊緣彎彎曲曲
const desert = (x, y) => x > 128 && coast0(x, y) < 0 ? -1 : 1 - Math.hypot((x - 97) / 40, (y + 49) / 33) + (noise(x / 9, y / 9, 76) - .5) * .34 + (noise(x / 3, y / 3, 77) - .5) * .08;
// 西北角的雪地高原：大於 0 就是，這裡只下雪不下雨
const snow = (x, y) => { const a = snow0(x, y); return y > -76 || x > 24 || coast0(x, y) > 0 ? a : Math.max(a, y < -93 && x < 14 && peak2(x, y) > -1.5 && peak2(x, y) > mid2(x, y) ? .1 : -1, 1 - Math.hypot((x + 17) / 30, (y + 100) / 32) + (noise(x / 9, y / 9, 135) - .5) * .24); }; // 往北多了一座雪山
const snow0 = (x, y) => 1 - Math.hypot((x + 19) / 31, (y + 71) / 25) + (noise(x / 9, y / 9, 103) - .5) * .26 + (noise(x / 3, y / 3, 104) - .5) * .07;
const ICE = [-26, -68, 5.5, 3.6], frozen = (x, y) => Math.hypot((x - ICE[0]) / ICE[2], (y - ICE[1]) / ICE[3]) + (noise(x / 3, y / 3, 105) - .5) * .3 < 1; // 結冰的湖，可以走上去
const ROADS = [
  [[4, 13], [-4, 11], [-10, 10.8], [-40, 11]],
  [[-4, 11], [-5, 3], [0, -5], [12, -9], [20, -18], [17, -30], [19, -38], [19, -100]],
  [[34, 13], [40, 12], [50, 15], [60, 10], [72, 13], [145, 13]],
  [[50, 15], [52, 2], [60, -12], [58, -28], [60, -40], [58, -54], [56, -100]],
  [[22.8, 24], [23, 30], [30, 34], [42, 33], [52, 40], [54, 70]],
  [[83, 13], [83.5, 22], [82, 30], [83, 37], [83, 43]], // 往漁港
  [[60, -40], [70, -39], [79, -37], [88, -37], [99, -39], [108, -32], [107, -18], [99, -5], [97, 13]], // 穿過沙漠，再回到城堡
  [[19, -61], [11, -61], [4, -63], [-4, -66], [-12, -68], [-18, -70]], // 上雪地高原
  [[131, -4], [140, -9], [150, -14], [160, -15], [172, -15], [184, -24], [186, -34], [178, -40], [166.5, -41], [155, -40], [148, -30], [150, -14]], [[165.7, -41], [165.7, -15]], [[167.3, -41], [167.3, -15]], [[160, -15], [161, -2], [159, 30]], // 玫瑰平原
  [[-12, -68], [-9.5, -74], [-10, -82], [-16, -88], [-23, -90.5], [-24.5, -97.5], [-15, -100], [-6, -101], [-5, -106], [-14, -107.5], [-16.5, -112], [-17, -116]], // 繞著崖壁上雪山
  [[11.5, 26], [11.5, 31], [6, 36], [4, 43], [4, 70]],
];
const roadDist = (x, y) => Math.min(...ROADS.map(r => lineDist(x, y, r)));
const CLIFFS = [[-42, -34, -95], [-34, -28, -96], [-21, -12, -96], [-12, -2, -95], [-2, 9, -94], [-42, -30, -103], [-30, -18, -104], [-18, -9, -104], [-2, 8, -103], [-36, -27, -110], [-27, -20, -111], [-13, -4, -111], [-4, 6, -110], // 雪山的三層崖壁
  [2, 38, 3], [38, 45, 2], [45, 49, 1], [40, 47, -20], [47, 55, -21], [66, 72, 18], [72, 79, 19], [-6, 1, -22], [1, 9, -23], [72, 80, -57], [80, 85, -58], [113, 121, -44], [28, 37, -61], [-34, -26, -55], [-26, -17, -52], [-17, -8, -53], [-8, -1, -56], [-36, -29, -76], [-6, 2, -76]]; // [x起, x迄, y]，高 2 格

/* ---------- 每一格的資料 ---------- */
const COAST = new Float32Array(W * H), EDGE = new Float32Array(W * H), TYPE = new Array(W * H), COLD = new Uint8Array(W * H); // COLD：下雨時改成下雪的範圍
eachTile((x, y, i) => {
  const cx = x + .5, cy = y + .5, icy = COLD[i] = snow(cx, cy) > 0 ? 1 : 0, sea = COAST[i] = coast(cx, cy), edge = EDGE[i] = sea < -6 ? sea : waterEdge(cx, cy, sea);
  TYPE[i] = CLIFFS.some(c => x >= c[0] && x < c[1] && y >= c[2] && y < c[2] + 2) && edge > 1.5 ? 'C'
    : STONE.some(r => within(x, y, r)) ? 'S' : DIRT.some(r => within(x, y, r)) ? 'D'
    : icy ? (roadDist(cx, cy) < .95 ? 'D' : frozen(cx, cy) ? 'I' : 'N')
    : sea < 1.8 + noise(x / 6, y / 6, 74) * 2.6 ? 'A' : roadDist(cx, cy) < .95 ? 'D' : desert(cx, cy) > 0 ? 'E' : 'G';
});
// 雪山的外圍：靠海和靠草地的邊緣都是斷崖，只有山路上得去
const crag = (x, y) => y < -86 && x < 16 && coast0(x, y) < 1.5 && snow(x, y) > 0;
{ const rim = []; eachTile((x, y, i) => {
    if (y > -87 || !'NSD'.includes(TYPE[i]) || EDGE[i] <= 0 || !crag(x + .5, y + .5)) return;
    for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const n = index(x + a, y + b); if (inWorld(x + a, y + b) && Math.abs(a) + Math.abs(b) < 4 && (COAST[n] <= .3 || 'GA'.includes(TYPE[n]))) return void rim.push(i); }
  }); rim.forEach(i => { TYPE[i] = 'C'; }); }
const at = (arr, x, y, none) => inWorld(x, y) ? arr[index(x, y)] : none;
const tileType = (x, y) => at(TYPE, x, y, 'A');

// 橋與伸進海裡的碼頭 [x, y, 寬, 高, 直的]
const BRIDGES = [[8, 14, 2, 3, true], [18, 22, 4, 2, false], [18, 43, 6, 2, false], [79, 48, 2, 13, true], [81, 59, 4, 2, false], [89, 48, 2, 11, true], // 最後三個是漁港的碼頭
  [113, 35, 22, 10, false, 'plaza'], [120, 45, 8, 2, false, 'plaza'], [96, 42, 18, 3, false, 'stone']]; // 漁港東邊海上的水族研究所和石橋
{
  const scan = (x, y, dx, dy) => { while (at(COAST, x, y, -9) > .3) { x += dx; y += dy; } return dx ? x : y; };
  const w = scan(0, 10, -1, 0), e = scan(60, 12, 1, 0), s = scan(4, 34, 0, 1), n = scan(18, -32, 0, -1);
  BRIDGES.push([w - 9, 10, 13, 2, false], [e - 3, 12, 13, 2, false], [3, s - 3, 2, 13, true], [18, n - 9, 2, 13, true]);
}
const stony = (x, y) => BRIDGES.some(b => b[5] && within(x, y, b));
const onBridge = (x, y) => BRIDGES.some(b => within(x, y, b));

/* ---------- 擺設 ---------- */
const blocked = new Uint8Array(W * H), wild = new Uint8Array(W * H), DECOR = [], P = ART.props;
const block = (x, y, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) blocked[index(x + i, y + j)] = 1; };
block(20, 5, 5, 4); block(26, 5, 8, 4); block(3, 19, 5, 4); block(34, 5, 2, 6); block(34, 15, 2, 14);
block(87, 39, 5, 3); block(37, 7, 5, 3); block(44, 7, 5, 3); block(160, -53, 13, 5); block(38, 16, 4, 3); block(21, -13, 4, 3); block(20, -100, 3, 2); // 食物店、材料店、城堡、羊舍、雞舍
const FOOD = [39.5, 10], MATS = [46.5, 10], CASTLE = [166.5, -48], OLD = [84.5, 6], FISHERY = [89.5, 42], VILLAGE = [[74.5, 42, 0], [78.5, 41, 1], [76.5, 37, 2], [87.5, 36, 3], [91.5, 36, 0], [94.5, 41, 2]], COWS = [0, 23, 10, 7], SHEEP = [38, 19, 10, 7], HENS = [21, -10, 10, 7], GARDENS = [[25, 22, 6, 3], [40, 28, 6, 3], [48, 28, 6, 3], [50, 17, 6, 3]], CAMP = [20, -100]; // 前三個是門口，後三個是牧場圍欄裡面
// x 是中心、y 是底部；solid 表示所在的格子不能走，tree 表示擋到角色時變半透明
function put(img, x, y, solid, tree) { DECOR.push({ img, x, y, tree, tile: index(Math.floor(x), Math.ceil(y) - 1) }); if (solid) block(Math.floor(x), Math.ceil(y) - 1); }
// 野生的樹、石頭和花：蓋房子或開墾時會自動清掉
// res 是可以採到的資源
const RES = new Map([[P.rock, 'stone'], [P.ore, 'metal'], [P.sandpile, 'sand'], [P.stump, 'wood'], [P.log, 'wood'], [P.driftwood, 'wood'], [P.bush, 'wood'], [TOWN.dry, 'wood'], [TOWN.barrel, 'wood'], ...TOWN.saguaro.map(im => [im, 'wood']), ...TOWN.crystal.map(im => [im, 'icecrystal']), [TOWN.sapphire, 'sapphire']]);
// by：weed 是草叢和枯草，只能用手拔；cactus 是仙人掌，和樹一樣用斧頭砍
const BY = new Map([[P.bush, 'weed'], [TOWN.dry, 'weed'], [TOWN.barrel, 'cactus'], ...TOWN.saguaro.map(im => [im, 'cactus'])]);
function grow(img, x, y, solid, tree) { DECOR.push({ img, x, y, tree, by: BY.get(img), wild: true, res: tree ? 'wood' : RES.get(img), tile: index(Math.floor(x), Math.ceil(y) - 1) }); if (solid) { const i = index(Math.floor(x), Math.ceil(y) - 1); if (!blocked[i]) wild[i] = 1; } }
put(ART.greenhouse, 22, 9); put(ART.stall, 28, 9); put(ART.silo, 31.6, 9); put(ART.silo, 33.3, 9); put(ART.barn, 5.4, 23); put(ART.foodShop, ...FOOD); put(ART.matShop, ...MATS); put(ART.shed, 40, 19); put(ART.fishShop, ...FISHERY);
VILLAGE.forEach(([x, y, i]) => { put(PORT.house[i], x, y); block(Math.round(x - 1.5), Math.ceil(y) - 2, 3, 2); });
for (const [img, x, y] of [[PORT.rack, 78, 43], [PORT.net, 84.3, 49], [PORT.anchor, 86, 49]]) { put(img, x, y); block(Math.floor(x - 1), Math.ceil(y) - 1, 2, 1); }
for (const [k, x, y] of [['crate', 76.5, 45], ['crate', 76.5, 46.2], ['crate', 82.3, 49], ['buoy', 81.5, 50], ['buoy', 91.5, 48.6]]) put(PORT[k], x, y, true);
for (const [x, y] of [[81.5, 43], [92.5, 42], [76.5, 48], [87.5, 49]]) put(P.lamp, x, y, true); put(P.barrel, 86.4, 41, true); put(P.barrel, 85.4, 41, true); put(ART.coop, 23, -10); put(ART.tent, CAMP[0] + 1.5, CAMP[1] + 2); put(ART.fire, CAMP[0] + 4.5, CAMP[1] + 2, true);
// 海上的水族研究所
const PALACE = [124, 40]; put(PORT.palace, PALACE[0], PALACE[1] + .4); block(117, 35, 14, 5);
for (const [x, y] of [[114.5, 41], [133.5, 41], [118.5, 45], [129.5, 45]]) put(P.lamp, x, y, true); for (const x of [121, 127]) put(PORT.pearl, x, 46.7, true); for (const [x, y] of [[114.5, 38], [133.5, 38], [133.5, 45]]) put(PORT.pearl, x, y, true);
for (const x of [99.2, 105.2, 111.2]) put(P.lamp, x, 42.1); // 橋上的燈靠著矮牆，不擋路
const KINDS = ['oak', 'deep', 'oak', 'pine', 'lime', 'pink'];
for (let i = 0; i < 34; i++) for (let r = 0; r < 2; r++) put(ART.tree(KINDS[Math.floor(hash(i, r, 1) * 5.6)], i % 3), 2.6 + i * 1.02 + r * .5, 1.6 + r * 1.2, true, true);
for (let y = 5.9, i = 0; y < 29; y += 1.25, i++) if (y < 10.8 || y > 15.4) put(ART.tree(KINDS[Math.floor(hash(i, 9, 2) * 6)], i % 3), 35 + (i % 2) * .5, y, false, true);
[['pink', 10.5, 7], ['oak', 3.5, 11], ['deep', 14.5, 15.7], ['pine', 18.5, 17], ['pink', 17.5, 16], ['lime', 4.5, 18.6], ['pine', 32.5, 18], ['pink', 32.5, 22], ['oak', 32.5, 26],
  ['deep', 25.5, 29], ['pink', 28.5, 28.8], ['oak', 13.5, 28.8], ['pink', 15.5, 28.6], ['pine', 17.5, 28], ['oak', 31.5, 29]].forEach(([k, x, y], i) => grow(ART.tree(k, i % 3), x, y, true, true));
[['lamp', 6.2, 12], ['lamp', 11.5, 12], ['lamp', 20.5, 12], ['lamp', 25.5, 12], ['lamp', 31.5, 12], ['lamp', 10.6, 18.7], ['lamp', 23.4, 15], ['lamp', 23.3, 21],
  ['barrel', 25.4, 9.4], ['hay', 9.5, 24], ['hay', 3.6, 24], ['bush', 11.5, 14.9], ['bush', 24.5, 11], ['bush', 30.5, 11], ['bush', 13.5, 19]].forEach(([k, x, y]) => put(P[k], x, y, true));
[['rock', 12.5, 15.4], ['rock', 26.5, 28], ['rock', 16.5, 20], ['ore', 11.5, 5], ['ore', 29.5, 17]].forEach(([k, x, y]) => grow(P[k], x, y, true));
// 聖誕樹廣場：樹在正中間，禮物圍著樹，四個角是拐杖糖和花圃，兩邊有雪人和長椅
const XMAS = [16.5, 10]; put(TOWN.xmas, ...XMAS, false, true); block(15, 9, 3, 1); block(16, 8, 1, 1);
[[15.3, 10.2, 0], [17.7, 10.2, 1], [15.9, 10.7, 2], [17.1, 10.75, 3]].forEach(([x, y, i]) => put(TOWN.gift[i], x, y)); block(15, 10, 3, 1);
put(TOWN.candy, 13.4, 8, true); put(TOWN.candy, 19.6, 8, true); put(TOWN.snowman, 13.5, 9.6, true);
[[13.5, 7], [19.5, 7]].forEach(([x, y]) => put(P.bush, x, y, true));
for (let i = 0; i < 6; i++) [13.3, 19.2].forEach(x => put(P[['flowerP', 'flowerW', 'flowerY'][i % 3]], x + (i % 2) * .45, 11.25 + Math.floor(i / 2) * .3));
// 沙漠：金字塔、岩石拱門和綠洲旁的棕櫚樹
const PYRAMID = [104, -49], ARCH = [77, -46]; put(TOWN.pyramid, ...PYRAMID, false, true); block(100, -52, 8, 3); put(TOWN.arch, ...ARCH, false, true); block(74, -47, 2, 1); block(78, -47, 2, 1);
[[81.4, -45], [82.2, -42], [85, -40], [91.5, -39.9], [94.6, -42.4], [94.8, -45.6], [91, -48.6], [84.5, -48.4]].forEach(([x, y], i) => { if (at(EDGE, Math.floor(x), Math.ceil(y) - 1) > .4) put(ART.palm(i % 2), x, y, true, true); });
// 雪地高原：冰屋（寒帶作物研究所）、冰晶和雪人
const IGLOO = [-17, -73]; put(TOWN.igloo, ...IGLOO, false, true); block(-20, -75, 6, 2);
[[-20.8, -72.4, 0], [-13.2, -72.6, 1], [-31.5, -70, 1], [-20.5, -65, 0]].forEach(([x, y, i]) => { put(TOWN.crystal[i], x, y, true); DECOR[DECOR.length - 1].res = 'icecrystal'; }); put(TOWN.snowman, -13.5, -70.3, true);
// 三座牧場的圍欄，gates 是出入口
function pen([x, y, w, h], gates) {
  const post = (img, i, j) => { if (!blocked[index(i, j)] && !gates.some(g => g[0] === i && g[1] === j)) put(img, i + .5, j + 1, true); };
  for (let i = x - 1; i <= x + w; i++) { post(P.fenceH, i, y - 1); post(P.fenceH, i, y + h); }
  for (let j = y; j < y + h; j++) { post(P.fenceV, x - 1, j); post(P.fenceV, x + w, j); }
}
pen(COWS, [[10, 25], [10, 26], [-1, 26], [-1, 27], [4, 30], [5, 30]]); pen(SHEEP, [[37, 22], [37, 23], [42, 26], [43, 26], [48, 22], [48, 23]]); pen(HENS, [[20, -7], [20, -6], [31, -7], [31, -6], [25, -3], [26, -3]]);
for (const [x, y] of [[46.5, 20], [29.5, -9]]) put(P.hay, x, y, true);
for (const [x, y] of [[36.5, 10], [42.9, 10], [49.6, 10]]) put(P.lamp, x, y, true);
for (const [x, y] of [[160.5, -47], [172.5, -47]]) put(P.bush, x, y, true);
// 城堡外圍的庭院：全部是玩家也能做的擺設。有人在這裡蓋過東西的話，會自動讓開；一件佔好幾格的，整件一起讓開
const SETS = [];
{ const deck = (k, x, y) => { // x 是正中間，y 是底部
    const d = CRAFT.ALL[k], w = d.w || 1, left = Math.round(x - w / 2), tiles = Array.from({ length: w }, (_, i) => index(left + i, y - 1)).filter((_, i) => !(d.open || []).includes(i));
    grow(CRAFT.PICS[k], x, y); DECOR[DECOR.length - 1].tiles = tiles; tiles.forEach(t => { if (!blocked[t]) wild[t] = 1; }); SETS.push(tiles); };
  const yard = ([cx, cy]) => { // 白石欄杆圍起來的前院
    deck('rosearch', cx, cy + 4);
    for (const s of [-1, 1]) { const at = d => cx + s * d; for (const d of [2, 3, 4, 5, 6, 7]) deck('rail', at(d), cy + 4); for (const y of [2, 3]) deck('rail', at(7), cy + y); deck('topiary', at(6), cy + 3); deck('twinlamp', at(2), cy + 6); deck('fountain', at(5), cy + 6); deck('gazebo', at(10.5), cy + 3); } };
  yard(CASTLE); for (const s of [-1, 1]) deck('topiary', CASTLE[0] + s * 2, CASTLE[1] + 1);
  deck('gazebo', OLD[0] + .5, OLD[1] + 2); // 城堡搬走以後，原來的地方留一座涼亭
  for (const x of [-20.5, -19.5, -18.5, -15.5, -14.5, -13.5]) deck('rail', x, -119); for (const x of [-20.5, -13.5]) deck('twinlamp', x, -116); } // 雪山頂
const lampNear = (x, y, r) => DECOR.some(o => (o.img === P.lamp || o.img === CRAFT.PICS.twinlamp) && Math.abs(o.x - x) < r && Math.abs(o.y - y) < r);
// 沿路的路燈，附近已經有燈就不放
ROADS.forEach(r => { for (let i = 1; i < r.length; i++) { const x = Math.floor(r[i][0]) + 2, y = Math.floor(r[i][1]); if (inWorld(x, y) && !within(x, y, FARM) && at(COAST, x, y) > 2 && at(EDGE, x, y) > 1 && 'GEN'.includes(tileType(x, y)) && !lampNear(x + .5, y + 1, 6)) put(P.lamp, x + .5, y + 1, true); } });

// 燈塔：在西邊碼頭附近的沙灘上，佔 3×2 格
const LIGHT = (() => {
  const [px] = BRIDGES[BRIDGES.length - 4]; let best = null, bd = 1e9;
  for (let y = -6; y < 26; y++) for (let x = px; x < px + 40; x++) {
    let ok = true; for (let j = 0; j < 3 && ok; j++) for (let i = -1; i < 4; i++) if (at(EDGE, x + i, y + j) < 1.1 || onBridge(x + i, y + j) || TYPE[index(x + i, y + j)] === 'C' || (j < 2 && blocked[index(x + i, y + j)]) || roadDist(x + i + .5, y + j + .5) < 1.2) { ok = false; break; }
    const d = Math.hypot(x - px - 13, y - 6) + (TYPE[index(x + 1, y)] === 'A' ? 0 : 6); if (ok && d < bd) { bd = d; best = [x, y]; }
  }
  block(best[0], best[1], 3, 2); return best;
})();
// 長椅：每個地點附近找一塊四周都空著的地方，一張可以坐兩個人
const BENCHES = [[76, 11], [91, 11], [158, -43], [173, -43], [-18, -119]]; BENCHES.forEach(([x, y]) => { block(x, y, 2, 1); DECOR.push({ img: P.bench, x: x + 1, y: y + 1, tile: index(x, y) }); }); // 廣場、城堡和雪山頂，位置固定
for (const [bx, by] of [[11, 10], [84, -39], [92, -38], [104, -22], [48, -50], [13, 28], [50, 21], [18, -4], [-10, 9], [63, 4], [70, 4], [58, -4], [26, -24], [32, -25], [14, -8], [20, -38], [94, 10], [98, 15], [6, 40], [1, 42], [58, 30], [74, 32], [30, 36], [60, -26], [72, -14], [LIGHT[0] + 4, LIGHT[1] + 3], [0, 9], [-21, -67], [-6, -70], [170, 3], [182, -20], [161, 6], [145, -34], [44, -86], [60, -88], [50, -106], [26, -96]]) {
  let best = null, bd = 9;
  for (let y = by - 8; y <= by + 8; y++) for (let x = bx - 8; x <= bx + 8; x++) {
    const d = Math.hypot(x - bx, y - by); if (d >= bd) continue; let ok = true;
    for (let j = -1; j < 2 && ok; j++) for (let i = -1; i < 3; i++) { const t = index(x + i, y + j); if (!inWorld(x + i, y + j) || blocked[t] || wild[t] || EDGE[t] < .8 || onBridge(x + i, y + j) || TYPE[t] === 'C' || (j === 0 && i >= 0 && i < 2 && 'DS'.includes(TYPE[t]))) { ok = false; break; } }
    if (ok) { bd = d; best = [x, y]; }
  }
  if (best && !BENCHES.some(b => Math.abs(b[0] - best[0]) < 6 && Math.abs(b[1] - best[1]) < 5)) { BENCHES.push(best); block(best[0], best[1], 2, 1); DECOR.push({ img: P.bench, x: best[0] + 1, y: best[1] + 1, tile: index(...best) }); }
}
const KEEP = [[70, 5, 8, 6], [91, 5, 8, 6], [-22, -77, 11, 9], [12, 3, 9, 9], [98, -55, 12, 17], [73, -51, 9, 11], [82, -49, 13, 11], [71, 33, 27, 18], [LIGHT[0] - 1, LIGHT[1] - 1, 5, 5], [35, 5, 16, 6], [76, -1, 17, 11], [81, 9, 7, 4], [152, -49, 8, 6], [173, -49, 8, 6], [158, -55, 17, 11], [163, -45, 7, 4], [159, -45, 5, 5], [168, -45, 6, 5], [-22, -121, 11, 7], [36, 14, 14, 14], [18, -15, 15, 14], [-3, 21, 14, 11], [24, 21, 8, 5], [77, 9, 5, 5], [86, 9, 6, 5], [19, -101, 8, 7], ...GARDENS.map(([x, y, w, h]) => [x - 1, y - 1, w + 2, h + 2]), ...BENCHES.map(([x, y]) => [x - 1, y - 1, 4, 5])];
const OPEN = [[161, -41, 11, 26], [168, -12, 13, 11]]; // 通往城堡的路兩旁和湖邊的花田：只長花，不長樹
const nearLight = (x, y) => KEEP.some(r => within(x, y, r)); // 這些地方不長樹和花
// 樹冠有三格高，會蓋住後面的路、橋和路燈：這種位置不長樹
const LIT = DECOR.filter(o => o.img === P.lamp || o.img === CRAFT.PICS.twinlamp), byLamp = (x, y) => LIT.some(o => Math.abs(o.x - x) < 1.6 && Math.abs(o.y - y) < 1.6);
const hides = (x, y) => [[0, 0], [0, -1], [0, -2], [0, -3], [-1, -1.5], [1, -1.5], [-1, -2.5], [1, -2.5]].some(([a, b]) => roadDist(x + a, y + b) < 1.1 || onBridge(Math.floor(x + a), Math.floor(y + b)) || tileType(Math.floor(x + a), Math.floor(y + b)) === 'S');
const half = {}, every2 = k => (half[k] = (half[k] || 0) + 1) % 2; // 沙漠的仙人掌和枯草，每兩棵只長一棵
// 農場外的野地：森林密度由雜訊決定，不同區域有不同樹種
for (let gy = Y0; gy < Y0 + H - 2; gy += 2) for (let gx = X0; gx < X0 + W - 2; gx += 2) {
  const x = gx + .5 + hash(gx, gy, 80), y = gy + 1 + hash(gx, gy, 81), tx = Math.floor(x), ty = Math.ceil(y) - 1, i = index(tx, ty), q = hash(gx, gy, 82);
  if (TYPE[i] === 'E' && EDGE[i] > 1.2 && !blocked[i] && !wild[i] && roadDist(x, y) > 1.7 && !nearLight(tx, ty) && !byLamp(x, y)) { // 沙漠：仙人掌、紅岩、枯草和礦石
    const many = noise(x / 9, y / 9, 87), v = Math.floor(q * 97) % 3;
    if (q < (many > .5 ? .2 : .08)) { if (every2('tall')) grow(TOWN.saguaro[v], x, y, true); } else if (q < .27) { if (every2('ball')) grow(TOWN.barrel, x, y, true); } else if (q < .34) { if (every2('dry')) grow(TOWN.dry, x, y, true); } else if (q < .385) grow(TOWN.mesa[v % 2], x, y, true); else if (q < .4) grow(TOWN.skull, x, y, true);
    else if (q > .965) grow(hash(gx, gy, 88) < .3 ? TOWN.sapphire : P.ore, x, y, true); else if (q > .94) grow(P.rock, x, y, true); else if (q > .9) grow(P.sandpile, x, y);
    continue;
  }
  if (TYPE[i] === 'N' && EDGE[i] > 1.2 && !blocked[i] && !wild[i] && roadDist(x, y) > 1.8 && !nearLight(tx, ty) && !byLamp(x, y)) { // 雪地：積雪的松樹、冰晶和礦石
    const many = noise(x / 12, y / 12, 106), v = Math.floor(q * 97) % 3;
    if (q < (many > .52 ? .42 : .12)) { if (!hides(x, y)) grow(TOWN.pine[v], x, y, true, true); } else if (q > .975) grow(P.ore, x, y, true); else if (q > .95) grow(P.rock, x, y, true); else if (q > .925) grow(TOWN.crystal[v % 2], x, y, true); else if (q > .91) grow(P.stump, x, y, true);
    continue;
  }
  if (within(tx, ty, FARM) || TYPE[i] !== 'G' || EDGE[i] < 1.2 || (blocked[i] || wild[i]) || onBridge(tx, ty) || roadDist(x, y) < 1.9 || nearLight(tx, ty) || OPEN.some(r => within(tx, ty, r)) || byLamp(x, y)) continue;
  const dense = noise(x / 13, y / 13, 83), area = noise(x / 22, y / 22, 84), v = Math.floor(q * 97) % 3;
  if (q < (tx > 132 ? (dense > .62 ? .3 : .05) : dense > .54 ? .66 : dense > .4 ? .2 : .06)) { // 玫瑰平原的樹比較少，留給大家蓋東西
    const pick = Math.floor(hash(gx, gy, 85) * 6), kind = y < -22 ? (pick < 4 ? 'pine' : 'deep') : area > .6 ? (pick < 4 ? 'amber' : 'lime') : area < .36 ? (pick < 4 ? 'pink' : 'oak') : KINDS[pick];
    if (!hides(x, y)) grow(ART.tree(kind, v), x, y, true, true);
  } else if (q > .97) grow(hash(gx, gy, 86) > .6 ? P.ore : P.rock, x, y, true); else if (q > .93) grow(P.bush, x, y, true); else if (q > .915) grow(P.stump, x, y, true); else if (q > .905) grow(P.log, x, y, true);
}
// 玫瑰平原的野花：同一種花長成一片一片，片和片的交界混在一起，花少的地方零星長幾朵
const MEADOW = ['rose', 'poppy', 'lavender', 'daisy', 'tulip', 'cosmos', 'cornflower', 'sunflower', 'lupin', 'buttercup'];
const meadow = (x, y) => { let best = 0, top = -1; const a = x + (noise(x / 4, y / 4, 161) - .5) * 5, b = y + (noise(x / 4, y / 4, 162) - .5) * 5;
  MEADOW.forEach((_, k) => { const v = noise(a / 7, b / 7, 170 + k); if (v > top) { top = v; best = k; } }); return hash(x, y, 163) < .14 ? Math.floor(hash(x, y, 164) * MEADOW.length) : best; };
const FLOWER = ['flowerP', 'flowerY', 'flowerW', 'flowerB'];
eachTile((x, y, i) => {
  const q = hash(x, y, 90), px = x + .3 + hash(x, y, 91) * .4;
  if ((blocked[i] || wild[i]) || onBridge(x, y) || EDGE[i] < .6 || nearLight(x, y)) return;
  if (TYPE[i] === 'G' && x > 132) { // 靠路邊的花矮一點，也不會長到路上
    if (q > (noise(x / 6, y / 6, 92) + (OPEN.some(r => within(x, y, r)) ? .1 : 0) > .47 ? .52 : .2) || roadDist(x + .5, y + .5) < 1.3) return;
    const k = MEADOW[meadow(x, y)], list = ART.wild[k === 'sunflower' && roadDist(x + .5, y - 1) < 2 ? 'daisy' : k]; return void grow(list[Math.floor(hash(x, y, 165) * list.length)], px, y + .6 + hash(x, y, 166) * .35);
  }
  if (TYPE[i] === 'G') { if (q < (noise(x / 8, y / 8, 92) > .58 ? .22 : .05)) grow(P[FLOWER[Math.floor(noise(x / 5, y / 5, 93) * 3.99)]], px, y + .9); return; }
  if (TYPE[i] !== 'A' || COAST[i] > 5) return;
  if (q < .045 && EDGE[i] > 1.3 && roadDist(x + .5, y + .5) > 1.6 && !hides(px, y + .9)) grow(ART.palm(Math.floor(q * 1000) % 2), px, y + .9, true, true);
  else if (q > .985) grow(P.rock, px, y + .9, true); else if (q > .955) grow(P.shell, px, y + .8); else if (q > .935) grow(P.starfish, px, y + .8); else if (q > .925) grow(P.driftwood, px, y + .8); else if (q > .885 && EDGE[i] > .9) grow(P.sandpile, px, y + .9);
});
const LAMPS = DECOR.filter(o => o.img === P.lamp || o.img === CRAFT.PICS.twinlamp);
/* ---------- 玩家的小屋和農田 ---------- */
let lots = new Uint8Array(W * H), solid = new Uint8Array(W * H); // lots：有人的地；solid：地上的房子等不能走的格子
// list: [{ x, y, w, h, solid: [[x, y]…] }]，solid 是相對於左上角的格子
function layout(list) {
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H);
  for (const o of list) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (inWorld(o.x + x, o.y + y)) a[index(o.x + x, o.y + y)] = 1; for (const [x, y] of o.solid || []) if (inWorld(o.x + x, o.y + y)) b[index(o.x + x, o.y + y)] = 1; }
  return [a, b];
}
let freed = new Uint8Array(W * H); // 庭院的擺設讓開以後，空出來的格子
function setLots(list) { [lots, solid] = layout(list); freed = new Uint8Array(W * H); SETS.forEach(a => { if (a.some(t => lots[t])) a.forEach(t => { freed[t] = 1; }); }); }
let bare = new Uint8Array(W * H); // 有人在建造範圍內採掉的資源：變成空地，不會長回來
function setBare(list) { bare = new Uint8Array(W * H); list.forEach(t => { bare[t] = 1; }); }
const inLot = (x, y) => inWorld(x, y) && !!lots[index(x, y)];
const cleared = o => o.res && bare[o.tile] || o.wild && (o.tiles ? o.tiles.some(t => lots[t]) : lots[o.tile]);
const walkable = (x, y) => { if (!inWorld(x, y)) return false; const i = index(x, y); return (!blocked[i] || !!bare[i]) && !solid[i] && (!wild[i] || !!lots[i] || !!freed[i] || !!bare[i]) && (onBridge(x, y) || (TYPE[i] !== 'C' && EDGE[i] > .3)); };
// 這格能不能蓋。yard 是前院，可以蓋在石板路上
const BEHIND = [[-21, -77, 8, 5], [12, 3, 9, 9], [98, -55, 12, 8], [73, -51, 9, 6], [71, 33, 27, 18], [159, -61, 15, 13], [36, 4, 14, 6], [36, 14, 14, 14], [19, -15, 14, 14], [-2, 21, 13, 11], [24, 21, 8, 5], ...GARDENS.map(([x, y, w, h]) => [x - 1, y - 1, w + 2, h + 2])]; // 城堡和店的後面會被擋住，牧場要留給動物，都不能蓋房子或農田
const buildable = (x, y, yard) => { if (!inWorld(x, y) || BEHIND.some(r => within(x, y, r))) return false; const i = index(x, y); return !blocked[i] && !onBridge(x, y) && EDGE[i] > .9 && (TYPE[i] === 'G' || TYPE[i] === 'E' || TYPE[i] === 'N' || (yard && TYPE[i] === 'S')); };
// 公共的房子和牧場旁邊 3 格、藍寶石旁邊 1 格，都不能蓋東西。以前蓋好的可以留著，所以不放進 buildable 和 placeable
const PUBLIC = [[20, 5, 5, 4], [26, 5, 8, 4], [3, 19, 5, 4], [87, 39, 5, 3], [37, 7, 5, 3], [44, 7, 5, 3], [160, -53, 13, 5], [38, 16, 4, 3], [21, -13, 4, 3], [20, -100, 3, 2], [117, 35, 14, 5], [-20, -75, 6, 2], [100, -52, 8, 3], [LIGHT[0], LIGHT[1], 3, 2], ...VILLAGE.map(([x, y]) => [Math.round(x - 1.5), Math.ceil(y) - 2, 3, 2]), ...[COWS, SHEEP, HENS].map(([x, y, w, h]) => [x - 1, y - 1, w + 2, h + 2])], ROOMY = 3;
const GEMS = new Uint8Array(W * H); DECOR.forEach(o => { if (o.res === 'sapphire') for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const a = o.tile % W + x, b = Math.floor(o.tile / W) + y; if (a >= 0 && b >= 0 && a < W && b < H) GEMS[b * W + a] = 1; } });
const reserved = (x, y) => PUBLIC.some(([a, b, w, h]) => within(x, y, [a - ROOMY, b - ROOMY, w + ROOMY * 2, h + ROOMY * 2])) ? 'public' : at(GEMS, x, y, 0) ? 'gem' : '';
// 小擺設：草地、泥土、沙灘和石板上都可以
const placeable = (x, y) => { if (!inWorld(x, y) || GARDENS.some(r => within(x, y, r))) return false; const i = index(x, y); return !blocked[i] && !onBridge(x, y) && EDGE[i] > .5 && TYPE[i] !== 'C'; };
function reach() { // 從廣場出發走得到的格子
  const seen = new Uint8Array(W * H), todo = [[15, 12]]; seen[index(15, 12)] = 1; seen.count = 1;
  while (todo.length) { const [x, y] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkable(x + a, y + b) && !seen[index(x + a, y + b)]) { seen[index(x + a, y + b)] = 1; seen.count++; todo.push([x + a, y + b]); } }
  return seen;
}

/* ---------- 海中地形：礁岩、漩渦、海草、沈船、海底遺跡。放在走得到的岸邊或碼頭附近，竿子才搆得到 ---------- */
const BOATS = [[86.2, 56.5, 0], [94.4, 53.8, 1], [75.6, 55.5, 2]]; // 停在漁港的船：x 中心、y 底部
const SIZE = { whirl: 2.8, wreck: 3, ruin: 4 };
const near = (x, y, r) => { for (let i = 0; i < 16; i++) { const a = x + Math.cos(i * Math.PI / 8) * r, b = y + Math.sin(i * Math.PI / 8) * r; if (coast(a, b) > .9 && walkable(Math.floor(a), Math.floor(b))) return true; } return false; }; // 附近有沒有可以站的岸
const PIER_N = BRIDGES[BRIDGES.length - 1][1];
const SEABED = [['wreck', -18, -18, 0], ['whirl', 19, PIER_N - 3.6], ['wreck', 80, -96, 1], ['wreck', 130, -30, 2], ['wreck', 96, 26, 1], ['wreck', 55, 49, 2], ['wreck', 12, 51, 0], ['ruin', 112, -78]].map(([k, tx, ty, look = 0], seed) => { // look：沈船的樣子
  let best = [tx, ty], bd = 1e9; if (k !== 'whirl') for (let y = ty - 14; y <= ty + 14; y += .5) for (let x = tx - 14; x <= tx + 14; x += .5) { // 找離岸剛好的地方，避開碼頭
    const d = Math.hypot(x - tx, y - ty), sea = d < bd ? coast(x, y) : 0; if (sea > -2.4 || sea < -4.6 || !near(x, y, SIZE[k] + 1.6) || BRIDGES.some(b => x > b[0] - 3.4 && x < b[0] + b[2] + 3.4 && y > b[1] - 2.6 && y < b[1] + b[3] + 3)) continue; bd = d; best = [x, y]; }
  return { k, x: best[0], y: best[1], r: SIZE[k], seed, look };
});
// 珊瑚礁和海草：沿著海岸一片一片，從中心往外長，形狀由雜訊決定，一片 24 到 64 格。1 是礁岩，2 是海草
const BED = new Uint8Array(W * H), PATCHES = [];
{ const want = [[], []], v = (k, x, y) => noise(x / 11, y / 11, 138 + k * 2) + (noise(x / 4, y / 4, 139 + k * 2) - .5) * .3;
  const free = (x, y, k) => { if (!inWorld(x, y)) return false; const d = COAST[index(x, y)]; return d < (k === 1 ? -2.4 : -1.8) && d > -9 && !BED[index(x, y)] && !onBridge(x, y) && !SEABED.some(z => Math.hypot(x + .5 - z.x, (y + .5 - z.y) * 1.25) < z.r + 3) && !BOATS.some(b => Math.abs(x + .5 - b[0]) < 4 && y > b[1] - 5 && y < b[1] + 2); };
  eachTile((x, y, i) => { const d = COAST[i]; if (d > -2.4 || d < -6.5) return; for (const k of [1, 2]) { const n = v(k, x, y); if (n > .7) want[k - 1].push([n, x, y, k]); } });
  for (const [, x0, y0, k] of [...want[0], ...want[1]].sort((a, b) => b[0] - a[0])) {
    if (PATCHES.some(p => Math.hypot(p.x - x0, p.y - y0) < (p.k === (k === 1 ? 'reef' : 'grass') ? 19 : 13)) || !free(x0, y0, k)) continue;
    const size = 24 + Math.floor(hash(x0, y0, 146) * 41), got = [], seen = new Set([index(x0, y0)]), edge = [[9, x0, y0]];
    while (got.length < size && edge.length) { let b = 0; edge.forEach((q, n) => { if (q[0] > edge[b][0]) b = n; }); const [, x, y] = edge.splice(b, 1)[0]; got.push([x, y]);
      for (const [a, c] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const i = index(a, c); if (seen.has(i) || !free(a, c, k)) continue; seen.add(i); edge.push([v(k, a, c) * .8 + hash(a, c, 147) * .12 - Math.hypot(a - x0, c - y0) * .09, a, c]); } }
    if (got.length < 20) continue; got.forEach(([x, y]) => { BED[index(x, y)] = k; }); PATCHES.push({ k: k === 1 ? 'reef' : 'grass', x: x0 + .5, y: y0 + .5, n: got.length }); } }
const waterAt = (x, y) => lineDist(x, y, RIVER) < 2.2 ? 'river' : 'lake'; // 河和湖裡，這裡是河還是湖
const zoneAt = (x, y) => { // 這個水面屬於哪一種地形
  if (inWorld(Math.floor(x), Math.floor(y)) && COAST[index(Math.floor(x), Math.floor(y))] > 1) return 'fresh';
  const z = SEABED.find(q => Math.hypot(x - q.x, (y - q.y) * 1.25) < q.r); return z ? z.k : ['open', 'reef', 'grass'][at(BED, Math.floor(x), Math.floor(y), 0)];
};
/* ---------- 好釣的地點：偶爾在岸邊隨機出現一小塊水面，過 1 到 2 小時就消失，釣到某一種特別的魚的機率比較高。全家人看到的都一樣，遊戲裡不說明，水裡只有淡淡的魚影 ----------
   r 多大, lanes 同時最多幾個, every 每幾小時抽一次, odds 抽中出現的機率, kinds 是哪一種特別的魚（發白光的只在島上的晚上出現） */
const LUCK = { r: 5, lanes: 4, every: 3, odds: .6, kinds: [['big', .36], ['alt', .36], ['gold', .2], ['holy', .08]] };
const SHORE = (() => { const seen = reach(), got = new Set(); // 地圖剛做好、還沒有人蓋東西的時候算一次，每個人算出來才會一樣
  eachTile((x, y, i) => { if (seen[i]) for (let k = 0; k < 16; k++) { const a = Math.floor(x + .5 + Math.cos(k * Math.PI / 8) * 2.6), b = Math.floor(y + .5 + Math.sin(k * Math.PI / 8) * 2.6); if (at(EDGE, a, b, 9) < -.5 && !onBridge(a, b)) got.add(index(a, b)); } });
  return [...got].sort((a, b) => a - b).map(i => [i % W + X0 + .5, Math.floor(i / W) + Y0 + .5]); })();
function luckSpots(t) {
  const out = [], H1 = 36e5, len = LUCK.every * H1;
  for (let i = 0; i < LUCK.lanes; i++) {
    const shift = len * i / LUCK.lanes, n = Math.floor((t + shift) / len), R = k => hash(n % 9973, i * 20 + k, 905); if (R(0) >= LUCK.odds) continue;
    const last = (1 + R(1)) * H1, from = n * len - shift + R(2) * (len - last), to = from + last; if (t < from || t >= to) continue;
    let q = R(3), k = LUCK.kinds.find(d => (q -= d[1]) < 0) || LUCK.kinds[0]; k = k[0]; if (k === 'holy' && !CLOCK.night((from + to) / 2)) k = 'alt';
    const [x, y] = SHORE[Math.floor(R(4) * SHORE.length)]; out.push({ k, x, y, from, to, seed: R(5) * 6.28 });
  }
  return out;
}
const luckOf = (x, y, t = Date.now()) => luckSpots(t).filter(q => Math.hypot(q.x - x, q.y - y) < LUCK.r).map(q => q.k); // 這個水面現在容易釣到哪幾種
/* ---------- 地面圖塊：走到哪裡才畫到哪裡 ---------- */
const CHUNK = 128, chunks = new Map();
function chunk(cx, cy) {
  const key = cx + ',' + cy;
  if (!chunks.has(key)) chunks.set(key, ART.ground(cx * CHUNK, cy * CHUNK, CHUNK, { type: tileType, water: waterEdge, coast, bridges: BRIDGES, snow, crag }));
  return chunks.get(key);
}
function drawGround(c, ox, oy, w, h) {
  const a = Math.floor(ox / CHUNK), b = Math.floor(oy / CHUNK), a2 = Math.floor((ox + w) / CHUNK), b2 = Math.floor((oy + h) / CHUNK);
  for (let y = b; y <= b2; y++) for (let x = a; x <= a2; x++) c.drawImage(chunk(x, y), x * CHUNK - ox, y * CHUNK - oy);
  for (let y = b - 1; y <= b2 + 1; y++) for (let x = a - 1; x <= a2 + 1; x++) if (!chunks.has(x + ',' + y)) return void chunk(x, y); // 每格預先畫一塊旁邊的
}
function map() { // 小地圖，1 格 1 像素
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), col = { G: '#57ad3c', A: '#f0d083', D: '#d29a4a', S: '#a89a8c', C: '#7a532d', E: '#efb25e', N: '#f1f7fc', I: '#9fd6ee' };
  eachTile((x, y, i) => { g.fillStyle = stony(x, y) ? '#cfdbe4' : onBridge(x, y) ? '#8a4a20' : COAST[i] < -5 ? '#3270c2' : COAST[i] < 0 ? '#4a9fdc' : EDGE[i] < 0 ? '#4a9fdc' : col[TYPE[i]]; g.fillRect(x - X0, y - Y0, 1, 1); });
  DECOR.forEach(o => { if (o.tree && !cleared(o)) { g.fillStyle = '#2b7a34'; g.fillRect(Math.floor(o.x) - X0, Math.floor(o.y) - 1 - Y0, 1, 1); } });
  for (let i = 0; i < 9; i++) { g.fillStyle = '#c98a3a'; g.fillRect(Math.round(PYRAMID[0] - i / 2) - X0, PYRAMID[1] - 9 + i - Y0, i + 1, 1); } g.fillStyle = '#0f7a3a'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(XMAS[0] - .5 - i / 2) - X0, XMAS[1] - 6 + i - Y0, i + 1, 1); g.fillStyle = '#ffe03a'; g.fillRect(16 - X0, XMAS[1] - 7 - Y0, 1, 2);
  g.fillStyle = '#ffffff'; g.fillRect(LIGHT[0] - X0, LIGHT[1] - 4 - Y0, 3, 6); g.fillStyle = '#d9483e'; g.fillRect(LIGHT[0] - X0, LIGHT[1] - 2 - Y0, 3, 2);
  eachTile((x, y, i) => { if (BED[i]) { g.fillStyle = BED[i] === 1 ? (hash(x, y, 144) < .5 ? '#a99cb8' : '#7f9fc4') : hash(x, y, 144) < .6 ? '#3b93a0' : '#4597bc'; g.fillRect(x - X0, y - Y0, 1, 1); } });
  SEABED.forEach(z => { g.fillStyle = { whirl: '#ffffff', wreck: '#6a4a3a', ruin: '#ffd23c' }[z.k]; g.fillRect(Math.round(z.x - 1.5) - X0, Math.round(z.y - 1) - Y0, 3, 2); });
  VILLAGE.forEach(([x, y]) => { g.fillStyle = '#4288b4'; g.fillRect(Math.round(x - 1.5) - X0, Math.ceil(y) - 2 - Y0, 3, 2); });
  for (const [q, w, h, col] of [[[117, 35], 14, 5, '#5fc0e6'], [[122, 32], 4, 3, '#dcf8ff'], [[87, 39], 5, 3, '#1fb0b8'], [[-19, -75], 4, 3, '#7a6ad8'], [[160, -53], 13, 5, '#d98d8c'], [[162, -55], 9, 2, '#35867a'], [[83, 4], 3, 2, '#8fd8f0'], [[37, 7], 5, 3, '#ef8a3a'], [[44, 7], 5, 3, '#4f8fc0'], [[38, 19], 10, 7, '#c9e08e'], [[38, 16], 4, 3, '#b8402f'], [[21, -10], 10, 7, '#f3dc8a'], [[21, -13], 4, 3, '#33689a'], [[20, 5], 5, 4, '#7ce0e8'], [[25, 22], 6, 3, '#8a5a35']]) { g.fillStyle = col; g.fillRect(q[0] - X0, q[1] - Y0, w, h); }
  g.fillStyle = '#c0392b'; g.fillRect(3 - X0, 20 - Y0, 5, 3); g.fillStyle = '#fff'; g.fillRect(26 - X0, 6 - Y0, 5, 3);
  return cv;
}
const PIERS = BRIDGES.slice(-4);
const cold = (x, y) => at(COLD, Math.floor(x), Math.floor(y), 0) === 1;
return { SHORE, luckSpots, luckOf, PYRAMID, BED, PATCHES, OLD, stony, PALACE, cold, IGLOO, XMAS, desert, SEABED, zoneAt, waterAt, BOATS, FISHERY, FOOD, MATS, CASTLE, COWS, SHEEP, HENS, GARDENS, CAMP, BENCHES, X0, Y0, W, H, PIERS, setLots, setBare, inLot, cleared, buildable, placeable, reserved, PUBLIC, ROOMY, LIGHT, reach, OLD_TREES, DECOR, LAMPS, COAST, EDGE, TYPE, within, index, inWorld, at, coast, tileType, onBridge, walkable, drawGround, map };
})();

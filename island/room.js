/* 室內：玩家的家、城堡大廳和冰屋裡的展示室。地板、壁紙和家具的圖案、大小、價格都在這裡。
   座標一格 16 像素，(0, 0) 是地板的左上角，y 往下。牆在 y 小於 0 的地方。門在最下面的正中間。
   inner = { floor, paper, lock 鎖門, items: [{ k 種類, x, y, r 轉向 }] }
   擺出來的作物是 { k: 'crop', i 作物 } 或 { k: 'crop', m 突變編號, g 重量 }，魚缸多一個 f: [{ k 魚, w 重量 }] */
const ROOM = (() => {
'use strict';
const { sprite, flip, R, blob, ball, line, foliage, tone, PLANK, GREEN, BARK } = ART.tools, hash = ART.hash, INK = '#2a1a1f';
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const SIZES = { s: [8, 6], m: [11, 8], l: [14, 10] }; // 房間幾格：跟著房子的大小
const MAX = 80; // 最多擺幾樣
const WALL = 3; // 牆的高度，幾格

/* ---------- 地板和壁紙：cost 價錢, need 還要付的材料, pic(x, y) 每個像素的顏色 ---------- */
const mod = (a, n) => ((a % n) + n) % n;
const boards = p => (x, y) => { const row = Math.floor(y / 6), o = hash(row, 1, 31) * 40 | 0; return p[mod(y, 6) === 5 || mod(x + o, 40) === 0 ? 0 : mod(y, 6) === 0 ? 3 : hash(Math.floor((x + o) / 40), row, 32) > .5 ? 2 : hash(x >> 2, y, 33) > .9 ? 1 : 2]; };
const checks = (a, b, edge) => (x, y) => mod(x, 16) === 0 || mod(y, 16) === 0 ? edge : (Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? a : b;
const FLOORS = {
  oak: { name: L('原木地板'), cost: 0, pic: boards(['#8f5a30', '#b87a44', '#cd9156', '#dca76c']) },
  dark: { name: L('深色木地板'), cost: 300, need: { wood: 20 }, pic: boards(['#4a2a1e', '#66402c', '#7a4e35', '#8f6144']) },
  white: { name: L('白木地板'), cost: 400, need: { wood: 20, sand: 6 }, pic: boards(['#b9aa98', '#d9ccba', '#ebe0cf', '#f7eee0']) },
  tile: { name: L('藍白磁磚'), cost: 500, need: { stone: 16, sand: 10 }, pic: checks('#a9cfe2', '#eef4f2', '#8fb2c4') },
  tatami: { name: L('草蓆'), cost: 600, need: { wood: 12, rope: 4 }, pic: (x, y) => { const c = Math.floor(x / 32), v = mod(y + c * 24, 48), u = mod(x, 32); return u < 2 || v < 2 ? '#4f6a3a' : mod(y, 2) ? '#c4bf78' : hash(x >> 3, y, 34) > .8 ? '#b3ae68' : '#d2cd8a'; } },
  carpet: { name: L('粉紅地毯'), cost: 700, need: { wool: 8 }, pic: (x, y) => mod(x + y * 2, 16) === 0 || mod(x - y * 2, 16) === 0 ? '#e9a3b4' : hash(x, y, 35) > .85 ? '#d88a9d' : '#df95a8' },
  stone: { name: L('石板地'), cost: 500, need: { stone: 30 }, pic: (x, y) => { const row = Math.floor(y / 12), o = (row % 2) * 10, c = Math.floor((x + o) / 20); return mod(y, 12) === 11 || mod(x + o, 20) === 0 ? '#6d6876' : mod(y, 12) === 0 ? '#b9b4ba' : hash(c, row, 36) > .5 ? '#9c97a0' : '#a8a3aa'; } },
  ice: { name: L('冰磚地板'), hall: true, pic: (x, y) => { const a = Math.floor(x / 16), b = Math.floor(y / 16), u = mod(x, 16), v = mod(y, 16); return u === 0 || v === 0 ? '#8fb6d4' : u + v === 9 + (hash(a, b, 56) * 8 | 0) && hash(a, b, 57) > .5 && u > 3 && v > 3 ? '#f4fcff' : (a + b) % 2 ? '#b9d8ec' : '#cde6f4'; } },
  hinoki: { name: L('檜木地板'), cost: 500, need: { wood: 30 }, pic: boards(['#b98a55', '#dcb27a', '#eccb98', '#f7e0b8']) },
  logs: { name: L('粗木地板'), cost: 400, need: { wood: 24 }, pic: (x, y) => { const c = Math.floor(x / 12), o = hash(c, 1, 61) * 48 | 0, v = mod(y + o, 48); return mod(x, 12) === 0 || v === 0 ? '#4a2a18' : mod(x, 12) === 1 ? '#a56a38' : (v === 3 || v === 45) && mod(x, 12) === 6 ? '#3a2118' : hash(x, y >> 3, 62) > .8 ? '#7f4c28' : '#8f5930'; } },
  palace: { name: L('黑白大理石'), cost: 900, need: { stone: 24, icecrystal: 3 }, pic: (x, y) => { const a = mod(x + y, 32), b = mod(x - y, 32); if (a === 0 || b === 0) return '#b8b0a6'; const dark = (Math.floor((x + y) / 32) + Math.floor((x - y) / 32)) % 2, vein = hash((x + y * 2) >> 2, y >> 3, 63) > .9; return dark ? vein ? '#4d566e' : '#3c4660' : vein ? '#ddd6ca' : '#f3eee3'; } },
  sea: { name: L('海藍地磚'), hall: true, pic: (x, y) => { const u = mod(x, 32) - 15.5, v = mod(y, 32) - 15.5, d = Math.abs(u) + Math.abs(v); return mod(x, 16) === 0 || mod(y, 16) === 0 ? '#2f6f9c' : d < 4 ? '#e9c866' : d < 6 ? '#2f6f9c' : (u < 0) === (v < 0) ? '#5a9fc8' : '#4c90bb'; } },
  marble: { name: L('大理石'), hall: true, pic: (x, y) => mod(x, 16) === 0 || mod(y, 16) === 0 ? '#aaa4b8' : hash(Math.floor((x + y * 2) / 5), Math.floor(y / 9), 37) > .9 ? '#d2cddb' : (Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? '#c9c4d4' : '#e6e2ea' },
};
const PAPERS = {
  cream: { name: L('奶油色'), cost: 0, pic: (x, y) => mod(x, 12) === 0 && mod(y, 8) < 4 ? '#ecd9ae' : '#f6e8c6' },
  stripe: { name: L('藍色條紋'), cost: 250, need: { wood: 6, sand: 4 }, pic: x => mod(x, 12) < 6 ? '#a9cbe2' : '#dcebf2' },
  flower: { name: L('粉紅碎花'), cost: 350, need: { wood: 6, sand: 6 }, pic: (x, y) => { const row = Math.floor(y / 10), u = mod(x + (row % 2) * 8, 16), v = mod(y, 10); return u === 7 && v === 4 ? '#ffe27a' : Math.abs(u - 7) + Math.abs(v - 4) === 1 ? '#e8708f' : u === 8 && v === 6 ? '#7fb36a' : '#fbe3e2'; } },
  leaf: { name: L('綠葉'), cost: 350, need: { wood: 8, sand: 4 }, pic: (x, y) => { const row = Math.floor(y / 8), u = mod(x + (row % 2) * 6, 12), v = mod(y, 8); return v > 1 && v < 6 && Math.abs(u - 5 - (v - 3)) < 2 ? '#8dba7a' : '#d9e8c4'; } },
  wood: { name: L('木板牆'), cost: 400, need: { plank: 5 }, pic: (x, y) => mod(x, 10) === 0 ? '#7a4a28' : mod(x, 10) === 1 ? '#d09a60' : hash(x, y >> 3, 38) > .85 ? '#a8713f' : '#bb8450' },
  brick: { name: L('紅磚牆'), cost: 500, need: { stone: 14, sand: 8 }, pic: (x, y) => { const row = Math.floor(y / 5), o = (row % 2) * 5; return mod(y, 5) === 4 || mod(x + o, 10) === 0 ? '#8a5548' : hash(Math.floor((x + o) / 10), row, 39) > .6 ? '#b0604a' : '#c4745a'; } },
  star: { name: L('星空'), cost: 800, need: { sand: 10, glass: 2, icecrystal: 4 }, pic: (x, y) => { const h = hash(Math.floor(x / 8), Math.floor(y / 8), 40), u = mod(x, 8) - 4, v = mod(y, 8) - 4; return h > .62 && !u && !v ? '#fff6b8' : h > .85 && Math.abs(u) + Math.abs(v) === 1 ? '#f0cf60' : y % 48 < -30 ? '#27346b' : '#2f3f7d'; } },
  washi: { name: L('和室牆'), cost: 450, need: { plank: 3, wool: 2 }, pic: (x, y) => { const u = mod(x, 40), v = mod(y, 48); return u < 3 || v < 3 ? (u === 0 || v === 0 ? '#8a5a35' : '#6b4632') : u === 3 || v === 3 ? '#d6cbb0' : hash(x >> 2, y >> 1, 64) > .94 ? '#e6dabd' : '#f3ead2'; } },
  log: { name: L('圓木牆'), cost: 450, need: { wood: 30 }, pic: (x, y) => { const v = mod(y, 8), row = Math.floor(y / 8); return ['#6b4022', '#a06a36', '#bf8748', '#dcab6c'][v === 7 ? 0 : v > 4 ? 1 : v === 1 ? 3 : hash((x + row * 13) >> 3, y, 65) > .85 ? 1 : 2]; } },
  panel: { name: L('白色雕花牆'), cost: 700, need: { plank: 3, stone: 10, icecrystal: 2 }, pic: (x, y) => { const u = mod(x, 32), v = mod(y, 48), a = Math.min(u, 31 - u), b = Math.min(v, 47 - v), e = Math.min(a, b); return e === 4 ? '#d8b45a' : e === 5 ? '#c9bfae' : e > 5 ? '#e3eaf0' : e === 0 && u === 0 ? '#d5ccbd' : '#f6f1e6'; } },
  snow: { name: L('雪磚牆'), hall: true, pic: (x, y) => { const row = Math.floor(y / 9), o = (row % 2) * 10; return mod(y, 9) === 8 || mod(x + o, 20) === 0 ? '#a3c3dc' : mod(y, 9) === 0 ? '#ffffff' : hash(Math.floor((x + o) / 20), row, 58) > .6 ? '#d9eaf5' : '#e8f3fa'; } },
  sea: { name: L('水晶牆'), hall: true, pic: (x, y) => mod(x, 24) === 0 ? '#2a5f94' : mod(x + y, 24) < 3 ? '#8fd0ec' : mod(y, 20) === 0 ? '#3f86ba' : '#5aa8d2' },
  castle: { name: L('城堡石牆'), hall: true, pic: (x, y) => { const row = Math.floor(y / 8), o = (row % 2) * 9; return mod(y, 8) === 7 || mod(x + o, 18) === 0 ? '#77738c' : mod(y, 8) === 0 ? '#bcb8c8' : hash(Math.floor((x + o) / 18), row, 41) > .6 ? '#9a96ac' : '#a6a2b6'; } },
};

/* ---------- 家具：w、d 佔幾格, need 材料, on 高度（上面可以放小東西）, seat 可以坐, bed 可以躺, light 晚上會亮, views 可以轉幾面, hall 只有城堡有
   layer：rug 鋪在地上可以踩, wall 掛在牆上（h 是高幾格）, small 小東西，可以放在桌上。img(r) 畫圖，底部對齊佔地的下緣 ---------- */
const box = (w, h, f) => sprite(w, h, f, INK);
const slab = (x, y, w, h, top, front) => { const p = PLANK; R(x, y, w, h, p[2]); R(x, y, w, 1, p[3]); R(x, y + top, w, h - top, p[1]); R(x, y + top, w, 1, p[0]); if (front) front(); }; // 上面是桌面，下面是正面
const legs = (x, y, w, h) => { R(x, y, 3, h, PLANK[1]); R(x + w - 3, y, 3, h, PLANK[1]); R(x, y, 1, h, PLANK[2]); R(x + w - 3, y, 1, h, PLANK[2]); };
const knob = (x, y) => R(x, y, 1, 2, '#ffd75e');
const soft = { sofa: ['#2f6b74', '#468f96', '#66b3b4', '#93d3cc'], chair: ['#94402f', '#bf5a41', '#dd7d5a', '#f3a781'], throne: ['#8c1f2c', '#b92f3a', '#d94f4f', '#f08a78'] };
const seat = p => r => { // 單人沙發和王座：0 正面、1 朝右、2 背面、3 朝左
  if (r === 2) return box(20, 25, () => { R(1, 4, 18, 19, p[1]); R(1, 2, 18, 3, p[2]); R(3, 1, 14, 2, p[3]); R(1, 21, 18, 3, p[0]); });
  const side = box(20, 25, () => { R(1, 2, 6, 21, p[1]); R(1, 2, 6, 3, p[3]); R(6, 12, 13, 6, p[2]); R(6, 12, 13, 1, p[3]); R(6, 17, 13, 6, p[0]); R(3, 13, 14, 3, p[1]); R(3, 13, 14, 1, p[2]); });
  if (r) return r === 1 ? side : flip(side);
  return box(20, 25, () => { R(3, 1, 14, 14, p[1]); R(3, 1, 14, 2, p[3]); R(5, 4, 10, 9, p[2]); R(4, 13, 12, 5, p[3]); R(4, 17, 12, 6, p[1]); for (const x of [1, 15]) { R(x, 10, 4, 13, p[1]); R(x, 10, 4, 2, p[3]); R(x, 21, 4, 2, p[0]); } });
};
const books = (x, y, w, s) => { for (let i = 0, a = x; a < x + w - 1; i++) { const q = 2 + Math.floor(hash(i, s, 50) * 2), h = 6 + Math.floor(hash(i, s, 51) * 3); if (hash(i, s, 52) > .1) { R(a, y + 9 - h, q, h, ['#c2483f', '#3f78bd', '#e0a93a', '#4d9a58', '#8a63b4', '#e8dcc0'][Math.floor(hash(i, s, 53) * 6)]); R(a, y + 10 - h, q, 1, 'rgba(255,255,255,.35)'); } a += q; } };
const ITEMS = {
  /* 桌椅 */
  chair: { tab: 'seat', name: L('木椅'), cost: 60, need: { wood: 6 }, w: 1, d: 1, seat: 8, views: 4, img: r => {
    if (r === 2) return box(16, 24, () => { legs(2, 13, 12, 10); R(2, 9, 12, 5, PLANK[2]); R(2, 1, 12, 11, PLANK[1]); R(2, 1, 12, 2, PLANK[3]); for (const x of [5, 8, 11]) R(x, 4, 1, 7, PLANK[0]); });
    const s = box(16, 24, () => { legs(2, 13, 12, 10); R(2, 11, 12, 4, PLANK[2]); R(2, 11, 12, 1, PLANK[3]); R(2, 1, 3, 13, PLANK[1]); R(2, 1, 1, 13, PLANK[3]); });
    if (r) return r === 1 ? s : flip(s);
    return box(16, 24, () => { R(2, 1, 12, 11, PLANK[0]); R(2, 1, 12, 2, PLANK[3]); R(2, 1, 2, 12, PLANK[2]); R(12, 1, 2, 12, PLANK[1]); R(2, 6, 12, 2, PLANK[2]); legs(2, 15, 12, 8); R(1, 11, 14, 5, PLANK[2]); R(1, 11, 14, 1, PLANK[3]); }); } },
  stool: { tab: 'seat', name: L('圓凳'), cost: 40, need: { wood: 4 }, w: 1, d: 1, seat: 7, img: () => box(15, 14, () => { legs(3, 6, 9, 7); blob(7, 6, 6, 3, '#94402f'); blob(7, 4, 6, 3, '#dd7d5a'); R(4, 3, 4, 1, '#f3a781'); }) },
  armchair: { tab: 'seat', name: L('單人沙發'), cost: 180, need: { plank: 1, wool: 3 }, w: 1, d: 1, seat: 7, views: 4, img: seat(soft.chair) },
  sofa: { tab: 'seat', name: L('雙人沙發'), cost: 320, need: { plank: 2, wool: 5 }, w: 2, d: 1, seat: 7, views: 2, img: r => { const p = soft.sofa; return r ? box(34, 24, () => { R(1, 3, 32, 19, p[1]); R(1, 2, 32, 2, p[3]); R(1, 20, 32, 3, p[0]); R(16, 4, 1, 16, p[0]); })
    : box(34, 25, () => { R(3, 1, 28, 14, p[1]); R(3, 1, 28, 2, p[3]); for (const x of [4, 18]) { R(x, 4, 12, 9, p[2]); R(x, 13, 12, 5, p[3]); } R(4, 17, 26, 6, p[1]); for (const x of [1, 29]) { R(x, 9, 4, 14, p[1]); R(x, 9, 4, 2, p[3]); R(x, 21, 4, 2, p[0]); } }); } },
  table: { tab: 'seat', name: L('木餐桌'), cost: 150, need: { plank: 2 }, w: 2, d: 1, on: 13, img: () => box(34, 22, () => { legs(3, 12, 28, 9); slab(1, 1, 32, 13, 10); for (let x = 7; x < 32; x += 9) R(x, 2, 1, 8, PLANK[1]); }) },
  bigtable: { tab: 'seat', name: L('長餐桌'), cost: 320, need: { plank: 4 }, w: 3, d: 1, on: 13, img: () => box(50, 22, () => { legs(3, 12, 44, 9); slab(1, 1, 48, 13, 10); R(14, 1, 21, 10, '#f3ebdb'); R(14, 10, 21, 5, '#d9ccb8'); for (let x = 15; x < 34; x += 4) R(x, 13, 2, 2, '#e8708f'); }) },
  sidetable: { tab: 'seat', name: L('小茶几'), cost: 80, need: { plank: 1 }, w: 1, d: 1, on: 11, img: () => box(16, 19, () => { R(7, 9, 3, 7, PLANK[0]); R(4, 15, 9, 3, PLANK[1]); blob(7.5, 7, 7, 4, PLANK[0]); blob(7.5, 5, 7, 4, PLANK[2]); R(4, 3, 5, 1, PLANK[3]); }) },
  desk: { tab: 'seat', name: L('書桌'), cost: 260, need: { plank: 3, metal: 1 }, w: 2, d: 1, on: 14, img: () => box(34, 23, () => { slab(1, 1, 32, 12, 9); legs(2, 12, 30, 10); R(20, 12, 11, 9, PLANK[1]); R(21, 13, 9, 3, PLANK[2]); R(21, 17, 9, 3, PLANK[2]); knob(25, 14); knob(25, 18); }) },
  /* 床和櫃子 */
  bed: { tab: 'store', name: L('單人床'), cost: 200, need: { plank: 2, wool: 3 }, w: 1, d: 2, bed: true, img: () => bed(18, ['#2c5590', '#3f78bd', '#78aee0']) },
  bigbed: { tab: 'store', name: L('雙人床'), cost: 450, need: { plank: 4, wool: 6 }, w: 2, d: 2, bed: true, img: () => bed(34, ['#8c3a5a', '#c25a7c', '#f0a0b4']) },
  wardrobe: { tab: 'store', name: L('衣櫃'), cost: 300, need: { plank: 4, metal: 1 }, w: 2, d: 1, use: L('看衣服'), img: () => box(32, 42, () => { R(1, 1, 30, 38, PLANK[1]); R(1, 1, 30, 4, PLANK[3]); R(1, 5, 30, 1, PLANK[0]); for (const x of [3, 17]) { R(x, 8, 12, 29, PLANK[2]); R(x, 8, 12, 1, PLANK[3]); R(x + 2, 11, 8, 11, PLANK[1]); R(x + 2, 25, 8, 9, PLANK[1]); } knob(14, 22); knob(17, 22); R(2, 39, 4, 2, PLANK[0]); R(26, 39, 4, 2, PLANK[0]); }) },
  drawers: { tab: 'store', name: L('矮櫃'), cost: 120, need: { plank: 2 }, w: 1, d: 1, on: 16, img: () => box(18, 24, () => { slab(1, 1, 16, 22, 7); for (const y of [9, 16]) { R(3, y, 12, 5, PLANK[2]); R(3, y, 12, 1, PLANK[3]); knob(8, y + 2); } }) },
  bookshelf: { tab: 'store', name: L('大書櫃'), cost: 350, need: { plank: 5 }, w: 2, d: 1, use: L('看書'), img: () => box(34, 44, () => { R(1, 1, 32, 42, PLANK[1]); R(1, 1, 32, 3, PLANK[3]); for (const [y, s] of [[5, 1], [18, 2], [31, 3]]) { R(3, y, 28, 11, PLANK[0]); books(4, y + 1, 26, s); R(3, y + 10, 28, 1, PLANK[3]); } }) },
  shelf: { tab: 'store', name: L('小書櫃'), cost: 180, need: { plank: 3 }, w: 1, d: 1, on: 26, use: L('看書'), img: () => box(18, 34, () => { slab(1, 1, 16, 32, 6); for (const [y, s] of [[8, 6], [20, 7]]) { R(3, y, 12, 11, PLANK[0]); books(3, y + 1, 12, s); } }) },
  trophy: { tab: 'store', name: L('獎盃櫃'), cost: 600, need: { plank: 3, glass: 3, ingot: 1, sapphire: 1 }, w: 2, d: 1, use: L('看成就'), img: () => box(34, 40, () => { R(1, 1, 32, 38, PLANK[0]); R(1, 1, 32, 3, PLANK[3]); for (const y of [5, 20]) { R(3, y, 28, 13, '#3c5f78'); R(3, y + 12, 28, 1, PLANK[3]); for (let i = 0; i < 3; i++) { const x = 5 + i * 9, c = ['#ffd34d', '#d9dde6', '#dd9a5a'][(i + y) % 3]; R(x, y + 3, 6, 4, c); R(x + 1, y + 7, 4, 1, c); R(x + 2, y + 8, 2, 2, c); R(x + 1, y + 10, 4, 2, '#5a2f1a'); R(x, y + 3, 1, 3, '#fff6d0'); } line(5, y + 10, 14, y + 1, 'rgba(255,255,255,.28)', 2); } }) },
  /* 廚房和電器 */
  stove: { tab: 'kitchen', name: L('爐台'), cost: 400, need: { stone: 12, ingot: 2 }, w: 1, d: 1, use: L('做料理'), light: 1.2, img: () => box(18, 26, () => { R(1, 1, 16, 9, '#8f98a6'); R(1, 1, 16, 1, '#c4ccd6'); for (const x of [5, 12]) { blob(x, 5, 3, 2, '#3a3f4c'); R(x - 1, 5, 2, 1, '#ff9a3a'); } R(1, 10, 16, 15, '#c9ced8'); R(1, 10, 16, 1, '#6d7482'); for (const x of [4, 8, 12]) R(x, 12, 2, 2, '#c2483f'); R(3, 16, 12, 7, '#2c303b'); R(4, 17, 10, 5, '#e87a30'); R(4, 17, 10, 1, '#ffc24a'); }) },
  sink: { tab: 'kitchen', name: L('流理台'), cost: 280, need: { stone: 10, metal: 3 }, w: 2, d: 1, on: 16, use: L('洗手'), img: () => box(34, 24, () => { R(1, 1, 32, 8, '#d9dde2'); R(1, 1, 32, 1, '#ffffff'); R(6, 3, 12, 5, '#6d8a9c'); R(7, 4, 10, 3, '#8fc4dc'); R(11, 1, 2, 4, '#8f98a6'); R(1, 9, 32, 14, PLANK[2]); R(1, 9, 32, 1, PLANK[0]); for (const x of [3, 18]) { R(x, 11, 13, 10, PLANK[1]); R(x + 1, 12, 11, 8, PLANK[2]); } knob(14, 15); knob(19, 15); }) },
  fridge: { tab: 'kitchen', name: L('冰箱'), cost: 450, need: { metal: 8, glass: 1, icecrystal: 4 }, w: 1, d: 1, use: L('打開冰箱'), img: () => box(18, 38, () => { R(1, 1, 16, 35, '#bfe0dc'); R(1, 1, 16, 3, '#e8f8f4'); R(1, 1, 2, 35, '#e8f8f4'); R(15, 4, 2, 32, '#8fbab8'); R(1, 14, 16, 1, '#5f8c8c'); R(12, 8, 1, 4, '#5f8c8c'); R(12, 17, 1, 7, '#5f8c8c'); R(4, 18, 3, 3, '#ff7d9c'); R(5, 24, 3, 3, '#ffd34d'); R(2, 36, 3, 1, INK); R(13, 36, 3, 1, INK); }) },
  fireplace: { tab: 'kitchen', name: L('壁爐'), cost: 600, need: { stone: 30, metal: 2 }, w: 2, d: 1, on: 28, light: 3, fire: [6, 4, 15], img: () => box(36, 38, () => { R(3, 5, 30, 32, '#8d7f7c'); for (let y = 7; y < 37; y += 5) { R(3, y + 4, 30, 1, '#635654'); for (let x = 5 + (y % 2) * 5; x < 32; x += 10) R(x, y, 1, 4, '#635654'); } R(1, 1, 34, 6, PLANK[1]); R(1, 1, 34, 2, PLANK[3]); R(9, 16, 18, 21, '#241a1e'); blob(17.5, 17, 9, 5, '#241a1e'); R(11, 33, 14, 3, BARK[2]); R(11, 33, 14, 1, BARK[3]); }) },
  piano: { tab: 'kitchen', name: L('鋼琴'), cost: 900, need: { plank: 6, metal: 4, wool: 1 }, w: 2, d: 1, use: L('彈鋼琴'), on: 26, img: () => box(34, 34, () => { R(1, 1, 32, 5, '#5a3a4a'); R(1, 1, 32, 1, '#8a6276'); R(1, 6, 32, 12, '#3a2430'); R(7, 8, 20, 8, '#fff6e0'); for (let i = 0; i < 4; i++) R(9, 9 + i * 2, 16, 1, '#b9ab98'); R(1, 18, 32, 5, '#fffdf4'); for (let x = 3; x < 32; x += 3) R(x, 18, 1, 5, '#b9b2a8'); for (let x = 4; x < 31; x += 3) if (x % 7) R(x, 18, 2, 3, INK); R(1, 23, 32, 3, '#5a3a4a'); R(1, 26, 32, 7, '#3a2430'); R(15, 30, 4, 2, '#ffd75e'); }) },
  /* 燈和植物 */
  floorlamp: { tab: 'light', name: L('立燈'), cost: 160, need: { metal: 2, glass: 1 }, w: 1, d: 1, light: 2.6, img: () => box(16, 38, () => { R(7, 12, 2, 22, '#5a4a4a'); blob(7.5, 34, 5, 2, '#5a4a4a'); for (let y = 0; y < 12; y++) { const w = 3 + y * .35; R(7.5 - w, 1 + y, w * 2 + 1, 1, y > 9 ? '#e0a93a' : '#ffe9a8'); } R(5, 2, 2, 8, '#fffbe0'); }) },
  tablelamp: { tab: 'light', name: L('桌燈'), cost: 90, need: { metal: 1, glass: 1 }, w: 1, d: 1, layer: 'small', light: 2, img: () => box(12, 16, () => { blob(5.5, 13, 3, 1.6, '#b0604a'); R(4, 8, 3, 5, '#c4745a'); for (let y = 0; y < 7; y++) { const w = 2 + y * .45; R(5.5 - w, 1 + y, w * 2 + 1, 1, y > 5 ? '#e0a93a' : '#ffe9a8'); } }) },
  plant: { tab: 'light', name: L('大盆栽'), cost: 80, need: { wood: 6, sand: 4 }, w: 1, d: 1, img: () => box(26, 36, () => { foliage([[12, 13, 10, 9], [7, 17, 6, 6], [18, 17, 6, 6]], GREEN, 90); R(12, 20, 2, 6, BARK[1]); R(6, 25, 14, 3, '#dd8a64'); R(7, 28, 12, 7, '#bd6248'); R(7, 28, 3, 7, '#dd8a64'); R(8, 34, 10, 1, '#8a4030'); }) },
  vase: { tab: 'light', name: L('花瓶'), cost: 60, need: { sand: 5 }, w: 1, d: 1, layer: 'small', img: () => box(13, 17, () => { for (const [x, y, c] of [[3, 3, '#ff7d9c'], [8, 2, '#ffe04f'], [6, 6, '#ffffff']]) { line(6, 11, x + 1, y + 2, GREEN[2]); blob(x + 1, y + 1, 1.6, 1.6, c); } ball(6, 12, 3.4, 3.4, ['#2c5590', '#3f78bd', '#78aee0', '#c4e0f2']); R(4, 9, 5, 1, '#78aee0'); }) },
  bear: { tab: 'light', name: L('小熊玩偶'), cost: 120, need: { wool: 3 }, w: 1, d: 1, layer: 'small', img: () => box(14, 16, () => { const p = ['#8a5a35', '#b57d48', '#d6a068', '#efc592']; ball(6.5, 11, 4, 3.6, p); ball(6.5, 5.5, 3.8, 3.4, p); ball(3, 2.6, 1.6, 1.6, p); ball(10, 2.6, 1.6, 1.6, p); R(5, 5, 1, 1, INK); R(8, 5, 1, 1, INK); R(6, 7, 2, 1, INK); R(5, 9, 4, 1, '#d8382f'); }) },
  // 魚缸：own 表示不在這裡賣，water 是圖裡可以游的範圍 [x, y, 寬, 高]
  tankS: { tab: 'light', name: L('小型魚缸'), own: true, tank: true, water: [2, 4, 14, 11], w: 1, d: 1, layer: 'small', use: L('看魚'), light: 1.2, cold: true, img: () => box(18, 21, () => glassTank(...GLASS.tankS)) },
  tankM: { tab: 'light', name: L('中型魚缸'), own: true, tank: true, water: [2, 4, 30, 13], w: 2, d: 1, views: 1, use: L('看魚'), light: 1.8, cold: true, img: () => box(34, 24, () => glassTank(...GLASS.tankM)) },
  tankL: { tab: 'light', name: L('大型魚缸'), own: true, tank: true, water: [2, 4, 78, 30], w: 5, d: 1, views: 1, use: L('看魚'), light: 3, cold: true, img: () => box(82, 44, () => glassTank(...GLASS.tankL)) },
  /* 作物展示台：一格寬，上面放一顆作物。島上的展示台（craft.js）也用這三張圖 */
  romestand: { tab: 'light', name: L('羅馬柱展示台'), cost: 400, need: { stone: 24, sand: 8 }, w: 1, d: 1, on: 23, show: true, views: 1, use: L('看展示台'), img: () => box(22, 30, () => {
    R(1, 1, 20, 4, '#f6f2e8'); R(1, 1, 20, 1, '#ffffff'); R(1, 4, 20, 1, '#b8ae9c'); R(4, 5, 14, 3, '#e6dfd0'); for (const x of [4, 17]) { blob(x, 7, 2.6, 2.4, '#d8cfbd'); R(x - 1, 6, 2, 2, '#9c917e'); }
    R(5, 8, 12, 14, '#ece6d8'); for (const [x, col] of [[5, '#ffffff'], [7, '#c4baa6'], [10, '#c4baa6'], [13, '#b3a893'], [15, '#a1967f'], [16, '#a1967f']]) R(x, 8, 1, 14, col); R(5, 8, 12, 1, '#a89d88');
    R(4, 22, 14, 2, '#d8cfbd'); R(4, 22, 14, 1, '#ffffff'); R(2, 24, 18, 5, '#e6dfd0'); R(2, 24, 18, 1, '#ffffff'); R(2, 28, 18, 1, '#a1967f'); }) },
  totemstand: { tab: 'light', name: L('圖騰柱展示台'), cost: 400, need: { wood: 30, plank: 2 }, w: 1, d: 1, on: 32, show: true, views: 1, use: L('看展示台'), img: () => box(26, 39, () => {
    R(5, 1, 16, 4, PLANK[2]); R(5, 1, 16, 1, PLANK[3]); R(5, 4, 16, 1, PLANK[0]);
    for (const s of [0, 1]) for (let i = 0; i < 6; i++) { const x = s ? 20 + i : 5 - i; R(x, 7 + Math.floor(i / 2), 1, 8 - i, ['#2f8f94', '#2f8f94', '#e8b83a', '#e8b83a', '#c8402f', '#c8402f'][i]); }
    R(6, 5, 14, 11, '#a4552c'); R(6, 5, 2, 11, '#c9753f'); R(18, 5, 2, 11, '#7a3a1c'); for (const x of [8, 14]) { R(x, 7, 4, 4, '#fff3d0'); R(x + 1, 8, 2, 2, INK); } R(11, 10, 4, 3, '#e8b83a'); R(12, 13, 2, 2, '#c98a12');
    R(6, 16, 14, 1, INK); R(6, 17, 14, 11, '#2f7f86'); R(6, 17, 2, 11, '#56a9a8'); R(18, 17, 2, 11, '#1f5a60'); for (const x of [8, 14]) { R(x, 19, 4, 3, '#fff3d0'); R(x + 1, 19, 2, 2, INK); } R(9, 24, 8, 3, '#c8402f'); for (const x of [9, 12, 15]) R(x, 24, 2, 1, '#ffffff');
    R(6, 28, 14, 1, INK); R(6, 29, 14, 6, '#c8402f'); R(6, 29, 2, 6, '#ee7558'); R(18, 29, 2, 6, '#8f2a20'); for (let x = 8; x < 18; x += 4) { R(x, 31, 2, 2, '#e8b83a'); R(x + 1, 30, 1, 4, '#e8b83a'); }
    R(4, 35, 18, 3, PLANK[1]); R(4, 35, 18, 1, PLANK[3]); }) },
  eaststand: { tab: 'light', name: L('東洋風展示台'), cost: 400, need: { plank: 5, wool: 2 }, w: 1, d: 1, on: 17, show: true, views: 1, use: L('看展示台'), img: () => box(24, 25, () => {
    R(3, 1, 18, 5, '#7a4aa8'); R(3, 1, 18, 1, '#b48ae0'); R(3, 5, 18, 1, '#512c78'); for (const x of [2, 21]) { R(x, 3, 1, 2, '#f0c040'); R(x, 5, 1, 2, '#c98a12'); } R(11, 3, 2, 1, '#f0c040');
    R(1, 6, 22, 4, '#b3242c'); R(1, 6, 22, 1, '#ee6a58'); R(1, 9, 22, 1, '#7a1420'); R(3, 10, 18, 4, '#8f1a26'); for (let x = 4; x < 20; x += 4) { R(x, 11, 2, 1, '#f0c040'); R(x + 1, 12, 2, 1, '#f0c040'); }
    for (const [x, a] of [[3, -1], [18, 1]]) { R(x, 14, 3, 6, '#b3242c'); R(x, 14, 1, 6, '#ee6a58'); R(x + a, 20, 3, 3, '#b3242c'); R(x + a, 20, 3, 1, '#f0c040'); } R(2, 22, 20, 2, '#7a1420'); R(2, 22, 20, 1, '#ee6a58'); }) },
  /* 地毯 */
  rug: { tab: 'rug', name: L('圓地毯'), cost: 120, need: { wool: 3 }, w: 2, d: 2, layer: 'rug', img: () => sprite(32, 32, () => { blob(15.5, 15.5, 15, 15, '#b0604a'); blob(15.5, 15.5, 13, 13, '#f3dfba'); blob(15.5, 15.5, 10, 10, '#d9835e'); blob(15.5, 15.5, 6, 6, '#f3dfba'); blob(15.5, 15.5, 3, 3, '#b0604a'); }) },
  bigrug: { tab: 'rug', name: L('大地毯'), cost: 260, need: { wool: 6 }, w: 4, d: 3, layer: 'rug', img: () => sprite(64, 48, () => { R(0, 1, 64, 46, '#24476f'); R(2, 3, 60, 42, '#e8d6a4'); R(4, 5, 56, 38, '#3f78bd'); R(8, 9, 48, 30, '#2f5f9c'); for (let i = 0; i < 9; i++) { R(32 - i, 15 + i, i * 2 + 1, 1, '#e8d6a4'); R(32 - i, 33 - i, i * 2 + 1, 1, '#e8d6a4'); } for (const x of [12, 48]) blob(x + 1, 24, 3, 3, '#e8708f'); for (let y = 2; y < 46; y += 2) { R(0, y, 1, 1, '#e8d6a4'); R(63, y, 1, 1, '#e8d6a4'); } }) },
  mat: { tab: 'rug', name: L('小踏墊'), cost: 50, need: { wool: 1 }, w: 1, d: 1, layer: 'rug', img: () => sprite(16, 14, () => { R(0, 1, 16, 12, '#4d8a58'); R(1, 2, 14, 10, '#7fb36a'); for (let x = 3; x < 14; x += 4) blob(x + .5, 7, 1.4, 1.4, '#fff6dc'); }) },
  fur: { tab: 'rug', name: L('毛毛地毯'), cost: 220, need: { wool: 8 }, w: 3, d: 2, layer: 'rug', img: () => sprite(48, 32, () => { for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; blob(23.5 + Math.cos(a) * 19, 15.5 + Math.sin(a) * 11.5, 3.6, 3.2, i % 2 ? '#f1e8da' : '#ddd0bc'); } blob(23.5, 15.5, 20, 12, '#f7f0e4'); for (let i = 0; i < 46; i++) R(6 + hash(i, 1, 54) * 36, 5 + hash(i, 2, 54) * 21, 2, 1, i % 3 ? '#ffffff' : '#e3d7c5'); }) },
  /* 掛在牆上 */
  window: { tab: 'wall', name: L('窗戶'), cost: 60, need: { wood: 3, glass: 1 }, w: 2, h: 2, layer: 'wall', sky: true, img: () => null },
  picture: { tab: 'wall', name: L('海景畫'), cost: 100, need: { plank: 1, sand: 3 }, w: 2, h: 1, layer: 'wall', img: () => box(28, 17, () => { R(1, 1, 26, 15, '#c08420'); R(1, 1, 26, 1, '#fff08a'); R(3, 3, 22, 11, '#8fd0ea'); R(3, 9, 22, 5, '#3f78bd'); R(3, 9, 22, 1, '#c4ecf6'); blob(20, 6, 2, 2, '#ffe04f'); R(9, 7, 6, 1, '#ffffff'); R(11, 4, 1, 4, '#ffffff'); R(8, 8, 8, 2, '#a4622f'); }) },
  portrait: { tab: 'wall', name: L('蘿蔔畫'), cost: 80, need: { plank: 1, sand: 2 }, w: 1, h: 1, layer: 'wall', img: () => box(16, 17, () => { R(1, 1, 14, 15, PLANK[1]); R(1, 1, 14, 1, PLANK[3]); R(3, 3, 10, 11, '#fdf3d6'); ball(7.5, 9.5, 2.8, 3, ['#a82f56', '#d84a78', '#f07fa0', '#ffc4d4']); R(6, 4, 1, 3, GREEN[3]); R(8, 4, 2, 3, GREEN[2]); }) },
  clock: { tab: 'wall', name: L('掛鐘'), cost: 150, need: { plank: 1, ingot: 1 }, w: 1, h: 1, layer: 'wall', use: L('看時間'), clock: true, img: () => box(16, 16, () => { blob(7.5, 7.5, 6.6, 6.6, '#a4622f'); blob(7.5, 7.5, 5.2, 5.2, '#fffdf4'); for (const [x, y] of [[7, 3], [7, 12], [3, 7], [12, 7]]) R(x, y, 1, 1, INK); }) },
  mirror: { tab: 'wall', name: L('鏡子'), cost: 180, need: { plank: 1, glass: 2, icecrystal: 2 }, w: 1, h: 2, layer: 'wall', use: L('照鏡子'), img: () => box(16, 28, () => { R(3, 1, 10, 26, '#c08420'); R(1, 4, 14, 20, '#c08420'); R(3, 1, 10, 1, '#fff08a'); R(4, 3, 8, 22, '#a9d8e8'); R(3, 5, 10, 18, '#a9d8e8'); line(5, 16, 11, 7, '#eafaff', 2); }) },
  wallshelf: { tab: 'wall', name: L('牆上層架'), cost: 90, need: { plank: 1, metal: 1 }, w: 2, h: 1, layer: 'wall', img: () => box(32, 16, () => { R(1, 11, 30, 3, PLANK[2]); R(1, 11, 30, 1, PLANK[3]); books(3, 1, 13, 9); R(20, 6, 6, 5, '#bd6248'); blob(22.5, 4, 3.6, 2.6, GREEN[3]); }) },
  garland: { tab: 'wall', name: L('彩色旗串'), cost: 120, need: { rope: 1, wool: 2 }, w: 3, h: 1, layer: 'wall', img: () => box(48, 14, () => { for (let x = 1; x < 47; x++) { const q = Math.round(1 + Math.sin(x / 48 * Math.PI) * 4); R(x, q, 1, 1, '#fff6e0'); if (x % 9 === 3) for (let k = 0; k < 5; k++) R(x + k / 2, q + 1 + k, 5 - k, 1, ['#e8544a', '#ffd34d', '#4fa3e0', '#67b957'][Math.floor(x / 9) % 4]); } }) },
  walllamp: { tab: 'wall', name: L('壁燈'), cost: 130, need: { metal: 1, glass: 1 }, w: 1, h: 1, layer: 'wall', light: 2.2, img: () => box(11, 16, () => { R(4, 8, 3, 6, '#8a6a2a'); R(2, 13, 7, 2, '#c08420'); for (let y = 0; y < 8; y++) { const w = 1.6 + y * .4; R(5 - w, 1 + y, w * 2 + 1, 1, '#ffe9a8'); } R(4, 2, 1, 6, '#fffbe0'); }) },
  /* ---------- 日式 ---------- */
  zabuton: { set: 'japan', tab: 'seat', name: L('坐墊'), cost: 60, need: { wool: 2 }, w: 1, d: 1, seat: 3, img: () => box(16, 11, () => { R(1, 3, 14, 7, '#7a3048'); R(1, 2, 14, 6, '#b84a6a'); R(2, 1, 12, 5, '#d9708c'); R(2, 1, 12, 1, '#f2a4b6'); R(7, 3, 2, 2, '#ffe9a8'); }) },
  chabudai: { set: 'japan', tab: 'seat', name: L('日式矮桌'), cost: 180, need: { plank: 2 }, w: 2, d: 1, on: 7, img: () => box(34, 16, () => { R(4, 9, 3, 6, '#54301a'); R(27, 9, 3, 6, '#54301a'); R(1, 2, 32, 8, '#8a5228'); R(1, 1, 32, 6, '#a86a38'); R(1, 1, 32, 1, '#d99a5c'); for (let x = 5; x < 30; x += 8) R(x, 3, 5, 1, '#8a5228'); }) },
  futon: { set: 'japan', tab: 'store', name: L('日式床鋪'), cost: 220, need: { wool: 8 }, w: 1, d: 2, bed: true, img: () => box(18, 38, () => { R(1, 1, 16, 36, '#d9ccb8'); R(1, 1, 16, 34, '#fff8ec'); R(3, 5, 12, 7, '#d6e4c0'); R(3, 5, 12, 1, '#f2f8e4'); R(3, 11, 12, 1, '#a3b886'); futonTop(14); }) },
  tansu: { set: 'japan', tab: 'store', name: L('和式櫃'), cost: 280, need: { plank: 4, metal: 2 }, w: 2, d: 1, on: 22, img: () => box(32, 32, () => { R(1, 1, 30, 30, '#6b3a1e'); R(1, 1, 30, 6, '#8a5228'); R(1, 1, 30, 1, '#b57a42'); for (const [x, y, w] of [[3, 8, 12], [17, 8, 12], [3, 16, 26], [3, 24, 26]]) { R(x, y, w, 6, '#7d4824'); R(x, y, w, 1, '#a86a38'); for (const c of [x, x + w - 3]) R(c, y, 3, 2, '#2f2b34'); blob(x + w / 2 - .5, y + 3, 1.4, 1.4, '#2f2b34'); } }) },
  byobu: { set: 'japan', tab: 'light', name: L('金色屏風'), cost: 500, need: { plank: 3, wool: 2, ingot: 1 }, w: 3, d: 1, img: () => box(48, 36, () => { for (let i = 0; i < 4; i++) { const x = 1 + i * 11.5, y = i % 2 ? 3 : 1; R(x, y, 12, 32, '#5a3020'); R(x + 1, y + 1, 10, 29, i % 2 ? '#d9a93c' : '#ecc45c'); } for (let i = 0; i < 40; i++) R(3 + i, 25 - Math.sin(i / 7) * 3 - i * .22, 2, 2, '#4a2f22'); for (let i = 0; i < 20; i++) { const x = 6 + hash(i, 1, 66) * 36, y = 6 + hash(i, 2, 66) * 16; blob(x, y, 1.6, 1.6, i % 3 ? '#f7a8b8' : '#fff0f2'); } }) },
  andon: { set: 'japan', tab: 'light', name: L('紙燈'), cost: 130, need: { plank: 1, wool: 1 }, w: 1, d: 1, light: 2.4, img: () => box(15, 26, () => { R(1, 1, 13, 2, '#5a3020'); R(2, 3, 11, 18, '#ffefc0'); R(4, 6, 7, 11, '#fffbe6'); for (const x of [2, 12]) R(x, 3, 1, 20, '#5a3020'); R(2, 12, 11, 1, '#8a5a35'); R(7, 3, 1, 18, '#c9a06a'); R(1, 21, 13, 2, '#5a3020'); R(2, 23, 2, 2, '#5a3020'); R(11, 23, 2, 2, '#5a3020'); }) },
  bonsai: { set: 'japan', tab: 'light', name: L('松樹盆景'), cost: 150, need: { wood: 8, stone: 4 }, w: 1, d: 1, layer: 'small', img: () => box(18, 18, () => { line(8, 14, 6, 9, BARK[1], 2); line(6, 9, 11, 6, BARK[1], 2); for (const [x, y, q] of [[4, 8, 3.4], [12, 6, 3.8], [8, 3.4, 3.2]]) { blob(x, y, q, 2, GREEN[1]); blob(x - .5, y - .8, q - .8, 1.2, GREEN[3]); } R(3, 14, 12, 3, '#2f6b74'); R(3, 14, 12, 1, '#66b3b4'); }) },
  hinamat: { set: 'japan', tab: 'rug', name: L('藍染地毯'), cost: 200, need: { wool: 5 }, w: 3, d: 2, layer: 'rug', img: () => sprite(48, 32, () => { R(0, 1, 48, 30, '#22386a'); R(2, 3, 44, 26, '#2f4f92'); for (let y = 4; y < 28; y += 6) for (let x = 4 + (y % 12 ? 0 : 4); x < 44; x += 8) { R(x, y, 4, 1, '#c4d6f0'); R(x - 1, y + 1, 1, 2, '#c4d6f0'); R(x + 4, y + 1, 1, 2, '#c4d6f0'); R(x + 1, y + 2, 2, 1, '#8fb0dc'); } }) },
  shojiwall: { set: 'japan', tab: 'wall', name: L('格子拉窗'), cost: 140, need: { plank: 2, wool: 1 }, w: 2, h: 2, layer: 'wall', light: 1.4, img: () => box(32, 32, () => { R(1, 1, 30, 30, '#5a3020'); for (const x of [3, 17]) { R(x, 3, 12, 26, '#fbf3dc'); R(x, 23, 12, 6, '#8a5228'); for (const q of [4, 8]) R(x + q, 3, 1, 20, '#6b4632'); for (let y = 8; y < 23; y += 5) R(x, y, 12, 1, '#6b4632'); } R(15, 2, 2, 28, '#4a2618'); }) },
  scroll: { set: 'japan', tab: 'wall', name: L('月亮掛軸'), cost: 160, need: { plank: 1, wool: 2 }, w: 1, h: 2, layer: 'wall', img: () => box(16, 32, () => { R(1, 1, 14, 2, '#5a3020'); R(2, 3, 12, 25, '#8a9a6a'); R(4, 6, 8, 18, '#fbf3dc'); blob(8, 11, 2.6, 2.6, '#f0c860'); for (const [x, y] of [[5, 23], [7, 20], [9, 22]]) line(x, y, x + 2, y - 5, '#5a6a48'); R(1, 28, 14, 2, '#5a3020'); R(0, 28, 1, 2, '#c08420'); R(15, 28, 1, 2, '#c08420'); }) },
  /* ---------- 木屋 ---------- */
  logstool: { set: 'cabin', tab: 'seat', name: L('木樁椅'), cost: 50, need: { wood: 8 }, w: 1, d: 1, seat: 8, img: () => box(16, 17, () => { R(2, 5, 12, 11, BARK[1]); R(2, 5, 3, 11, BARK[2]); for (const x of [7, 11]) R(x, 7, 1, 7, BARK[0]); blob(7.5, 5, 6, 3.4, '#e8c690'); blob(7.5, 5, 3.4, 1.8, '#c98f55'); blob(7.5, 5, 1.2, .8, '#e8c690'); }) },
  logtable: { set: 'cabin', tab: 'seat', name: L('粗木桌'), cost: 200, need: { wood: 24 }, w: 2, d: 1, on: 13, img: () => box(34, 23, () => { for (const x of [4, 25]) { R(x, 11, 5, 11, '#7a4a26'); R(x, 11, 1, 11, '#a86a38'); } for (let i = 0; i < 3; i++) { const y = 1 + i * 4; R(1, y, 32, 4, '#b57a3e'); R(1, y, 32, 1, '#e8b878'); R(1, y + 3, 32, 1, '#7a4a26'); } R(1, 13, 32, 3, '#8a5428'); for (const x of [2, 29]) { blob(x + 1, 14, 1.6, 1.4, '#e8c690'); } }) },
  logbed: { set: 'cabin', tab: 'store', name: L('圓木床'), cost: 280, need: { wood: 30, wool: 4 }, w: 1, d: 2, bed: true, img: () => box(18, 46, () => { for (const y of [2, 7]) { R(1, y, 16, 5, '#a86a38'); R(1, y, 16, 1, '#dba566'); R(1, y + 4, 16, 1, '#6b3a1e'); } for (const x of [1, 14]) { R(x, 1, 3, 13, '#8a5428'); R(x, 1, 3, 1, '#e8c690'); } R(1, 13, 16, 28, '#fff8ec'); R(3, 14, 12, 7, '#ffffff'); R(3, 20, 12, 1, '#d9ccb8'); plaid(1, 22, 16, 19); R(1, 40, 16, 5, '#a86a38'); R(1, 40, 16, 1, '#dba566'); R(1, 44, 16, 1, '#6b3a1e'); }) },
  crate: { set: 'cabin', tab: 'store', name: L('木箱'), cost: 80, need: { wood: 12 }, w: 1, d: 1, on: 14, img: () => box(18, 22, () => { R(1, 1, 16, 8, '#c98f55'); R(1, 1, 16, 1, '#eec28a'); R(1, 5, 16, 1, '#8a5428'); R(1, 9, 16, 12, '#a86a38'); for (const y of [12, 16]) R(1, y, 16, 1, '#6b3a1e'); for (const x of [1, 14]) { R(x, 9, 3, 12, '#c98f55'); R(x + 1, 10, 1, 1, INK); R(x + 1, 19, 1, 1, INK); } }) },
  ironstove: { set: 'cabin', tab: 'kitchen', name: L('鐵火爐'), cost: 500, need: { ingot: 4, stone: 10 }, w: 1, d: 1, light: 2.4, fire: [3, 9, 6, '#1b1a20', 0], use: L('做料理'), img: () => box(20, 48, () => { R(8, 1, 4, 25, '#45414d'); R(8, 1, 1, 25, '#6d6878'); R(7, 9, 6, 2, '#25232b'); R(2, 25, 16, 4, '#5a5564'); R(2, 25, 16, 1, '#8a8496'); R(3, 29, 14, 14, '#35323c'); R(3, 29, 2, 14, '#5a5564'); R(6, 32, 9, 8, '#1b1a20'); R(7, 33, 7, 6, '#e87a30'); R(8, 35, 5, 4, '#ffc24a'); R(9, 37, 3, 2, '#fff0a8'); R(10, 33, 1, 6, '#1b1a20'); R(4, 43, 3, 4, '#25232b'); R(13, 43, 3, 4, '#25232b'); }) },
  firewood: { set: 'cabin', tab: 'light', name: L('柴火架'), cost: 100, need: { wood: 20 }, w: 1, d: 1, img: () => box(18, 24, () => { R(1, 1, 2, 22, '#54301a'); R(15, 1, 2, 22, '#54301a'); R(1, 20, 16, 2, '#54301a'); for (let j = 0; j < 4; j++) for (let i = 0; i < 3 - j % 2; i++) { const x = 5 + i * 4 + (j % 2) * 2, y = 17 - j * 4; blob(x, y, 2, 2, BARK[1]); blob(x, y, 1.2, 1.2, '#e8c690'); } }) },
  lantern: { set: 'cabin', tab: 'light', name: L('油燈'), cost: 100, need: { glass: 1, metal: 1 }, w: 1, d: 1, layer: 'small', light: 2, img: () => box(12, 17, () => { R(5, 1, 2, 2, '#8a8496'); R(3, 3, 6, 2, '#45414d'); R(2, 5, 8, 7, '#ffd98c'); R(5, 6, 2, 5, '#fff6d0'); R(1, 12, 10, 4, '#3f6b45'); R(1, 12, 10, 1, '#6d9c68'); }) },
  plaidrug: { set: 'cabin', tab: 'rug', name: L('紅格紋地毯'), cost: 220, need: { wool: 6 }, w: 3, d: 2, layer: 'rug', img: () => sprite(48, 34, () => { plaid(0, 2, 48, 30); for (let x = 1; x < 48; x += 3) { R(x, 0, 1, 2, '#f3dfba'); R(x, 32, 1, 2, '#f3dfba'); } }) },
  sled: { set: 'cabin', tab: 'wall', name: L('掛牆雪橇'), cost: 150, need: { wood: 14, rope: 1 }, w: 1, h: 2, layer: 'wall', img: () => box(16, 32, () => { for (const x of [2, 12]) { R(x, 3, 2, 27, '#c2483f'); R(x, 3, 1, 27, '#ee7558'); } R(3, 1, 10, 2, '#c2483f'); for (const x of [5, 7, 9]) { R(x, 7, 2, 20, '#c98f55'); R(x, 7, 1, 20, '#eec28a'); } for (const y of [9, 17, 25]) R(3, y, 10, 2, '#8a5428'); }) },
  /* ---------- 白石城堡 ---------- */
  goldchair: { set: 'manor', tab: 'seat', name: L('白金椅'), cost: 260, need: { plank: 1, wool: 2, ingot: 1, icecrystal: 1 }, w: 1, d: 1, seat: 8, views: 4, img: r => {
    if (r === 2) return box(18, 28, () => { blob(8.5, 9, 7, 8, '#d8b45a'); blob(8.5, 9, 5.6, 6.6, '#f6f1e6'); R(3, 16, 12, 5, '#e3dccd'); for (const x of [3, 12]) { R(x, 19, 3, 8, '#f6f1e6'); R(x + 2, 19, 1, 8, '#c9bfae'); } });
    const s = box(18, 28, () => { R(2, 3, 4, 17, '#f6f1e6'); R(2, 2, 4, 2, '#d8b45a'); R(5, 5, 1, 12, '#6f8fc4'); R(3, 14, 12, 4, '#8fb0dc'); R(3, 14, 12, 1, '#c4d8f0'); R(3, 18, 12, 2, '#d8b45a'); for (const x of [3, 12]) { R(x, 20, 2, 7, '#f6f1e6'); } });
    if (r) return r === 1 ? s : flip(s);
    return box(18, 28, () => { blob(8.5, 8, 7, 7.4, '#d8b45a'); blob(8.5, 8, 5.4, 5.8, '#f6f1e6'); blob(8.5, 8, 3.8, 4.4, '#8fb0dc'); R(2, 14, 14, 5, '#8fb0dc'); R(2, 14, 14, 1, '#c4d8f0'); R(2, 18, 14, 2, '#d8b45a'); for (const x of [2, 13]) { R(x, 20, 3, 7, '#f6f1e6'); R(x + 2, 20, 1, 7, '#c9bfae'); } }); } },
  marbletable: { set: 'manor', tab: 'seat', name: L('大理石圓桌'), cost: 380, need: { stone: 24, icecrystal: 2, ingot: 1 }, w: 2, d: 1, on: 14, img: () => box(34, 24, () => { R(14, 11, 6, 9, '#d8d0c2'); R(14, 11, 2, 9, '#ffffff'); blob(16.5, 20, 7, 2.4, '#c4bcb0'); blob(16.5, 7, 15.4, 6, '#d8b45a'); blob(16.5, 6, 15.4, 5, '#f6f1e6'); line(8, 5, 14, 8, '#d5ccbd'); line(18, 3, 24, 6, '#d5ccbd'); }) },
  canopybed: { set: 'manor', tab: 'store', name: L('公主床'), cost: 900, need: { plank: 4, wool: 10, ingot: 2, icecrystal: 2 }, w: 2, d: 2, bed: true, img: () => box(36, 56, () => { R(2, 6, 32, 18, '#e9d5e4'); for (let x = 4; x < 33; x += 4) R(x, 8, 1, 16, '#cdb0c8'); R(1, 3, 34, 5, '#f6f1e6'); R(1, 3, 34, 1, '#ffffff'); R(1, 7, 34, 1, '#d8b45a'); blob(17.5, 3, 4, 2.4, '#d8b45a'); R(2, 23, 32, 28, '#fff8ec'); for (const x of [4, 19]) { R(x, 24, 13, 7, '#ffffff'); R(x, 30, 13, 1, '#d9ccb8'); } silk(2, 32, 32, 19); for (const x of [1, 32]) { R(x, 3, 3, 52, '#f6f1e6'); R(x + 2, 8, 1, 46, '#c9bfae'); } R(1, 50, 34, 5, '#f6f1e6'); R(1, 50, 34, 1, '#d8b45a'); }) },
  whitefire: { set: 'manor', tab: 'kitchen', name: L('白石壁爐'), cost: 900, need: { stone: 36, icecrystal: 4, ingot: 1 }, w: 2, d: 1, on: 28, light: 3, fire: [6, 4, 15], img: () => box(38, 40, () => { R(4, 6, 30, 33, '#e6dfd2'); R(4, 6, 3, 33, '#ffffff'); R(31, 6, 3, 33, '#c4bcb0'); R(1, 1, 36, 3, '#ffffff'); R(1, 4, 36, 3, '#d8d0c2'); R(1, 7, 36, 1, '#a89f92'); blob(18.5, 12, 3, 2.2, '#d8b45a'); R(10, 17, 18, 22, '#241a1e'); blob(18.5, 18, 9, 4, '#241a1e'); R(9, 16, 1, 23, '#d8b45a'); R(28, 16, 1, 23, '#d8b45a'); R(12, 35, 14, 3, BARK[2]); R(12, 35, 14, 1, BARK[3]); }) },
  candelabra: { set: 'manor', tab: 'light', name: L('金色燭台'), cost: 280, need: { ingot: 2, sapphire: 1 }, w: 1, d: 1, layer: 'small', light: 2.4, img: () => box(17, 20, () => { R(8, 8, 1, 9, '#c08420'); R(3, 11, 11, 1, '#edb932'); R(3, 8, 1, 4, '#edb932'); R(13, 8, 1, 4, '#edb932'); blob(8, 17, 4, 1.6, '#c08420'); for (const [x, y] of [[2, 4], [7, 3], [12, 4]]) { R(x, y + 1, 3, 5, '#fff6e0'); R(x + 1, y - 2, 1, 3, '#ffb03a'); R(x + 1, y - 1, 1, 1, '#fff6b8'); } }) },
  bluerug: { set: 'manor', tab: 'rug', name: L('藍金大地毯'), cost: 400, need: { wool: 8, sapphire: 1 }, w: 4, d: 3, layer: 'rug', img: () => sprite(64, 48, () => { R(0, 1, 64, 46, '#c08420'); R(1, 2, 62, 44, '#f0d48a'); R(3, 4, 58, 40, '#27406a'); R(6, 7, 52, 34, '#33517a'); R(8, 9, 48, 30, '#f0d48a'); R(9, 10, 46, 28, '#33517a'); blob(31.5, 23.5, 11, 9, '#f0d48a'); blob(31.5, 23.5, 9.6, 7.6, '#4a6ea8'); blob(31.5, 23.5, 4, 3.2, '#f6f1e6'); for (const x of [13, 50]) for (const y of [14, 33]) blob(x, y, 2.6, 2.2, '#f0d48a'); }) },
  goldmirror: { set: 'manor', tab: 'wall', name: L('金框大鏡子'), cost: 400, need: { glass: 3, ingot: 1, icecrystal: 2 }, w: 2, h: 2, layer: 'wall', use: L('照鏡子'), img: () => box(28, 32, () => { blob(13.5, 16, 12, 13.5, '#c08420'); blob(13.5, 16, 11, 12.5, '#edb932'); blob(13.5, 16, 9, 10.5, '#a9d8e8'); line(8, 20, 18, 9, '#eafaff', 2); line(12, 23, 20, 14, '#eafaff', 1); blob(13.5, 3, 3.4, 2, '#fff08a'); }) },
  velvet: { set: 'manor', tab: 'wall', name: L('絨布窗簾'), cost: 260, need: { wool: 6, ingot: 1 }, w: 2, h: 3, layer: 'wall', img: () => box(32, 46, () => { R(6, 5, 20, 34, '#8fd0ea'); R(6, 28, 20, 11, '#57b53a'); R(15, 5, 2, 34, '#f6f1e6'); R(6, 20, 20, 1, '#f6f1e6'); for (const s of [0, 1]) for (let i = 0; i < 11; i++) { const x = s ? 30 - i : 1 + i, n = i < 6 ? 41 : Math.max(8, 30 - (i - 6) * 6); R(x, 4, 1, n, ['#8c1f2c', '#b92f3a', '#d94f4f', '#b92f3a'][i % 4]); } for (const x of [1, 25]) R(x, 28, 6, 2, '#edb932'); R(1, 1, 30, 3, '#edb932'); R(1, 1, 30, 1, '#fff08a'); for (let x = 1; x < 31; x += 5) blob(x + 2, 5, 2.4, 2, '#a82433'); }) },
  /* 城堡大廳才有的 */
  throne: { hall: true, name: L('王座'), w: 2, d: 1, seat: 9, one: true, img: () => box(38, 50, () => { const p = soft.throne; R(4, 6, 30, 38, '#c08420'); R(4, 6, 30, 1, '#fff08a'); for (const x of [6, 18, 30]) { blob(x + .5, 4, 2.6, 2.6, '#edb932'); R(x, 2, 1, 1, '#fff6c0'); } R(8, 10, 22, 24, p[1]); R(8, 10, 22, 2, p[3]); for (const [x, y] of [[13, 16], [24, 16], [18, 22], [13, 28], [24, 28]]) R(x, y, 2, 2, '#ffd75e'); R(7, 32, 24, 6, p[2]); R(7, 32, 24, 1, p[3]); R(7, 38, 24, 9, p[0]); for (const x of [2, 31]) { R(x, 27, 5, 20, '#c08420'); R(x, 27, 5, 2, '#fff08a'); R(x + 3, 29, 2, 18, '#8a5210'); } R(2, 46, 34, 3, '#8a5210'); }) },
  carpet: { hall: true, name: L('紅地毯'), w: 2, d: 12, layer: 'rug', img: () => sprite(40, 192, () => { R(0, 0, 40, 192, '#c08420'); R(1, 0, 38, 192, '#edb932'); R(3, 0, 34, 192, '#a82433'); for (let y = 0; y < 192; y++) for (let x = 3; x < 37; x++) if (mod(x + y, 16) === 0 || mod(x - y, 16) === 8) R(x, y, 1, 1, '#c03a44'); }) },
  dais: { hall: true, name: L('高台'), w: 6, d: 2, layer: 'rug', img: () => sprite(100, 34, () => { R(0, 0, 100, 34, '#8a8599'); R(2, 0, 96, 28, '#d8d3e0'); R(2, 28, 96, 1, '#fffdff'); R(0, 29, 100, 5, '#9a95aa'); R(0, 33, 100, 1, '#6d6880'); for (let x = 18; x < 98; x += 16) R(x, 0, 1, 28, '#b9b4c6'); }) },
  column: { hall: true, name: L('石柱'), w: 1, d: 1, img: () => box(22, 62, () => { R(4, 7, 14, 48, '#c4c0ce'); R(4, 7, 3, 48, '#ebe8f0'); R(14, 7, 4, 48, '#9490a4'); for (const x of [9, 12]) R(x, 8, 1, 46, '#a9a5b6'); R(1, 1, 20, 6, '#d8d4e0'); R(1, 1, 20, 1, '#fffdff'); R(1, 6, 20, 1, '#8a8599'); R(1, 54, 20, 7, '#b4b0c0'); R(1, 54, 20, 1, '#ebe8f0'); }) },
  armor: { hall: true, name: L('盔甲'), w: 1, d: 1, use: L('看盔甲'), img: () => box(20, 38, () => { const p = ['#5a6478', '#8590a6', '#b4bed0', '#e2e9f2']; ball(9.5, 7, 4.6, 5, p); R(6, 7, 8, 1, INK); R(9, 1, 2, 3, '#d8382f'); ball(9.5, 18, 6.4, 6.4, p); ball(3.5, 16, 2.6, 4, p); ball(16, 16, 2.6, 4, p); R(6, 24, 3, 9, p[2]); R(11, 24, 3, 9, p[1]); R(4, 33, 12, 4, '#6b3a1e'); R(4, 33, 12, 1, PLANK[2]); R(17, 6, 1, 28, '#8a5a35'); line(17, 1, 17, 6, p[3], 2); }) },
  candles: { hall: true, name: L('燭台'), w: 1, d: 1, light: 3, candle: true, img: () => box(18, 38, () => { R(8, 12, 2, 22, '#c08420'); blob(8.5, 34, 5, 2, '#8a5210'); R(2, 13, 14, 2, '#edb932'); for (const x of [2, 8, 14]) { R(x, 7, 2, 6, '#fff6e0'); } }) },
  feast: { hall: true, name: L('宴會長桌'), w: 5, d: 2, on: 15, img: () => box(82, 40, () => { legs(4, 26, 74, 13); R(1, 1, 80, 26, '#fff8ec'); R(1, 1, 80, 1, '#ffffff'); R(1, 25, 80, 6, '#dccfbe'); R(1, 11, 80, 6, '#a82433'); for (const x of [8, 30, 52, 70]) { blob(x, 6, 4, 2.4, '#c9d6e2'); blob(x, 21, 4, 2.4, '#c9d6e2'); blob(x, 5, 2.4, 1.4, x % 4 ? '#d9835e' : '#f0cf60'); blob(x, 20, 2.4, 1.4, x % 4 ? '#8dba7a' : '#d9835e'); } for (const x of [19, 41, 62]) { R(x, 7, 2, 6, '#edb932'); R(x, 4, 2, 3, '#fff6e0'); } }) },
  honor: { hall: true, name: L('榮譽牆'), w: 4, h: 2, layer: 'wall', use: L('看榮譽牆'), img: () => box(64, 34, () => { R(1, 1, 62, 32, '#8a5210'); R(1, 1, 62, 2, '#edb932'); R(4, 5, 56, 25, '#5a2f1a'); for (let i = 0; i < 6; i++) { const x = 8 + (i % 3) * 18, y = 8 + (i > 2 ? 12 : 0); R(x, y, 14, 8, '#edb932'); R(x, y, 14, 1, '#fff08a'); R(x + 3, y + 3, 8, 1, '#8a5210'); R(x + 3, y + 5, 6, 1, '#8a5210'); } }) },
  banner: { hall: true, name: L('旗幟'), w: 1, h: 3, layer: 'wall', img: () => box(16, 42, () => { R(1, 1, 14, 2, '#c08420'); R(2, 3, 12, 30, '#33509a'); R(2, 3, 2, 30, '#4a70c4'); for (let i = 0; i < 6; i++) R(2 + i, 33 + i, 12 - i * 2, 1, '#33509a'); ball(7.5, 15, 4, 4, ['#c08420', '#edb932', '#ffe04f', '#fff6c0']); R(9, 12, 3, 5, '#33509a'); }) },
  glass: { hall: true, name: L('彩繪窗'), w: 2, h: 3, layer: 'wall', img: () => box(28, 44, () => { for (let y = 1; y < 43; y++) { const w = y < 13 ? Math.sqrt(169 - (13 - y) ** 2) : 13; for (let x = Math.ceil(13.5 - w); x < 13.5 + w; x++) { const a = x - 13, b = y - 15, r = Math.hypot(a, b), edge = y > 40 || Math.abs(a) > w - 2; R(x, y, 1, 1, edge ? '#6d6880' : mod(y, 9) === 0 || a === 0 || a === -6 || a === 6 ? '#3a3448' : r < 5 ? '#ffe04f' : ['#e8544a', '#4fa3e0', '#67b957', '#b48cff', '#f0a04a'][Math.floor(hash(Math.floor(a / 6), Math.floor(y / 9), 55) * 5)]); } } }) },
  /* 水族研究所才有的 */
  ocean: { hall: true, name: L('大水槽'), w: 26, h: 5, layer: 'wall', use: L('看大水槽'), ocean: true, img: () => box(PORT.TW, PORT.TH, () => { R(0, 0, PORT.TW, PORT.TH, '#2a78b8'); }) },
  aqua: { hall: true, name: L('水族箱'), w: 2, d: 1, light: 1.7, cold: true, img: () => box(34, 42, () => {
    R(1, 1, 32, 3, '#a87418'); R(1, 1, 32, 1, '#ffe48a'); R(1, 4, 32, 24, '#2f86bc'); R(1, 4, 32, 5, '#63bce2'); R(1, 9, 32, 7, '#4aa3d2'); R(1, 25, 32, 3, '#e2c684'); R(2, 5, 2, 18, '#a8e4f6'); R(5, 5, 1, 12, '#8ad4ee');
    for (const [x, h] of [[28, 11], [31, 7], [25, 5]]) for (let i = 0; i < h; i++) R(x + Math.round(Math.sin(i) * .8), 25 - i, 1, 1, i % 3 ? GREEN[2] : GREEN[3]); R(6, 22, 5, 4, '#6d7890'); R(6, 22, 5, 1, '#a2acc0');
    R(1, 28, 32, 13, '#8c98ac'); R(1, 28, 32, 2, '#e2b23a'); R(1, 30, 3, 11, '#b4bfcc'); R(9, 33, 16, 5, '#fff3d6'); R(11, 35, 12, 1, '#b08a5a'); R(1, 39, 32, 2, '#5c6880'); }) },
  searug: { hall: true, name: L('海藍地毯'), w: 2, d: 3, layer: 'rug', img: () => sprite(34, 48, () => { R(0, 0, 34, 48, '#e9c866'); R(2, 0, 30, 48, '#1f4f86'); R(4, 0, 1, 48, '#5fb0dc'); R(29, 0, 1, 48, '#5fb0dc'); for (const y of [12, 36]) for (let i = 0; i < 5; i++) { R(17 - i, y - 5 + i, i * 2 + 1, 1, '#5fb0dc'); R(17 - i, y + 4 - i, i * 2 + 1, 1, '#5fb0dc'); } }) },
  /* 冰屋展示室才有的 */
  plinth: { hall: true, name: L('名次展示台'), w: 1, d: 1, on: 14, img: () => box(20, 22, () => { R(3, 5, 14, 14, '#4f78b4'); R(3, 5, 10, 14, '#6f9ad0'); R(3, 5, 2, 14, '#a4c6ea'); R(1, 1, 18, 5, '#f4f9ff'); R(1, 5, 18, 1, '#c08420'); R(1, 4, 18, 1, '#ffe28a'); R(1, 18, 18, 3, '#c08420'); R(1, 18, 18, 1, '#ffe28a'); blob(10, 12, 3.4, 3.4, '#c08420'); blob(10, 11.6, 2.8, 2.8, '#edb932'); R(9, 9, 2, 2, '#fff6c0'); }) },
  exhibit: { hall: true, name: L('展示台'), w: 1, d: 1, on: 12, img: () => box(18, 19, () => { R(2, 5, 14, 11, '#8fb6d4'); R(2, 5, 10, 11, '#b4d4e8'); R(2, 5, 2, 11, '#d5ebf6'); R(1, 1, 16, 5, '#eef8fd'); R(1, 5, 16, 1, '#7fa6c6'); R(1, 15, 16, 3, '#7fa6c6'); R(1, 15, 16, 1, '#cfe6f3'); R(5, 9, 8, 4, '#c08420'); R(5, 9, 8, 3, '#edb932'); R(6, 10, 6, 1, '#8a5210'); }) },
  throne1: { hall: true, name: L('第一名王座'), w: 2, d: 1, on: 17, img: () => royal(60, ['#8a5210', '#c08420', '#edb932', '#fff08a'], soft.throne) },
  throne2: { hall: true, name: L('第二名王座'), w: 2, d: 1, on: 14, img: () => royal(52, ['#5a6478', '#8590a6', '#b4bed0', '#f2f7fc'], ['#27406e', '#3f5f9e', '#5f86c6', '#9fbfe8']) },
  throne3: { hall: true, name: L('第三名王座'), w: 2, d: 1, on: 14, img: () => royal(52, ['#6b3418', '#a05a2c', '#c98048', '#f4bd88'], ['#2f5a3a', '#467f50', '#67a56c', '#a4d49c']) },
  flake: { hall: true, name: L('雪花旗'), w: 1, h: 3, layer: 'wall', img: () => box(16, 40, () => { R(1, 1, 14, 2, '#c08420'); R(2, 3, 12, 28, '#2c6f98'); R(2, 3, 2, 28, '#4f9ac8'); for (let i = 0; i < 6; i++) R(2 + i, 31 + i, 12 - i * 2, 1, '#2c6f98'); for (const [x, y, w, h] of [[7, 11, 2, 11], [3, 16, 10, 1], [4, 13, 2, 1], [10, 13, 2, 1], [4, 19, 2, 1], [10, 19, 2, 1], [5, 14, 1, 1], [10, 14, 1, 1], [5, 18, 1, 1], [10, 18, 1, 1]]) R(x, y, w, h, '#eafaff'); }) },
  icelamp: { hall: true, name: L('冰燈'), w: 1, h: 1, layer: 'wall', light: 3.4, cold: true, img: () => box(12, 17, () => { R(4, 1, 4, 3, '#8590a6'); R(2, 4, 8, 9, '#bfeaff'); R(3, 5, 3, 6, '#ffffff'); R(3, 13, 6, 2, '#8590a6'); }) },
  icerug: { hall: true, name: L('藍地毯'), w: 2, d: 3, layer: 'rug', img: () => sprite(34, 48, () => { R(0, 0, 34, 48, '#dcebf2'); R(2, 0, 30, 48, '#2c6f98'); R(4, 0, 1, 48, '#4f9ac8'); R(29, 0, 1, 48, '#4f9ac8'); for (const y of [12, 36]) { R(16, y - 5, 2, 11, '#8fc8e6'); R(12, y, 10, 1, '#8fc8e6'); R(13, y - 3, 2, 1, '#8fc8e6'); R(19, y - 3, 2, 1, '#8fc8e6'); R(13, y + 3, 2, 1, '#8fc8e6'); R(19, y + 3, 2, 1, '#8fc8e6'); } }) },
  labdesk: { hall: true, name: L('研究桌'), w: 2, d: 1, img: () => box(32, 30, () => { legs(2, 16, 28, 13); R(1, 12, 30, 6, '#cfe6f3'); R(1, 12, 30, 1, '#ffffff'); R(1, 17, 30, 1, '#7fa6c6'); R(4, 8, 8, 6, '#fffdf4'); R(8, 8, 1, 6, '#c9bfae'); for (const y of [9, 11]) { R(5, y, 2, 1, '#8590a6'); R(9, y, 2, 1, '#8590a6'); } R(17, 9, 9, 3, '#8590a6'); R(21, 6, 1, 3, '#5a6478'); R(16, 5, 11, 1, '#edb932'); }) },
};
function royal(h, t, p) { // 王座展示台：t 框的顏色，p 椅墊的顏色。坐墊很寬，作物放在上面
  return box(40, h, () => { const top = h - 20; R(4, 8, 32, h - 12, t[1]); R(4, 8, 32, 1, t[3]); R(4, 8, 2, h - 12, t[2]); for (const x of [6, 20, 33]) { const y = x === 20 ? 3 : 6; blob(x + .5, y + 1, 2.8, 2.8, t[2]); R(x, y - 1, 1, 1, t[3]); } R(13, 6, 15, 3, t[2]);
    R(8, 12, 24, top - 10, p[1]); R(8, 12, 24, 2, p[3]); R(8, 12, 2, top - 10, p[0]); for (let y = 18; y < top; y += 7) for (let x = 14 + (y % 2) * 4; x < 31; x += 8) R(x, y, 2, 2, t[3]);
    R(2, top, 36, 6, p[2]); R(2, top, 36, 1, p[3]); R(2, top + 6, 36, 11, t[1]); R(2, top + 6, 36, 1, t[3]); R(2, top + 15, 36, 2, t[0]); R(14, top + 8, 12, 6, t[0]); R(15, top + 9, 10, 4, t[2]); for (const x of [1, 35]) { R(x, top - 7, 4, 24, t[1]); R(x, top - 7, 4, 2, t[3]); R(x + 3, top - 5, 1, 22, t[0]); } });
}
const GLASS = { tankS: [16, 12, [[3, 5], [14, 4]], []], tankM: [32, 14, [[4, 8], [7, 5], [28, 9], [25, 5]], [15]], tankL: [80, 31, [[4, 17], [8, 11], [12, 6], [75, 19], [71, 12], [40, 7], [44, 10]], [22, 56]] };
function glassTank(w, h, weeds, rocks, water = ['#5fb0dc', '#3f93c4', '#3f93c4'], sand = ['#e2c684', '#f6e2ac'], top = '#a8def4') { // 魚缸：上蓋、水、沙和水草、木頭底座
  R(1, 1, w, 2, '#4a5a6a'); R(1, 1, w, 1, '#8590a6'); R(1, 3, w, h, water[1]); R(1, 3, w, Math.max(2, h >> 2), water[0]); R(1, 3 + (h * .6 | 0), w, h - (h * .6 | 0), water[2]); R(1, 3, w, 1, top); R(1, h, w, 3, sand[0]); R(1, h, w, 1, sand[1]);
  for (const x of rocks) { blob(x + 3, h - 1, 4, 2.6, '#8d8791'); R(x + 1, h - 3, 3, 1, '#b8b2bc'); }
  for (const [x, n] of weeds) for (let i = 0; i < n; i++) R(x + Math.round(Math.sin(i) * .8), h - 1 - i, 1, 1, GREEN[i % 3 ? 3 : 2]);
  for (let i = 0; i < Math.min(5, h - 6); i++) R(3 + i, 9 - i, 1, 1, '#cfeefc'); R(1, h + 3, w, 1, '#4a5a6a'); R(1, h + 4, w, 4, PLANK[1]); R(1, h + 4, w, 1, PLANK[3]); R(1, h + 7, w, 1, PLANK[0]);
}
function bed(w, p) { // 床：枕頭在上面。棉被是另外一張，躺下的時候蓋在身上
  return box(w, 44, () => { R(1, 1, w - 2, 12, PLANK[1]); R(1, 1, w - 2, 2, PLANK[3]); R(1, 11, w - 2, 28, '#fff8ec'); for (let x = 3; x + 11 < w; x += 15) { R(x, 12, 12, 7, '#ffffff'); R(x, 18, 12, 1, '#d9ccb8'); } quilt(w, p, 20); R(1, 39, w - 2, 4, PLANK[1]); R(1, 39, w - 2, 1, PLANK[3]); });
}
function quilt(w, p, y) { R(1, y, w - 2, 39 - y, p[1]); R(1, y, w - 2, 3, p[2]); R(1, y + 3, w - 2, 1, p[0]); for (let j = y + 7; j < 38; j += 6) for (let x = 4 + (j % 4); x < w - 3; x += 7) R(x, j, 2, 2, p[2]); }
function futonTop(y) { R(1, y, 16, 36 - y, '#3f6b7a'); R(1, y, 16, 4, '#fff8ec'); R(1, y + 4, 16, 1, '#2c4d5a'); for (let j = y + 7; j < 34; j += 5) for (let x = 3 + (j % 2) * 3; x < 16; x += 6) { R(x, j, 3, 1, '#a9cdd6'); R(x + 1, j - 1, 1, 3, '#a9cdd6'); } R(1, 35, 16, 2, '#2c4d5a'); }
function plaid(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = i % 12 < 5, b = j % 12 < 5; R(x + i, y + j, 1, 1, i % 12 === 8 || j % 12 === 8 ? '#f3dfba' : a && b ? '#5a1620' : a || b ? '#8c2430' : '#c23a40'); } }
function silk(x, y, w, h) { R(x, y, w, h, '#9a7cc4'); R(x, y, w, 3, '#c9b0e8'); R(x, y + 3, w, 1, '#6f529c'); for (let j = y + 7; j < y + h - 1; j += 5) for (let i = x + 3 + (j % 2) * 3; i < x + w - 2; i += 7) R(i, j, 2, 2, '#f0d48a'); }
const QUILT = { bed: () => sprite(18, 24, () => { plaid(1, 0, 16, 18); R(1, 18, 16, 5, '#a86a38'); R(1, 18, 16, 1, '#dba566'); }), canopybed: () => sprite(36, 24, () => { silk(2, 0, 32, 19); R(1, 18, 34, 5, '#f6f1e6'); R(1, 18, 34, 1, '#d8b45a'); for (const x of [1, 32]) R(x, 0, 3, 23, '#f6f1e6'); }), bed: () => sprite(18, 24, () => { g18(18, ['#2c5590', '#3f78bd', '#78aee0']); }), bigbed: () => sprite(34, 24, () => { g18(34, ['#8c3a5a', '#c25a7c', '#f0a0b4']); }) };
function g18(w, p) { R(1, 0, w - 2, 19, p[1]); R(1, 0, w - 2, 3, p[2]); R(1, 3, w - 2, 1, p[0]); for (let j = 7; j < 18; j += 6) for (let x = 4 + (j % 4); x < w - 3; x += 7) R(x, j, 2, 2, p[2]); R(1, 19, w - 2, 4, PLANK[1]); R(1, 19, w - 2, 1, PLANK[3]); }
const TABS = { seat: L('桌椅'), store: L('床和櫃子'), kitchen: L('廚房和樂器'), light: L('燈和擺飾'), rug: L('地毯'), wall: L('牆上') };

const cache = new Map(), memo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const dressTank = (k, d) => memo(`tank:${k}:${d.s}:${d.b}`, () => { const im = ITEMS[k].img(), p = REEF.sandOf(d).pal; return box(im.width, im.height, () => glassTank(...GLASS[k], ...(d.b ? [REEF.backOf(d).water] : [undefined]), [p[0], p[1]], d.b ? REEF.backOf(d).water[0] : undefined)); }); // 換過底沙或背景的魚缸
const pane = night => memo('window' + night, () => box(30, 30, () => { // 窗外看得到白天或晚上
  R(1, 1, 28, 26, PLANK[1]); R(1, 1, 28, 1, PLANK[3]); R(4, 4, 22, 20, night ? '#1d2a5c' : '#8fd0ea'); if (night) { for (const [x, y] of [[7, 8], [12, 5], [16, 15], [9, 18], [22, 17]]) R(x, y, 1, 1, '#fff6b8'); blob(20, 9, 3, 3, '#ffeeb0'); blob(21.4, 8, 2.4, 2.4, '#1d2a5c'); } else { R(6, 8, 8, 3, '#ffffff'); R(8, 6, 4, 2, '#ffffff'); R(4, 19, 22, 5, '#57b53a'); R(4, 19, 22, 1, '#93d94c'); }
  R(14, 4, 2, 20, PLANK[2]); R(4, 13, 22, 1, PLANK[2]); R(2, 25, 26, 3, PLANK[2]); R(2, 25, 26, 1, PLANK[3]); for (const x of [2, 24]) { R(x, 2, 4, 22, '#fff3dc'); R(x + 3, 2, 1, 22, '#e2cfae'); } }));
const def = q => q.k === 'crop' ? CROP : ITEMS[q.k], CROP = { name: L('作物'), w: 1, d: 1, layer: 'small' };
const views = d => d.views || (d.layer || d.bed || d.hall ? 1 : 2);
function pic(q, night) {
  if (q.k === 'crop') return q.m ? GARDEN.pic(q.m) : ART.produce(q.i); const d = ITEMS[q.k]; if (d.sky) return pane(!!night);
  const r = (q.r || 0) % views(d); return memo(q.k + r, () => d.views ? d.img(r) : r ? flip(d.img(0)) : d.img(0));
}
const cover = k => memo('q' + k, QUILT[k] || (() => { const im = pic({ k }); return sprite(im.width, 24, () => ART.tools.paste(im, 0, 24 - im.height)); })); // 蓋在身上的棉被；其他的床直接用下半張圖
const icon = k => memo('i' + k, () => pic({ k }).toDataURL());
const swatch = (kind, k) => memo('s' + kind + k, () => { const f = (kind === 'floor' ? FLOORS : PAPERS)[k].pic; return sprite(32, 32, () => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) R(x, y, 1, 1, f(x, y)); }).toDataURL(); });

/* ---------- 房間：dims 有寬、深，還有門口留給人走的格子 ---------- */
const size = (w, h, tall = WALL) => ({ w, h, tall, door: w / 2, mat: [Math.floor(w / 2 - .9), Math.ceil(w / 2 + .9) - 1] });
const dims = s => size(...SIZES[own(SIZES, s) ? s : 's']);
const HALL = { ...size(22, 14, 4), floor: 'marble', paper: 'castle', items: [
  ['dais', 8, 0], ['carpet', 10, 2], ['throne', 10, 1], ['glass', 6, -4], ['glass', 14, -4], ['banner', 8.5, -4], ['banner', 12.5, -4], ['honor', 17, -4], ['window', 2, -4], ['armor', 8, 0], ['armor', 13, 0],
  ...[5, 11].flatMap(y => [['column', 7, y], ['column', 14, y]]), ['candles', 7, 2], ['candles', 14, 2], ['candles', 0, 6], ['candles', 21, 6], ['candles', 8, 13], ['candles', 13, 13],
  ['stove', 0, 0], ['sink', 1, 0], ['fridge', 3, 0], ['shelf', 5, 0], ['feast', 1, 7], ...[1, 2, 3, 4, 5].flatMap(x => [['chair', x, 6], ['chair', x, 9, 2]]), ['plant', 0, 13], ['plant', 21, 13],
  ['bookshelf', 20, 0], ['piano', 16, 0], ['stool', 16, 1, 0], ['bigrug', 16, 6], ['sofa', 17, 6], ['sidetable', 16, 6], ['armchair', 16, 8, 1], ['armchair', 19, 8, 3], ['fireplace', 17, 12, 0], ['vase', 16, 6],
].map(([k, x, y, r = 0]) => ({ k, x, y, r })) };
/* 冰屋的展示長廊：從最下面的門口一路往上走。同一種作物放在同一區，輪流排在走道兩邊；最裡面是最高價的前七名。
   list 是所有要擺的突變作物，價錢高的在前面；order 是作物的先後順序；kind(q) 是哪一種作物 */
const SIDES = [[1, 3, 5, 7, 9], [14, 16, 18, 20, 22]], ENTRY = 4, STAGE = 11; // 兩邊展台的位置、門口和王座留的深度
const PLACES = [['throne1', 11, 2, 12, -1], ['throne2', 5, 3, 6, .5], ['throne3', 17, 3, 18, .5], ['plinth', 3, 7, 3.5, 5.5], ['plinth', 8, 7, 8.5, 5.5], ['plinth', 15, 7, 15.5, 5.5], ['plinth', 20, 7, 20.5, 5.5]]; // 前七名：[展示台, x, y, 名次寫在哪裡]
function museum(list, order, kind) {
  const groups = new Map(); list.forEach(q => { const k = kind(q); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); });
  const off = [0, 0], plan = order.filter(k => groups.has(k)).map(k => { const all = groups.get(k), side = off[1] < off[0] ? 1 : 0, deep = Math.ceil(all.length / 5) * 3 + 1; off[side] += deep; return { k, all, side, deep, up: off[side] }; });
  let h = ENTRY + STAGE + Math.max(1, ...off); h += h % 2; const items = [], zones = [], put = (k, x, y, more) => items.push({ k, x, y, r: 0, ...more }), show = (q, x, y) => q && put('crop', x, y, { m: q.m, g: q.g, b: q.b, p: q.p });
  for (let y = h - 3; y > 3; y -= 3) put('icerug', 11, y); for (const x of [2, 20]) put('window', x, -3); for (const x of [5, 8, 15, 18]) put('flake', x, -3); for (const x of [0, 7, 10, 13, 23]) put('icelamp', x, -2);
  PLACES.forEach(([k, x, y], i) => { put(k, x, y); show(list[i], k === 'plinth' ? x : x + .5, y); }); for (const x of [10, 13]) put('candles', x, 3);
  plan.forEach(({ k, all, side, deep, up }) => { const y = h - ENTRY - up; zones.push({ k, n: all.length, x: side ? 13 : 0, y, w: 11, h: deep }); all.forEach((q, i) => { const a = SIDES[side][i % 5], b = y + 2 + Math.floor(i / 5) * 3; put('exhibit', a, b); show(q, a, b); }); });
  put('labdesk', 19, h - 2); put('plant', 0, h - 1); put('plant', 23, h - 1); for (const x of [2, 4]) put('stool', x, h - 2);
  return { ...size(24, h, 4), floor: 'ice', paper: 'snow', items, zones, keeper: [18.3, h - 1.2] };
}
/* 水族研究所裡面：後面整面牆是大水槽，前面分三區，一種魚一個水族箱。
   list 是 [{ name 區名, n 釣過幾種, all: [{ s 種類, f 水族箱裡的魚 }] }]，依序是河湖、近海、深海 */
const HALLS = [[0, 7, [1, 4]], [8, 10, [9, 12, 15]], [19, 7, [20, 23]]];
function aquarium(list) {
  const items = [], zones = [], put = (k, x, y, more) => items.push({ k, x, y, r: 0, ...more }), rows = Math.max(...list.map((q, i) => Math.ceil(q.all.length / HALLS[i][2].length))), h = rows * 3 + 5; put('ocean', 0, -5); // 魚變多，房間就變長
  list.forEach(({ name, n, all }, i) => { const [x, w, cols] = HALLS[i]; zones.push({ name: `${name} ${n} / ${all.length}`, x, y: 1.25, w, h: Math.ceil(all.length / cols.length) * 3 + 1 }); all.forEach((q, j) => put('aqua', cols[j % cols.length], 4 + Math.floor(j / cols.length) * 3, q)); });
  for (const x of [7, 18]) for (let y = 3; y < h - 4; y += 6) put('plant', x, y); for (const x of [5, 20]) put('sofa', x, 0); put('searug', 12, h - 3); for (const x of [0, 25]) put('plant', x, h - 1);
  return { ...size(26, h, 5), floor: 'sea', paper: 'sea', items, zones, keeper: [16.5, h - 1.8] };
}
const FIRST = [['window', 1, -3], ['picture', 5, -3], ['bed', 0, 0], ['drawers', 1, 0], ['tablelamp', 1, 0], ['table', 5, 1], ['chair', 5, 2, 2], ['chair', 4, 1, 1], ['rug', 3, 3], ['plant', 7, 0]]; // 一開始就有的家具
const basic = () => ({ floor: 'oak', paper: 'cream', lock: false, items: FIRST.map(([k, x, y, r = 0]) => ({ k, x, y, r })) });
function clean(d) { // 只留下真的有的東西（存檔和別人傳來的資料都會經過這裡）
  if (!d || typeof d !== 'object' || Array.isArray(d)) return basic();
  const pick = (o, k, or) => typeof k === 'string' && own(o, k) && !o[k].hall ? k : or, out = { floor: pick(FLOORS, d.floor, 'oak'), paper: pick(PAPERS, d.paper, 'cream'), lock: d.lock === true, items: [] };
  (Array.isArray(d.items) ? d.items : []).slice(0, MAX).forEach(q => {
    if (!q || typeof q !== 'object' || !Number.isInteger(q.x) || !Number.isInteger(q.y) || typeof q.k !== 'string') return; let o = null;
    if (q.k === 'crop') { if (typeof q.m === 'string') { if (GARDEN.parse(q.m) && q.g >= .1 && q.g <= 5) o = { k: 'crop', m: GARDEN.fix(q.m), g: q.g, ...(typeof q.b === 'string' && q.b ? { b: q.b.slice(0, 10) } : {}) }; } else if (typeof q.i === 'string' && (own(GARDEN.CROPS, q.i) || own(GARDEN.TREES, q.i))) o = { k: 'crop', i: q.i }; }
    else if (own(ITEMS, q.k) && !ITEMS[q.k].hall) { o = { k: q.k }; if (ITEMS[q.k].tank) Object.assign(o, { f: LIFE.cleanTank(q.k, q.f) }, LIFE.cleanFood(q.food), REEF.clean(q.k, q.deco)); }
    if (o) out.items.push(Object.assign(o, { x: q.x, y: q.y, r: q.k !== 'crop' && Number.isInteger(q.r) && q.r > 0 ? q.r % views(ITEMS[q.k]) : 0 }));
  });
  return out;
}
const covers = (q, x, y) => { const d = def(q); return x >= q.x && x < q.x + d.w && y >= q.y && y < q.y + (d.h || d.d); };
const layer = q => def(q).layer || 'solid', holder = (list, q) => list.find(o => o !== q && layer(o) === 'solid' && def(o).on && covers(o, q.x, q.y)); // 小東西放在哪張桌子上
function fits(q, room, list) { // 這個位置能不能擺
  const d = def(q), kind = layer(q), wall = kind === 'wall', deep = wall ? d.h : d.d;
  if (q.x < 0 || q.x + d.w > room.w || (wall ? q.y < -room.tall || q.y + deep > 0 : q.y < 0 || q.y + deep > room.h)) return false;
  if (!wall && kind !== 'rug' && q.y + deep === room.h && q.x <= room.mat[1] && q.x + d.w > room.mat[0]) return false; // 門口要留給人走
  for (let y = q.y; y < q.y + deep; y++) for (let x = q.x; x < q.x + d.w; x++) for (const o of list) {
    if (o === q || !covers(o, x, y)) continue; const other = layer(o);
    if (other === kind || (kind === 'small' && other === 'solid' && !def(o).on) || (kind === 'solid' && other === 'small' && !d.on)) return false;
  }
  return true;
}
function place(q, room, list) { // 找一個空位，沒有就回傳 null。牆上的從牆找起
  const wall = layer(q) === 'wall', out = []; for (let y = wall ? -room.tall : 0; y < (wall ? 0 : room.h); y++) for (let x = 0; x < room.w; x++) out.push([x, y]);
  if (layer(q) === 'small') out.sort((a, b) => !holder(list, { x: a[0], y: a[1] }) - !holder(list, { x: b[0], y: b[1] })); // 先找桌上
  const at = out.find(([x, y]) => fits({ ...q, x, y }, room, list)); return at ? { ...q, x: at[0], y: at[1] } : null;
}
function split(items, room) { // 分成擺得下的和擺不下的（換成小房子的時候）
  const keep = [], out = []; [...items].sort((a, b) => (layer(a) === 'small') - (layer(b) === 'small')).forEach(q => (fits(q, room, keep) ? keep : out).push(q)); return [keep, out];
}
const solid = (room, list, x, y) => x < 0 || x >= room.w || y < 0 || (y >= room.h && !(y === room.h && Math.abs(x + .5 - room.door) < 1)) || (y < room.h && list.some(q => covers(q, x, y) && (layer(q) === 'solid' || (layer(q) === 'small' && !holder(list, q)))));
function path(room, list, from, gx, gy) { // 走到最靠近目標、走得到的格子
  const W = room.w, start = [Math.min(W - 1, Math.floor(from.x)), Math.min(room.h - 1, Math.floor(from.y))], id = (x, y) => y * W + x, prev = new Map([[id(...start), null]]), queue = [start]; let best = start, bd = 1e9;
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i], d = Math.hypot(x + .5 - gx, y + .5 - gy); if (d < bd - 1e-9) { bd = d; best = queue[i]; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = x + a, v = y + b; if (v >= room.h || solid(room, list, u, v) || prev.has(id(u, v)) || (a && b && (solid(room, list, u, y) || solid(room, list, x, v)))) continue; prev.set(id(u, v), [x, y]); queue.push([u, v]); }
  }
  const out = []; for (let q = best; q; q = prev.get(id(...q))) out.unshift({ x: q[0] + .5, y: q[1] + .5 }); return out.slice(1);
}
/* ---------- 背景：牆、地板和門口，畫好一張留著用。回傳的圖左上角在 (-8, -牆高 - 8) 像素 ---------- */
let backKey = '', backPic = null, longKey = '', longPic = null;
function long(room, floor, paper) { // 很長的房間：畫一間 16 格深的，中間 8 格重複接起來，不用每個像素重畫
  const key = [room.w, room.h, floor, paper].join(); if (key === longKey) return longPic; longKey = key;
  const im = back({ ...room, h: 16 }, floor, paper), top = 8 + room.tall * 16 + 64, cv = document.createElement('canvas'), more = (room.h - 16) * 16; cv.width = im.width; cv.height = im.height + more; const c = cv.getContext('2d'), cut = (sy, h, y) => c.drawImage(im, 0, sy, im.width, h, 0, y, im.width, h);
  cut(0, top, 0); for (let y = 0; y < 128 + more; y += 128) cut(top, Math.min(128, 128 + more - y), top + y); cut(top + 128, im.height - top - 128, top + 128 + more); return longPic = cv;
}
function back(room, floor, paper) {
  if (room.h > 20) return long(room, floor, paper);
  const key = [room.w, room.h, room.tall, floor, paper].join(); if (key === backKey) return backPic; backKey = key;
  const w = room.w * 16, h = room.h * 16, t = room.tall * 16, f = FLOORS[floor].pic, p = PAPERS[paper].pic, edge = '#4a2a20', trim = paper === 'sea' ? ['#a87418', '#ffe48a'] : paper === 'castle' ? ['#6d6880', '#d8d3e0'] : [PLANK[0], PLANK[3]], half = 15, mid = room.door * 16 + 8;
  return backPic = sprite(w + 16, h + t + 20, () => {
    R(0, 0, w + 16, h + t + 12, edge); R(2, 2, w + 12, h + t + 8, '#7a4a34');
    for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) R(8 + x, 8 + y, 1, 1, p(x, y));
    R(8, 8, w, 2, 'rgba(40,20,30,.25)'); R(8, 4 + t, w, 4, trim[0]); R(8, 4 + t, w, 1, trim[1]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) R(8 + x, 8 + t + y, 1, 1, f(x, y));
    R(8, 8 + t, w, 3, 'rgba(40,20,30,.22)'); R(8, 11 + t, w, 2, 'rgba(40,20,30,.1)'); R(8, 8 + t, 2, h, 'rgba(40,20,30,.14)');
    for (let y = 0; y < 12; y++) R(mid - half, 8 + t + h + y, half * 2, 1, y < 4 ? PLANK[1] : y < 8 ? '#fbe9a9' : '#fff6d0'); // 門口，外面的光透進來
    R(mid - half + 2, t + h - 4, half * 2 - 4, 10, '#94402f'); R(mid - half + 3, t + h - 3, half * 2 - 6, 8, '#dd7d5a'); R(mid - half + 6, t + h - 1, half * 2 - 12, 4, '#f3a781');
  });
}
return { dressTank, STAGE, PLACES, SIZES, FLOORS, PAPERS, ITEMS, TABS, HALL, museum, aquarium, MAX, dims, basic, clean, def, layer, views, pic, cover, icon, swatch, covers, holder, fits, place, split, solid, path, back };
})();

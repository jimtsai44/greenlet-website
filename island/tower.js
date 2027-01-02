/* 第三部「沙下的塔」：獅身人面像的店、金字塔裡的房間、阿努比斯的問題、會跟著你的光球。
   一格 16 像素。每一層有三個房間和一道樓梯，每個房間看一件事（axis），三層各看一次：
   0 排好／隨興，1 看線索／憑直覺，2 修東西／陪伴，3 安靜／熱鬧。答案只留在這台裝置，走完塔只留下光球的顏色 */
const TOWER = (() => {
'use strict';
const { hash } = ART, { sprite, R, blob, ball, line } = ART.tools, INK = '#2a1a1f';
const SAND = ['#8a5c2c', '#b5843f', '#d9ac62', '#efd08c', '#fdeab8'], BLUE = ['#1f4f86', '#2f7cc0', '#6fb6ea'], GOLD = ['#a8741c', '#e0a93a', '#ffe28a'], NIGHT = '#241a38';

/* ---------- 獅身人面像的店：頭、前腳，兩隻前腳中間是店門，石爺爺站在裡面 ---------- */
const sphinx = sprite(76, 76, () => { // 比金字塔小一點
  const S = SAND, mid = 38, brick = (x, y, i) => y % 7 === 0 || (x + (Math.floor(y / 7) % 2) * 6) % 12 === 0 ? i - 1 : hash(x >> 1, y >> 1, 301) > .86 ? i - 1 : i;
  for (let y = 27; y < 64; y++) { const k = (y - 27) / 37, half = 17 + 12 * Math.sqrt(k); for (let x = -half; x < half; x++) { const u = x / half; R(mid + x, y, 1, 1, S[Math.max(0, brick(Math.floor(mid + x), y, u < -.45 ? 3 : u < .35 ? 3 - (u > 0) : 1))]); } } // 身體
  for (let y = 5; y < 39; y++) { const half = y < 10 ? 8 + (y - 5) * 1.5 : 15.5 + (y - 10) * .25; for (let x = -half; x < half; x++) { const stripe = Math.floor((y + Math.abs(x) * .35) / 4) % 2, dark = x > half * .4; R(mid + x, y, 1, 1, stripe ? BLUE[dark ? 0 : 1] : GOLD[dark ? 0 : x < -half * .5 ? 2 : 1]); } } // 頭巾
  for (let y = 11; y < 33; y++) { const v = (y - 21) / 12, half = 10.5 * Math.sqrt(Math.max(0, 1 - v * v * (v > 0 ? .95 : .62))); for (let x = -half; x < half; x++) R(mid + x, y, 1, 1, x > half * .5 ? S[2] : x < -half * .55 ? S[4] : S[3]); } // 臉
  R(mid - 12, 9, 24, 3, GOLD[1]); R(mid - 12, 9, 24, 1, GOLD[2]); blob(mid, 7, 2.6, 3, GOLD[1]); R(mid - 1, 5, 2, 3, '#e0574a'); // 額頭的飾帶
  for (const s of [-1, 1]) { R(mid + s * 5 - 2, 19, 4, 1, INK); R(mid + s * 5 - 1, 20, 2, 2, INK); R(mid + s * 5 - 2, 16, 4, 1, S[1]); R(mid + s * 7 - 1, 23, 2, 1, '#e8a07a'); } R(mid - 1, 21, 2, 3, S[2]); R(mid - 2, 24, 4, 1, S[1]); R(mid - 2, 28, 4, 1, '#9a5a34'); R(mid - 3, 27, 1, 1, '#9a5a34'); R(mid + 2, 27, 1, 1, '#9a5a34');
  R(mid - 10, 33, 20, 3, GOLD[1]); R(mid - 10, 33, 20, 1, GOLD[2]); for (let x = -9; x < 9; x += 4) R(mid + x, 34, 2, 2, BLUE[1]);
  R(mid - 14, 37, 28, 36, S[1]); R(mid - 14, 37, 28, 2, S[4]); R(mid - 12, 39, 24, 34, '#4a2c22'); R(mid - 10, 41, 20, 32, '#6b4230'); R(mid - 10, 41, 20, 2, '#2f1a1a'); // 店門
  for (const [x, c] of [[-9, '#e0574a'], [-4, '#6fb6ea'], [1, '#ffe28a'], [6, '#8ccf6a']]) { R(mid + x, 44, 3, 4, c); R(mid + x, 44, 1, 2, '#fff'); } R(mid - 10, 48, 20, 2, '#a8713f');
  R(mid - 12, 64, 24, 9, '#8a5a35'); R(mid - 12, 63, 24, 3, '#e2bd84'); R(mid - 12, 66, 24, 1, '#5a2f1a'); // 櫃台
  for (const s of [-1, 1]) for (let y = 54; y < 73; y++) for (let x = 0; x < 20; x++) { const px = s < 0 ? mid - 35 + x : mid + 15 + x, edge = (y < 58 && (x < 58 - y || x > 19 - (58 - y))); if (!edge) R(px, y, 1, 1, S[Math.max(0, brick(px, y, y < 57 ? 4 : x < 6 ? 3 : x > 14 ? 1 : 2))]); } // 前腳
  for (const s of [-1, 1]) for (const x of [6, 12]) R((s < 0 ? mid - 35 : mid + 15) + x, 66, 1, 7, S[0]);
}, '#5a3a1c');

/* ---------- 古遺跡印記：圓的，十三顆藍寶石排成一圈，中間是月亮 ---------- */
const seal = sprite(34, 34, () => {
  for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) { const d = Math.hypot(x - 16.5, y - 16.5); if (d > 15.5) continue; R(x, y, 1, 1, d > 13.8 ? GOLD[x + y < 30 ? 2 : x + y < 42 ? 1 : 0] : d > 8.6 ? ['#6f7f8c', '#8fa0ac', '#b4c2ca'][hash(x >> 1, y >> 1, 303) > .82 ? 0 : x + y < 26 ? 2 : 1] : d > 7.6 ? GOLD[1] : '#3d4a63'); }
  for (let y = 9; y < 25; y++) for (let x = 9; x < 25; x++) if (Math.hypot(x - 16.5, y - 16.5) < 6 && Math.hypot(x - 19.5, y - 14.5) > 4.8) R(x, y, 1, 1, x < 13 ? '#fff6cf' : '#ffe9a8');
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 - Math.PI / 2, x = Math.round(16 + Math.cos(a) * 11.2), y = Math.round(16 + Math.sin(a) * 11.2); R(x - 1, y - 1, 3, 3, '#1a3f9a'); R(x, y, 2, 2, '#2f6fe0'); R(x, y, 1, 1, '#b8dcff'); }
}, '#33404c');

/* ---------- 光球：霧霧的一團光。-1 是塔裡的暖白色 ---------- */
const HUES = [['紅', 4], ['橘', 26], ['金', 45], ['黃綠', 74], ['綠', 130], ['青', 172], ['天藍', 200], ['深藍', 226], ['紫', 265, 85, 56], ['淡紫', 282, 62, 72], ['粉紅', 345, 90, 75], ['桃紅', 330], ['棕', 24, 42, 45], ['銀', 215, 14, 66], ['黑', 255, 45, 30], ['彩虹', 0]];
const COLORS = [L('紅色'), L('橘色'), L('金色'), L('黃綠色'), L('綠色'), L('青色'), L('天藍色'), L('深藍色'), L('紫色'), L('淡紫色'), L('粉紅色'), L('桃紅色'), L('棕色'), L('銀色'), L('黑色'), L('彩虹色')];
const orbs = {};
function orb(n) {
  if (orbs[n]) return orbs[n]; const [name, h, s = 88, l = 62] = HUES[n] || ['', 42, 80, 76];
  return orbs[n] = sprite(26, 26, () => { for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const a = x - 12.5, b = y - 12.5, d = Math.hypot(a, b) / 12.5; if (d >= 1) continue; const e = 1 - d, v = Math.min(1, e * e * 2.2 + e * .3), rain = name === '彩虹', H = rain ? (Math.atan2(b, a) * 57 + d * 160 + 360) % 360 : h; R(x, y, 1, 1, `hsla(${H},${rain ? 90 : s}%,${rain ? 70 + e * 26 : name === '黑' ? 74 - Math.min(1, e * 1.7) * 62 : Math.min(97, l + 2 + Math.max(0, e - .42) * 64)}%,${v})`); } });
}
const glow = n => { const [name, h, s = 88, l = 62] = HUES[n] || ['', 42, 90, 74]; return a => `hsla(${name === '黑' ? 265 : h},${name === '彩虹' ? 30 : s}%,${Math.max(60, l)}%,${a})`; };

/* ---------- 表情：寵物不會說話，只會冒出一顆麻糬圓的臉 ---------- */
const MOODS = [['happy', L('開心')], ['love', L('喜歡')], ['curious', L('好奇')], ['surprise', L('驚訝')], ['sleepy', L('想睡')], ['scared', L('害怕')], ['sad', L('難過')], ['sulk', L('鬧脾氣')], ['proud', L('得意')], ['sing', L('唱歌')],
  ['laugh', L('大笑')], ['shy', L('害羞')], ['naughty', L('調皮')], ['wink', L('眨眼')], ['yawn', L('打呵欠')], ['cry', L('大哭')], ['bored', L('無聊')], ['angry', L('生氣')], ['dizzy', L('頭暈')], ['down', L('失望')], ['cold', L('怕冷')], ['tired', L('累壞了')]];
/* 臉的零件：眼睛中心在 (10, 14) 和 (27, 14)，嘴巴在 (18, 19) */
const FK = '#3a2c30', dots = (list, c = FK) => list.forEach(([x, y, w = 1, h = 1]) => R(x, y, w, h, c)), orb2 = (x, y, r, c = FK) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j) < r + .45) R(x + i, y + j, 1, 1, c); }, both = f => { f(10, 1); f(27, -1); }, pink = (big = 0) => { for (const x of [6, 28]) for (let i = 0; i < 2 + big; i++) R(x + i * 2 - big, 18, 1, 2 + (big && i % 2), '#f59ab0'); };
const EYE = {
  dot: () => both(x => orb2(x, 14, 2)), shine: () => both(x => { orb2(x, 14, 3); R(x - 1, 12, 2, 2, '#fff'); R(x + 1, 15, 1, 1, '#fff'); }), up: () => both(x => dots([[x - 3, 14, 1, 2], [x - 2, 13], [x - 1, 12, 3, 1], [x + 2, 13], [x + 3, 14, 1, 2]])), down: () => both(x => dots([[x - 3, 12, 1, 2], [x - 2, 14], [x - 1, 15, 3, 1], [x + 2, 14], [x + 3, 12, 1, 2]])),
  shut: () => both(x => R(x - 2, 13, 5, 1, FK)), ring: () => both(x => { orb2(x, 14, 3); orb2(x, 14, 2, '#fffdf8'); }), tee: () => both(x => dots([[x - 3, 10, 7, 1], [x, 11, 1, 8]])), zed: () => both(x => { dots([[x - 2, 11, 5, 1], [x - 2, 15, 5, 1]]); for (let i = 0; i < 3; i++) R(x + 1 - i, 12 + i, 1, 1, FK); }),
  squeeze: () => both((x, s) => { for (let i = -2; i < 3; i++) R(x + s * (2 - Math.abs(i) * 2) - (s < 0 ? 1 : 0), 14 + i, 2, 1, FK); }), cross: () => both(x => { for (let i = -2; i < 3; i++) { R(x + i, 14 + i, 1, 1, FK); R(x + i, 14 - i, 1, 1, FK); } }), half: () => both(x => { orb2(x, 14, 2); R(x - 3, 11, 7, 2, '#fffaf4'); R(x - 4, 13, 8, 1, FK); }),
  swirl: () => both((x, s) => { for (let a = 0; a < 13; a += .25) R(Math.round(x + s * Math.cos(a) * a * .29), Math.round(14 + Math.sin(a) * a * .29), 1, 1, FK); }), slant: () => both((x, s) => { for (let i = 0; i < 6; i++) R(x + s * (i - 3), 11 + i * .7, 2, 2 + (i > 1 && i < 5), FK); }),
};
const MOUTH = {
  smile: () => dots([[16, 18, 1, 1], [17, 19, 3, 1], [20, 18, 1, 1]]), frown: () => dots([[15, 20], [16, 19], [17, 18, 3, 1], [20, 19], [21, 20]]), flat: () => R(17, 19, 3, 1, FK), open: () => { dots([[15, 18, 7, 1], [15, 19, 1, 2], [21, 19, 1, 2], [16, 21], [20, 21], [17, 22, 3, 1]]); R(16, 19, 5, 2, '#f07a8c'); R(17, 21, 3, 1, '#f07a8c'); }, small: () => dots([[18, 18, 1, 1], [17, 19, 1, 1], [19, 19, 1, 1], [18, 20, 1, 1]]),
  kiss: () => dots([[17, 17, 2, 1], [19, 18], [18, 19], [19, 20], [17, 21, 2, 1]]), tongue: () => { R(14, 18, 9, 1, FK); dots([[17, 19, 1, 3], [21, 19, 1, 3], [18, 22, 3, 1]]); R(18, 19, 3, 3, '#f58aa0'); }, omega: () => dots([[14, 18, 1, 1], [15, 19, 2, 1], [17, 18], [18, 17], [19, 18], [20, 19, 2, 1], [22, 18, 1, 1]]), gape: () => { R(16, 18, 5, 1, FK); R(14, 19, 9, 2, FK); }, round: () => { R(16, 18, 5, 5, FK); R(17, 17, 3, 7, FK); R(17, 19, 3, 3, '#f07a8c'); },
  teeth: () => { R(13, 17, 11, 6, FK); R(14, 18, 9, 4, '#fff'); R(14, 20, 9, 1, FK); dots([[16, 18, 1, 4], [18, 18, 1, 4], [20, 18, 1, 4]]); }, wave: () => dots([[14, 21], [15, 20], [16, 19, 1, 1], [17, 20], [18, 21], [19, 20], [20, 19], [21, 20], [22, 21]]), pout: () => { dots([[15, 21, 7, 1], [15, 20], [21, 20], [16, 19], [20, 19], [17, 18, 3, 1]]); R(16, 20, 5, 1, '#f07a8c'); R(17, 19, 3, 1, '#f07a8c'); },
};
const note = (x, y) => { R(x, y, 1, 6, '#8a5ab8'); R(x, y, 4, 1, '#8a5ab8'); R(x + 3, y, 1, 5, '#8a5ab8'); R(x - 1, y + 5, 2, 2, '#8a5ab8'); R(x + 2, y + 4, 2, 2, '#8a5ab8'); }, tear = (x, y) => { R(x, y, 1, 1, '#6fb8ea'); R(x - 1, y + 1, 3, 2, '#6fb8ea'); };
const FACE = {
  happy: () => { EYE.shine(); MOUTH.smile(); pink(); }, love: () => { EYE.up(); MOUTH.kiss(); pink(); for (const [x, y, w] of [[25, 20, 2], [28, 20, 2], [25, 21, 5], [26, 22, 3], [27, 23, 1]]) R(x, y + 2, w, 1, '#ee5a72'); }, curious: () => { EYE.shine(); MOUTH.small(); dots([[24, 9], [25, 8, 4, 1], [29, 9]]); }, surprise: () => { EYE.ring(); MOUTH.gape(); }, sleepy: () => { EYE.zed(); MOUTH.flat(); },
  scared: () => { EYE.dot(); MOUTH.teeth(); }, sad: () => { EYE.shine(); MOUTH.frown(); tear(8, 18); }, sulk: () => { EYE.half(); MOUTH.frown(); }, proud: () => { EYE.squeeze(); MOUTH.omega(); pink(); }, sing: () => { EYE.up(); MOUTH.round(); pink(); note(31, 3); }, laugh: () => { EYE.up(); MOUTH.open(); pink(); }, shy: () => { EYE.dot(); MOUTH.smile(); pink(1); }, naughty: () => { EYE.squeeze(); MOUTH.tongue(); pink(); },
  wink: () => { for (let i = -2; i < 3; i++) R(12 - Math.abs(i) * 2, 14 + i, 2, 1, FK); orb2(27, 14, 3); R(26, 12, 2, 2, '#fff'); R(28, 15, 1, 1, '#fff'); MOUTH.smile(); pink(); }, yawn: () => { EYE.shut(); MOUTH.round(); }, cry: () => { EYE.tee(); MOUTH.frown(); for (const x of [10, 27]) tear(x, 19); }, bored: () => { EYE.tee(); MOUTH.flat(); }, angry: () => { EYE.slant(); MOUTH.wave(); }, dizzy: () => { EYE.swirl(); MOUTH.flat(); }, down: () => { EYE.down(); MOUTH.frown(); },
  cold: () => { EYE.dot(); dots([[7, 10, 3, 1], [28, 10, 3, 1]]); R(11, 17, 15, 9, '#b8c8d8'); R(12, 18, 13, 7, '#f4f9ff'); R(14, 20, 9, 1, '#c8d6e4'); R(14, 22, 9, 1, '#c8d6e4'); for (const [x, w] of [[6, 5], [26, 5]]) { R(x, 18, w, 1, '#b8c8d8'); R(x, 23, w, 1, '#b8c8d8'); } }, tired: () => { EYE.cross(); MOUTH.pout(); },
};
const signs = {}; const mood = k => signs[k] || (signs[k] = sprite(38, 32, () => { // 麻糬：上面圓、下面寬一點，沒有框
  for (let y = 0; y < 27; y++) for (let x = 0; x < 34; x++) { const u = (x - 16.5) / 16.8, v = (y - 14.5) / (y < 15 ? 13.6 : 11.8), d = Math.abs(u) ** 2.3 + Math.abs(v) ** 2.3; if (d <= 1) R(x + 2, y + 2, 1, 1, d > .87 ? (u + v * 1.6 > .5 ? '#d9c0c0' : '#ecdcd8') : Math.hypot(u + .1, v + .22) > .92 ? '#f4e4df' : Math.hypot((u + .3) * 1.4, (v + .55) * 2.4) < .55 ? '#ffffff' : '#fffaf4'); } FACE[MOODS[k][0]]();
}));
const bigs = {}, moodBig = k => { if (bigs[k]) return bigs[k]; const q = mood(k), cv = document.createElement('canvas'); cv.width = q.width * 4; cv.height = q.height * 4; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(q, 0, 0, cv.width, cv.height); return bigs[k] = cv; };

/* ---------- 十六種光球的習慣和能力 ----------
   go(u, s, p)：u 是秒數，s 是在左邊 -1 還是右邊 1，回傳光球在人的哪一邊。like 是喜歡的地方（island.js 的 LIKES）
   能力：第一階兩種，一種跟種植、釣魚、養殖有關，一種跟採集、買賣有關（在 POWERS 裡剛好差 8 格）。之後長大兩次，每次照長成的樣子多一種（st 是第幾階，way 是兩次各走哪一邊） */
const S2 = Math.sin, HABITS = [
  { like: 'fire', text: L('在你前後衝來衝去。看到營火會很開心。'), go: (u, s) => [S2(u * 2.2) * 1.5, -.7] },
  { like: 'people', text: L('繞著你轉圈。喜歡看村民聊天。'), go: u => [Math.cos(u * 1.6) * 1.1, -.7 + S2(u * 1.6) * .55] },
  { like: 'desert', text: L('停在很高的地方看四周。喜歡沙漠。'), go: (u, s) => [s * .3, -2.1 + S2(u) * .08] },
  { like: 'crops', text: L('一蹦一跳。喜歡看田裡的作物。'), go: (u, s) => [s * .9, -.25 - Math.abs(S2(u * 3.4)) * .9] },
  { like: 'animals', text: L('貼著地面慢慢飄。喜歡牧場的動物。'), go: (u, s) => [s * .95 + S2(u * .7) * .2, .05 + S2(u * .9) * .06] },
  { like: 'fresh', text: L('像水草一樣左右搖。喜歡河和湖。'), go: (u, s) => [s * .9 + S2(u * 1.3) * .45, -1.05] },
  { like: 'snow', text: L('慢慢飄上去，再慢慢降下來。喜歡下雪的地方。'), go: (u, s) => [s * .8, -1.4 + S2(u * .7) * .65] },
  { like: 'sea', text: L('躲在你後面，安靜地跟著。喜歡看海。'), go: (u, s, p) => [p.dir === 'left' ? 1.1 : p.dir === 'right' ? -1.1 : .25, p.dir === 'down' ? -1.5 : p.dir === 'up' ? .25 : -.6] },
  { like: 'night', text: L('停一停，忽然跳到另一邊。喜歡晚上。'), go: u => [Math.floor(u / 3) % 2 ? .95 : -.95, -1.1] },
  { like: 'rain', text: L('在你頭上畫 8 字。下雨天特別有精神。'), go: u => [S2(u * 1.2) * 1.1, -1.1 + S2(u * 2.4) * .4] },
  { like: 'family', text: L('緊緊靠在你的肩膀旁邊。喜歡家人在附近。'), go: (u, s) => [s * .5, -.95 + S2(u * 1.1) * .05] },
  { like: 'home', text: L('一直轉小圈圈，像在跳舞。喜歡待在自己家。'), go: (u, s) => [s * .9 + Math.cos(u * 5) * .3, -1 + S2(u * 5) * .3] },
  { like: 'shops', text: L('慢吞吞，常常落在後面，再追上來。喜歡看商店。'), slow: true, go: (u, s) => [s * .95, -.8] },
  { like: 'lamps', text: L('飄得很穩，一動也不動。喜歡路燈。'), go: (u, s) => [s * .9, -1.2] },
  { like: 'indoors', text: L('白天躲在你的腳邊，晚上才飛出來。喜歡待在屋子裡。'), go: (u, s, p, dark) => dark ? [Math.cos(u * 1.1) * 1.3, -.9 + S2(u * 1.1) * .6] : [s * .4, .22] },
  { like: 'fishing', text: L('一下子轉圈，一下子蹦跳，每次都不一樣。喜歡看你釣魚。'), go: (u, s, p) => HABITS[[1, 3, 9, 5, 11][Math.floor(u / 7) % 5]].go(u, s, p) },
];
const POSE = [u => [Math.cos(u * 6) * .3, S2(u * 6) * .3], u => [0, -Math.abs(S2(u * 5)) * .5], u => [S2(u * 9) * .18, 0], u => [0, S2(u * 4) * .3]]; // 站著不動一陣子，每種各有一個小動作
const POWERS = [['walk', L('走路快一點')], ['gather', L('採集時，有時候多拿 1 個')], ['sell', L('東西賣給商店，價錢好一點')], ['crop', L('收成時，有時候多收 1 個')], ['water', L('澆水快一點')], ['bite', L('魚比較快來咬')], ['hold', L('釣魚的「！」停久一點')], ['fish', L('釣魚時，有時候多釣到 1 條')], ['mutate', L('作物比較容易突變')], ['seeds', L('收成時，比較容易掉突變種子')], ['animal', L('撿雞蛋、牛奶和羊毛，有時候多 1 個')], ['meal', L('食物的效果久一點')], ['tool', L('工具比較不容易壞')], ['mine', L('敲石頭和挖礦快一點')], ['night', L('晚上走路和採集都快一點')], ['coin', L('採集時，有時候撿到島幣')]];
const powers = ({ c, st = 1, way = [0, 0] }) => c < 0 ? [] : [0, 8, ...(st > 1 ? [[3, 7][way[0]]] : []), ...(st > 2 ? [[5, 9, 11, 14][way[0] * 2 + way[1]]] : [])].map(n => POWERS[(c + n) % 16]);

/* ---------- 阿努比斯的五個問題 ----------
   每題四個答案，後面的數字是偏哪一邊。第 2 到第 4 題看上一題偏哪一邊，問不一樣的；第 5 題問目前最分不出來的那一件事 */
const ASK_AXIS = [3, 2, 1, 0], ASKS = [
  [[L('你碰了一下燈，它滅了。你心裡先說什麼？'), [L('先不要說出去。'), 0], [L('有人在嗎？'), 1], [L('暗一點也好。'), 0], [L('大家在等這盞燈。'), 1]]],
  [[L('暗暗的走廊，門裡有人在哭。聲音很熟。'), [L('我坐在旁邊。'), 1], [L('我來想辦法。'), 0], [L('那好像是我。'), 1], [L('是什麼壞了？'), 0]],
    [L('門裡很熱鬧。你一走近，聲音就停了。'), [L('我做錯了什麼？'), 0], [L('我在門口等。'), 1], [L('一定有原因。'), 0], [L('他們也在怕嗎？'), 1]]],
  [[L('有一面鏡子，裡面是別人眼中的你。'), [L('找出不好的地方。'), 0], [L('看一眼就夠了。'), 1], [L('這是誰說的？'), 0], [L('那不是我。'), 1]],
    [L('有一面鏡子，要你看看自己。'), [L('我只覺得累。'), 1], [L('我哪裡變了？'), 0], [L('不看也知道。'), 1], [L('皺紋是哪年來的？'), 0]]],
  [[L('船開了。你有東西忘在碼頭。'), [L('我怎麼沒收好？'), 0], [L('手空著，比較輕。'), 1], [L('下次先寫下來。'), 0], [L('留不住的，算了。'), 1]],
    [L('船開了。你發現坐錯了船。'), [L('看它去哪裡。'), 1], [L('我每次都這樣。'), 0], [L('錯的船也會靠岸。'), 1], [L('在哪裡換回來？'), 0]]],
  [[L('夢要醒了。你想留下哪一句話？'), [L('答應的，我做完了。'), 0], [L('我走得慢，可是到了。'), 1], [L('東西都放回去了。'), 0], [L('我一路都在看。'), 1]],
    [L('夢要醒了。你想留下哪一句話？'), [L('不懂的，我問過了。'), 0], [L('我不懂，可是我信。'), 1], [L('看見的，我記下了。'), 0], [L('我怕過，還是去了。'), 1]],
    [L('夢要醒了。你想留下哪一句話？'), [L('壞掉的，我修過了。'), 0], [L('我沒有走開。'), 1], [L('再給我一點時間。'), 0], [L('你難過時，我在。'), 1]],
    [L('夢要醒了。你想留下哪一句話？'), [L('沒說的，我都記得。'), 0], [L('先別關燈。'), 1], [L('不用找我，我很好。'), 0], [L('謝謝你叫我的名字。'), 1]]],
];

/* 四件事的結果 → 顏色。順序是 [排好 0／隨興 1][看線索 0／憑直覺 1][修東西 0／陪伴 1][安靜 0／熱鬧 1] */
const MAPS = [13, 2, 7, 1, 14, 12, 6, 10, 8, 0, 5, 3, 4, 11, 9, 15];
const colorOf = v => MAPS[v[0] * 8 + v[1] * 4 + v[2] * 2 + v[3]];
const WORDS4 = [[L('東西放好了，你才往前走。'), L('你把東西擺成自己喜歡的樣子。')], [L('你先看清楚，再動手。'), L('你先試試看，手比眼睛快。')], [L('壞掉的東西，你會想把它修好。'), L('有人害怕的時候，你先坐到他旁邊。')], [L('你喜歡安靜的路。'), L('你喜歡有聲音的路。')]];

/* ---------- 塔裡的東西。都不能買，也不會出現在佈置裡 ---------- */
const box = (w, h, draw) => sprite(w, h, draw, '#3a2418'), glyph = (k, x, y, c) => { // 石頭上刻的小圖
  const g = { moon: () => { blob(x, y, 3, 3, c); blob(x + 1.6, y - 1, 2.4, 2.4, '#8a5c2c'); }, sun: () => { blob(x, y, 2, 2, c); for (const [a, b] of [[0, -4], [0, 4], [-4, 0], [4, 0]]) R(x + a, y + b, 1, 1, c); }, star: () => { R(x - 3, y, 7, 1, c); R(x, y - 3, 1, 7, c); R(x - 1, y - 1, 3, 3, c); },
    sea: () => { for (const j of [-2, 0, 2]) for (let i = -3; i < 4; i++) R(x + i, y + j + (i & 1), 1, 1, c); }, isle: () => { blob(x, y + 2, 4, 2, c); R(x, y - 3, 1, 4, c); R(x - 2, y - 3, 5, 1, c); }, lamp: () => { R(x - 1, y - 2, 3, 6, c); R(x - 2, y - 4, 5, 2, c); }, snow: () => { line(x - 3, y - 3, x + 3, y + 3, c); line(x + 3, y - 3, x - 3, y + 3, c); R(x, y - 4, 1, 9, c); }, cloud: () => { blob(x - 1, y, 3, 2, c); blob(x + 2, y + 1, 2, 1.4, c); } }; g[k]();
};
const doorway = lit => box(36, 46, () => { R(0, 0, 36, 46, SAND[1]); R(0, 0, 36, 3, SAND[4]); R(3, 5, 30, 41, SAND[0]); R(6, 8, 24, 38, lit ? '#ffe9a8' : '#4a2f22'); if (lit) { R(9, 11, 18, 35, '#fff6d0'); for (let y = 30; y < 46; y += 4) R(8, y, 20, 1, '#e0b868'); } else { R(17, 8, 2, 38, '#2f1a14'); for (const x of [10, 23]) R(x, 24, 3, 4, SAND[1]); } blob(18, 3.5, 2.4, 2.4, lit ? '#ffe28a' : SAND[2]); });
const stairs = kind => box(36, 46, () => {
  R(0, 0, 36, 46, SAND[1]); R(0, 0, 36, 3, SAND[4]); R(3, 5, 30, 41, NIGHT); for (let i = 0; i < 6; i++) { R(5, 44 - i * 5, 26 - i * 2 + 0, 3, ['#d9ac62', '#b98a4c', '#94683a', '#6d4a30', '#4b3230', '#35243a'][i]); }
  if (kind === 'chime') { R(6, 7, 24, 1, GOLD[1]); [8, 13, 18, 23, 28].forEach((x, i) => { R(x, 8, 1, 3 + i % 2 * 3, '#c9b48c'); R(x - 1, 11 + i % 2 * 3, 3, 5, GOLD[i % 2 + 1]); }); }
  if (kind === 'sand') for (let i = 0; i < 6; i++) blob(18, 44 - i * 5, 9 - i, 1.6, '#f3d58e');
  if (kind === 'echo') for (const r of [3, 6, 9]) for (let a = 0; a < 26; a++) R(18 + Math.cos(a / 4) * r, 16 + Math.sin(a / 4) * r, 1, 1, r === 3 ? '#fff' : '#8fb8e8');
  if (kind === 'rug') for (let i = 0; i < 6; i++) { R(12 + i * .5, 44 - i * 5, 12 - i, 3, '#a03c4c'); R(13 + i * .5, 44 - i * 5, 10 - i, 1, '#d9707c'); }
  if (kind === 'drum') { for (const x of [9, 26]) { blob(x, 34, 4, 6, '#a8713f'); blob(x, 29, 4, 2, '#fff3dc'); R(x - 4, 35, 8, 1, '#e0574a'); } }
  if (kind === 'stars') for (let i = 0; i < 16; i++) R(6 + hash(i, 1, 303) * 23, 8 + hash(i, 2, 303) * 18, 1, 1, i % 3 ? '#fff6b8' : '#fff');
});
const STONES = [4, 5, 6.2, 7.2, 8.2, 9.2], JAR = [['#7a2f2a', '#c2574a', '#ec9a86'], ['#1f4f6a', '#3a8ba8', '#8fd0e0']], SEED = [['#8a7a2a', '#ffe28a'], ['#8a3a5a', '#ff9dc0'], ['#2f5a8a', '#9bd0ff']];
const PIC = {
  stone: n => box(20, 16, () => ball(9.5, 15 - STONES[n] * .75, STONES[n], STONES[n] * .75, ['#5f5a68', '#8a8490', '#b8b2ba', '#e2dede'])),
  jar: n => box(14, 18, () => { ball(6.5, 11, 5.6, 5.8, JAR[n]); R(4, 2, 6, 4, JAR[n][1]); R(3, 2, 8, 1, JAR[n][2]); R(3, 10, 8, 1, GOLD[2]); }),
  seed: n => box(14, 14, () => { blob(6.5, 8, 4.4, 4.8, SEED[n][0]); blob(5.6, 7, 3, 3.6, SEED[n][1]); R(5, 4, 1, 2, '#fff'); }),
  bloom: n => box(18, 24, () => { R(8, 12, 2, 11, '#3a7d45'); blob(5, 19, 3, 1.5, '#5aa85a'); blob(13, 17, 3, 1.5, '#5aa85a'); for (const [a, b] of [[0, -4], [4, -1], [3, 3], [-3, 3], [-4, -1]]) blob(8.5 + a, 8 + b, 3, 3, SEED[n][1]); blob(8.5, 8, 2, 2, '#fffbe0'); }),
};
const make = {}, add = (k, d) => { make[k] = { name: '', cost: 0, hall: true, views: 1, w: 1, d: 1, ...d }; };
for (const n of [0, 1, 2, 3, 4, 5]) add('tw_stone' + n, { img: () => PIC.stone(n) }); for (const n of [0, 1]) add('tw_jar' + n, { img: () => PIC.jar(n) }); for (const n of [0, 1, 2]) { add('tw_seed' + n, { img: () => PIC.seed(n) }); add('tw_bloom' + n, { light: 1.2, img: () => PIC.bloom(n) }); }
add('tw_slot', { img: () => box(18, 18, () => { R(1, 2, 16, 15, SAND[1]); R(1, 2, 16, 5, SAND[3]); R(4, 3, 10, 3, SAND[0]); R(5, 3, 8, 1, '#5f3c1c'); R(1, 7, 16, 1, GOLD[2]); R(1, 15, 16, 2, SAND[0]); for (const x of [3, 8, 13]) R(x, 9, 2, 4, x === 8 ? '#b8442f' : BLUE[1]); }) }); add('tw_shelf', { img: () => box(20, 14, () => { R(1, 3, 18, 10, '#7a4a28'); R(1, 3, 18, 3, '#d09a60'); }) }); add('tw_soil', { img: () => box(20, 12, () => { blob(9.5, 6, 9, 5, '#5a3622'); blob(9.5, 5, 7, 3, '#7d4f30'); }) });
add('tw_shut', { layer: 'wall', w: 2, h: 3, img: () => doorway(false) }); add('tw_open', { layer: 'wall', w: 2, h: 3, light: 2.6, img: () => doorway(true) }); for (const k of ['chime', 'sand', 'echo', 'rug', 'drum', 'stars']) add('tw_' + k, { layer: 'wall', w: 2, h: 3, light: 1.4, img: () => stairs(k) });
for (const on of [0, 1]) { // 火把和火台：0 是還沒點的。blaze 是 [火從底下往上幾點開始, 火多大]，火由 island.js 每一格畫，才會一直動
  add('tw_torch' + on, { layer: 'wall', h: 2, ...(on ? { light: 2.8, blaze: [13, .8] } : {}), img: () => box(12, 24, () => { R(4, 12, 4, 11, '#7a4a28'); R(5, 12, 1, 11, '#a8713f'); R(3, 9, 6, 4, GOLD[1]); R(3, 9, 6, 1, GOLD[2]); R(4, 8, 4, 1, '#3a2418'); }) });
  add('tw_pan' + on, { ...(on ? { light: 3.2, blaze: [15, 1.25] } : {}), img: () => box(24, 22, () => { for (const x of [4, 18]) R(x, 12, 2, 9, GOLD[0]); R(11, 13, 2, 8, GOLD[0]); blob(11.5, 9.5, 10, 4.6, GOLD[0]); blob(11.5, 9, 9, 3.6, GOLD[1]); R(2, 6, 20, 2, GOLD[2]); R(4, 5, 16, 1, '#3a2418'); for (const x of [6, 11, 16]) R(x, 9, 2, 2, BLUE[1]); }) });
}
const mural = done => box(52, 40, () => { R(0, 0, 52, 40, SAND[1]); R(2, 2, 48, 36, '#2f3f7a'); for (let i = 0; i < 18; i++) R(4 + hash(i, 1, 304) * 44, 4 + hash(i, 2, 304) * 18, 1, 1, '#fff6b8'); R(2, 27, 48, 11, '#2f7cc0'); for (let x = 4; x < 48; x += 7) R(x, 30 + x % 3, 4, 1, '#8fd0ea'); blob(13, 28, 8, 3, '#d9ac62'); R(12, 19, 1, 8, '#7a4a28'); blob(12.5, 18, 4, 2, '#4fa45a'); if (done) { blob(35, 13, 7, 7, '#ffe9a8'); blob(33, 11, 2, 2, '#fff8dc'); R(31, 29, 8, 1, '#ffe9a8'); R(33, 32, 5, 1, '#ffe9a8'); } else { blob(35, 13, 7.4, 7.4, SAND[0]); blob(35, 13, 6, 6, SAND[1]); } });
add('tw_mural', { layer: 'wall', w: 3, h: 3, img: () => mural(false) }); add('tw_mural2', { layer: 'wall', w: 3, h: 3, light: 2, img: () => mural(true) });
const piece = k => box(18, 16, () => { ball(8.5, 7.5, 7.5, 6.5, SAND.slice(0, 4)); glyph(k, 8, 7, '#5a3418'); }); for (const k of ['moon', 'sun', 'star', 'sea', 'isle', 'lamp', 'snow', 'cloud']) add('tw_p_' + k, { img: () => piece(k) });
add('tw_full', { img: () => box(18, 16, () => { ball(8.5, 7.5, 7, 6.8, ['#c99a50', '#ffe28a', '#fff6d0']); }) });
add('tw_stele', { img: () => box(20, 30, () => { for (let y = 1; y < 29; y++) R(2 + (y < 6 ? 6 - y : 0) * .8, y, 16 - (y < 6 ? 6 - y : 0) * 1.6, 1, y % 9 === 8 ? '#6f7f8c' : '#9fb0ba'); for (const y of [9, 13, 17, 21]) R(6, y, 5 + y % 4, 1, '#50606e'); R(3, 6, 1, 21, '#cdd8de'); }) });
for (const on of [0, 1]) add('tw_tile' + on, { layer: 'rug', light: on ? 1 : undefined, img: () => sprite(16, 16, () => { R(0, 0, 16, 16, SAND[0]); R(1, 1, 14, 14, on ? '#3f5aa8' : SAND[2]); const c = on ? '#fff6b8' : SAND[1]; R(3, 7, 10, 2, c); R(7, 3, 2, 10, c); R(5, 5, 6, 6, c); }) });
const chart = w => { R(0, 0, w, w * .8, SAND[1]); R(2, 2, w - 4, w * .8 - 4, '#2f3f7a'); }; add('tw_chart', { layer: 'wall', w: 2, h: 2, img: () => box(36, 32, () => { chart(36); R(2, 2, 32, 28, '#2f3f7a'); for (let i = 0; i < 9; i++) { const on = STARS.includes(i), x = 8 + i % 3 * 9, y = 6 + Math.floor(i / 3) * 9; if (on) { R(x - 2, y, 5, 1, '#fff6b8'); R(x, y - 2, 1, 5, '#fff6b8'); R(x - 1, y - 1, 3, 3, '#ffe28a'); } else R(x, y, 1, 1, '#7f90c8'); } }) });
const STARS = [1, 3, 5, 7]; // 地上九格裡，要踩亮的四格
const tablet = n => box(52, 40, () => { R(0, 0, 52, 40, '#6f7f8c'); R(2, 2, 48, 36, '#9fb0ba'); ['sea', 'isle', 'lamp'].forEach((k, i) => { const x = 10 + i * 16; R(x - 7, 10, 15, 18, i < n ? '#ffe9a8' : '#50606e'); if (i < n) glyph(k, x, 19, '#5a3418'); }); }); for (const n of [0, 1, 2, 3]) add('tw_tablet' + n, { layer: 'wall', w: 3, h: 3, light: n === 3 ? 2 : undefined, img: () => tablet(n) });
const lamp = on => box(20, 38, () => { R(8, 14, 4, 20, '#a8713f'); blob(9.5, 34, 7, 2.4, '#7a4a28'); if (on) { blob(9.5, 9, 7, 7, '#ffe28a'); blob(9.5, 9, 4.4, 4.4, '#fffbe0'); } else { blob(9.5, 9, 7, 7, '#5a5262'); R(6, 5, 1, 7, '#b8b2ba'); line(9, 4, 13, 12, '#2f2a38'); } R(4, 14, 11, 2, GOLD[1]); }); add('tw_lamp0', { img: () => lamp(false) }); add('tw_lamp1', { light: 4, img: () => lamp(true) });
add('tw_night0', { img: () => box(14, 14, () => { R(3, 7, 7, 5, '#a8713f'); R(2, 6, 9, 2, GOLD[1]); R(6, 3, 1, 3, '#3a2418'); }) }); add('tw_night1', { light: 2.4, img: () => box(14, 16, () => { R(3, 9, 7, 5, '#a8713f'); R(2, 8, 9, 2, GOLD[1]); blob(6, 4.6, 2, 3.4, '#ff9a3a'); blob(6, 5, 1, 2, '#ffe28a'); }) });
add('tw_oil', { img: () => box(16, 20, () => { ball(7.5, 12, 6.4, 6.6, ['#8a5a1c', '#c98a2a', '#ffd06a']); R(5, 2, 5, 5, '#c98a2a'); R(4, 2, 7, 1, '#ffd06a'); }) });
add('tw_planks', { w: 2, img: () => box(34, 16, () => { for (let i = 0; i < 4; i++) { R(2 + i % 2 * 2, 2 + i * 3, 28, 3, i % 2 ? '#bb8450' : '#d09a60'); R(2 + i % 2 * 2, 4 + i * 3, 28, 1, '#7a4a28'); } }) });
for (const w of [6, 14]) add('tw_gap' + w, { w, d: 2, img: () => sprite(w * 16, 32, () => { R(0, 0, w * 16, 32, '#1b1430'); for (let x = 0; x < w * 16; x++) R(x, 0, 1, 3 + hash(x >> 2, w, 305) * 5, '#5c3f2a'); for (let i = 0; i < w * 3; i++) R(hash(i, 1, 306) * w * 16, 10 + hash(i, 2, 306) * 20, 1, 1, '#6a5c9a'); }) });
add('tw_bridge', { layer: 'rug', w: 2, d: 2, img: () => sprite(32, 32, () => { for (let y = 0; y < 32; y += 6) { R(1, y, 30, 5, '#c99258'); R(1, y, 30, 1, '#ecc48c'); R(1, y + 5, 30, 1, '#5a3418'); } R(3, 0, 1, 32, '#7a4a28'); R(28, 0, 1, 32, '#7a4a28'); }) }); add('tw_lights', { layer: 'rug', w: 2, d: 2, light: 2, img: () => sprite(32, 32, () => { R(0, 0, 32, 32, '#2f2a5a'); for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { R(x + 1, y + 1, 6, 6, '#ffe9a8'); R(x + 2, y + 2, 4, 4, '#fffbe0'); } }) });
for (const n of [0, 1, 2, 3]) add('tw_bud' + n, { light: .9, img: () => { const s = orb([-1, 5, 9, 2][n]); return sprite(26, 28, () => { blob(12.5, 24, 8, 3, '#d9ac62'); ART.tools.paste(s, 0, 0); }); } });
add('tw_wool', { w: 2, img: () => box(34, 18, () => { for (const [x, y] of [[7, 10], [13, 7], [20, 7], [26, 10], [20, 12], [12, 12]]) ball(x, y, 6, 5, ['#cdbfae', '#e8ddcf', '#f7f1e6', '#ffffff']); }) });
/* ---------- 牆上的畫、柱子和擺設 ---------- */
const SKIN = ['#8a4a2a', '#a8623a'], THEME = [ // 第一層、第二和第三層、最下面的顏色：[石頭暗, 石頭, 石頭亮, 帶子, 帶子亮, 花紋]
  { stone: ['#8a5f34', '#b38148', '#c9975a', '#dcb476'], a: '#b8442f', b: '#2f7cc0', leaf: '#3f8f6a', ground: '#f0dcae' }, { stone: ['#5a5470', '#7d7694', '#9088a6', '#aca4c0'], a: '#2f4f9a', b: '#d99a2c', leaf: '#3a86a8', ground: '#dcd8ee' },
  { stone: ['#3c3560', '#56497e', '#675a90', '#8478ac'], a: '#d99a2c', b: '#3f6fc0', leaf: '#6a9ad0', ground: '#d8d0f0' }];
const at = (x, y, s, dir) => (a, b, w, h, c) => R(x + (dir < 0 ? -a - w : a) * s, y + b * s, w * s, h * s, c);
function folk(x, y, dir, T, hold, s = 1) { // 側臉的人，(x, y) 是腳底中間，高 26
  const r = at(x, y, s, dir), k = SKIN[0], l = SKIN[1]; r(-3, -26, 6, 3, INK); r(-4, -24, 4, 7, INK); r(0, -23, 4, 5, l); r(4, -21, 1, 2, l); r(1, -22, 2, 1, '#fff'); r(2, -22, 1, 1, INK); r(-4, -23, 8, 1, GOLD[1]); r(-1, -18, 2, 2, k); r(-4, -16, 9, 3, T.b); r(-4, -14, 9, 1, GOLD[2]); r(-3, -13, 7, 4, l);
  r(-3, -9, 7, 2, '#fffbef'); r(-4, -7, 9, 3, '#fffbef'); r(0, -9, 1, 5, '#d8ccb0'); r(-4, -4, 2, 4, k); r(3, -4, 2, 4, l); r(-4, -1, 4, 1, k); r(3, -1, 4, 1, l); r(4, -15, 3, 2, l); r(6, -14, 2, 5, l);
  if (hold === 'staff') { r(8, -25, 1, 25, '#7a4a28'); r(7, -26, 4, 2, GOLD[1]); } if (hold === 'bowl') { r(6, -17, 6, 2, GOLD[1]); r(7, -15, 4, 1, GOLD[0]); r(8, -20, 2, 3, '#ffe28a'); }
}
function god(x, y, dir, T, s = 1) { const r = at(x, y, s, dir), K = '#241f36'; folk(x, y, dir, T, 'staff', s); r(-4, -26, 10, 9, T.ground); r(-4, -24, 5, 8, T.b); r(-2, -31, 2, 7, K); r(1, -30, 2, 6, K); r(-2, -25, 6, 6, K); r(3, -22, 6, 3, K); r(2, -23, 1, 1, '#ffe28a'); r(-4, -26, 3, 9, T.b); r(-4, -23, 3, 1, GOLD[2]); r(-4, -20, 3, 1, GOLD[2]); } // 牆上的阿努比斯
const lotus = (x, y, c, s = 1) => { for (const [a, b] of [[0, 0], [-2, 1], [2, 1], [-4, 3], [4, 3]]) R(x + a * s, y + b * s, 1.6 * s, 5 * s - b * s * .6, c); R(x - 3 * s, y + 5 * s, 8 * s, s, '#3f8f6a'); }, star5 = (x, y, c, s = 1) => { R(x - 2 * s, y, 5 * s, s, c); R(x, y - 2 * s, s, 5 * s, c); };
const reed = (x, y, h, c) => { R(x, y - h, 1, h, c); for (let i = -3; i <= 3; i++) R(x + i, y - h - 3 + Math.abs(i), 1, 3, c); };
const cat = (x, y, s, c, e = '#ffe28a') => { const r = at(x, y, s, 1); r(-3, -15, 2, 3, c); r(2, -15, 2, 3, c); r(-3, -13, 7, 5, c); r(-2, -8, 5, 3, c); r(-4, -5, 8, 5, c); r(4, -2, 5, 1, c); r(8, -5, 1, 4, c); r(-2, -11, 1, 1, e); r(2, -11, 1, 1, e); r(-2, -8, 5, 1, GOLD[1]); };
const NAVY = '#27346e', GLOWS = ['#ffe9a8', '#bff0e0', '#f4c0dc', '#c8d8ff'], sky = h => R(3, 3, 54, h - 3, NAVY), sprite1 = (x, y, n, big = 0) => { blob(x, y, 3.2 + big, 3.2 + big, 'rgba(255,240,180,.22)'); blob(x, y, 1.6 + big, 1.6 + big, GLOWS[n % 4]); R(x, y, 1, 1, '#fff'); }; // 小光點
const fish = (x, y, c, l, s = 1) => { blob(x, y, 9 * s, 6 * s, 'rgba(255,240,180,.16)'); blob(x, y, 6 * s, 3.2 * s, c); for (let i = 0; i < 4 * s; i++) R(x + 5 * s + i, y - i, 1, i * 2 + 1, c); R(x - 3 * s, y + 1, 6 * s, 1, l); R(x - 1 * s, y - 4.6 * s, 4 * s, 2 * s, c); R(x - 4 * s, y - 1, 1, 1, INK); for (let i = 0; i < 3; i++) R(x + i * 2 * s - s, y - 1.4 * s, 1, 2 * s, l); };
const root = (x, y, c, l, up = 0) => { blob(x, y + 2, 7, 8, 'rgba(255,240,180,.25)'); for (const d of [-2, 0, 2]) R(x + d, y - 6 + Math.abs(d), 1, 6, '#3f8f4a'); if (up) { blob(x, y + 2, 3, 3.6, c); R(x, y + 5, 1, 3, c); } else blob(x, y + 1, 3.4, 3, c); R(x - 2, y, 1, 3, l); }; // 發光的蘿蔔
const elf = (x, y, c, fly = 0) => { blob(x, y - 4, 6, 6, 'rgba(255,240,180,.22)'); for (const d of [-1, 1]) { R(x + d * 2, y - 11, 1, 4, c); R(x + d * 3, y - 12, 1, 3, c); if (fly) { R(x + d * 4 - (d < 0), y - 6, 2, 3, '#fffbef'); R(x + d * 6 - (d < 0), y - 7, 2, 3, '#fffbef'); } } blob(x, y - 6, 2.8, 2.6, c); blob(x, y - 2.4, 2, 2.2, c); R(x - 1, y - 6, 1, 1, INK); R(x + 1, y - 6, 1, 1, INK); if (!fly) { R(x - 1, y, 1, 1, c); R(x + 1, y, 1, 1, c); } }; // 小精靈：長耳朵，會發光
const whale = (x, y, s) => { const D = '#3f63b0', M = '#6f98dc', W = '#e4f0ff'; blob(x, y, 23 * s, 12 * s, 'rgba(180,210,255,.1)'); for (let i = -17; i <= 13; i++) { const u = (i + 17) / 30, h = Math.pow(Math.sin(Math.min(1, u * 1.6 + .12) * 1.57), .7) * 8 * (u < .45 ? 1 : 1 - Math.pow((u - .45) / .58, 1.5) * .86), dy = u > .6 ? -Math.pow((u - .6) * 4, 2) * 2 : 0; R(x + i * s, y + dy - h * .8, 1, h * 1.8, D); R(x + i * s, y + dy - h * .8, 1, Math.max(1, h * .5), M); if (u < .7) { R(x + i * s, y + dy + h * .3, 1, h * .7, W); if (i % 3 === 0) R(x + i * s, y + dy + h * .3, 1, h * .7, '#a8c0e8'); } } for (const d of [-1, 1]) for (let i = 0; i < 6; i++) R(x + 14 + i * d * 1.1, y - 7 - i * .8, 2, 3 - (i > 3), D); for (let i = 0; i < 7; i++) R(x - 5 + i, y + 4 + i * .8, 3, 2, D); R(x - 12, y - 1, 3, 1, INK); star5(x - 2, y - 3, '#ffe28a', .7); star5(x + 5, y - 4, '#ffe28a', .5); for (const [a, b] of [[-8, -10], [-10, -13], [-6, -13], [-12, -12], [-4, -12]]) R(x + a, y + b, 1, 2, '#ffe9a8'); }; // 會飛的鯨魚
const wings = (x, y, s, T) => { for (const d of [-1, 1]) for (let i = 0; i < 26; i++) { const h = 7 - Math.floor(i / 5); R(x + (d < 0 ? -6 - i : 5 + i) * s, y + (-3 + i * .1) * s, s, h * s, i % 3 === 2 ? GOLD[0] : [T.b, GOLD[1], T.a][Math.floor(i / 9)]); } blob(x, y, 5.4 * s, 5.4 * s, GOLD[0]); blob(x, y, 4.4 * s, 4.4 * s, '#ffd24a'); blob(x - 1.4 * s, y - 1.4 * s, 1.6 * s, 1.6 * s, '#fff6c8'); };
const sign = (n, x, y, c) => { const k = n % 8; if (k === 0) { R(x, y + 3, 6, 1, c); R(x + 1, y + 1, 4, 1, c); R(x + 2, y + 2, 2, 1, c); } if (k === 1) { R(x + 2, y, 2, 2, c); R(x + 2, y + 3, 1, 4, c); R(x, y + 3, 5, 1, c); } if (k === 2) for (const j of [1, 3, 5]) for (let i = 0; i < 6; i++) R(x + i, y + j + (i & 1), 1, 1, c); if (k === 3) { R(x + 2, y, 1, 7, c); R(x + 3, y, 2, 4, c); } if (k === 4) { blob(x + 2.5, y + 3, 2.6, 2.6, c); } if (k === 5) { R(x, y + 5, 6, 2, c); R(x + 1, y + 2, 1, 3, c); R(x + 3, y + 1, 1, 4, c); } if (k === 6) { R(x + 1, y, 1, 7, c); R(x + 3, y + 2, 3, 2, c); R(x + 3, y + 5, 2, 2, c); } if (k === 7) { R(x, y + 1, 5, 2, c); R(x + 4, y + 3, 1, 3, c); R(x + 1, y + 5, 2, 1, c); } };
const band = (x, y, w, T, seed) => { R(x, y, w, 11, T.ground); R(x, y, w, 1, GOLD[0]); R(x, y + 10, w, 1, GOLD[0]); for (let i = 0; i * 9 < w - 8; i++) sign(Math.floor(hash(i, seed, 401) * 8), x + 3 + i * 9, y + 2, [T.a, T.b, '#4a2f22', T.leaf][Math.floor(hash(i, seed, 402) * 4)]); }, teeth2 = (x, y, w, T) => { for (let i = 0; i < w; i += 6) { R(x + i, y, 4, 6, [T.a, T.b, T.leaf][i / 6 % 3]); R(x + i, y, 4, 1, GOLD[2]); R(x + i + 4, y, 2, 6, T.stone[0]); } R(x, y + 6, w, 1, GOLD[0]); };
function walls(w, h, T, seed) { // 一整面牆：石磚、上面的飛簷和翅膀太陽、一排象形文字、下面的蓮花
  const [d, m, l, hi] = T.stone; for (let j = 0; j * 14 < h; j++) for (let i = -1; i * 26 < w; i++) { const x = i * 26 + j % 2 * 13, n = hash(i, j, 403 + seed), c = n > .7 ? l : m; R(x, j * 14, 26, 14, c); R(x, j * 14, 26, 1, hi); R(x, j * 14 + 13, 26, 1, d); R(x, j * 14, 1, 14, d); if (n > .55) R(x + 4 + n * 12, j * 14 + 5, 3, 1, d); if (n < .3) R(x + 6 + n * 20, j * 14 + 8, 2, 2, hi); }
  R(0, 0, w, 3, GOLD[1]); teeth2(0, 3, w, T); band(0, 10, w, T, seed); R(0, h - 17, w, 17, T.stone[0]); R(0, h - 17, w, 1, GOLD[1]); for (let x = 4; x < w; x += 16) { lotus(x + 4, h - 13, T.a === '#b8442f' ? '#e8806a' : '#f0b8d0'); R(x + 11, h - 12, 1, 8, T.leaf); R(x + 10, h - 13, 3, 3, T.leaf); } R(0, h - 3, w, 3, GOLD[0]);
}
const SCENES = [ // 八幅壁畫，60 × 46，畫的都是島上的故事
  T => { R(3, 3, 54, 25, '#27346e'); R(3, 28, 54, 15, '#2f7cc0'); blob(16, 13, 8, 8, '#ffe9a8'); blob(22, 10, 4, 4, '#27346e'); for (let i = 0; i < 9; i++) R(24 + i * 2, 11 + i * 1.6, 3, 2, i % 2 ? '#fff6d0' : '#ffd24a'); blob(44, 26, 4, 3, '#ffe9a8'); for (const r of [6, 10, 14]) for (let a = 0; a < 20; a++) R(44 + Math.cos(a / 3.18) * r, 32 + Math.sin(a / 3.18) * r * .4, 2, 1, '#bfe4ff'); for (let i = 0; i < 9; i++) R(6 + hash(i, 1, 413) * 48, 5 + hash(i, 2, 413) * 14, 1, 1, '#fff'); }, // 月亮掉了一塊下來
  T => { R(3, 40, 54, 3, GOLD[0]); god(12, 40, 1, T); folk(49, 40, -1, T, 'bowl'); R(30, 14, 1, 26, GOLD[0]); R(20, 15, 21, 1, GOLD[1]); for (const x of [21, 39]) { R(x, 16, 1, 9, GOLD[0]); R(x - 3, 25, 7, 2, GOLD[1]); } R(20, 21, 1, 4, '#fff'); blob(39, 23, 2, 2, T.a); },
  T => { sky(37); for (const [x, y] of [[7, 6], [30, 6], [37, 10], [55, 17], [8, 15], [54, 26]]) star5(x, y, '#fff0a8', .7); R(3, 37, 54, 6, BLUE[1]); for (let i = 0; i < 7; i++) R(4 + i * 8, 39 + i % 2 * 2, 5, 1, '#bfe4ff'); whale(29, 19, 1); for (let i = 0; i < 7; i++) sprite1(8 + i * 7.5, 33 - Math.sin(i / 6 * 3.14) * 4, i); }, // 鯨魚在天上飛，光跟著牠
  T => { R(3, 34, 54, 9, '#5c3f2a'); for (let i = 0; i < 9; i++) R(4 + i * 6, 36 + i % 2 * 3, 4, 1, '#7d5638'); folk(12, 35, 1, T, '', 1); root(23, 15, '#ffd24a', '#fff6c8', 1); root(34, 31, '#e8503a', '#ffb04a'); root(43, 31, '#6fc4ea', '#e8fbff'); root(52, 31, '#b07ae0', '#f2dcff'); for (const [x, y] of [[34, 15], [43, 12], [52, 15]]) star5(x, y, GOLD[1], .7); }, // 收成發光的作物
  T => { sky(24); blob(48, 11, 5, 5, '#ffe9a8'); blob(51, 9.4, 3.6, 3.6, NAVY); R(3, 24, 54, 19, BLUE[1]); for (let i = 0; i < 9; i++) R(4 + i * 6, 26 + i % 3 * 5, 4, 1, BLUE[2]); for (let i = 0; i < 26; i++) R(5 + i, 23 + Math.sin(i / 25 * 3.14) * 3, 1, 3, i % 5 ? GOLD[1] : GOLD[0]); R(4, 19, 2, 5, GOLD[1]); R(30, 19, 2, 5, GOLD[1]); folk(16, 25, 1, T, '', .8); line(22, 14, 36, 7, '#7a4a28'); R(36, 7, 1, 23, '#fffbef'); fish(42, 34, '#ffd24a', '#fff6c8', 1.3); fish(15, 37, '#9fd4f0', '#e8fbff', .8); }, // 釣到發光的魚
  T => { R(3, 38, 54, 5, T.leaf); blob(29, 34, 6, 5, 'rgba(255,190,80,.5)'); R(25, 37, 9, 2, '#7a4a28'); blob(29, 34, 2.4, 4, '#ff9a3a'); blob(29, 35, 1.2, 2.4, '#ffe28a'); folk(12, 39, 1, T, 'bowl'); folk(47, 39, -1, T, 'bowl'); elf(22, 38, '#8fe0c8'); elf(37, 38, '#f0a0c8'); elf(29, 26, '#ffe28a', 1); elf(20, 16, '#9fc8ff', 1); elf(39, 16, '#c8a0f0', 1); }, // 人和小精靈一起圍著火
  T => { sky(18); for (let i = 0; i < 6; i++) R(6 + i * 9, 6 + i % 2 * 4, 1, 1, '#fff'); R(3, 16, 27, 27, '#8a5f34'); R(30, 18, 27, 25, BLUE[1]); R(3, 16, 27, 2, '#c9975a'); for (let i = 0; i < 27; i++) R(3 + i, 34 - i * .1, 1, 9 + i * .1, '#6d4826'); for (const x of [8, 16, 24]) { for (let y = 19; y < 35; y += 2) R(x + Math.sin(y) * 1.4, y, 1, 1, '#ffe28a'); const c = x === 16 ? '#e8503a' : x > 16 ? '#b07ae0' : '#ffd24a'; for (const d of [-2, 0, 2]) R(x + d, 8 + Math.abs(d), 1, 5, '#3f8f4a'); blob(x, 15, 3, 2.6, c); R(x - 1, 14, 1, 2, '#fff6c8'); } for (let i = 0; i < 9; i++) R(29 + i * 2, 37 - i * 1.2, 1, 1, '#ffe28a'); for (const [x, y, c] of [[8, 38, 0], [16, 39, 1], [24, 38, 2]]) sprite1(x, y, c, 1); fish(45, 26, '#ffd24a', '#fff6c8', .8); fish(41, 36, '#9fd4f0', '#e8fbff', .7); }, // 光睡在地下，流進作物，也流進海裡
  T => { sky(30); for (const [x, y] of [[7, 7], [14, 13], [6, 19], [39, 7], [54, 9]]) star5(x, y, '#fff0a8', .7); for (let y = 0; y < 21; y++) { const w = y * 1.05; R(26 - w, 9 + y, w * 2 + 1, 1, y % 4 === 3 ? '#a8743c' : '#d9ac62'); R(26 + w * .35, 9 + y, w * .65 + 1, 1, y % 4 === 3 ? '#8a5c2c' : '#b5843f'); } R(24, 25, 4, 5, '#3a2418'); blob(26, 8, 2.4, 2.4, '#fff6c8'); R(3, 30, 54, 13, BLUE[1]); R(3, 30, 54, 2, '#d9ac62'); for (let i = 0; i < 7; i++) R(5 + i * 8, 34 + i % 2 * 6, 4, 1, BLUE[2]); fish(38, 37, '#4a5f9a', '#a8c0f0', 1.4); sprite1(52, 24, 0); sprite1(48, 18, 2); }, // 古腔棘魚看著塔蓋起來
];
SCENES.forEach((f, n) => THEME.forEach((T, i) => add(`tw_art${n}_${i}`, { layer: 'wall', w: 4, h: 3, img: () => sprite(62, 48, () => { R(0, 0, 62, 48, T.stone[0]); R(1, 1, 60, 46, GOLD[1]); R(2, 2, 58, 44, T.a); R(3, 3, 56, 42, T.ground); for (let i = 0; i < 26; i++) R(4 + hash(i, n, 415) * 53, 4 + hash(i, n + 9, 415) * 40, 1 + i % 3, 1, 'rgba(120,80,40,.16)'); ART.tools.paste(sprite(60, 46, () => f(T)), 1, 1); [T.stone[0], GOLD[1], T.a, T.ground].forEach((c, k) => { const w = 62 - k * 2, h = 48 - k * 2; R(k, k, w, 1, c); R(k, 47 - k, w, 1, c); R(k, k, 1, h, c); R(61 - k, k, 1, h, c); }); }) })));
THEME.forEach((T, i) => {
  add('tw_wall' + i, { layer: 'wall', w: 14, h: 5, img: () => sprite(224, 80, () => { walls(224, 80, T, i); wings(111.5, 16, 1, T); }) });
  add('tw_floor' + i, { layer: 'rug', w: 14, d: 9, img: () => sprite(224, 144, () => { const [d, m, l, hi] = T.stone; for (let y = 0; y < 9; y++) for (let x = 0; x < 14; x++) { const n = hash(x, y, 420 + i), edge = !x || !y || x > 12 || y > 7; R(x * 16, y * 16, 16, 16, edge ? d : n > .6 ? hi : l); R(x * 16, y * 16, 16, 1, edge ? m : '#fff3'); R(x * 16, y * 16 + 15, 16, 1, d); R(x * 16 + 15, y * 16, 1, 16, d); if (edge) { R(x * 16 + 4, y * 16 + 4, 8, 8, (x + y) % 2 ? T.a : T.b); R(x * 16 + 6, y * 16 + 6, 4, 4, GOLD[2]); } else if (n > .9) { for (let q = 0; q < 6; q++) R(x * 16 + 4 + q, y * 16 + 5 + q * .7 + q % 2, 1, 1, m); } else if (n < .06) { R(x * 16 + 5, y * 16 + 10, 6, 1, hi); R(x * 16 + 7, y * 16 + 9, 3, 1, hi); } } }) });
  add('tw_col' + i, { img: () => box(20, 82, () => column(9.5, 80, 5, T)) });
  add('tw_tall' + i, { w: 2, img: () => box(42, 172, () => column(20.5, 170, 12, T)) });
});
function column(m, b, w, T) { // 畫滿花紋的柱子，頂上是張開的紙莎草
  const [d, s, l, hi] = T.stone, u = w / 5, body = (y, h, c, e = 0) => { R(m - w - e, y, (w + e) * 2, h, c); R(m - w - e, y, (w + e) * .5, h, 'rgba(255,255,255,.22)'); R(m + (w + e) * .45, y, (w + e) * .55, h, 'rgba(40,20,50,.24)'); }; body(0, b, s); body(b - 5 * u, 5 * u, l, u * 1.6); body(b - 6 * u, u, GOLD[1], u);
  for (let i = 0; i < 9 * u; i++) { const e = (1 - i / (9 * u)) * u * 3; body(2 * u + i, 1, i % (2 * u) < u ? T.leaf : GOLD[1], e); } body(0, 2 * u, GOLD[2], u * 3.4); for (const [k, c] of [[12, T.a], [14, GOLD[1]], [16, T.b]]) body(k * u, 1.6 * u, c);
  for (let y = 20 * u, n = 0; y < b - 14 * u; y += 11 * u, n++) { if (n % 3 === 2) { body(y, 2 * u, T.a); body(y + 2 * u, u, GOLD[2]); body(y + 3 * u, 2 * u, T.b); } else if (w > 8) { sign(n * 3 + 1, m - 9, y + 3, '#4a2f22'); sign(n * 5 + 2, m + 2, y + 9, '#4a2f22'); } else sign(n * 3 + 1, m - 3, y, '#4a2f22'); } body(b - 11 * u, 3 * u, T.b); body(b - 8 * u, u, GOLD[2]);
}
add('tw_cat', { img: () => box(24, 34, () => { R(3, 27, 17, 6, SAND[1]); R(3, 27, 17, 1, SAND[4]); R(5, 29, 13, 2, BLUE[1]); cat(10, 27, 1.7, '#2f2a44'); }) });
add('tw_dog', { img: () => box(30, 30, () => { const K = '#2a2540'; R(2, 21, 26, 8, SAND[1]); R(2, 21, 26, 1, SAND[4]); for (let x = 4; x < 26; x += 5) R(x, 24, 3, 3, x % 2 ? BLUE[1] : '#b8442f'); R(5, 15, 18, 6, K); R(15, 8, 6, 9, K); R(18, 7, 8, 4, K); R(15, 1, 2, 7, K); R(19, 2, 2, 6, K); R(20, 8, 1, 1, '#ffe28a'); R(15, 13, 7, 2, GOLD[1]); R(3, 16, 2, 5, K); R(6, 15, 9, 1, '#5a5684'); }) });
add('tw_urn', { img: () => box(18, 28, () => { ball(8.5, 17, 7, 8.6, ['#7a3f24', '#b8643a', '#e09a62']); R(5, 3, 7, 7, '#b8643a'); R(4, 2, 9, 2, '#e09a62'); R(2, 14, 13, 1, GOLD[2]); R(2, 20, 13, 1, GOLD[2]); for (let x = 3; x < 14; x += 3) R(x, 16, 2, 3, x % 2 ? BLUE[1] : '#fff3d0'); }) });
add('tw_fern', { img: () => box(24, 36, () => { ball(11.5, 29, 6, 5.4, ['#1f4f6a', '#3a8ba8', '#8fd0e0']); R(6, 25, 11, 2, GOLD[1]); for (const [x, h] of [[7, 13], [11, 20], [15, 15]]) reed(x, 25, h, '#3f8f4a'); }) });
add('tw_chest', { img: () => box(26, 22, () => { R(2, 8, 21, 12, '#9a5f2c'); R(2, 3, 21, 6, '#c98a42'); R(2, 3, 21, 1, '#f0c47a'); for (const x of [2, 11, 20]) R(x, 3, 3, 17, GOLD[1]); R(11, 9, 3, 4, '#2f7cc0'); R(2, 19, 21, 1, '#5a3418'); }) });
add('tw_box', { d: 2, img: () => box(26, 46, () => { for (let y = 0; y < 44; y++) { const w = y < 14 ? 7 + Math.sin(y / 14 * 1.6) * 2 : 11.5 - (y - 14) * .13; R(12.5 - w, y + 1, w * 2, 1, y < 13 ? Math.floor(y / 2) % 2 ? BLUE[1] : GOLD[1] : Math.floor(y / 4) % 2 ? GOLD[1] : GOLD[2]); R(12.5 + w * .5, y + 1, w * .5, 1, 'rgba(60,20,40,.22)'); } blob(12.5, 9, 4.6, 5, '#d99a5a'); R(9, 8, 2, 1, INK); R(14, 8, 2, 1, INK); R(11, 11, 3, 1, '#8a3f2a'); R(6, 17, 13, 2, '#b8442f'); R(6, 20, 13, 2, BLUE[1]); R(11, 24, 3, 16, BLUE[0]); for (let y = 25; y < 40; y += 4) R(8, y, 9, 1, BLUE[1]); }) });
add('tw_bowl', { light: 3.8, blaze: [30, 1.5], img: () => box(26, 34, () => { R(11, 8, 3, 22, GOLD[0]); R(12, 8, 1, 22, GOLD[1]); R(6, 29, 13, 3, GOLD[1]); blob(12.5, 6, 9.4, 4, GOLD[0]); R(3, 3, 19, 2, GOLD[2]); R(5, 2, 15, 1, '#3a2418'); }) });

/* ---------- 阿努比斯的宮殿：寬 24 格、牆高 11 格，正中間是一座很大的坐像 ---------- */
const DARK = ['#12101c', '#211d36', '#343052', '#4d4876', '#716ca0'], taper = (m, y0, y1, w0, w1, p) => { for (let y = y0; y < y1; y++) { const w = w0 + (w1 - w0) * (y - y0) / Math.max(1, y1 - y0 - 1); R(m - w, y, w * 2, 1, p[1]); R(m - w, y, w * .55, 1, p[2]); R(m - w, y, Math.max(1, w * .14), 1, p[3]); R(m + w * .5, y, w * .5, 1, p[0]); } };
add('tw_giant', { w: 10, d: 3, light: 7, img: () => box(178, 214, () => {
  const m = 89, G = [GOLD[0], '#d99a2c', '#f2c14a', '#fff0b0'], B = ['#173a6e', '#2563a8', '#4a8fd8', '#a8d8ff'], K = DARK, T = THEME[0]; const two = f => { f(-1); f(1); };
  R(24, 84, 130, 106, '#8a5f34'); R(28, 88, 122, 102, '#a8713f'); for (let y = 90; y < 188; y += 8) for (let x = 30; x < 148; x += 12) { R(x, y, 10, 6, (x / 6 + y / 8) % 3 < 1 ? B[1] : (x / 6 + y / 8) % 3 < 2 ? '#b8442f' : G[1]); R(x, y, 10, 1, '#fff4'); } R(20, 80, 138, 5, G[2]); R(20, 85, 138, 2, G[0]); two(s => { taper(m + s * 66, 92, 190, 5, 5, G); blob(m + s * 66, 86, 7, 7, G[1]); blob(m + s * 66 - 2, 84, 3, 3, G[3]); }); // 椅子
  taper(m, 84, 140, 45, 27, K); two(s => { blob(m + s * 41, 92, 13, 11, K[s < 0 ? 2 : 1]); taper(m + s * 49, 92, 132, 9.5, 7.5, K); taper(m + s * 47, 104, 110, 10.4, 10, G); R(m + s * 47 - 10, 106, 20, 2, B[1]); }); two(s => R(m + s * 12 - 8, 112, 16, 1, K[3])); R(m - 1, 104, 2, 28, K[0]); // 身體
  taper(m, 138, 172, 40, 46, ['#c9b48c', '#e8d8b0', '#fff6dc', '#ffffff']); for (let x = m - 42; x < m + 44; x += 5) R(x, 142, 1, 30, '#c9b48c'); taper(m, 134, 141, 29, 32, G); for (let x = m - 28; x < m + 28; x += 8) R(x, 136, 4, 3, B[1]); taper(m, 141, 192, 9, 13, G); for (let y = 146; y < 190; y += 7) { R(m - 8, y, 16, 3, y % 2 ? B[1] : '#b8442f'); } // 裙子
  two(s => { taper(m + s * 27, 168, 198, 12, 9.5, K); taper(m + s * 27, 188, 193, 11, 11, G); blob(m + s * 27, 198, 13, 5, K[2]); for (let i = -2; i < 3; i++) R(m + s * 27 + i * 5, 199, 1, 4, K[0]); taper(m + s * 46, 128, 150, 7.5, 7, K); taper(m + s * 45, 140, 146, 8.6, 8.6, G); blob(m + s * 43, 155, 10, 6, K[s < 0 ? 3 : 2]); for (let i = 0; i < 4; i++) R(m + s * 43 - 7 + i * 5, 156, 1, 6, K[0]); }); // 腳和手
  for (const [r, c] of [[37, G[1]], [33, B[1]], [29, G[2]], [25, '#b8442f'], [21, G[1]], [17, B[2]]]) for (let y = 0; y < r * .8; y++) { const w = Math.sqrt(Math.max(0, 1 - (y / (r * .8)) ** 2)) * r; R(m - w, 80 + y, w * 2, 1, c); } for (let i = -5; i < 6; i++) blob(m + i * 6, 108 - Math.abs(i) ** 1.7 * 1.3, 1.8, 2.2, G[3]); // 項圈
  for (let y = 34; y < 104; y++) two(s => { const o = y < 66 ? 24 + (y - 34) * .34 : 35 - (y - 66) * .16, n = y < 66 ? 6 : 14 + (y - 66) * .06, c = Math.floor(y / 4) % 2 ? (s < 0 ? B[2] : B[1]) : (s < 0 ? G[2] : G[1]); R(s < 0 ? m - o : m + n, y, o - n, 1, c); R(s < 0 ? m - o : m + o - 2, y, 2, 1, s < 0 ? G[3] : G[0]); }); // 頭巾
  two(s => { for (let y = 0; y < 46; y++) { const w = 1.4 + y * .235, x = m + s * (22 - y * .13); R(x - w, 1 + y, w * 2, 1, K[s < 0 ? 2 : 1]); R(x - w, 1 + y, Math.max(1, w * .3), 1, K[s < 0 ? 4 : 2]); if (y > 9) R(x - w * .42, 1 + y, w * .9, 1, y > 34 ? '#5a3a52' : '#8a5a72'); } }); // 長耳朵
  for (let y = -20; y < 20; y++) for (let x = -23; x < 23; x++) { const u = x / 23, v = y / 20; if (u * u + v * v < 1) { const l = -u * .5 - v * .7; R(m + x, 54 + y, 1, 1, K[l > .55 ? 3 : l > .05 ? 2 : 1]); } } R(m - 22, 36, 44, 5, G[1]); R(m - 22, 36, 44, 1, G[3]); for (let x = -20; x < 20; x += 6) R(m + x, 38, 3, 2, B[1]); blob(m, 34, 5, 5, G[0]); blob(m, 34, 4, 4, '#ffe9a8'); // 頭
  taper(m, 52, 86, 13, 7.5, K); taper(m, 52, 82, 4, 3, [K[2], K[3], K[4], K[4]]); blob(m, 84, 6.4, 4, K[0]); R(m - 3, 82, 3, 1, K[4]); R(m - 7, 90, 14, 1, K[0]); R(m - 1, 86, 2, 5, K[0]); // 長長的臉
  two(s => { const x = m + s * 14; for (let i = -8; i <= 8; i++) { const h = Math.cos(i / 9 * 1.57) * 3, y = 55 - s * i * .32; R(x + i, y - h - 1.4, 1, h * 2 + 2.8, K[0]); if (Math.abs(i) < 8) R(x + i, y - h, 1, Math.max(1, h * 2), '#ffd24a'); } R(x - 1, 52, 3, 6, K[0]); R(x - 1, 53, 1, 1, '#fff'); for (let i = 0; i < 10; i++) R(x + i * s - s * 5, 49.6 - i * .32, 1, 1, G[2]); for (let i = 0; i < 8; i++) R(x + s * (5 + i * .5), 57 + i, 2, 1, G[1]); }); // 金色的眼睛
  R(0, 203, 178, 11, '#8a5f34'); R(0, 203, 178, 2, '#f0d08c'); for (let i = 0; i < 19; i++) sign(i * 3 + 1, 4 + i * 9.1, 206, i % 3 ? '#4a2f22' : '#b8442f');
}) });
add('tw_bigscale', { w: 4, light: 3, img: () => box(74, 66, () => { taper(36.5, 10, 56, 2.4, 3.4, [GOLD[0], '#d99a2c', '#f2c14a', '#fff0b0']); blob(36.5, 60, 17, 4, GOLD[0]); blob(36.5, 57, 11, 3, GOLD[1]); blob(36.5, 24, 4.4, 4.4, BLUE[1]); blob(35.5, 23, 1.6, 1.6, '#d8f0ff'); R(6, 10, 61, 3, GOLD[2]); R(6, 13, 61, 1, GOLD[0]); god(37, 10, 1, { ...THEME[0], ground: 'rgba(0,0,0,0)' }, .01); blob(36.5, 7, 4.4, 4.4, GOLD[1]); blob(35.6, 6, 2, 2, '#fff6c8'); for (const x of [10, 63]) { line(x, 13, x - 8, 36, GOLD[0]); line(x, 13, x + 8, 36, GOLD[0]); for (let y = 0; y < 5; y++) R(x - 10 + y * 1.4, 36 + y, 21 - y * 2.8, 1, y ? GOLD[1] : GOLD[2]); } for (let i = 0; i < 17; i++) { const w = Math.sin((i + 2) / 19 * Math.PI) * 3.4; R(4 + i * .7 - w * .5, 35 - i, w + 1.6, 1, i % 3 ? '#ffffff' : '#d8e4f4'); } blob(63, 30, 5.4, 5.4, '#ffe9a8'); blob(62, 29, 3, 3, '#fffdf0'); }) });
add('tw_bigwall', { layer: 'wall', w: 24, h: 11, img: () => sprite(384, 176, () => {
  const T = THEME[0], N = '#1e2a5e'; walls(384, 176, T, 7); R(0, 0, 384, 30, N); for (let i = 0; i < 90; i++) star5(hash(i, 1, 431) * 380, 3 + hash(i, 2, 431) * 23, i % 5 ? '#e8c860' : '#fff6c8', i % 5 ? .5 : 1); R(0, 30, 384, 3, GOLD[1]); teeth2(0, 33, 384, T); band(0, 40, 384, T, 9);
  for (const [r, c] of [[72, GOLD[0]], [69, '#f2c14a'], [62, '#ffe28a'], [54, '#fff0b8']]) blob(191.5, 66, r, r, c); for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; R(191 + Math.cos(a) * 65, 65 + Math.sin(a) * 65, 3, 3, GOLD[0]); } // 他後面的大月亮
  for (const s of [-1, 1]) { const x = s < 0 ? 8 : 304; R(x - 3, 58, 78, 96, GOLD[1]); R(x - 1, 60, 74, 92, T.a); R(x, 61, 72, 90, T.ground); R(x, 141, 72, 10, BLUE[1]); for (let i = 0; i < 8; i++) R(x + 3 + i * 9, 144 + i % 2 * 3, 6, 1, '#d8f0ff'); if (s < 0) god(x + 20, 140, 1, T, 2.2); else folk(x + 50, 140, -1, T, 'staff', 2.2); folk(x + (s < 0 ? 56 : 17), 140, s < 0 ? -1 : 1, T, 'bowl', 1.4); blob(x + (s < 0 ? 58 : 14), 76, 7, 7, GOLD[1]); }
}) });
add('tw_bigfloor', { layer: 'rug', w: 24, d: 10, img: () => sprite(384, 160, () => { for (let y = 0; y < 5; y++) for (let x = 0; x < 12; x++) { const n = hash(x, y, 441), c = (x + y) % 2 ? '#c99a5c' : '#b38148'; R(x * 32, y * 32, 32, 32, c); R(x * 32, y * 32, 32, 1, '#e4c08a'); R(x * 32, y * 32 + 31, 32, 1, '#8a5f34'); R(x * 32 + 31, y * 32, 1, 32, '#8a5f34'); if ((x + y) % 2) { R(x * 32 + 13, y * 32 + 6, 6, 20, '#d9b070'); R(x * 32 + 6, y * 32 + 13, 20, 6, '#d9b070'); blob(x * 32 + 15.5, y * 32 + 15.5, 4, 4, n > .5 ? BLUE[1] : '#b8442f'); } }
  R(160, 40, 64, 120, '#7a2430'); R(163, 40, 58, 120, GOLD[1]); R(165, 40, 54, 120, '#a8343f'); for (let y = 44; y < 160; y += 16) { star5(191, y + 5, GOLD[2], 1.4); R(168, y + 3, 3, 6, BLUE[1]); R(213, y + 3, 3, 6, BLUE[1]); } }) });
Object.assign(ROOM.ITEMS, make);
ROOM.FLOORS.dune = { name: '', hall: true, pic: (x, y) => { const row = Math.floor(y / 16), o = row % 2 * 12, u = (x + o) % 24, v = y % 16; return u === 0 || v === 0 ? '#8d6236' : v === 1 ? '#dcb673' : hash(Math.floor((x + o) / 24), row, 307) > .6 ? '#c19251' : hash(x >> 1, y >> 1, 308) > .92 ? '#b78746' : '#cda05c'; } };
ROOM.PAPERS.dune = { name: '', hall: true, pic: (x, y) => { const row = Math.floor(y / 12), o = row % 2 * 10, u = (x + o) % 20; if (y % 12 === 11 || u === 0) return '#6d4726'; if (y > 21 && y < 28) return y === 22 || y === 27 ? '#e0a93a' : (x >> 2) % 3 === 0 ? '#2f7cc0' : '#c9553f'; return y % 12 === 0 ? '#c99a5a' : hash(Math.floor((x + o) / 20), row, 309) > .6 ? '#a4743c' : '#b38148'; } };

/* ---------- 十二個房間、阿努比斯的房間和最下面的大廳 ----------
   kind：place 放東西、match 找對的、care 兩件事選一件、stairs 選樓梯。hint 不影響結果 */
const ROOMS = [
  { kind: 'place', name: L('散落的石頭'), t: 'stone', n: [0, 1, 2, 3, 4, 5], base: 'tw_slot', say: L('地上有六顆石頭，牆邊有六個座子。都放上去，門就會開。怎麼放都可以。'), hint: L('點一顆石頭，再點一個座子。') },
  { kind: 'match', name: L('少了一塊的圖'), board: ['tw_mural', 'tw_mural2'], items: [['tw_p_sun', 3, 5], ['tw_full', 10, 6, 1], ['tw_p_star', 6, 7]], clue: ['tw_stele', 11, 3], say: L('牆上的圖少了一塊。地上有三塊，有一塊是對的。旁邊有一座石碑。'), hint: L('圖上是晚上的海。海面上有一點黃色的光。'), read: L('石碑上寫：「那天晚上它是圓的。後來它少了一角。」') },
  { kind: 'care', name: L('壞掉的燈'), a: ['tw_lamp0', 'tw_lamp1', 3, 4, L('修燈')], b: L('陪光球'), say: L('燈壞了，房間很暗。光球躲在角落，不太敢動。'), hint: L('可以去修燈，也可以去光球旁邊坐一下。兩個都會讓房間亮起來。'), did: [L('你把燈芯拉直，擦掉灰塵。燈亮了。光球飛過來看。'), L('你在光球旁邊坐下來。過了一會兒，它亮了一點。房間也亮了。')] },
  { kind: 'stairs', name: L('兩道樓梯'), two: ['sand', 'chime'], verbs: [L('走鋪沙的樓梯'), L('走掛風鈴的樓梯')], say: L('有兩道樓梯往下。左邊鋪著細沙，走起來沒有聲音。右邊掛著風鈴。兩邊都到得了。'), hint: L('兩道樓梯通到同一個地方。走你喜歡的。') },
  { kind: 'place', name: L('六個罐子'), t: 'jar', n: [0, 1, 0, 1, 1, 0], base: 'tw_shelf', say: L('架子空了，六個罐子在地上。有紅的，有藍的。都放回去，門就會開。怎麼放都可以。'), hint: L('點一個罐子，再點架子上的空位。') },
  { kind: 'match', name: L('地上的星星'), board: null, tiles: true, clue: ['tw_chart', 2, -3], say: L('地上有九顆星星，要點亮其中四顆。牆上掛著一張星圖。'), hint: L('四個角落和正中間的星星，今天不會亮。'), read: L('星圖上有四顆亮的星星，排成一個菱形：上面、左邊、右邊、下面。') },
  { kind: 'care', name: L('斷掉的橋'), a: ['tw_planks', '', 3, 6, L('鋪木板')], b: L('陪小光點'), gap: true, say: L('橋斷了。旁邊有木板。角落裡有一個小光點，它不敢過去。'), hint: L('可以用木板把橋鋪好，也可以去陪小光點。兩個都過得去。'), did: [L('你把木板一塊一塊鋪好，用腳踩了踩。很穩。小光點跟在你後面。'), L('你陪小光點坐了一會兒。它亮了起來，很多光點從下面飄上來，排成一座橋。')] },
  { kind: 'stairs', name: L('會回答的樓梯'), two: ['rug', 'echo'], verbs: [L('走鋪地毯的樓梯'), L('走有回音的樓梯')], say: L('又有兩道樓梯。左邊鋪著地毯，很安靜。右邊有回音，你說什麼，它就說什麼。兩邊都到得了。'), hint: L('兩道樓梯通到同一個地方。走你喜歡的。') },
  { kind: 'place', name: L('地下的花圃'), t: 'seed', n: [2, 0, 1, 0, 2, 1], base: 'tw_soil', bloom: true, say: L('這裡有一塊花圃，有六個洞。地上有六顆種子，三種顏色。都種下去，門就會開。怎麼種都可以。'), hint: L('點一顆種子，再點一個洞。') },
  { kind: 'match', name: L('碎掉的石板'), board: ['tw_tablet0', 'tw_tablet1', 'tw_tablet2', 'tw_tablet3'], items: [['tw_p_snow', 2, 5], ['tw_p_isle', 5, 7, 1], ['tw_p_sea', 9, 5, 1], ['tw_p_cloud', 11, 7], ['tw_p_lamp', 7, 5, 1]], clue: ['tw_stele', 12, 3], say: L('牆上的石板少了三塊。地上有五塊，有三塊是對的。旁邊有一座石碑。'), hint: L('要找的是海、島和燈。'), read: L('石碑上寫：「月亮掉了一塊下來，有了島。後來海高了。後來有人點了燈。」') },
  { kind: 'care', name: L('剩下的一點油'), a: ['tw_lamp0', 'tw_lamp1', 3, 4, L('倒進大燈')], b: L('倒進床邊的小燈'), oil: true, say: L('油只夠點一盞燈。大燈可以照亮整個房間。小燈在角落，旁邊有一個小光點在睡覺。'), hint: L('兩盞燈都可以。點亮一盞，門就會開。'), did: [L('大燈亮了。整個房間都看得清楚，牆上畫滿了星星。'), L('小燈亮了。小光點翻了一個身，睡得很好。')] },
  { kind: 'stairs', name: L('最後的樓梯'), two: ['stars', 'drum'], verbs: [L('走有星光的樓梯'), L('走有鼓聲的樓梯')], say: L('最後兩道樓梯。左邊的牆上有星光，很安靜。右邊有鼓聲，慢慢的，像心跳。兩邊都到得了。'), hint: L('兩道樓梯通到同一個地方。走你喜歡的。') },
  { kind: 'ask', name: L('阿努比斯的房間'), say: L('這裡很高，抬頭看不到屋頂。正中間坐著一個很大的守門人。他是黑色的，有兩隻長長的耳朵。他前面有一個天平，上面放著一根羽毛。'), hint: L('走到天平前面，跟他說話。五個問題都沒有對錯，選你喜歡的就好。') },
  { kind: 'hall', name: L('塔的最下面'), say: L('這裡很安靜。很多小光點睡在沙子上。它們睡著的時候，都朝著同一邊。那是月亮升起來的方向。你的光球往中間飄過去。'), hint: L('走到中間，看看羊毛上面。') },
];
/* 光球可以幫忙的兩件事，和自己動手一樣算 */
const HELPS = { place: [L('幫我排整齊'), L('你來放，放哪裡都好')], match: [L('陪我看提示'), L('你猜是哪一個')], care: [L('一起動手'), L('先陪牠坐一下')], stairs: [L('我們安靜地走'), L('我們熱鬧地走')] };
const tidy = (kind, s) => { // 擺得整不整齊：石頭照大小；罐子和種子一樣顏色的在一起，或照順序輪流
  const n = s.length; if (kind === 'stone') { let up = 0, down = 0; for (let i = 1; i < n; i++) if (s[i] > s[i - 1]) up++; else down++; return Math.max(up, down) >= n - 2; }
  const kinds = new Set(s).size, turns = s.filter((v, i) => i && v !== s[i - 1]).length; return turns === kinds - 1 || s.every((v, i) => i < kinds || v === s[i - kinds]) && new Set(s.slice(0, kinds)).size === kinds || s.every((v, i) => v === s[n - 1 - i]);
};
/* 房間的樣子。w 是現在的狀態：loose 地上的 [種類, x, y]、slot 座子上的、got 找到的、done 門開了、pick 選了哪一個 */
const W = 14, H = 9, SPOTS = [[2, 6], [11, 5], [5, 7], [9, 7], [3, 4], [12, 7]], FLAT = [[5, 4], [6.5, 4], [8, 4], [5, 5.5], [6.5, 5.5], [8, 5.5], [5, 7], [6.5, 7], [8, 7]];
const begin = i => { const r = ROOMS[i]; return { i, done: false, val: -1, saw: false, hand: null, got: [], pick: -1, ...(r.kind === 'place' ? { loose: r.n.map((t, j) => [t, ...SPOTS[(j * 5 + 2) % 6]]), slot: Array(6).fill(null) } : {}) }; };
function room(w, acts) { // acts：點下去要做什麼
  const r = ROOMS[w.i], items = [], put = (k, x, y, verb, act) => items.push({ k, x, y, r: 0, ...(act ? { tw: true, verb, act } : {}) });
  if (r.kind === 'ask') { // 宮殿：寬 24 格，鏡頭會拉遠。fit 是一定要看得到的寬和高
    put('tw_bigwall', 0, -11); put('tw_bigfloor', 0, 0); put(w.done ? 'tw_open' : 'tw_shut', 17.4, -3, w.done ? L('往前走') : L('看門'), acts.door); put('tw_giant', 7, 0, L('說話'), acts.ask); put('tw_bigscale', 10, 5, w.done ? L('看天平') : L('說話'), w.done ? acts.scale : acts.ask);
    for (const x of [3, 19]) for (const y of [5, 9]) put('tw_tall0', x, y); for (const x of [6, 17]) { put('tw_bowl', x, 3); put('tw_pan1', x, 8); } put('tw_dog', 8, 5); put('tw_dog', 15, 5); for (const [k, x, y] of [['tw_urn', 1, 1], ['tw_cat', 2, 1], ['tw_box', 0, 3], ['tw_chest', 1, 7], ['tw_fern', 5, 1], ['tw_cat', 21, 1], ['tw_urn', 22, 1], ['tw_box', 23, 3], ['tw_chest', 22, 7], ['tw_fern', 20, 1]]) put(k, x, y);
    return { w: 24, h: 10, tall: 11, door: 12, mat: [11, 8], floor: 'dune', paper: 'dune', items, fit: [15.4, 25] };
  }
  const th = r.kind === 'hall' ? 2 : [0, 1, 1][Math.floor(w.i / 4)], art = [[5, 3], [0, 4], [2, 5], [1], [3, 6], [0, 5], [4, 0], [2], [6, 3], [0, 7], [7, 5], [6], [], [0, 2]][w.i], two = r.kind === 'stairs', lit = +(r.kind !== 'care' || !!r.gap || w.done); /* 燈壞掉的房間，解開了火才會亮 */ put('tw_wall' + th, 0, -5); put('tw_floor' + th, 0, 0);
  for (const x of two ? [2, 11] : r.kind === 'hall' ? [6, 7] : [5, 8]) put('tw_torch' + lit, x, -3); if (r.kind !== 'hall') for (const x of [2, 11]) put('tw_pan' + lit, x, 1); if (two) put(`tw_art${art[0]}_${th}`, 5, -3); else { if (r.kind !== 'match') put(`tw_art${art[0]}_${th}`, 1, -3); put(`tw_art${art[1]}_${th}`, 9, -3); }
  for (const x of [0, 13]) { put('tw_col' + th, x, 0); put('tw_col' + th, x, 8); } [['tw_urn', 'tw_cat', 'tw_fern', 'tw_chest'], ['tw_dog', 'tw_urn', 'tw_box', 'tw_cat'], ['tw_fern', 'tw_fern', 'tw_urn', 'tw_dog'], ['tw_cat', 'tw_cat', 'tw_urn', 'tw_urn']][(Math.min(3, Math.floor(w.i / 4)) + w.i) % 4].forEach((k, n) => put(k, ...[[1, 0], [12, 0], [0, 5], [13, 5]][n]));
  if (r.kind === 'stairs') r.two.forEach((k, n) => put('tw_' + k, n ? 9 : 3, -3, r.verbs[n], () => acts.stairs(n)));
  else if (r.kind !== 'hall') put(w.done ? 'tw_open' : 'tw_shut', 6, -3, w.done ? L('往前走') : L('看門'), acts.door);
  if (r.kind === 'place') { w.slot.forEach((t, n) => { put(r.base, 4 + n, 2, w.hand !== null ? L('放在這裡') : t !== null ? L('拿起來') : L('看看'), () => acts.slot(n)); if (t !== null) items.push({ k: `tw_${r.bloom ? 'bloom' : r.t}${t}`, x: 4 + n, y: 2, r: 0, up: true }); }); w.loose.forEach((q, n) => put(`tw_${r.t}${q[0]}`, q[1], q[2], L('拿起來'), () => acts.loose(n))); }
  if (r.kind === 'match') {
    if (r.tiles) FLAT.forEach(([x, y], n) => put(w.got.includes(n) ? 'tw_tile1' : 'tw_tile0', x, y, L('點亮'), () => acts.match(n))); else { put(r.board[Math.min(r.board.length - 1, w.got.length)], 1.5, -3); r.items.forEach(([k, x, y], n) => { if (!w.got.includes(n)) put(k, x, y, L('放進圖裡'), () => acts.match(n)); }); }
    put(r.clue[0], r.clue[1], r.clue[2], r.tiles ? L('看星圖') : L('看石碑'), acts.clue);
  }
  if (r.kind === 'care') {
    if (!(r.gap && w.pick === 0)) put(w.pick === 0 && r.a[1] || r.a[0], r.a[2], r.a[3], r.a[4], () => acts.care(0)); if (r.oil && w.pick < 0) put('tw_oil', 6, 5); if (r.oil) put(w.pick === 1 ? 'tw_night1' : 'tw_night0', 9, 5, r.b, () => acts.care(1)); if (r.gap || r.oil || !w.done) put('tw_bud0', 10, r.gap ? 6 : 5, r.b, () => acts.care(1));
    if (r.gap) { if (w.done) { put('tw_gap6', 0, 2); put('tw_gap6', 8, 2); put(w.pick ? 'tw_lights' : 'tw_bridge', 6, 2); } else put('tw_gap14', 0, 2); }
  }
  if (r.kind === 'hall') { [[1, 2, 0], [3, 1, 1], [5, 0, 2], [8, 0, 3], [10, 1, 0], [12, 2, 2], [2, 5, 3], [11, 5, 1], [1, 7, 2], [12, 7, 0], [4, 7, 0], [9, 7, 3]].forEach(([x, y, n]) => put('tw_bud' + n, x, y)); put('tw_wool', 6, 3, L('靠近看'), acts.wake); }
  return { fit: [11, 15], w: W, h: H, tall: 5, door: W / 2, mat: [6, 7], floor: 'dune', paper: 'dune', items };
}
return { MOODS, mood, moodBig, HABITS, POSE, POWERS, powers, ASK_AXIS, ASKS, sphinx, seal, orb, glow, COLORS, colorOf, WORDS4, ROOMS, HELPS, STARS, tidy, begin, room, PIC };
})();

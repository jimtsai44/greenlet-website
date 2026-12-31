/* 海洋與岸邊的生物：在畫面附近隨機出現，過一陣子就離開。 */
const SEA = (() => {
'use strict';
const { sprite, flip, R, blob, ball, line } = ART.tools, INK = '#1d2438';
const both = im => [im, flip(im)]; // [朝右, 朝左]
const BLUE = ['#23456f', '#34689a', '#4f8fc0', '#86bfe0'], NAVY = ['#1c2f57', '#294878', '#3c669c', '#6b9ac8'], GREY = ['#565a70', '#7d8296', '#a5aaba', '#d0d3da'], SHELL = ['#8a4a2a', '#c47a40', '#eab068', '#ffe0a0'];

/* ---------- 圖 ---------- */
const dolphin = [-.45, 0, .45].map(tilt => both(sprite(40, 34, () => {
  for (let i = 0; i <= 28; i++) {
    const x = 5 + i, y = 17 + (i - 14) * tilt - Math.sin(Math.PI * i / 28) * 3, t = Math.max(1, 5 * Math.sin(Math.PI * (i + 3) / 33));
    R(x, y - t, 1, t * 2, i % 2 ? BLUE[2] : BLUE[1]); R(x, y - t, 1, 2, BLUE[3]); R(x, y - t + 2, 1, t, BLUE[2]); R(x, y + t * .4, 1, t * .7, '#e8f1f5');
  }
  const y = i => 17 + (i - 14) * tilt - Math.sin(Math.PI * i / 28) * 3;
  R(33, y(28) - 1, 4, 2, BLUE[2]); R(33, y(28) + 1, 3, 1, '#e8f1f5'); R(29, y(24) - 1, 1, 2, INK);
  for (let k = 0; k < 5; k++) R(16 - k * .6, y(13) - 5 - k, 5 - k, 1, BLUE[1]);
  line(20, y(16) + 4, 17, y(16) + 8, BLUE[1], 2); line(5, y(0), 1, y(0) - 4, BLUE[1], 2); line(5, y(0), 1, y(0) + 3, BLUE[1], 2);
}, INK)));
const whale = both(sprite(76, 30, () => { // 露出水面的背部，頭在右邊
  for (let i = 0; i < 70; i++) {
    const t = i / 69, u = Math.min(1, t / .68), h = Math.round(23 * (t < .68 ? .1 + .9 * u * u * (3 - 2 * u) : Math.sqrt(Math.max(0, 1 - ((t - .68) / .33) ** 2)))), x = 3 + i, y = 28 - h;
    if (h < 1) continue;
    R(x, y, 1, h, NAVY[1]); R(x, y, 1, h * .62, NAVY[2]); R(x, y, 1, Math.min(h, 2 + h * .12), NAVY[3]);
    if (i > 40 && h > 9) { R(x, 22, 1, 6, '#b9cfe0'); if (i % 4 === 0) R(x, 22, 1, 6, '#7f9dba'); }
  }
  R(59, 17, 2, 2, INK); R(58, 16, 4, 1, NAVY[3]); for (let k = 0; k < 4; k++) R(23 + k * .6, 19 - k - 2, 6 - k, 1, NAVY[1]);
  R(52, 5, 4, 1, NAVY[0]); for (let i = 0; i < 76; i++) if (i % 7 < 4) R(i, 28, 1, 1, '#e4f6fb');
}, INK));
const tail = sprite(36, 30, () => { for (let y = 8; y < 30; y++) { const w = 2 + (y - 8) * .22; R(18 - w, y, w * 2, 1, NAVY[2]); R(18 - w, y, 2, 1, NAVY[3]); R(17 + w, y, 1, 1, NAVY[0]); } for (let i = 0; i < 15; i++) { const t = 5 - i * .28, y = 8 - Math.sin(i / 15 * 2.4) * 6; R(18 + i, y, 1, t, NAVY[2]); R(17 - i, y, 1, t, NAVY[2]); R(18 + i, y, 1, 1, NAVY[3]); R(17 - i, y, 1, 1, NAVY[3]); } }, INK);
const spout = [0, 1, 2].map(f => sprite(26, 30, () => { const h = [12, 24, 20][f]; R(12, 30 - h, 2, h, '#dff5fc'); R(11, 30 - h, 1, h - 4, '#9fd8f0'); if (f) for (const d of [-1, 1]) for (let i = 0; i < 9; i++) R(12 + d * i, 30 - h + (i * i) / (f > 1 ? 5 : 9), 2, 2, i % 2 ? '#dff5fc' : '#9fd8f0'); }));
const splash = [0, 1, 2].map(f => sprite(28, 16, () => { for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8, r = 5 + f * 4; R(13 + Math.cos(a) * r, 13 - Math.sin(a) * r * .7, 2, 2, i % 2 ? '#fff' : '#bfe9f7'); } R(6 - f * 2, 14, 16 + f * 4, 1, '#dff5fc'); }));
const seal = [0, 1].map(f => both(sprite(36, 26, () => {
  const p = GREY; ball(15, 17, 12, 6, p); line(3, 18, 0, 13 + f, p[1], 3); ball(25, 13 - f * 2, 5, 8, p); ball(27, 7 - f * 3 + 1, 5, 4.6, p); R(31, 7 - f * 3 + 1, 2, 2, INK); R(28, 5 - f * 3 + 1, 1, 2, INK); R(29, 9 - f * 3 + 1, 4, 1, '#e8e6e4');
  line(20, 20, 24, 23 - f, p[0], 2); for (const [x, y] of [[9, 15], [13, 13], [16, 17]]) R(x, y, 2, 1, p[0]);
}, INK)));
const hermit = [0, 1, 2].map(f => both(sprite(20, 18, () => { // 2 是縮進殼裡
  if (f < 2) { for (const [x, d] of [[11, f], [14, 1 - f]]) line(x, 12, x + 1, 15 - d, '#c8452f', 1); R(12, 9, 5, 4, '#ea6a45'); R(15, 6, 1, 3, '#ea6a45'); R(17, 6, 1, 3, '#ea6a45'); R(15, 5, 1, 1, INK); R(17, 5, 1, 1, INK); R(16, 12 - f, 3, 2, '#c8452f'); }
  ball(8, 10, 5.6, 5.4, SHELL); line(8, 6, 11, 9, SHELL[0]); line(11, 9, 8, 12, SHELL[0]); line(8, 12, 6, 10, SHELL[0]); R(3, 4, 2, 3, SHELL[1]);
}, '#4a2413')));
const crab = [0, 1].map(f => sprite(22, 16, () => { for (let i = 0; i < 3; i++) { line(6, 9 + i, 2, 10 + i * 2 - f, '#a83226'); line(15, 9 + i, 19, 10 + i * 2 - (1 - f), '#a83226'); } ball(10.5, 9, 5.6, 4, ['#a83226', '#d94c35', '#f0704a', '#ffa67c']); R(1, 3 + f, 4, 4, '#e55c3f'); R(17, 4 - f, 4, 4, '#e55c3f'); R(2, 3 + f, 1, 2, '#5a1a1a'); R(19, 4 - f, 1, 2, '#5a1a1a'); R(8, 4, 1, 2, INK); R(13, 4, 1, 2, INK); }, '#5a1a1a'));
const turtle = [0, 1].map(f => both(sprite(32, 24, () => { const s = ['#4c8a4c', '#78b45c', '#a5d472', '#c8ea94']; line(20, 7, 23 - f * 3, 2, s[1], 3); line(20, 16, 23 - f * 3, 20, s[1], 3); line(8, 8, 5 + f, 4, s[1], 2); line(8, 16, 5 + f, 19, s[1], 2); ball(26, 12, 3, 3, s); R(27, 10, 1, 1, INK); ball(14, 12, 8, 7, ['#5f3f24', '#8a6030', '#b88a44', '#dab468']); line(14, 6, 14, 18, '#5f3f24'); line(8, 10, 20, 10, '#5f3f24'); line(8, 14, 20, 14, '#5f3f24'); }, '#23492f')));
const gull = [0, 1, 2].map(f => both(sprite(28, 20, () => { // 0 站著，1、2 拍翅膀
  if (!f) { R(12, 15, 1, 3, '#e8952c'); R(15, 15, 1, 3, '#e8952c'); ball(13, 11, 6, 4, GREY.slice(1).concat('#fff')); ball(13, 13, 5, 2, ['#fff', '#fff']); R(6, 10, 4, 2, '#3a4056'); ball(19, 7, 3, 3, ['#dfe2e8', '#fff', '#fff']); R(22, 7, 3, 1, '#f0a02c'); R(20, 6, 1, 1, INK); return; }
  const up = f === 1 ? -1 : 1; ball(14, 10, 7, 2.6, ['#cfd3dc', '#fff', '#fff']); for (const x of [8, 15]) for (let i = 0; i < 7; i++) R(x + i * .4, 9 + up * i, 5 - i * .4, 1, i > 4 ? '#3a4056' : '#a5aaba'); R(21, 9, 3, 1, '#f0a02c'); R(19, 8, 1, 1, INK);
}, INK)));
const jelly = [0, 1].map(f => sprite(18, 24, () => { ball(8.5, 8 + f, 7 - f, 6 - f, ['#b85ca8', '#e08acb', '#f7b6e2', '#ffe2f5']); for (let i = 0; i < 4; i++) for (let y = 0; y < 8; y++) R(3 + i * 3.6 + Math.round(Math.sin((y + f * 3 + i) * .9)), 13 + y, 1, 1, i % 2 ? '#f7b6e2' : '#d27fc0'); }));
const ray = [0, 1].map(f => both(sprite(40, 26, () => { for (let i = 0; i < 12; i++) { const w = 12 - i; R(17 - w * .5 + 6, 12 - i, w, 1, '#2d5a8c'); R(17 - w * .5 + 6, 12 + i, w, 1, '#2d5a8c'); } if (f) { R(20, 0, 4, 2, '#2d5a8c'); R(20, 23, 4, 2, '#2d5a8c'); } line(16, 12, 1, 12, '#2d5a8c', 1); for (const [x, y] of [[20, 9], [23, 14], [19, 15], [25, 11]]) R(x, y, 1, 1, '#9cc8e4'); R(28, 10, 1, 1, '#e4f6fb'); R(28, 14, 1, 1, '#e4f6fb'); })));
const fish = [['#f08c2c', '#ffd27a'], ['#e85a7a', '#ffc0cf'], ['#f2d34a', '#fff3b0']].map(([a, b]) => both(sprite(12, 8, () => { blob(6, 4, 3.4, 2, a); R(5, 3, 3, 1, b); R(1, 2, 1, 5, a); R(2, 3, 1, 3, a); R(8, 3, 1, 1, INK); })));

// 晚上才有：會發光的水母和魚
const glowJelly = [0, 1].map(f => sprite(18, 24, () => { ball(8.5, 8 + f, 7 - f, 6 - f, ['#2b8fb8', '#49c6e0', '#8af0f2', '#e6ffff']); for (let i = 0; i < 4; i++) for (let y = 0; y < 8; y++) R(3 + i * 3.6 + Math.round(Math.sin((y + f * 3 + i) * .9)), 13 + y, 1, 1, i % 2 ? '#a8f7f5' : '#49c6e0'); }));
const glowFish = both(sprite(12, 8, () => { blob(6, 4, 3.4, 2, '#2f7fd0'); R(4, 4, 5, 1, '#9ffcf0'); R(1, 2, 1, 5, '#2f7fd0'); R(2, 3, 1, 3, '#5fd8e8'); R(8, 3, 1, 1, '#ffffff'); }));

/* ---------- 種類：night 是晚上才有，min–max 是離岸距離（負的在海裡），w 是出現機率 ---------- */
const KINDS = {
  dolphin: { say: L('是海豚！牠跳得好高。'), min: -14, max: -3, max1: 4, w: 5, life: [7000, 11000], hit: [1.3, 1.6] },
  whale:   { say: L('哇，是鯨魚在噴水！'), min: -16, max: -4.6, max1: 1, w: 3, life: [15000, 19000], hit: [2.4, 1.8] },
  turtle:  { say: L('海龜慢慢地游過去了。'), min: -7, max: -1.4, max1: 2, w: 3, life: [16000, 26000], hit: [1, .8] },
  fish:    { say: L('一群小魚游過去了。'), min: -12, max: -1.2, max1: 3, w: 4, life: [10000, 18000], hit: [1.6, 1] },
  jelly:   { say: L('水母軟綿綿地漂著。'), min: -9, max: -1.6, max1: 3, w: 2, life: [14000, 22000], hit: [.7, 1.2] },
  ray:     { say: L('是魟魚，像在水裡飛。'), min: -10, max: -2, max1: 1, w: 2, life: [12000, 18000], hit: [1.3, .9] },
  glowjelly: { say: L('會發光的水母！像一盞漂在海裡的燈。'), min: -9, max: -1.6, max1: 4, w: 6, life: [16000, 26000], hit: [.7, 1.2], night: true },
  glowfish:  { say: L('一群發光的小魚，像海裡的星星。'), min: -12, max: -1.2, max1: 2, w: 6, life: [12000, 20000], hit: [1.6, 1], night: true },
  kraken:  { min: -16, max: -4.6, max1: 1, w: 3, life: [27000, 27000], hit: [0, 0], night: true, ok: (x, y) => NIGHT.openSea(x, y) }, // 大章魚怪：圖和動作在 night.js
  seal:    { say: L('海豹拍拍手，跟你打招呼！'), min: .4, max: 1.8, max1: 2, w: 3, life: [25000, 45000], hit: [1.2, 1.4], shore: true },
  hermit:  { say: L('寄居蟹揹著牠的家散步。'), min: .4, max: 3, max1: 3, w: 4, life: [25000, 45000], hit: [.7, .8], shore: true },
  crab:    { say: L('螃蟹橫著走，跑得好快！'), min: .4, max: 3, max1: 3, w: 3, life: [20000, 35000], hit: [.7, .7], shore: true },
  gull:    { say: L('海鷗在找點心吃。'), min: .4, max: 3, max1: 3, w: 3, life: [20000, 40000], hit: [.8, 1], shore: true },
};
const CHANCE = .03; // 出現機率：1 是最熱鬧，.03 就是原本的 3%
const list = [];
const rand = (a, b) => a + Math.random() * (b - a), tile = Math.floor;
const T = WORLD, sea = (x, y) => T.at(T.COAST, tile(x), tile(y), -99);
const nearPier = (x, y) => [-2, 0, 2].some(a => [-1, 0, 2].some(b => T.onBridge(tile(x + a), tile(y + b))));
function canBe(k, x, y) {
  const d = sea(x, y); if (d < k.min || d > k.max || (k.ok && !k.ok(x, y))) return false;
  return k.shore ? T.tileType(tile(x), tile(y)) === 'A' && T.walkable(tile(x), tile(y)) && !T.onBridge(tile(x), tile(y)) : !nearPier(x, y);
}
function add(kind, x, y, extra) { const k = KINDS[kind], e = { kind, k, x, y, dir: Math.random() < .5 ? 1 : -1, t: 0, life: rand(...k.life), seed: Math.random() * 9, ...extra }; list.push(e); return e; }
function spawn(cx, cy, hw, hh, me) {
  const pool = Object.entries(KINDS).filter(([n, k]) => (!k.night || CLOCK.night()) && list.filter(e => e.kind === n).length < k.max1);
  let r = Math.random() * pool.reduce((a, [, k]) => a + k.w, 0);
  const hit = pool.find(([, k]) => (r -= k.w) < 0); if (!hit) return;
  const [kind, k] = hit;
  for (let i = 0; i < 24; i++) {
    const x = cx + rand(-hw - 1, hw + 1), y = cy + rand(-hh, hh + 1);
    if (!canBe(k, x, y) || Math.hypot(x - me.x, y - me.y) < 2.6) continue;
    const e = add(kind, x, y);
    if (kind === 'glowjelly') for (let n = 1 + tile(Math.random() * 3); n; n--) { const a = x + rand(-2.5, 2.5), b = y + rand(-1.6, 1.6); if (canBe(k, a, b)) add(kind, a, b, { life: e.life }); }
    if (kind === 'dolphin') for (let n = 1 + tile(Math.random() * 2); n; n--) add(kind, x - e.dir * n * 1.3, y + n * .7, { dir: e.dir, t: -n * 350, life: e.life });
    return;
  }
}
let wait = 0;
const LEAP = 1700, AIR = 1000;
function update(dt, me, cam, hw, hh) {
  if ((wait -= dt) < 0) { wait = rand(500, 1300); if (Math.random() < CHANCE && list.length < 11) spawn(cam.x, cam.y, hw, hh, me); }
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i], k = e.k, near = Math.hypot(e.x - me.x, e.y - me.y); e.t += dt; if (k.night && !CLOCK.night()) e.life = Math.min(e.life, e.t + (e.kind === 'kraken' ? 3000 : 700));
    if (e.t > e.life || Math.abs(e.x - cam.x) > hw + 9 || Math.abs(e.y - cam.y) > hh + 9) { list.splice(i, 1); continue; }
    const move = (v, far = .8) => { if (canBe(k, e.x + e.dir * far, e.y)) { e.x += e.dir * v * dt; return true; } if (canBe(k, e.x - e.dir * far, e.y) && !(e.t - e.turn < 4000)) { e.dir *= -1; e.turn = e.t; } return false; }; // 兩邊都過不去就停著，也不會一直轉頭，不然看起來像在抖動
    if (e.kind === 'dolphin') { if (e.t > 0) move(.0026, 1.5); }
    else if (e.kind === 'whale') { if (e.t < e.life - 3500) move(.0005, 3); }
    else if (e.kind === 'turtle') move(.0007);
    else if (e.kind === 'fish' || e.kind === 'glowfish') move(.0011, 1.2);
    else if (e.kind === 'ray') move(.001, 1.4);
    else if (e.kind === 'jelly' || e.kind === 'glowjelly') { if (canBe(k, e.x, e.y + .3 * Math.sin(e.t / 3000))) e.y += Math.sin(e.t / 3000) * dt * .0002; }
    else if (e.kind === 'hermit') { e.hide = near < 1.9; e.go = !e.hide && Math.sin(e.t / 1900 + e.seed) > -.2; if (e.go) move(.0006, .5); }
    else if (e.kind === 'crab') { const run = near < 2.4; if (run) e.dir = e.x > me.x ? 1 : -1; e.go = run || Math.sin(e.t / 1300 + e.seed) > .3; if (e.go) move(run ? .0036 : .0012, .5); }
    else if (e.kind === 'gull') { if (!e.fly && (near < 2.4 || e.t > e.life - 3000)) { e.fly = 1; e.life = e.t + 3000; e.dir = e.x > me.x ? 1 : -1; } if (e.fly) { e.fly += dt; e.x += e.dir * dt * .004; } }
    else if (e.kind === 'seal') e.clap = near < 3;
  }
}
// stamp(img, x, y, up) 畫整張；part(img, x, y, 比例) 只畫露出水面的上半部
function draw(e, stamp, part, alpha) {
  if (e.kind === 'kraken') return;
  const d = e.dir < 0 ? 1 : 0, f = n => Math.floor(Math.max(0, e.t) / n) % 2, fade = Math.max(0, Math.min(1, e.t / 700, (e.life - e.t) / 700));
  if (e.kind === 'dolphin') {
    if (e.t < 0) return;
    const p = (e.t % LEAP) / AIR;
    if (p < 1) { const h = Math.sin(Math.PI * p) * 24; alpha(1); part(dolphin[p < .33 ? 0 : p < .66 ? 1 : 2][d], e.x, e.y + .6 - h / 16, p < .15 ? .4 + p * 4 : p > .85 ? .4 + (1 - p) * 4 : 1); }
    if (p < .2 || (p > .86 && p < 1.25)) stamp(splash[Math.min(2, Math.floor((p < .2 ? p / .2 : (p - .86) / .39) * 3))], e.x, e.y + .5);
  } else if (e.kind === 'whale') {
    const left = e.life - e.t, x = Math.round(e.x * 16) / 16; // 對齊像素，身體和水柱才會一起移動
    if (left > 3500) {
      part(whale[d], x, e.y + .5, Math.min(1, e.t / 1800, (left - 3500) / 1000));
      const s = e.t % 4200; if (e.t > 2000 && left > 4600 && s < 1400) stamp(spout[s < 250 ? 0 : s < 900 ? 1 : 2], x, e.y - 1.1);
    } else { const u = Math.sin(Math.PI * Math.min(1, (3500 - left) / 3000)); part(tail, e.x, e.y + .5, u); if (left < 1100 && left > 300) stamp(splash[Math.floor((1100 - left) / 270)], e.x, e.y + .6); }
  } else if (e.kind === 'glowfish') { alpha(fade); for (let i = 0; i < 9; i++) stamp(glowFish[d], e.x + ((i * 37) % 23) / 8 - 1.4, e.y + ((i * 23) % 17) / 9 - .8 + Math.sin(e.t / 400 + i) * .08); }
  else if (e.kind === 'glowjelly') { alpha(fade); stamp(glowJelly[f(700)], e.x, e.y + .7); }
  else if (e.kind === 'fish') { alpha(fade * .85); for (let i = 0; i < 6; i++) stamp(fish[Math.floor(e.seed) % 3][d], e.x + ((i * 37) % 19) / 8 - 1.1, e.y + ((i * 23) % 13) / 9 - .6 + Math.sin(e.t / 400 + i) * .06); }
  else if (e.kind === 'ray') { alpha(fade * .75); stamp(ray[f(420)][d], e.x, e.y + .6); }
  else if (e.kind === 'turtle') { alpha(fade * .92); stamp(turtle[f(520)][d], e.x, e.y + .6); }
  else if (e.kind === 'jelly') { alpha(fade * .85); stamp(jelly[f(700)], e.x, e.y + .7); }
  else { alpha(fade);
    if (e.kind === 'seal') stamp(seal[e.clap ? f(260) : Math.sin(e.t / 1500) > .4 ? 1 : 0][d], e.x, e.y + .4);
    if (e.kind === 'hermit') stamp(hermit[e.hide ? 2 : e.go ? f(180) : 0][d], e.x, e.y + .3);
    if (e.kind === 'crab') stamp(crab[e.go ? f(120) : 0], e.x, e.y + .3);
    if (e.kind === 'gull') stamp(gull[e.fly ? 1 + f(140) : 0][d], e.x, e.y + .3, e.fly ? e.fly / 28 : 0);
  }
  alpha(1);
}
const lights = () => list.filter(e => e.k.night && e.kind !== 'kraken' && e.t > 0).map(e => [e.x, e.y - (e.kind === 'glowfish' ? -.1 : .1), e.kind === 'glowfish' ? 2.2 : 1.5, '90,225,255', Math.max(0, Math.min(1, e.t / 700, (e.life - e.t) / 700)) * (.62 + .18 * Math.sin(e.t / 600))]);
const find = (x, y) => list.find(e => e.t > 0 && Math.abs(x - e.x) < e.k.hit[0] && y < e.y + .7 && y > e.y + .7 - e.k.hit[1] - (e.kind === 'dolphin' ? 1 : 0));
return { ART: { dolphin, turtle, ray, jelly, fish }, list, KINDS, lights, add, update, draw, find };
})();

/* 月靈的能量和工作：餵特殊作物充能，玩家不在線上的時候輪流去工作。這裡只管計算和圓瓶的畫法，畫面和存檔在 island.js */
const MOON = (() => {
'use strict';
const CAP = 20, HOURS = 5, PER = CAP / HOURS, SLOTS = 3, GAP = 3 * 60e3; // 每種能量充滿可以做 5 小時。GAP：離開超過 3 分鐘才算不在線上
/* orb 是光的顏色（tower.js 的 HUES），res 是每小時帶回多少，fish 是每小時釣幾隻，grow 是作物多長幾成。每種能量工作的時候，作物也比較容易變成那一種（garden.js 的 FACTORS，moon_ 開頭） */
const JOBS = {
  color:  { name: L('變色'), orb: 9, c: '#b58cf0', grow: .3 },
  shape:  { name: L('變形'), orb: 10, c: '#f58ab0', fish: 15 },
  ice:    { name: L('寒冰'), orb: 6, c: '#6cc4f4', res: { icecrystal: 8 } },
  fire:   { name: L('烈焰'), orb: 1, c: '#f2803a', res: { wood: 18 } },
  silver: { name: L('銀色'), orb: 13, c: '#9fb0c4', res: { stone: 18 } },
  gold:   { name: L('金色'), orb: 2, c: '#e8b02c', res: { metal: 9 } },
  bolt:   { name: L('轟雷'), orb: 7, c: '#5a78e8', res: { sapphire: 1 } },
};
const SIZES = { mini: 2, giant: 3, titan: 5 }, KINDS = Object.keys(JOBS), has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const charge = id => { const o = {}, skip = []; GARDEN.traits(id).forEach(t => { const k = GARDEN.typeOf(t); if (!has(JOBS, k)) return skip.push(GARDEN.TRAITS[t].name); o[k] = Math.min(CAP, (o[k] || 0) + (t === 'bolt' ? CAP : SIZES[t] || GARDEN.TRAITS[t].x)); }); return { o, skip }; }; // 一顆能充哪幾種、各多少；skip 是第一階還吃不了的
const START = ['fire', 'shape', 'color'];
function clean(d) { // slots 三種能量，不會重複；turn 正在用第幾個、這一小時還剩多少
  const q = d && typeof d === 'object' ? d : {}, used = new Set(), num = (v, hi) => Number.isFinite(v) ? Math.max(0, Math.min(hi, v)) : 0, list = Array.isArray(q.slots) ? q.slots : [];
  const slots = START.map((k, i) => { const s = list[i]; if (s && has(JOBS, s.k) && !used.has(s.k)) { used.add(s.k); return { k: s.k, e: num(s.e, CAP) }; } return null; }); slots.forEach((s, i) => { if (!s) { const k = [...START, ...KINDS].find(k => !used.has(k)); used.add(k); slots[i] = { k, e: 0 }; } });
  const part = {}; if (q.part && typeof q.part === 'object') for (const k of ['wood', 'stone', 'metal', 'icecrystal', 'sapphire', 'fish']) if (num(q.part[k], 1) > 0) part[k] = num(q.part[k], 1);
  return { slots, turn: q.turn && Number.isInteger(q.turn.i) && q.turn.i >= 0 && q.turn.i < SLOTS ? { i: q.turn.i, left: num(q.turn.left, 1) } : null, part, zone: typeof q.zone === 'string' ? q.zone.slice(0, 12) : '', seen: num(q.seen, 1e15) };
}
const rest = m => m.slots.some(q => q.e > 0), now = m => m.turn && m.slots[m.turn.i].e > 0 ? m.slots[m.turn.i].k : '';
function run(m, h, each) { // 做 h 小時：一次一件，每小時換下一種有能量的，用完就提早換。each(種類, 做幾小時, 從第幾小時開始, 是不是剛換過來)
  let at = 0;
  while (h > 1e-9 && rest(m)) {
    let fresh = false; if (!now(m) || m.turn.left <= 1e-9) { let i = m.turn ? m.turn.i : -1; do i = (i + 1) % SLOTS; while (m.slots[i].e <= 0); m.turn = { i, left: 1 }; fresh = true; }
    const q = m.slots[m.turn.i], use = Math.min(h, m.turn.left, q.e / PER); q.e -= use * PER; if (q.e < 1e-6) q.e = 0; m.turn.left -= use; each(q.k, use, at, fresh); at += use; h -= use;
  }
}
const jobAt = (m, h) => { if (!m) return ''; const q = { slots: m.slots.map(s => ({ ...s })), turn: m.turn && { ...m.turn } }; let last = ''; run(q, h + .001, k => { last = k; }); return rest(q) ? last : ''; }; // 離線 h 小時以後正在做什麼
/* 圓瓶：鐵灰框的玻璃球，裡面是夜空色，能量像發光的水。一格一格畫，水面會輕輕晃，水裡有泡泡 */
const LIQ = { color: ['#ffe6ff', '#e6a8ff', '#a870ea', '#6a3cb4'], shape: ['#ffe8f0', '#ffa0c4', '#ea5f92', '#a83268'], ice: ['#f2feff', '#a0e8ff', '#4cb2ee', '#2266b4'], fire: ['#fff2b4', '#ffb848', '#f9802e', '#cf4420'], silver: ['#ffffff', '#dbe5f0', '#9fb1c8', '#5e6f8c'], gold: ['#fffcd4', '#ffe36a', '#eaaa26', '#a4660f'], bolt: ['#eaf2ff', '#94b6ff', '#4e6cee', '#2b309e'] };
const FW = 36, FH = 41, FX = 17.5, FY = 22.5;
function flask(cv, k, e, t) {
  const g = cv.getContext('2d'), P4 = LIQ[k], full = e > CAP - .5, on = e > .05, top = FY + 12.5 - e / CAP * 25, px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; g.clearRect(0, 0, FW, FH);
  for (let y = 5; y < FH; y++) for (let x = 0; x < FW; x++) {
    const dx = x - FX, dy = y - FY, d = Math.hypot(dx, dy), lit = (-dx - dy) / 17, odd = (x + y) % 2; if (d > 17.6) continue; let c;
    if (d > 16.5) c = '#1f232b'; else if (d > 14.2) c = lit > .85 ? '#c3cad3' : lit > .2 ? '#8f98a4' : lit > -.6 ? '#69727e' : '#464d58'; else if (d > 13.2) c = '#1f232b'; // 外線、鐵框、內線
    else { const w = on ? top + (full ? -3 : Math.sin(x * .42 + t * 2.2) * 1.1) : 99, w2 = on ? top - 1.4 + (full ? -3 : Math.sin(x * .36 - t * 1.7 + 2) * 1.3) : 99;
      if (y >= w) { const q = (y - w) / Math.max(13, FY + 12.5 - w) * 1.1 + Math.max(0, d - 9.5) * .09 + (odd ? .07 : -.07); c = y < w + 1 ? P4[0] : q < .42 ? P4[1] : q < 1.1 ? P4[2] : P4[3]; }
      else c = y >= w2 ? P4[2] : d > 11.6 ? '#1c1f45' : dy + (odd ? 1 : -1) > 3 ? '#343a72' : '#272b5a'; }
    px(x, y, 1, 1, c);
  }
  const inside = (x, y) => Math.hypot(x - FX, y - FY) < 12; if (!on || top > 16) [[12, 17], [23, 15], [18, 21], [26, 23], [10, 25]].forEach(([x, y], i) => { if (y < top - 3 && Math.sin(t * 1.6 + i * 2.1) > -.5) px(x, y, 1, 1, i % 2 ? '#8f98d8' : '#dfe4ff'); }); // 空的地方有小星星
  if (on) for (let i = 0; i < 5; i++) { const u = (t * (.16 + i * .03) + i * .37) % 1, x = Math.round(FX - 8 + i * 4 + Math.sin(t * 2 + i) * 1.2), y = Math.round(FY + 11 - u * 23); if (y > top + 2 && inside(x, y)) px(x, y, i % 2 ? 1 : 2, i % 2 ? 1 : 2, P4[0]); } // 泡泡
  g.globalAlpha = .8; px(10, 14, 2, 4, '#fff'); px(12, 12, 2, 2, '#fff'); px(9, 19, 1, 2, '#fff'); g.globalAlpha = .35; px(25, 30, 2, 2, '#fff'); px(27, 27, 1, 3, '#fff'); g.globalAlpha = 1; // 玻璃反光
  px(12, 2, 12, 6, '#1f232b'); px(15, 0, 6, 2, '#1f232b'); px(13, 3, 10, 4, '#69727e'); px(13, 3, 10, 1, '#c3cad3'); px(13, 6, 10, 1, '#464d58'); px(16, 1, 4, 5, '#1f232b'); px(17, 2, 2, 3, on ? P4[1] : '#6b6f8e'); px(17, 2, 1, 1, on ? '#fff' : '#9a9eb8'); // 瓶口的寶石
  if (full) [[5, 9], [30, 12], [28, 35]].forEach(([x, y], i) => { const u = Math.sin(t * 2.4 + i * 2.1); if (u > 0) { px(x, y, 1, 1, '#fff'); if (u > .5) { px(x - 1, y, 3, 1, '#fffbe0'); px(x, y - 1, 1, 3, '#fffbe0'); } } }); // 滿了會閃
}
return { CAP, PER, SLOTS, GAP, JOBS, KINDS, FW, FH, charge, clean, rest, now, run, jobAt, flask };
})();

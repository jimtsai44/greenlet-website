/* 連線：帳號、雲端存檔、同島的家人、聊天和委託，都放在 Firebase（免費方案）。
   下面的 CONFIG 本來就是公開的，資料靠 database.rules.json 裡的安全規則保護。
   資料庫裡有：members 家人名單、users 每個人的存檔（只有自己讀得到）、people 名字外型和房子、
   pos 位置、online 誰在線上、chat 聊天、jobs 委託、mail 給某個人的東西（工錢、材料、揮手、澆水、禮物）、
   stalls 攤位上的貨（s0–s19 二十格；有 by 就是已經被買走，等攤主來收錢）、
   shop 商店這次補貨以後，大家一共買走幾個。 */
const NET = (() => {
'use strict';
const CONFIG = {
  apiKey: 'AIzaSyB_3msZQOMdRAcBNglo8vUdVBR4vkFtiQs', authDomain: 'family-games-24992.firebaseapp.com',
  databaseURL: 'https://family-games-24992-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'family-games-24992', storageBucket: 'family-games-24992.firebasestorage.app', messagingSenderId: '1096224520632', appId: '1:1096224520632:web:f134c08e22573282e3f74d',
};
const SDK = 'https://www.gstatic.com/firebasejs/12.8.0/', FILES = [
  ['firebase-app-compat.js', 'sha384-P0qg3P/Qe6zD9lYStEZRWUcpgEdcolFZ70S5Z0czI73nzbbFq1vS1ntTRaS+9HmA'],
  ['firebase-auth-compat.js', 'sha384-A6cYBBWGHa59uc1lMxnsMCEdmpRGH6sFBcvsp5iy586ULeLLZp7CTav7jH/SrDcr'],
  ['firebase-database-compat.js', 'sha384-bxthWBFbDQRHfmrJ6yGiBoCxx6xSawwY/otNj98pv8kztfxUB2XflWe0n88/0qIv']];
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => LETTERS[b % LETTERS.length]).join('');
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const WEEK = 7 * 864e5, jobTime = j => (j.mins === 60 || j.mins === 180 ? j.mins : 30) * 60e3; // 一件委託要做多久；以前的委託沒有寫 mins，都是 30 分鐘。安全規則只要求至少 30 分鐘
let watching = false, state = 'off', on = {}, auth = null, db = null, user = null, offset = 0, now = null, code = '', gone = false, wrote = false;
const sid = random(12); // 這次開啟的編號：同一個帳號在別處登入時，用來分辨是誰
let dev = ''; try { dev = localStorage.getItem('family-island-device') || ''; if (!dev) localStorage.setItem('family-island-device', dev = random(16)); } catch (e) { dev = dev || random(16); }
const at = path => db.ref(path), me = () => user.uid, serverNow = () => Date.now() + offset;
const read = path => at(path).once('value').then(s => s.val());
function set(s) { if (state !== s) { state = s; if (on.state) on.state(s); } }

/* ---------- 載入與帳號 ---------- */
let loading;
const add = ([file, integrity]) => new Promise((ok, no) => { const s = Object.assign(document.createElement('script'), { src: SDK + file, integrity, crossOrigin: 'anonymous', onload: ok, onerror: () => { s.remove(); no({ code: 'auth/network-request-failed' }); } }); document.head.append(s); });
const load = () => loading || (loading = (async () => {
  for (const f of FILES) if (!add[f[0]]) { await add(f); add[f[0]] = true; }
  if (!db) { firebase.initializeApp(CONFIG); auth = firebase.auth(); db = firebase.database(); now = firebase.database.ServerValue.TIMESTAMP; }
})().catch(e => { loading = null; throw e; }));
// Firebase 要用 e-mail 格式，所以把帳號換成一串固定的代號，不會寄信
async function mailOf(name) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('island:' + cleanName(name).toLowerCase())));
  return 'u' + Array.from(bytes.slice(0, 20), b => b.toString(16).padStart(2, '0')).join('') + '@' + CONFIG.authDomain;
}
const cleanName = s => String(s || '').normalize('NFKC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 12);
const WHY = {
  'auth/invalid-credential': L('帳號或密碼不對。'), 'auth/wrong-password': L('帳號或密碼不對。'), 'auth/user-not-found': L('帳號或密碼不對。'), 'auth/invalid-login-credentials': L('帳號或密碼不對。'),
  'auth/email-already-in-use': L('這個帳號有人用了，換一個名字，或改按「登入」。'), 'auth/weak-password': L('密碼至少要 6 個字。'), 'auth/password-does-not-meet-requirements': L('密碼至少要 6 個字。'),
  'auth/too-many-requests': L('試太多次了，過幾分鐘再試。'), 'auth/network-request-failed': L('連不上網路，請檢查後再試一次。'), 'island/code': L('家人邀請碼不對，請再確認一次。'),
};
const why = e => WHY[e && e.code] || (/permission/i.test(String(e && (e.code || e.message))) ? L('伺服器不同意這個動作，請重新整理再試一次。') : L('沒有成功，請再試一次。'));
const remember = keep => auth.setPersistence(keep ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION);
async function join(name, family) { // 加入家人名單。第一個註冊的人輸入的邀請碼，就是全家的邀請碼
  const mine = { name: cleanName(name), code: family, t: now };
  try { await at('members/' + me()).set(mine); }
  catch (e) { try { await at().update({ 'config/code': family, ['members/' + me()]: mine }); } catch (e2) { throw { code: 'island/code' }; } }
}
async function register(name, password, family, keep) {
  await load(); await remember(keep); user = (await auth.createUserWithEmailAndPassword(await mailOf(name), password)).user;
  try { await join(name, family); } catch (e) { try { await user.delete(); } catch (e2) { /* 留著也沒關係，登入後會再問一次邀請碼 */ } user = null; throw e; }
  return me();
}
async function login(name, password, keep) { await load(); await remember(keep); user = (await auth.signInWithEmailAndPassword(await mailOf(name), password)).user; return me(); }
async function logout() {
  if (user && !gone) { await flush(true); gone = true; await at('online/' + me()).onDisconnect().cancel(); await at('online/' + me()).remove(); }
  gone = true; set('off'); await auth.signOut();
}

/* ---------- 進島 ---------- */
// uid 是這台裝置記得的帳號。handlers 有 state、data、cloud、signedOut、noMember、kicked、stale、person、everyone（家人的資料第一次收齊）、pos、online、jobs、chat、mail、greet、fail
async function start(uid, handlers) {
  on = handlers; set('connecting');
  try {
    await load();
    user = await new Promise(ok => { const off = auth.onAuthStateChanged(u => { ok(u); setTimeout(() => off(), 0); }); });
    if (!user || user.uid !== uid) { set('off'); return on.signedOut(); }
    const mine = await read('members/' + me()); if (!mine) { set('off'); return on.noMember(); }
    code = String(mine.code || ''); on.account(String(mine.name || ''));
    const cloud = await read('users/' + me() + '/save');
    if (await on.cloud(cloud, !!cloud && cloud.dev === dev) === false) return; // 要換成雲端的進度，馬上會重新整理
  } catch (e) { set('off'); return on.fail(why(e)); }
  at('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
  at('.info/connected').on('value', s => { if (gone) return; if (!s.val()) { if (watching) set('connecting'); return; } arrive(watching).catch(() => { if (!gone) setTimeout(() => { if (state !== 'on' && !gone) arrive(watching).catch(e => on.fail(why(e))); }, 4000); }); });
}
async function arrive(again) { // 每次連上線（包括斷線後重連）都會做
  const seat = at('online/' + me());
  if (again) {
    const who = await seat.once('value').then(s => s.val()); if (who && who.sid !== sid) return kick();
    const last = wrote ? await read('users/' + me() + '/save/sid') : sid; if (last && last !== sid) { gone = true; return on.stale(); }
  }
  if (gone) return; await seat.onDisconnect().remove(); await seat.set({ sid, t: now }); if (gone) return;
  if (!watching) { watching = true; watch(); }
  await comeHome(); await flush(true); set('on'); on.greet();
}
function kick() { if (gone) return; gone = true; set('off'); at('online/' + me()).onDisconnect().cancel().catch(() => {}).then(() => db.goOffline()); on.kicked(); }
function watch() {
  const bad = () => {}, began = serverNow(), each = (ref, fn) => { ref.on('child_added', fn, bad); ref.on('child_changed', fn, bad); };
  at('online/' + me()).on('value', s => { const v = s.val(); if (gone) return; if (v && v.sid !== sid) kick(); else if (!v && state === 'on') at('online/' + me()).set({ sid, t: now }).catch(() => {}); }, bad); // 舊連線慢一步離開時，會誤刪掉
  each(at('people'), s => { if (s.key !== me()) on.person(s.key, s.val()); }); at('people').once('value').then(() => on.everyone()).catch(bad); each(at('pos'), s => { if (s.key !== me()) on.pos(s.key, s.val()); });
  at('online').on('value', s => on.online(Object.keys(s.val() || {}).filter(k => k !== me())), bad);
  at('jobs').on('value', s => on.jobs(s.val() || {}), bad);
  at('chat').limitToLast(40).on('child_added', s => { const m = s.val() || {}; on.chat(m, m.u === me(), !(m.t > began)); }, bad);
  at('stalls').on('value', s => on.stalls(s.val() || {}), () => on.stalls(null)); // null：資料庫還沒有攤位的規則
  at('shop').on('value', s => on.shop(s.val() || {}), () => on.shop(null)); // null：資料庫還沒有商店的規則
  each(at('mail/' + me()), s => on.mail(s.key, s.val() || {}));
  at('chat').orderByChild('t').endAt(began - WEEK).limitToFirst(50).once('value').then(s => { const old = {}; s.forEach(q => { old[q.key] = null; }); if (Object.keys(old).length) return at('chat').update(old); }).catch(bad); // 清掉一週前的聊天
}

/* ---------- 存檔：每幾秒一次。只有目前在線上的那台裝置可以寫 ---------- */
let dirty = false, timer = 0;
const pack = d => ({ d, sid, dev, t: now });
function save() { dirty = true; if (!timer && state === 'on') timer = setTimeout(flush, 3000); }
async function flush(force) {
  clearTimeout(timer); timer = 0; if (gone || !user || (!dirty && !force)) return; dirty = false;
  try { await at('users/' + me() + '/save').set(pack(on.data())); wrote = true; } catch (e) { dirty = true; if (force === true) throw e; if (!timer) timer = setTimeout(flush, 6000); }
}
addEventListener('visibilitychange', () => { if (document.hidden && dirty && state === 'on') flush(); });

/* ---------- 送出 ---------- */
const quiet = p => p.catch(() => {});
function send(type, d) {
  if (state !== 'on') return false;
  if (type === 'person') quiet(at('people/' + me()).set({ d: JSON.stringify(d), t: now }));
  if (type === 'pos') quiet(at('pos/' + me()).set(d));
  if (type === 'chat') quiet(at('chat').push({ u: me(), name: d.name, text: d.text, t: now }));
  if (type === 'wave') quiet(at(`mail/${d.to}/v_${me()}`).set({ k: 'wave', from: me(), name: d.name, t: now }));
  if (type === 'water') quiet(at(`mail/${d.to}/w${d.f}_${me()}`).set({ k: 'water', from: me(), name: d.name, n: d.f, t: now }));
  return true;
}
// 偷摘家人的作物：n 是第幾天，信的名字裡有日期，所以同一天只會有一封。用澆水那一種信來寄（n 從 1000 起），安全規則不用改
const steal = (to, { day, f, i, c, name }) => at(`mail/${to}/w${day}_${me()}`).set({ k: 'water', from: me(), name, n: day, f, i, c, t: now });
// 送東西：從背包拿走後的存檔和禮物同時寫進去。也用澆水那一種信來寄（n 從 100 萬起，每次不同），安全規則不用改
let giftNo = 0;
const give = (to, d, name) => { giftNo = Math.max(giftNo + 1, Math.floor(serverNow() / 1000)); const n = 1e6 + giftNo % 9e6; return at().update({ ...mySave(on.data()), [`mail/${to}/w${n}_${me()}`]: { k: 'water', from: me(), name, n, d, t: now } }); };
// 收下一封信：存檔和刪信同時成功，或同時失敗
const take = id => at().update({ ['users/' + me() + '/save']: pack(on.data()), [`mail/${me()}/${id}`]: null });
// 委託：扣錢後的存檔和委託同時寫進去
const hire = (w, job, data) => at().update({ ['users/' + me() + '/save']: pack(data), ['jobs/' + w]: { ...job, id: at('jobs').push().key, by: me(), start: now } });
// 攤位：上架、買走、收走。存檔和貨物同時寫進去；同一份貨兩個人搶，後到的會整個失敗，不會扣錢
const cell = (who, slot) => `stalls/${who}/${slot}`, mySave = data => ({ ['users/' + me() + '/save']: pack(data) });
const shelve = (slot, d, p) => at().update({ ...mySave(on.data()), [cell(me(), slot)]: { id: at('stalls').push().key, d, p, t: now } });
const claim = (who, slot, { id, d, p, t }, by, name, data) => at().update({ ...(data ? mySave(data) : {}), [cell(who, slot)]: { id, d, p, t, by, name } });
const clear = slot => at().update({ ...mySave(on.data()), [cell(me(), slot)]: null });
// 商店：b 第幾次補貨、n 大家一共買走幾個、q 這次買幾個。n 要剛好等於原本的加上 q，所以兩個人同時買，後到的會失敗
const buy = (key, b, had, q) => at('shop/' + key).set({ b, n: had + q, q, t: now });
// 拿走無主物件：用交易寫入，已經有人拿了就回傳 false。寫的格式跟商店一樣，安全規則不用改
const grab = async (key, b, name) => (await at('shop/' + key).transaction(old => old ? undefined : { b, n: 1, q: 1, t: now, u: me(), w: name }, undefined, false)).committed;
const ended = j => j.start + jobTime(j) <= serverNow();
const HOUR = 3600e3, hoursOf = j => Math.min(Math.floor((serverNow() - j.start) / HOUR), jobTime(j) / HOUR); // 已經做滿幾個小時
function settle(w, j, h = jobTime(j) / HOUR) { // 工錢寄給做事的人，材料寄給委託的人。提早上線就只算做滿的 h 小時：安全規則要 n 跟委託寫的一樣，所以實際的工錢寫在 got、退還的寫在 back
  const part = h * HOUR / jobTime(j), got = Math.round(j.pay * part), early = part < 1;
  const base = { from: j.by, name: j.byName, res: j.res, t: now };
  return at().update({ ['jobs/' + w]: null, [`mail/${w}/${j.id}`]: { ...base, k: 'pay', n: j.pay, ...(early ? { got } : {}) }, [`mail/${j.by}/${j.id}`]: { ...base, k: 'goods', from: w, name: j.name, n: j.n, x: Math.max(1, Math.round((j.x || 1) * part)), ...(early ? { h, back: j.pay - got } : {}) } });
}
async function comeHome() { // 自己上線：有做到一半的委託就中止。做滿的每 1 小時照算，一小時都沒滿就全部退錢
  const j = await read('jobs/' + me()); if (!j) return;
  try { const h = hoursOf(j); if (ended(j)) await settle(me(), j); else if (h > 0) { await settle(me(), j, h); on.stopped(j); } else { await at().update({ ['jobs/' + me()]: null, [`mail/${j.by}/${j.id}`]: { k: 'refund', from: me(), name: j.name, res: j.res, n: j.pay, t: now } }); on.stopped(j); } } catch (e) { /* 對方剛好先結算了 */ }
}
return { start, register, login, logout, join: async (name, family) => { await join(name, family); }, save, flush, send, steal, give, take, shelve, claim, clear, buy, grab, hire, settle, ended, why, cleanCode, cleanName, newCode: () => random(8), serverNow, jobTime, sid,
  get state() { return state; }, get gone() { return gone; }, get id() { return user && user.uid; }, get code() { return code; }, toLocal: t => t - offset };
})();

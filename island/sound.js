/* 音效：全部用程式合成，不用下載聲音檔。想調整大小聲，改 VOLUME 就好。 */
const SFX = (() => {
'use strict';
const VOLUME = .5, KEY = 'family-island-sound';
const NAMES = { sfx: L('動作音效'), nature: L('動物和大自然'), music: L('背景音樂') }; // 音量 0–100，50 是預設
let ctx = null, noiseBuf = null, bus = null, level = 1, last = {}, sea = null, rain = null, fires = {}, ember = {};
const vol = { sfx: 50, nature: 50, music: 50 }, buses = {};
try {
  const raw = localStorage.getItem(KEY);
  if (raw === 'off') for (const k in vol) vol[k] = 0; // 之前關掉音效的人，維持安靜
  else if (raw && raw !== 'on') { const d = JSON.parse(raw); for (const k in vol) if (d && Number.isFinite(d[k])) vol[k] = Math.max(0, Math.min(100, d[k])); }
} catch (e) { /* 無法讀取設定就用預設音量 */ }
const silent = () => !Object.values(vol).some(Boolean);
// iPhone 的靜音鍵會把網頁的聲音一起關掉。告訴它這是「播放」類的聲音就不會；iOS 16 以前沒有這個設定，改成循環播放一段無聲的音檔
let hush = null;
function session() {
  const on = !silent();
  try { if (navigator.audioSession) { navigator.audioSession.type = on ? 'playback' : 'auto'; return; } } catch (e) { return; }
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return;
  if (!hush) {
    const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), put = (at, s) => { for (let i = 0; i < 4; i++) b[at + i] = s.charCodeAt(i); };
    put(0, 'RIFF'); v.setUint32(4, 36 + n, true); put(8, 'WAVE'); put(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, 'data'); v.setUint32(40, n, true);
    hush = document.createElement('audio'); hush.loop = true; hush.setAttribute('playsinline', ''); hush.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  if (!on || document.hidden) hush.pause(); else if (hush.paused) hush.play().catch(() => { /* 下次點畫面再試 */ });
}
function wake() { // 瀏覽器規定要先點過畫面才能發出聲音
  session(); if (silent()) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  if (!ctx) {
    ctx = new AC(); const out = ctx.createGain(), soft = ctx.createDynamicsCompressor(); out.gain.value = VOLUME; out.connect(soft); soft.connect(ctx.destination);
    for (const k in vol) { buses[k] = ctx.createGain(); buses[k].gain.value = vol[k] / 50; buses[k].connect(out); } bus = buses.sfx;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startSea(); wave(); startRain(); startFire(); startMusic();
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => { /* 下次點畫面再試 */ });
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, wake, true); // iPhone 只認 touchend 和 click
document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) { ctx.suspend().catch(() => { /* 沒關係 */ }); session(); } else if (ctx.state === 'interrupted') ctx.suspend().catch(() => { /* 沒關係 */ }).then(wake); else wake(); } }); // 切到別的畫面就安靜
function startSea() { // 海浪：一段雜訊慢慢變大變小，音量由離海多遠決定
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), swell = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
  sea = ctx.createGain(); sea.gain.value = 0; s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; swell.gain.value = .55; lfo.frequency.value = .12; depth.gain.value = .4;
  lfo.connect(depth); depth.connect(swell.gain); s.connect(f); f.connect(swell); swell.connect(sea); sea.connect(buses.nature); s.start(); lfo.start();
}
let surf = 0;
function setSea(v) { surf = v; if (sea) sea.gain.setTargetAtTime(v * .16, ctx.currentTime, 1.2); }
// 一道一道打上來的浪：低沉的浪先推近，碎開時變亮，再沙沙地退回去。手機喇叭播不出太低的聲音，所以主要放在中高音
function wave() {
  setTimeout(wave, 4200 + Math.random() * 3200); if (surf < .04 || !ready('nature')) return;
  const t = ctx.currentTime + .05, v = surf * (.7 + Math.random() * .6), up = 1.5 + Math.random() * .7;
  const layer = (type, f0, f1, f2, q, loud, peak, end) => {
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + peak); f.frequency.exponentialRampToValueAtTime(f2, t + end);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(.0002, loud * v), t + peak); a.gain.exponentialRampToValueAtTime(.0001, t + end);
    n.connect(f); f.connect(a); a.connect(buses.nature); n.start(t, Math.random() * 4); n.stop(t + end + .05);
  };
  layer('bandpass', 260, 900, 380, .6, .42, up, up + 3); layer('highpass', 3600, 1900, 4200, .4, .085, up + .35, up + 3.8);
}

function startRain() { // 雨聲：細的是小雨，加上低沉的是大雨
  const make = (type, freq, top) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f2.type = 'lowpass'; f2.frequency.value = top; v.gain.value = 0; s.connect(f); f.connect(f2); f2.connect(v); v.connect(buses.nature); s.start(0, Math.random() * 4); return v.gain; };
  rain = [make('highpass', 1600, 6500), make('lowpass', 1100, 1100)];
}
function setRain(light, heavy) { if (rain) [light * .035 + heavy * .075, heavy * .11].forEach((v, i) => rain[i].setTargetAtTime(v, ctx.currentTime, 1.5)); }

// 火：一直有的燃燒聲，加上木頭偶爾爆開的聲音。音量是 0–1，離火越近越大
// camp 營火：明亮、劈啪多。hearth 壁爐：悶一點、慢一點。forge 熔煉爐：呼、呼地送風，鍋子咕嚕咕嚕
const FIRES = { camp: { freq: 320, q: .5, sway: 2.3, deep: .25, loud: .16, pops: .42 }, hearth: { freq: 230, q: .7, sway: .8, deep: .3, loud: .2, pops: .2 }, forge: { freq: 420, q: .9, sway: .3, deep: .55, loud: .15, pops: .3 } };
function startFire() {
  for (const k in FIRES) {
    const d = FIRES[k], s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), sway = ctx.createGain(), lfo = ctx.createOscillator(), deep = ctx.createGain(), v = fires[k] = ctx.createGain(); v.gain.value = 0;
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = d.freq; f.Q.value = d.q; sway.gain.value = .7; lfo.frequency.value = d.sway; deep.gain.value = d.deep;
    lfo.connect(deep); deep.connect(sway.gain); s.connect(f); f.connect(sway); sway.connect(v); v.connect(buses.nature); s.start(0, Math.random() * 4); lfo.start();
  }
  setInterval(() => { for (const k in FIRES) pop(k); }, 130);
}
function setFire(v) { ember = v; for (const k in fires) fires[k].gain.setTargetAtTime((v[k] || 0) * FIRES[k].loud, ctx.currentTime, .4); }
function pop(k) { // 一下一下的聲音，間隔不固定才像真的
  const v = ember[k] || 0; if (v < .03 || !ready('nature') || Math.random() > FIRES[k].pops) return;
  bus = buses.nature; level = v; const big = Math.random() < .15, n = big ? 3 : 1 + Math.floor(Math.random() * 2);
  if (k === 'camp') { for (let i = 0; i < n; i++) hiss(big ? .05 : .018, { freq: 1400 + Math.random() * 3600, q: 1.6, vol: big ? .5 : .28 + Math.random() * .2, at: i * (.02 + Math.random() * .05) }); if (big) tone(190, .07, { to: 80, vol: .16 }); }
  else if (k === 'hearth') { for (let i = 0; i < n; i++) hiss(big ? .07 : .03, { freq: 700 + Math.random() * 1100, q: 1.3, vol: big ? .42 : .22 + Math.random() * .14, at: i * (.04 + Math.random() * .08) }); if (big) { tone(150, .12, { to: 85, vol: .18 }); hiss(.5, { freq: 900, to: 400, q: .6, vol: .07, at: .1 }); } }
  else { const f = 240 + Math.random() * 200; tone(f, .07, { to: f * 1.7, type: 'sine', vol: .07 + Math.random() * .05 }); if (big) hiss(.03, { freq: 2600, q: 2, vol: .16, at: .06 }); }
  bus = buses.sfx; level = 1;
}

/* ---------- 背景音樂：島上是慢慢的搖籃曲，白天和晚上不一樣；金字塔裡是另一首 ---------- */
// 一段八小節。chords 是和弦，tune 是每小節的旋律 [第幾拍, 音高]，60 是中央 C
const CHORDS = { C: [48, 55, 64, 67], Am: [45, 52, 60, 67], F: [41, 53, 60, 64], G: [43, 55, 59, 62], Em: [40, 52, 59, 67] };
const PART_A = { chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'], tune: [[[0, 76], [2, 79]], [[0, 76], [1.5, 74], [2, 72]], [[0, 69], [2, 72]], [[0, 74]], [[0, 76], [2, 79]], [[0, 81], [2, 79]], [[0, 76], [1.5, 74], [2, 69]], [[0, 72]]] };
const PART_B = { chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'], tune: [[[0, 81], [2, 79]], [[0, 74], [2, 79]], [[0, 76], [2, 71]], [[0, 72], [2, 76]], [[0, 69], [1, 72], [2, 76]], [[0, 74], [2, 71]], [[0, 72]], []] };
const REST = { chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'], tune: [[], [], [], [], [], [], [], []] };
const SONG = [PART_A, PART_A, PART_B, PART_A, REST], hz = n => 440 * 2 ** ((n - 69) / 12);
// 金字塔：同一個低音一直鋪著，笛子慢慢吹，豎琴一顆一顆撥。pad 是鋪底的音，harp 是撥的音
const SAND = { D: { pad: [50, 57, 62], harp: [62, 69, 74, 78] }, G: { pad: [50, 55, 62], harp: [62, 67, 74, 79] }, E: { pad: [51, 58, 63], harp: [63, 67, 70, 75] }, C: { pad: [48, 55, 63], harp: [60, 67, 72, 75] } };
const TOMB = [
  { chords: 'DDEDGCED', tune: [[[0, 74], [3, 75]], [[0, 78], [2, 75], [3, 74]], [[0, 75], [2, 72]], [[0, 74]], [[0, 79], [2.5, 78]], [[0, 75], [2, 72]], [[0, 70], [1.5, 72], [3, 75]], [[0, 74]]] },
  { chords: 'DDGDDDED', tune: [[], [], [], [], [], [], [], []] },
  { chords: 'GDCDGDED', tune: [[[0, 79], [2, 82]], [[0, 81], [1.5, 79], [2.5, 78]], [[0, 79], [2, 75]], [[0, 74]], [[0, 79], [3, 78]], [[0, 81], [2, 78]], [[0, 75], [1, 79], [2.5, 75]], [[0, 74]]] },
  { chords: 'DDDEDDDD', tune: [[], [], [[2, 69]], [[0, 70], [2, 67]], [[0, 69]], [], [], []] },
];
// 兩首各有自己的音量，換的時候一首慢慢淡出、另一首慢慢淡入
let song = 'isle'; const songs = {};
function startMusic() {
  const echo = ctx.createConvolver(), wet = ctx.createGain(), n = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(2, n, ctx.sampleRate); // 房間的迴音，聽起來比較柔和
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  echo.buffer = b; wet.gain.value = .5; echo.connect(wet); wet.connect(buses.music);
  for (const k of ['isle', 'tower']) { const room = ctx.createGain(), warm = ctx.createBiquadFilter(); room.gain.value = k === song ? 1 : 0; warm.type = 'lowpass'; warm.frequency.value = 900; warm.connect(room); room.connect(buses.music); room.connect(echo); songs[k] = { room, warm, next: 0, bar: 0, quiet: 0 }; }
  setInterval(playMusic, 400);
}
function setSong(k) {
  if (k === song) return; const old = songs[song], now = songs[k]; song = k; if (!now) return; const t = ctx.currentTime;
  old.room.gain.cancelScheduledValues(t); old.room.gain.setTargetAtTime(0, t, 1.3); old.quiet = t + 6; // 舊的還會再彈一下，等聽不到了才停
  now.room.gain.cancelScheduledValues(t); now.room.gain.setTargetAtTime(1, t + 1.5, 1.6); if (now.next < t) { now.bar = 0; now.next = t + 1.5; }
}
function note(n, t, dur, v, attack, to, type = 'sine') { const g = ctx.createGain(), o = ctx.createOscillator(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.setTargetAtTime(0, t + attack, (dur - attack) / 4); o.type = type; o.frequency.value = hz(n); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + .3); return o; }
function flute(n, t, dur, to) { // 笛子：慢慢吹響，後面帶一點抖音和氣音
  const o = note(n, t, dur, .05, .35, to, 'triangle'), l = ctx.createOscillator(), d = ctx.createGain(), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); l.frequency.value = 4.6; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(hz(n) * .006, t + 1.2); l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + dur + .3);
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = hz(n) * 2; f.Q.value = 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.011, t + .25); g.gain.setTargetAtTime(0, t + .3, dur / 5); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + Math.min(dur, 3.5));
}
const BARS = {
  isle({ room, warm }, at, bar) {
    const night = CLOCK.night(), beat = night ? 1.3 : 1.05, key = night ? -5 : 0, part = SONG[Math.floor(bar / 8) % SONG.length], i = bar % 8, chord = CHORDS[part.chords[i]];
    chord.forEach(n => note(n + key, at, beat * 5.2, .045, beat * 1.3, warm, 'triangle'));
    if (!night) [1, 2, 3].forEach(b => note(chord[b] + 12, at + (b + .5) * beat, 1.8, .014, .02, room));
    if (!(night && i % 2 && Math.random() < .5)) part.tune[i].forEach(([b, n]) => { const t = at + b * beat; note(n + key, t, 3.2, .07, .03, room); note(n + key + 12, t, 1.4, .012, .02, room); });
    return beat * 4;
  },
  tower({ room, warm }, at, bar) {
    const beat = 1.35, part = TOMB[Math.floor(bar / 8) % TOMB.length], i = bar % 8, { pad, harp } = SAND[part.chords[i]];
    pad.forEach(n => note(n, at, beat * 5.4, .055, beat * 1.5, warm, 'triangle'));
    [[.5, 0], [1, 1], [1.5, 2], [2.5, 3], [3, 2]].forEach(([b, j]) => { if (Math.random() < .2) return; const t = at + b * beat + Math.random() * .03; note(harp[j], t, 2.6, .026, .012, room); note(harp[j] + 12, t, .9, .006, .008, room); });
    part.tune[i].forEach(([b, n], j, all) => flute(n, at + b * beat, ((j + 1 < all.length ? all[j + 1][0] : 4) - b) * beat + 1.2, room));
    return beat * 4;
  },
};
function playMusic() { // 提早一點排好下一小節，才不會斷掉
  if (!vol.music || ctx.state !== 'running') return; const now = ctx.currentTime;
  for (const k in songs) { const q = songs[k]; if (k !== song && now > q.quiet) continue; if (q.next < now) q.next = now + .3; while (q.next < now + 1.5) q.next += BARS[k](q, q.next, q.bar++); }
}
function env(loud, at, dur) { const v = ctx.createGain(), t = ctx.currentTime + at; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(Math.max(.0002, loud * level), t + Math.min(.012, dur / 4)); v.gain.exponentialRampToValueAtTime(.0001, t + dur); v.connect(bus); return [v, t]; }
function tone(freq, dur, { to = freq, type = 'triangle', vol = .3, at = 0 } = {}) { const [v, t] = env(vol, at, dur), o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); o.connect(v); o.start(t); o.stop(t + dur + .02); }
function hiss(dur, { freq = 1200, to = freq, q = 1, vol = .3, at = 0, type = 'bandpass' } = {}) { const [v, t] = env(vol, at, dur), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); s.connect(f); f.connect(v); s.start(t, Math.random() * .4); s.stop(t + dur + .02); }
function cry(curve, throat, loud, shake) { // 動物的叫聲：curve 是 [秒, 音高]，throat 是喉嚨的共鳴，shake 是抖音
  const dur = curve[curve.length - 1][0], [v, t] = env(loud, 0, dur + .1), o = ctx.createOscillator(); o.type = 'sawtooth'; v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(loud * level, t + .08); v.gain.setValueAtTime(loud * level, t + dur * .6); v.gain.linearRampToValueAtTime(.0001, t + dur);
  curve.forEach(([at, f], i) => i ? o.frequency.linearRampToValueAtTime(f, t + at) : o.frequency.setValueAtTime(f, t));
  for (const f of throat) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.2; o.connect(b); b.connect(v); }
  if (shake) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = shake; d.gain.value = curve[0][1] * .06; l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + dur); }
  o.start(t); o.stop(t + dur + .02);
}
const notes = (list, gap, o) => list.forEach((f, i) => tone(f, (o && o.dur) || .18, { vol: .2, ...o, at: i * gap }));
const LIST = {
  click: () => tone(620, .05, { to: 480, vol: .1 }),
  step: () => hiss(.05, { freq: 700, vol: .021 }), stepSand: () => hiss(.08, { freq: 2200, vol: .015 }), stepWood: () => tone(170, .06, { to: 120, vol: .039 }),
  sow: () => [0, .07, .14, .21].forEach((at, i) => { hiss(.05, { freq: 2600 - i * 300, q: 3, vol: .22, at }); tone(300 + i * 30, .05, { to: 200, vol: .1, at }); }),
  water: () => { hiss(.7, { freq: 3200, to: 1800, vol: .2 }); for (let i = 0; i < 7; i++) tone(900 + Math.random() * 900, .06, { to: 1500, type: 'sine', vol: .07, at: i * .09 }); },
  harvest: () => { hiss(.12, { freq: 900, to: 2400, vol: .3 }); tone(260, .1, { to: 520, vol: .25, at: .05 }); notes([523, 659, 784], .07, { dur: .14, at: .12 }); },
  sparkle: () => notes([1047, 1319, 1568, 2093, 2637], .07, { type: 'sine', dur: .3, vol: .16 }),
  chop: () => { hiss(.07, { freq: 1500, q: .8, vol: .5 }); tone(210, .12, { to: 90, type: 'square', vol: .16 }); },
  treeFall: () => { hiss(.6, { freq: 500, to: 1800, vol: .22 }); tone(120, .3, { to: 50, vol: .4, at: .4 }); },
  mine: () => { tone(1900 + Math.random() * 300, .14, { to: 1500, type: 'square', vol: .09 }); tone(2900, .2, { to: 2700, type: 'sine', vol: .08 }); hiss(.06, { freq: 3500, vol: .3 }); },
  rockBreak: () => { for (let i = 0; i < 5; i++) hiss(.08, { freq: 500 + Math.random() * 900, vol: .4, at: i * .05 }); tone(100, .2, { to: 50, vol: .3 }); },
  toolBreak: () => { hiss(.09, { freq: 2600, to: 700, q: .7, vol: .6 }); tone(420, .16, { to: 70, type: 'square', vol: .2 }); [[.14, 1750], [.26, 1320], [.35, 980], [.42, 760]].forEach(([at, f]) => { tone(f, .13, { to: f * .8, type: 'square', vol: .08, at }); hiss(.04, { freq: 3200, vol: .2, at }); }); tone(130, .3, { to: 55, vol: .35, at: .46 }); },
  dig: () => { hiss(.18, { freq: 1100, to: 2600, vol: .35 }); hiss(.12, { freq: 800, vol: .25, at: .2 }); },
  pickup: () => notes([660, 990], .06, { dur: .1 }),
  coin: () => notes([988, 1319], .07, { type: 'square', dur: .2, vol: .09 }),
  buy: () => { tone(440, .07, { vol: .2 }); notes([784, 1175], .08, { type: 'square', dur: .14, vol: .07, at: 0 }); },
  piano: () => { const s = [[523, 659, 784, 1047, 784, 659, 523], [659, 587, 523, 587, 659, 659, 659], [392, 440, 494, 523, 659, 587, 523]][Math.floor(Math.random() * 3)]; notes(s, .22, { type: 'triangle', dur: .6, vol: .2 }); },
  door: () => notes([1319, 1047], .16, { type: 'sine', dur: .5, vol: .16 }),
  craft: () => { [0, .16, .32].forEach(at => { tone(320, .07, { to: 180, type: 'square', vol: .13, at }); hiss(.05, { freq: 2000, vol: .25, at }); }); tone(880, .25, { type: 'sine', vol: .18, at: .5 }); },
  place: () => { tone(180, .12, { to: 90, vol: .4 }); hiss(.08, { freq: 600, vol: .25 }); },
  build: () => { [0, .15, .3, .45].forEach(at => { tone(260, .08, { to: 130, type: 'square', vol: .13, at }); hiss(.05, { freq: 1600, vol: .28, at }); }); },
  sizzle: () => { hiss(1.1, { freq: 5200, to: 3200, q: .7, vol: .22 }); for (let i = 0; i < 6; i++) hiss(.03, { freq: 3000 + Math.random() * 2000, vol: .3, at: i * .13 + Math.random() * .08 }); notes([659, 880], .1, { type: 'sine', dur: .25, vol: .14, at: 0 }); },
  sit: () => { tone(240, .1, { to: 170, vol: .16 }); tone(190, .12, { to: 150, vol: .14, at: .08 }); },
  cast: () => { hiss(.28, { freq: 900, to: 3600, vol: .22 }); hiss(.18, { freq: 1500, to: 600, vol: .3, at: .35 }); tone(500, .12, { to: 900, type: 'sine', vol: .14, at: .37 }); },
  tug: () => { hiss(.25, { freq: 1800, to: 900, vol: .09 }); tone(300, .08, { to: 220, type: 'sine', vol: .05 }); },
  munch: () => { hiss(.05, { freq: 1700, q: 2, vol: .16 }); tone(330 + Math.random() * 120, .05, { to: 210, type: 'sine', vol: .1 }); },
  bite: () => { hiss(.2, { freq: 1200, to: 500, vol: .4 }); notes([880, 1175], .09, { type: 'square', dur: .1, vol: .11 }); },
  reel: () => { for (let i = 0; i < 6; i++) hiss(.03, { freq: 3000, q: 5, vol: .3, at: i * .045 }); hiss(.25, { freq: 700, to: 2000, vol: .35, at: .25 }); notes([659, 784, 1047], .08, { dur: .2 }); },
  splash: () => { hiss(.22, { freq: 2600, to: 900, vol: .3 }); tone(1319, .12, { to: 1760, type: 'sine', vol: .12, at: .06 }); },
  fail: () => notes([330, 247], .13, { dur: .2, vol: .18 }),
  done: () => notes([523, 659, 784, 1047], .1, { dur: .3, vol: .22 }),
  cow: () => cry([[0, 125], [.25, 175], [.7, 165], [1.2, 110]], [450, 1000], .3), sheep: () => cry([[0, 390], [.15, 440], [.7, 370]], [900, 1700], .26, 9),
  chicken: () => [0, .16, .32].forEach((at, i) => { const f = i === 2 ? 760 : 560; tone(f, i === 2 ? .22 : .09, { to: f * (i === 2 ? .7 : .85), type: 'square', vol: .07, at }); hiss(.05, { freq: 1800, q: 2, vol: .08, at }); }),
  pig: () => [0, .16].forEach(at => { hiss(.12, { freq: 380, q: 4, vol: .6, at }); tone(130, .12, { type: 'sawtooth', vol: .1, at }); }),
  kangaroo: () => { tone(95, .12, { to: 55, vol: .4 }); hiss(.07, { freq: 420, vol: .3 }); [.22, .38].forEach(at => hiss(.09, { freq: 900, to: 500, q: 3, vol: .3, at })); },
  camel: () => { tone(150, .5, { to: 95, type: 'sawtooth', vol: .16 }); tone(120, .6, { to: 80, type: 'sawtooth', vol: .14, at: .42 }); hiss(.3, { freq: 380, vol: .12, at: .1 }); },
  kiwi: () => { for (let i = 0; i < 5; i++) tone(1500 + i * 60, .3, { to: 2500 + i * 70, type: 'sine', vol: .08, at: i * .42 }); },
  // 大自然
  thunder: () => { hiss(3.2, { freq: 900, to: 70, q: .5, type: 'lowpass', vol: .5 }); [.35, .9, 1.7].forEach((at, i) => hiss(1.8 - i * .2, { freq: 260 - i * 40, to: 60, q: .5, type: 'lowpass', vol: .5 - i * .1, at })); },
  bird: () => { const f = 2300 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone(f, .11, { to: f * (i % 2 ? .8 : 1.3), type: 'sine', vol: .07, at: i * .16 }); },
  dove: () => [0, .32, .8].forEach((at, i) => tone(430, i === 1 ? .4 : .25, { to: i === 1 ? 500 : 410, type: 'sine', vol: .1, at })),
  gull: () => [0, .34, .62].forEach((at, i) => tone(1250 - i * 90, .26, { to: 820, vol: .06, at })),
  cricket: () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) tone(4300, .035, { type: 'sine', vol: .035, at: j * .55 + i * .055 }); },
  frog: () => [0, .3, .75].forEach(at => { for (let i = 0; i < 4; i++) tone(210, .035, { to: 270, type: 'square', vol: .045, at: at + i * .04 }); }),
  owl: () => [[0, .2], [.35, .2], [.7, .6]].forEach(([at, d]) => tone(370, d, { to: 340, type: 'sine', vol: .11, at })),
  bat: () => { for (let i = 0; i < 5; i++) tone(5200 + Math.random() * 900, .04, { to: 3900, type: 'sine', vol: .035, at: i * .09 }); },
  kraken: () => { tone(82, 1.6, { to: 46, type: 'sawtooth', vol: .16 }); tone(61, 1.9, { to: 38, vol: .3, at: .25 }); hiss(1.6, { freq: 500, to: 120, q: .6, type: 'lowpass', vol: .4, at: .1 }); },
};
const GAP = { click: 30, munch: 70, step: 120, stepSand: 120, stepWood: 120 }; // 同一種聲音最短間隔（毫秒）
const ready = k => vol[k] > 0 && ctx && ctx.state === 'running' && !document.hidden;
function play(name, loud = 1, on = 'sfx') {
  if (!ready(on) || !LIST[name]) return false;
  const t = performance.now(), id = on + name; if (t - (last[id] || -1e9) < (GAP[name] || 60)) return false; last[id] = t;
  bus = buses[on]; level = loud; LIST[name](); bus = buses.sfx; level = 1; return true;
}
function voice(who, text) { // 村民說話的咕噥聲：每個人的音高不一樣
  if (!ready('sfx')) return;
  let h = 7; for (const ch of who) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const base = 190 + h % 9 * 42, n = Math.min(9, 3 + Math.floor(text.length / 5));
  for (let i = 0; i < n; i++) { const f = base * (1 + ((text.charCodeAt(i % text.length) || 0) % 7) * .06); tone(f, .075, { to: f * (i === n - 1 ? .85 : 1.08), type: h % 2 ? 'triangle' : 'square', vol: h % 2 ? .2 : .055, at: i * .085 }); }
}
function setVolume(k, v) {
  vol[k] = v; try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch (e) { /* 這次有效，下次再設定 */ }
  wake(); if (ctx) buses[k].gain.setTargetAtTime(v / 50, ctx.currentTime, .05);
}
return { play, voice, setFire, setSong, setSea, setRain, setVolume, volume: k => vol[k], silent, NAMES, LIST, state: () => ctx ? ctx.state : 'none' };
})();

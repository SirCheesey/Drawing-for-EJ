// Web Audio: Kenney CC0 samples + synth blips, chiptune loop, and the coach voice.
import { settings } from './state.js';

const BASE = import.meta.env.BASE_URL;
const SAMPLES = ['win', 'unlock', 'chime', 'land', 'bonk', 'pop', 'ding', 'stuck', 'star', 'jump', 'nope'];
let AC = null, mGain, sGain, mTimer = null, mStep = 0, mNext = 0;
const buf = {};
let canMusic = () => true;
export const setMusicGate = (fn) => { canMusic = fn; };

async function loadSamples() {
  await Promise.all(SAMPLES.map(async (k) => {
    try {
      const r = await fetch(`${BASE}media/sfx/${k}.mp3`);
      const ab = await r.arrayBuffer();
      buf[k] = await new Promise((ok, no) => AC.decodeAudioData(ab, ok, no));
    } catch (e) { /* synth fallback */ }
  }));
}

export function audioOn() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const m = AC.createGain(); m.gain.value = 0.9; m.connect(AC.destination);
      mGain = AC.createGain(); mGain.connect(m);
      sGain = AC.createGain(); sGain.connect(m);
      applyGains(); loadSamples();
    } catch (e) { AC = null; return; }
  }
  if (AC.state !== 'running') AC.resume().catch(() => {});
  if (settings.music && canMusic()) musicStart();
}
export function applyGains() {
  if (AC) { mGain.gain.value = settings.music ? 0.8 : 0; sGain.gain.value = settings.sfx ? 1 : 0; }
  if (!settings.music) musicStop(); else if (AC && canMusic()) musicStart();
}
export function suspend(hidden) {
  if (!AC) return;
  if (hidden) AC.suspend().catch(() => {}); else AC.resume().catch(() => {});
}

function note(f, t, d, type, v, f2, dest) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(dest || sGain); o.start(t); o.stop(t + d + 0.05);
}
function play(k, vol = 1, rate = 1) {
  if (!AC || !buf[k]) return false;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = buf[k]; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g); g.connect(sGain); s.start();
  return true;
}
const now = () => (AC ? AC.currentTime : 0);
const vary = () => 0.92 + Math.random() * 0.16;

export const sfx = {
  boing() { const t = now(); note(160, t, 0.32, 'sine', 0.4, 560); note(320, t, 0.2, 'triangle', 0.12, 900); },
  flip() { note(480, now(), 0.18, 'triangle', 0.15, 1300); },
  count(k) { note([0, 784, 988, 1175, 1397][Math.min(4, k)], now(), 0.3, 'triangle', 0.18); },
  land() { if (!play('land', 0.9, vary())) note(120, now(), 0.14, 'sine', 0.35, 60); },
  sparkle(n) { const t = now(); [1047, 1319, 1568, 2093].slice(0, Math.min(4, n + 1)).forEach((f, i) => note(f, t + i * 0.07, 0.28, 'triangle', 0.14)); },
  star() { if (!play('star', 0.5, vary())) this.sparkle(1); },
  bonk() { if (!play('bonk', 1)) { const t = now(); note(260, t, 0.22, 'square', 0.07, 120); note(140, t, 0.25, 'sine', 0.28, 80); } },
  nope() { if (!play('nope', 0.7)) this.bonk(); },
  cheer() { if (!play('win', 0.8)) { const t = now(); [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, t + i * 0.1, 0.3, 'square', 0.06)); } },
  unlock() { if (!play('unlock', 0.8)) this.cheer(); },
  stuck() { if (!play('stuck', 0.8)) this.sparkle(3); },
  pop() { if (!play('pop', 0.9, vary())) note(700, now(), 0.1, 'sine', 0.2, 1100); },
  ding() { if (!play('ding', 0.8)) { const t = now(); note(1319, t, 0.25, 'sine', 0.2); note(1760, t + 0.08, 0.3, 'sine', 0.15); } },
  whoosh() { note(300, now(), 0.25, 'sawtooth', 0.05, 1200); },
  chime() { if (!play('chime', 0.8)) { const t = now(); [988, 784, 988].forEach((f, i) => note(f, t + i * 0.28, 0.7, 'sine', 0.2)); } },
};

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [76, 79, 81, 79, 76, 0, 72, 74, 76, 0, 69, 72, 76, 74, 72, 0, 81, 79, 77, 81, 84, 0, 81, 79, 79, 0, 74, 76, 79, 71, 74, 0];
const MEL2 = [72, 74, 76, 79, 81, 79, 76, 0, 72, 0, 76, 0, 81, 79, 76, 74, 77, 0, 81, 0, 84, 81, 79, 77, 79, 76, 74, 0, 71, 74, 79, 0];
const BASS = [48, 45, 41, 43];
function musicTick() {
  if (!AC || AC.state !== 'running') return;
  const sp = 60 / 118 / 2;
  if (mNext < AC.currentTime) mNext = AC.currentTime + 0.05;
  while (mNext < AC.currentTime + 0.3) {
    const i = mStep % 32, bar = i >> 3, mel = (mStep >> 5) % 2 ? MEL2 : MEL;
    if (mel[i]) note(midi(mel[i]), mNext, sp * 0.9, 'square', 0.026, 0, mGain);
    if (i % 2 === 0) note(midi(BASS[bar] + (i % 4 === 2 ? 12 : 0)), mNext, sp * 1.6, 'triangle', 0.1, 0, mGain);
    if (i % 4 === 2) note(5200, mNext, 0.04, 'square', 0.01, 0, mGain);
    mStep++; mNext += sp;
  }
}
export function musicStart() { if (!mTimer && settings.music) mTimer = setInterval(musicTick, 90); }
export function musicStop() { clearInterval(mTimer); mTimer = null; }

let voices = [];
function pickVoice() { try { voices = speechSynthesis.getVoices(); } catch (e) { /* none */ } }
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { /* none */ }
export function say(t, keep) {
  if (!settings.voice || !('speechSynthesis' in window)) return;
  try {
    if (!keep) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    const v = voices.find((v) => /Samantha|Karen|Moira|Google US English/.test(v.name)) || voices.find((v) => /^en/i.test(v.lang));
    if (v) u.voice = v;
    u.rate = 1.02; u.pitch = 1.2;
    speechSynthesis.speak(u);
  } catch (e) { /* no voice */ }
}
export function hush() { try { speechSynthesis.cancel(); } catch (e) { /* none */ } }
export const NUM = ['zero', 'One!', 'Two!', 'Three!', 'Four!'];
export const NW = ['zero', 'one', 'two', 'three', 'four'];
export const PRAISE = ['Awesome!', 'You stuck it!', 'Amazing!', 'So cool!', 'Wow!', 'Great flip!'];

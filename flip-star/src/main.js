// Flip Star — PixiJS edition. Boots Pixi, wires the DOM screens, timer and grown-up gate.
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import { Application } from 'pixi.js';
import { registerSW } from 'virtual:pwa-register';
import { $, $$, ctx } from './ctx.js';
import { kid, settings, prog, T, LV, store, today, totalStars, unlocked, rnd, ACC_REQ, saveSettings, nm, SKIN, HAIRC, SHIRT, PANTS } from './state.js';
import { loadAssets } from './assets.js';
import { audioOn, applyGains, sfx, say, hush, musicStart, musicStop, suspend, setMusicGate } from './audio.js';
import { initGame, startFree, startLevel, go, isFree, gameFrame, gameTap, replay, nextLevel } from './game.js';
import { Home, Dress, Rest, MapBg } from './scenes.js';
import { ICONS, STAR, WICON, LOCK } from './icons.js';
import { thumb } from './thumbs.js';

registerSW({ immediate: true });

const app = new Application();
await app.init({
  resizeTo: window, backgroundColor: 0x14a39b, antialias: true,
  resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, preference: 'webgl',
});
ctx.app = app;
$('#stage').appendChild(app.canvas);
await Promise.all([loadAssets(app.renderer), document.fonts?.load('800 40px "Baloo 2"').catch(() => {})]);

const scenes = {
  home: new Home(app, $('#heroBox')),
  dress: new Dress(app, $('#dressBox')),
  game: initGame(app),
  rest: new Rest(),
  map: new MapBg(app),
};
for (const k in scenes) { scenes[k].visible = false; app.stage.addChild(scenes[k]); }
scenes.home.visible = true;
setMusicGate(() => ctx.scr !== 'rest');

/* ---------- screens ---------- */
function show(id) {
  ctx.scr = id;
  $$('.screen').forEach((e) => e.classList.toggle('on', e.id === id));
  for (const k in scenes) scenes[k].visible = k === id;
  if (id === 'rest') { musicStop(); hush(); } else musicStart();
  if (id === 'map') renderMap();
}
ctx.show = show;

/* ---------- sound button ---------- */
function applySound() {
  applyGains();
  $('#musicBtn').innerHTML = `<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 9h4l5-4v14l-5-4H3z"/>${settings.music ? '<path d="M15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' : '<path d="M15 9l6 6M21 9l-6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'}</svg>`;
  $('#tMusic').classList.toggle('on', settings.music); $('#tSfx').classList.toggle('on', settings.sfx);
  $('#tVoice').classList.toggle('on', settings.voice); $('#tUnlock').classList.toggle('on', settings.unlockAll);
}

/* ---------- input on the Pixi scenes ---------- */
const tapOn = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); audioOn(); fn(e); });
tapOn($('#heroBox'), () => scenes.home.tap());
tapOn($('#dressBox'), () => { sfx.boing(); scenes.dress.flip(); });
tapOn($('#gameTouch'), (e) => gameTap(e.clientX, e.clientY));

/* ---------- game buttons ---------- */
$('#goBtn').addEventListener('click', () => { audioOn(); sfx.pop(); go(); });
$('#backBtn').addEventListener('click', () => { sfx.pop(); hush(); show(isFree() ? 'home' : 'map'); });
$('#wMap').addEventListener('click', () => { sfx.pop(); show('map'); });
$('#wAgain').addEventListener('click', () => { sfx.pop(); replay(); });
$('#wNext').addEventListener('click', () => { sfx.pop(); nextLevel(); });

/* ---------- dress up ---------- */
const CATS = [{ k: 'skin', n: 6, pal: SKIN, l: 'Skin' }, { k: 'hair', n: 5, l: 'Hair style' }, { k: 'hairC', n: 6, pal: HAIRC, l: 'Hair color' }, { k: 'shirt', n: 8, pal: SHIRT, l: 'Shirt' }, { k: 'pants', n: 6, pal: PANTS, l: 'Pants' }, { k: 'acc', n: 8, l: 'Hats and gear' }];
let cat = 0;
function renderDress() {
  $('#cats').innerHTML = CATS.map((C, i) => `<button class="cat${i === cat ? ' on' : ''}" data-c="${i}" aria-label="${C.l}">${ICONS[C.k]}</button>`).join('');
  const C = CATS[cat], tot = totalStars();
  $('#opts').innerHTML = Array.from({ length: C.n }, (_, i) => {
    const lock = C.k === 'acc' && tot < ACC_REQ[i];
    return `<button class="opt${kid[C.k] === i ? ' on' : ''}${lock ? ' locked' : ''}" data-v="${i}" aria-label="${C.l} ${i + 1}${lock ? ' locked' : ''}" ${C.pal ? `style="--c:${C.pal[i]}"` : ''}>${lock ? `<span class="lk">${LOCK}${ACC_REQ[i]}★</span>` : ''}</button>`;
  }).join('');
  if (!C.pal) $$('#opts .opt').forEach((b, i) => b.prepend(thumb({ [C.k]: i }, 88)));
}
$('#cats').addEventListener('click', (e) => { const b = e.target.closest('.cat'); if (!b) return; cat = +b.dataset.c; sfx.pop(); renderDress(); });
$('#opts').addEventListener('click', (e) => {
  const b = e.target.closest('.opt'); if (!b) return;
  if (b.classList.contains('locked')) { sfx.nope(); say('Win more stars in the challenges to unlock this!'); return; }
  kid[CATS[cat].k] = +b.dataset.v; store.set('kid', kid); sfx.sparkle(2); scenes.dress.flip(); renderDress();
});
$('#dice').addEventListener('click', () => {
  const tot = totalStars();
  for (const C of CATS) { let v = rnd(C.n); if (C.k === 'acc') while (tot < ACC_REQ[v]) v = rnd(C.n); kid[C.k] = v; }
  store.set('kid', kid); sfx.cheer(); scenes.dress.flip(); renderDress();
});

/* ---------- map ---------- */
function renderMap() {
  $('#totalN').textContent = totalStars();
  const nextI = LV.findIndex((l, i) => unlocked(i) && !prog[i]);
  $('#worlds').innerHTML = [0, 1, 2].map((w) => {
    let n = 0;
    return `<div class="world"><div class="wico">${WICON[w]}</div><div class="lvs">${LV.map((L, i) => {
      if (L.w !== w) return '';
      n++; const u = unlocked(i), s = prog[i] || 0;
      return u
        ? `<button class="lv${i === nextI ? ' next' : ''}" data-i="${i}" aria-label="Level ${n}">${n}<span class="st">${[0, 1, 2].map((k) => STAR(k < s)).join('')}</span></button>`
        : `<button class="lv lock" disabled aria-label="Locked"><svg viewBox="0 0 24 24" fill="rgba(0,0,0,.3)"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg><span></span></button>`;
    }).join('')}</div></div>`;
  }).join('');
}
$('#worlds').addEventListener('click', (e) => { const b = e.target.closest('.lv[data-i]'); if (!b) return; audioOn(); sfx.pop(); startLevel(+b.dataset.i); });

/* ---------- timer + grown-up gate ---------- */
let saveAt = 0, warned = false, domAt = 0;
function timerTick(dt) {
  if (T.day !== today()) { T.day = today(); T.used = 0; warned = false; }
  const lim = T.limit * 60000;
  if (lim && ['home', 'dress', 'game', 'map'].includes(ctx.scr) && !ctx.modal && !document.hidden) T.used += dt * 1000;
  const left = lim - T.used, ts = performance.now();
  if (ts - domAt > 400) {
    domAt = ts;
    $$('.sun').forEach((e) => { e.hidden = !lim; e.style.setProperty('--p', Math.max(0, left / lim) || 0); e.classList.toggle('warn', lim > 0 && left < 60000); });
  }
  if (lim && left < 60000 && left > 0 && !warned) { warned = true; sfx.chime(); say('One more minute of flipping!'); }
  if (lim && left <= 0 && ctx.scr !== 'rest' && !ctx.modal) {
    show('rest'); sfx.chime();
    setTimeout(() => { settings.voice && say(`Great flipping${nm() ? ', ' + nm() : ''}! Time for a rest.`); }, 400);
  }
  if (ts - saveAt > 2000) { saveAt = ts; store.set('timer', T); }
}
let gateAns = 0;
function openGate() {
  const a = 7 + rnd(9), b = 4 + rnd(6); gateAns = a + b;
  $('#gq').textContent = `Tap the answer: what is ${a} + ${b}?`;
  const o = new Set([gateAns]);
  while (o.size < 4) { const v = gateAns + rnd(11) - 5; if (v > 0) o.add(v); }
  $('#gans').innerHTML = [...o].sort(() => Math.random() - 0.5).map((v) => `<button data-a="${v}">${v}</button>`).join('');
  openModal('gate');
}
function openModal(id) { ctx.modal = id; $$('.modal').forEach((m) => m.classList.toggle('on', m.id === id)); }
function closeModal() {
  ctx.modal = null; $$('.modal').forEach((m) => m.classList.remove('on'));
  const lim = T.limit * 60000;
  if (ctx.scr === 'rest' && (!lim || T.used < lim)) show('home');
  if (ctx.scr === 'map') renderMap();
  if (ctx.scr === 'dress') renderDress();
}
$('#gans').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (+b.dataset.a === gateAns) { renderParent(); openModal('parent'); }
  else { const cd = $('#gateCard'); cd.classList.remove('shake'); void cd.offsetWidth; cd.classList.add('shake'); setTimeout(openGate, 380); }
});
let resetArm = false;
function renderParent() {
  $('#usedTxt').textContent = Math.floor(T.used / 60000) + ' min' + (T.limit ? ` of ${T.limit}` : '');
  $('#limits').innerHTML = [0, 10, 15, 20, 30, 45, 60].map((v) => `<button data-l="${v}" class="${T.limit === v ? 'on' : ''}">${v || 'Off'}</button>`).join('');
  $('#kidName').value = settings.name || ''; resetArm = false; $('#resetP').textContent = 'Reset progress'; applySound();
}
$('#limits').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; T.limit = +b.dataset.l; warned = false; store.set('timer', T); renderParent(); });
$('#add5').addEventListener('click', () => {
  T.used = Math.max(0, T.used - 300000); const lim = T.limit * 60000;
  if (lim && T.used > lim - 300000) T.used = Math.max(0, lim - 300000);
  warned = false; store.set('timer', T); renderParent();
});
$('#resetT').addEventListener('click', () => { T.used = 0; warned = false; store.set('timer', T); renderParent(); });
$('#tMusic').addEventListener('click', () => { settings.music = !settings.music; saveSettings(); audioOn(); applySound(); });
$('#tSfx').addEventListener('click', () => { settings.sfx = !settings.sfx; saveSettings(); audioOn(); applySound(); });
$('#tVoice').addEventListener('click', () => { settings.voice = !settings.voice; saveSettings(); applySound(); say('Coach voice is on!'); });
$('#tUnlock').addEventListener('click', () => { settings.unlockAll = !settings.unlockAll; saveSettings(); applySound(); });
$('#resetP').addEventListener('click', () => {
  if (!resetArm) { resetArm = true; $('#resetP').textContent = 'Tap again to erase stars'; return; }
  for (const k in prog) delete prog[k];
  store.set('prog', prog); resetArm = false; $('#resetP').textContent = 'Progress erased';
});
$('#kidName').addEventListener('input', (e) => { settings.name = e.target.value.slice(0, 20); saveSettings(); });
$$('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
$$('[data-lock]').forEach((b) => b.addEventListener('click', () => { audioOn(); openGate(); }));

/* ---------- wiring ---------- */
$('#freeBtn').addEventListener('click', () => { audioOn(); sfx.pop(); startFree(); });
$('#levelsBtn').addEventListener('click', () => { audioOn(); sfx.pop(); show('map'); say('Pick a challenge!'); });
$('#dressBtn').addEventListener('click', () => { audioOn(); sfx.pop(); show('dress'); requestAnimationFrame(renderDress); });
$$('[data-home]').forEach((b) => b.addEventListener('click', () => { sfx.pop(); show('home'); }));
$('#musicBtn').addEventListener('click', () => { settings.music = !settings.music; saveSettings(); audioOn(); applySound(); });
document.addEventListener('visibilitychange', () => suspend(document.hidden));
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
applySound();
if (T.day !== today()) { T.day = today(); T.used = 0; }
if (T.limit && T.used >= T.limit * 60000) show('rest');
window.FS = { startLevel, LV, prog, show };

app.ticker.add((tk) => {
  const dt = Math.min(0.05, Math.max(0, tk.deltaMS / 1000));
  ctx.W = app.screen.width; ctx.H = app.screen.height;
  try {
    timerTick(dt);
    if (ctx.scr === 'home') scenes.home.frame(dt);
    else if (ctx.scr === 'dress') scenes.dress.frame(dt);
    else if (ctx.scr === 'rest') scenes.rest.frame(dt);
    else if (ctx.scr === 'map') scenes.map.frame(dt);
    else if (ctx.scr === 'game') gameFrame(dt);
  } catch (err) { console.error(err); }
});
$('#boot').classList.add('gone');

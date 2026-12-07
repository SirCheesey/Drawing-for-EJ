// Free bounce + challenges: trampoline, tumble track and wall flips (ported from Flip Star V2 onto PixiJS).
import { Container, Graphics, Sprite } from 'pixi.js';
import { $, ctx } from './ctx.js';
import { LV, OB, TAU, rnd, lerp, prog, store, totalStars, ACC_REQ, ACC_NAME, nm, COLS } from './state.js';
import { body, takeoff, hop, moreFlip, physics, airPose, settle, blend, copyPose, runPose, POSES, FOOT } from './physics.js';
import { Gym, Tramp, MAT, makeObstacle, Wall, Finish } from './scenery.js';
import { Figure } from './figure.js';
import { Fx } from './fx.js';
import { TX } from './assets.js';
import { sfx, say, hush, NUM, NW, PRAISE } from './audio.js';
import { STAR, FLIPI, FLAG, CONE, WALLI } from './icons.js';
import { thumb } from './thumbs.js';

const G = { mode: 'free', li: -1, L: null, b: body(), stars: 0, next: 10, camX: 0, camY: 0, ts: 1, playing: false, reps: 0, tries: 0, bonks: 0, fails: 0, obs: [], gems: [], wallX: 0, finishX: 0, startX: 0, zone: null, zoneOn: false, timer: 0, cele: 0, doneLv: false, stepT: 0, sx0: 0 };
export { G };

let root, gym, world, tramp, course, marks, obsLayer, gemLayer, figure, fx, sfxScreen, wall = null, finish = null;

export function initGame(app) {
  root = new Container();
  gym = new Gym(app.renderer);
  world = new Container();
  tramp = new Tramp();
  course = new Container();
  marks = new Graphics();
  obsLayer = new Container();
  gemLayer = new Container();
  course.addChild(marks, obsLayer, gemLayer);
  figure = new Figure();
  fx = new Fx();
  sfxScreen = new Fx();
  world.addChild(tramp, course, figure, fx);
  root.addChild(gym, world, sfxScreen);
  return root;
}

let hintOff = true;
const setHint = (off) => { hintOff = off; $('#hint').style.display = off ? 'none' : ''; };
setHint(true);

function goalHTML() {
  const L = G.L;
  if (G.mode === 'free') return `${STAR(1)}<span class="n" id="starN">${G.stars}</span>`;
  if (L.k === 'run') return `${FLAG}<span class="n">${G.obs.filter((o) => o.passed || o.hit).length}/${G.obs.length}</span>`;
  let h = Array.from({ length: L.n }, (_, i) => FLIPI(L.k === 'wall' ? -1 : L.dir).replace('class="fi"', `class="fi${G.b.done > i && G.b.air ? ' on' : ''}"`)).join('');
  if (L.reps > 1) h += `<span class="dots">${Array.from({ length: L.reps }, (_, i) => `<span class="dot${i < G.reps ? ' on' : ''}"></span>`).join('')}</span>`;
  return h;
}
const hud = () => { $('#goal').innerHTML = goalHTML(); };

function resetCommon() {
  G.b = body(); G.camX = 0; G.camY = 0; G.ts = 1; G.reps = 0; G.tries = 0; G.bonks = 0; G.fails = 0;
  for (const o of G.obs) o.view.destroy({ children: true });
  for (const g of G.gems) { g.s.destroy(); g.glow.destroy(); }
  G.obs = []; G.gems = []; G.zone = null; G.zoneOn = false; G.timer = 0; G.cele = 0; G.doneLv = false;
  wall?.destroy({ children: true }); wall = null;
  finish?.destroy({ children: true }); finish = null;
  fx.clear(); sfxScreen.clear();
  $('#intro').classList.remove('on'); $('#win').classList.remove('on');
}

export function startFree() {
  G.mode = 'free'; G.L = null; G.li = -1; resetCommon();
  G.b.state = 'tramp'; hop(G.b, 380); G.playing = true; setHint(false); hud(); ctx.show('game');
}

export function startLevel(i) {
  G.mode = 'level'; G.li = i; const L = (G.L = LV[i]); resetCommon(); const b = G.b;
  if (L.k === 'tramp') { b.state = 'tramp'; hop(b, 380); }
  else {
    let x = 650;
    for (const t of L.obs) {
      const o = { x, t, w: OB[t].w, h: OB[t].h, col: [0xff4d4d, 0x2ec46b, 0xff6fb5, 0x3b5bdb][rnd(4)], hit: 0, passed: 0, yo: 0, vy: 0, vx: 0, rot: 0 };
      o.view = makeObstacle(o); obsLayer.addChild(o.view); G.obs.push(o);
      const glow = new Sprite(TX.star_09); glow.anchor.set(0.5); glow.blendMode = 'add'; glow.tint = 0xffe27a; glow.scale.set(0.9);
      const s = new Sprite(TX.gem); s.anchor.set(0.5, 0.55);
      gemLayer.addChild(glow, s);
      G.gems.push({ x, h: 235, ph: Math.random() * TAU, s, glow });
      x += 560 + rnd(3) * 60;
    }
    if (L.k === 'run') { G.finishX = x + 200; finish = new Finish(G.finishX); course.addChildAt(finish, 1); }
    else { G.wallX = Math.max(x + 260, 900); G.startX = Math.max(L.obs.length ? x - 300 : 0, G.wallX - 900); wall = new Wall(G.wallX); course.addChildAt(wall, 1); }
    b.state = 'idle'; b.x = 0; G.camX = -120;
  }
  setHint(true); hud();
  const goal = L.k === 'run'
    ? `${CONE}<span class="x">×${L.obs.length}</span>${FLAG.replace('stroke="#fff"', 'stroke="#1d2433"').replace('fill="#fff"', 'fill="#ff4d4d"')}`
    : (L.k === 'wall' ? WALLI.replace('<svg', '<svg style="width:96px;height:96px"') : '') + Array.from({ length: L.n }, () => FLIPI(L.k === 'wall' ? -1 : L.dir)).join('') + (L.reps > 1 ? `<span class="x">×${L.reps}</span>` : '');
  $('#introGoal').innerHTML = goal; $('#intro').classList.add('on'); ctx.show('game');
  setTimeout(() => say(L.say), 250);
}

export function go() {
  $('#intro').classList.remove('on'); G.playing = true; const b = G.b;
  if (G.L.k === 'tramp') setHint(false); else { b.state = 'run'; b.x = 0; }
}
export const isFree = () => G.mode === 'free';
export const stopVoice = hush;

function flipDone(k) {
  sfx.count(k);
  if (G.mode === 'level' || k > 1) say(NUM[Math.min(4, k)]);
  const b = G.b;
  fx.text(String(k), b.x + 95, -(FOOT + b.y + 40), { life: 0.9, col: 0xffd23f });
  hud();
}
function gainFree(n, x, y) {
  G.stars += n; const e = $('#starN'); if (e) e.textContent = G.stars;
  fx.burst(x, y, 6 + n * 4, 's'); sfx.sparkle(n);
  if (n >= 2) fx.text(['', '', 'Double!', 'Triple!', 'Super!'][Math.min(4, n)], x, y - 60, { life: 1.4, big: 1, col: 0xffd23f });
  if (G.stars >= G.next) { G.next += 10; sfxScreen.confetti(ctx.W); setTimeout(() => sfx.cheer(), 200); }
}
function success(x, y) {
  G.reps++; fx.burst(x, y, 16, 's'); sfx.stuck();
  fx.text('Stuck it!', x, y - 40, { life: 1.5, big: 1, col: 0xffd23f }); hud();
  if (G.reps >= G.L.reps) { G.playing = false; say(PRAISE[rnd(PRAISE.length)]); setTimeout(levelDone, 1300); }
  else say(PRAISE[rnd(PRAISE.length)] + ' Do it again!');
}
function almost(x, y, msg) { G.fails++; fx.text('Almost!', x, y - 40, { life: 1.3, big: 1 }); sfx.bonk(); say(msg); }

/* trampoline */
function trampFrame(dt0) {
  const W = ctx.W, H = ctx.H, S = Math.min(H / 720, W / 520), b = G.b, L = G.L;
  const slow = G.mode === 'level' && b.flips > 0 ? 0.72 : 1;
  G.ts += (slow - G.ts) * Math.min(1, dt0 * 6); const dt = dt0 * G.ts;
  physics(b, dt, 2300, flipDone, (n) => {
    hop(b, 380); sfx.land(); fx.burst(0, -MAT, 8, 'd');
    if (!n) return;
    G.cele = 0.8; const y = -(MAT + FOOT + 120);
    if (G.mode === 'free') gainFree(n, 0, y);
    else if (G.playing) { G.tries++; if (n >= L.n) success(0, y); else almost(0, y, `Almost! Tap ${NW[L.n]} times!`); }
    hud();
  });
  G.cele = Math.max(0, G.cele - dt);
  blend(b.pose, b.flips ? airPose(b) : G.cele ? POSES.jump : b.vy < -200 && b.y < 60 ? POSES.crouch : POSES.open, Math.min(1, dt * 16));
  settle(b, dt);
  const floorY = H * 0.9, top = MAT + FOOT + b.y + 110, want = Math.max(0, top - floorY / S + 20);
  G.camY += (want - G.camY) * Math.min(1, dt0 * 6);
  const fy = floorY + G.camY * S;
  gym.layout(W, H, floorY, S, false); gym.y = fy; gym.scroll(0);
  world.position.set(W / 2, fy); world.scale.set(S);
  tramp.visible = true; course.visible = false;
  const dip = tramp.update(b);
  figure.update(b, 0, -MAT + dip, 1, 0, b.y > 30 ? -MAT + 4 : null);
  fx.update(dt); sfxScreen.update(dt0);
}

/* course: tumble track + wall */
function resetRun() { const b = G.b; Object.assign(b, body()); b.x = G.startX; b.state = 'run'; G.ts = 1; b.pose = copyPose(POSES.stand); hud(); }
function courseFrame(dt0) {
  const W = ctx.W, H = ctx.H, S = Math.min(H / 700, W / 560), vw = W / S, b = G.b, L = G.L, floorY = H * 0.8;
  let zone = null;
  if (G.playing && b.state === 'run' && !b.air) {
    if (L.k === 'wall' && G.wallX - b.x < 230 && G.wallX - b.x > 28) zone = 'wall';
    else for (const o of G.obs) { const d = o.x - b.x; if (!o.hit && !o.passed && d < 185 && d > 60) { zone = o; break; } }
  }
  if (zone && !G.zoneOn) { sfx.ding(); if (zone === 'wall') say('Tap now!'); }
  G.zoneOn = !!zone; G.zone = zone;
  const tsT = zone === 'wall' ? 0.32 : zone ? 0.55 : b.state === 'wallair' ? 0.6 : 1;
  G.ts += (tsT - G.ts) * Math.min(1, dt0 * 10); const dt = dt0 * G.ts;
  if (b.state === 'run' && !b.air) b.vx = b.stumble > 0 ? 130 : 330;
  if (b.state === 'wallstep') {
    b.vx = 0; G.stepT += dt; const t = Math.min(1, G.stepT / 0.17);
    b.x = lerp(G.sx0, G.wallX - 30, t); b.y = lerp(0, 72, t);
    if (t >= 1) { takeoff(b, 1150, -1); b.y = 72; b.vx = -235; b.state = 'wallair'; sfx.boing(); }
  }
  if (b.state === 'land' || b.state === 'sit' || b.state === 'finish') {
    b.vx *= Math.pow(0.02, dt); G.timer -= dt;
    if (G.timer <= 0) {
      if (b.state === 'finish') { if (!G.doneLv) { G.doneLv = true; levelDone(); } }
      else if (G.reps < L.reps) resetRun();
    }
  }
  physics(b, dt, 2600, (k) => { if (b.state === 'wallair') flipDone(k); else sfx.count(k); }, (n) => {
    fx.burst(b.x, 0, 10, 'd'); sfx.land();
    if (b.state === 'wallair') {
      b.vx = 0; b.state = 'land'; G.timer = 1.5; G.tries++;
      if (n >= L.n) success(b.x, -(FOOT + 150)); else almost(b.x, -(FOOT + 150), `Almost! Tap ${NW[L.n]} times in the air!`);
    } else if (b.state === 'oops') { b.vx = 0; b.state = 'sit'; G.timer = 1.4; }
    else { b.landT = 0.18; if (n >= 2) fx.text(['', '', 'Double!', 'Triple!'][Math.min(3, n)], b.x, -(FOOT + 170), { life: 1.2, big: 1, col: 0xffd23f }); }
  });
  if (b.state === 'run') {
    if (L.k === 'wall' && b.x >= G.wallX - 28) {
      b.x = G.wallX - 28;
      if (!b.air) {
        b.state = 'oops'; hop(b, 320); b.vx = -150; G.fails++; sfx.bonk();
        fx.text('Oops!', b.x - 40, -(FOOT + 170), { life: 1.1, col: 0xffd23f }); say('Oops! Tap when the wall glows!');
      } else b.vx = 0;
    }
    if (L.k === 'run' && b.x >= G.finishX && !b.air) {
      b.state = 'finish'; G.timer = 1.2; G.playing = false; sfx.cheer(); sfxScreen.confetti(W); say(PRAISE[rnd(PRAISE.length)]);
    }
  }
  for (const o of G.obs) {
    if (o.hit) { o.x += o.vx * dt; o.vy -= 1600 * dt; o.yo += o.vy * dt; o.rot += 6 * dt; }
    else if (!o.passed && Math.abs(o.x - b.x) < o.w / 2 + 14 && b.y < o.h * 0.72 && b.state === 'run') {
      o.hit = 1; o.vy = 650; o.vx = 280; b.stumble = 0.45; G.bonks++; sfx.bonk();
      fx.text('Oops!', o.x, -170, { life: 1, col: 0xffd23f }); hud();
    } else if (!o.passed && o.x + o.w / 2 < b.x - 14) { o.passed = 1; fx.burst(o.x, -o.h - 20, 6, 's'); hud(); }
  }
  for (let i = G.gems.length - 1; i >= 0; i--) {
    const g = G.gems[i]; g.ph += dt * 4; const cy = b.y + FOOT;
    if (Math.abs(g.x - b.x) < 46 && Math.abs(g.h - cy) < 85) { G.gems.splice(i, 1); g.s.destroy(); g.glow.destroy(); fx.burst(g.x, -g.h, 10, 's'); sfx.star(); }
  }
  let tgt;
  if (b.air) tgt = b.state === 'oops' ? POSES.oops : airPose(b);
  else if (b.state === 'wallstep') tgt = POSES.wall;
  else if (b.state === 'sit') tgt = POSES.sit;
  else if (b.state === 'land' || b.state === 'finish') tgt = b.landT > 0.22 ? POSES.crouch : POSES.stick;
  else if (b.state === 'run') { b.run += dt * 13 * (b.vx / 330); tgt = b.landT > 0 ? POSES.crouch : runPose(b.run, b.stumble > 0 ? 0.7 : 0.28); }
  else tgt = POSES.stand;
  blend(b.pose, tgt, Math.min(1, dt * (b.state === 'run' && !b.air ? 24 : 16))); settle(b, dt);
  let cx = b.x - vw * 0.32;
  if (L.k === 'wall') cx = Math.min(cx, G.wallX + 150 - vw);
  if (L.k === 'run') cx = Math.min(cx, G.finishX + 260 - vw);
  cx = Math.max(cx, -160);
  G.camX += (cx - G.camX) * Math.min(1, dt0 * 5);

  gym.layout(W, H, floorY, S, true); gym.y = floorY; gym.scroll(G.camX * S);
  world.position.set(-G.camX * S, floorY); world.scale.set(S);
  tramp.visible = false; course.visible = true;
  marks.clear();
  for (let x = Math.floor(G.camX / 200) * 200; x < G.camX + vw + 200; x += 200) marks.rect(x, 6, 4, 14);
  marks.fill({ color: 0xffffff, alpha: 0.5 });
  wall?.update(zone === 'wall');
  finish?.update();
  const pulse = 0.55 + 0.35 * Math.sin(performance.now() / 90);
  for (const o of G.obs) {
    const v = o.view;
    v.position.set(o.x, 0);
    v.glow.visible = !o.hit && !o.passed; v.glow.alpha = zone === o ? pulse : 0.18;
    v.bodyC.position.set(0, -o.yo); v.bodyC.rotation = o.rot; v.shadowG.visible = !o.hit;
  }
  for (const g of G.gems) {
    const gy = -g.h + Math.sin(g.ph) * 6;
    g.s.position.set(g.x, gy); g.s.rotation = Math.sin(g.ph) * 0.3;
    g.glow.position.set(g.x, gy); g.glow.alpha = 0.55 + 0.25 * Math.sin(g.ph * 1.3);
  }
  const wob = b.stumble > 0 ? Math.sin(performance.now() / 40) * 0.25 : 0;
  figure.update(b, b.x, 0, 1, wob, b.y > 8 ? 2 : null);
  fx.update(dt); sfxScreen.update(dt0);
}

export function gameFrame(dt) {
  if (G.mode === 'free' || G.L.k === 'tramp') trampFrame(dt); else courseFrame(dt);
}

export function gameTap(x, y) {
  if (!G.playing) return;
  const S = Math.min(ctx.H / 720, ctx.W / 520);
  sfxScreen.ripple(x, y, S); setHint(true);
  const b = G.b, L = G.L;
  if (G.mode === 'free' || L.k === 'tramp') {
    const max = G.mode === 'free' ? 4 : L.n, dir = G.mode === 'free' ? (Math.random() < 0.5 ? -1 : 1) : L.dir;
    if (!b.flips) { takeoff(b, 1250, dir); b.sq = 1; sfx.boing(); } else if (moreFlip(b, max, 660)) sfx.flip();
  } else {
    if (b.state === 'run' && !b.air) {
      if (G.zone === 'wall') { b.state = 'wallstep'; G.stepT = 0; G.sx0 = b.x; sfx.whoosh(); }
      else { takeoff(b, 1000, 1); b.vx = 330; sfx.boing(); }
    } else if (b.air && b.state === 'wallair') { if (moreFlip(b, L.n, 560)) sfx.flip(); }
    else if (b.air && b.state === 'run') { if (moreFlip(b, 3, 380)) sfx.flip(); }
  }
}

export function levelDone() {
  G.playing = false; const L = G.L, i = G.li;
  const st = L.k === 'run' ? (G.bonks <= 1 ? 3 : G.bonks <= 3 ? 2 : 1) : G.fails === 0 ? 3 : G.fails <= 2 ? 2 : 1;
  const before = totalStars(); prog[i] = Math.max(prog[i] || 0, st); store.set('prog', prog); const after = totalStars();
  $('#wstars').innerHTML = [0, 1, 2].map((k) => STAR(k < st)).join('');
  const nu = ACC_REQ.findIndex((r) => r > before && r <= after);
  $('#unl').hidden = nu < 0;
  if (nu >= 0) { const box = $('#unlImg'); box.replaceChildren(thumb({ acc: nu }, 64)); }
  $('#wNext').hidden = i >= LV.length - 1;
  $('#win').classList.add('on'); sfxScreen.confetti(ctx.W); sfx.cheer();
  if (nu >= 0) setTimeout(() => sfx.unlock(), 1600);
  const who = nm() ? `, ${nm()}` : '';
  setTimeout(() => say(`Level complete! Great job${who}!${nu >= 0 ? ` You unlocked the ${ACC_NAME[nu]}!` : ''}`), 300);
}
export const replay = () => startLevel(G.li);
export const nextLevel = () => (G.li + 1 < LV.length ? startLevel(G.li + 1) : ctx.show('map'));
export { COLS };

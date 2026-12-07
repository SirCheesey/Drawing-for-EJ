// Particles (Kenney Particle Pack sprites), confetti, pop-up words and tap ripples.
import { Container, Sprite, Text } from 'pixi.js';
import { TX } from './assets.js';
import { TAU, rnd, COLS } from './state.js';

export const FONT = '"Baloo 2", ui-rounded, system-ui, sans-serif';

export class Fx extends Container {
  constructor() {
    super();
    this.P = [];
    this.X = [];
    this.pool = [];
    this.tpool = [];
    this.glow = new Container(); // additive layer behind
    this.main = new Container();
    this.words = new Container();
    this.addChild(this.glow, this.main, this.words);
  }
  sprite(tex, add) {
    const s = this.pool.pop() || new Sprite();
    s.texture = tex; s.anchor.set(0.5); s.alpha = 1; s.rotation = 0; s.tint = 0xffffff;
    s.blendMode = add ? 'add' : 'normal';
    (add ? this.glow : this.main).addChild(s);
    return s;
  }
  add(p) { this.P.push(p); }
  burst(x, y, n, kind) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const d = kind === 'd', v = d ? 60 + Math.random() * 90 : 150 + Math.random() * 320;
      const r = kind === 's' ? 8 + Math.random() * 8 : d ? 6 + Math.random() * 6 : 6 + Math.random() * 5;
      const p = {
        x, y, vx: Math.cos(a) * v * (d ? 1.8 : 1), vy: d ? -Math.abs(Math.sin(a)) * v * 0.6 : Math.sin(a) * v - 180,
        life: d ? 0.6 : 1, max: d ? 0.6 : 1, k: kind, r, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12,
      };
      if (kind === 's') {
        p.s = this.sprite(TX.star); p.s.tint = 0xffd23f; p.sc = r / 24;
        p.g = this.sprite(TX.star_06, true); p.g.tint = 0xfff3b0; p.gsc = (r * 4) / 128;
      } else if (d) {
        p.s = this.sprite(TX.smoke_04); p.sc = (r * 3) / 128; p.a0 = 0.55;
      } else {
        p.s = this.sprite(TX.star); p.s.tint = COLS[rnd(6)]; p.sc = r / 24;
      }
      this.P.push(p);
    }
    if (kind === 's') { // one big soft flash at the burst centre
      const f = this.sprite(TX.star_09, true);
      this.P.push({ x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, k: 'f', r: 0, rot: 0, vr: 1, s: f, sc: 1.4, grow: 1, nograv: 1 });
    }
  }
  confetti(W) {
    for (let i = 0; i < 100; i++) {
      const heart = i % 7 === 0;
      const s = this.sprite(heart ? TX.symbol_01 : TX.rect);
      s.tint = heart ? 0xff6fb5 : COLS[rnd(5)];
      this.P.push({ x: Math.random() * W, y: -20 - Math.random() * 220, vx: (Math.random() - 0.5) * 120, vy: 100 + Math.random() * 160, life: 2.8, max: 2.8, k: 'c', r: 7, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, s, sc: heart ? 0.2 : 1, flip: Math.random() * TAU });
    }
  }
  ripple(x, y, S) {
    const s = this.sprite(TX.circle_02, true);
    this.P.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, k: 'r', s, S, nograv: 1, rot: 0, vr: 0 });
  }
  text(s, x, y, opt = {}) {
    let t = this.tpool.pop();
    if (!t) t = new Text({ text: '', style: { fontFamily: FONT, fontWeight: '800', fontSize: 46, fill: 0xffffff, stroke: { color: 0x1d2433, width: 9, join: 'round' }, align: 'center' } });
    t.text = s; t.anchor.set(0.5, 0.8); t.style.fill = opt.col ?? 0xffffff; t.style.fontSize = opt.big ? 62 : 46;
    this.words.addChild(t);
    this.X.push({ t, x, y, life: opt.life || 1, big: !!opt.big });
  }
  clear() {
    for (const p of this.P) this.free(p);
    this.P.length = 0;
    for (const x of this.X) { x.t.removeFromParent(); this.tpool.push(x.t); }
    this.X.length = 0;
  }
  free(p) {
    for (const s of [p.s, p.g]) if (s) { s.removeFromParent(); this.pool.push(s); }
  }
  update(dt) {
    const P = this.P;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { this.free(p); P.splice(i, 1); continue; }
      if (!p.nograv) p.vy += (p.k === 'c' ? 60 : p.k === 'd' ? -40 : 520) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const fade = Math.min(1, p.life * 2), s = p.s;
      s.position.set(p.x, p.y); s.rotation = p.rot;
      if (p.k === 'd') { s.alpha = fade * p.a0; s.scale.set(p.sc * (1.6 - p.life) * 1.6); }
      else if (p.k === 'r') { const t = 1 - p.life / p.max; s.alpha = p.life * 1.6; s.scale.set(((20 + t * 60) * p.S * 2) / 128); }
      else if (p.k === 'f') { const t = 1 - p.life / p.max; s.alpha = 1 - t; s.scale.set(p.sc * (0.6 + t)); }
      else if (p.k === 'c') { s.alpha = fade; s.scale.set(p.sc, p.sc * Math.cos(p.flip += dt * 9)); }
      else { s.alpha = fade; s.scale.set(p.sc); }
      if (p.g) { p.g.position.set(p.x, p.y); p.g.alpha = fade * 0.9; p.g.scale.set(p.gsc); p.g.rotation = -p.rot * 0.5; }
    }
    const X = this.X;
    for (let i = X.length - 1; i >= 0; i--) {
      const x = X[i];
      x.life -= dt;
      if (x.life <= 0) { x.t.removeFromParent(); this.tpool.push(x.t); X.splice(i, 1); continue; }
      x.y -= 60 * dt;
      const sc = x.life > 1.1 ? 1 + (x.life - 1.1) * 2 : 1;
      x.t.position.set(x.x, x.y); x.t.scale.set(sc); x.t.alpha = Math.min(1, x.life * 2);
    }
  }
}

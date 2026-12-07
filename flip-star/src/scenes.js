// Home hero trampoline, dress-up podium, bedtime "rest" screen and the level-map backdrop.
import { Container, Graphics, Sprite, Text, FillGradient } from 'pixi.js';
import { ctx } from './ctx.js';
import { TAU } from './state.js';
import { body, takeoff, hop, moreFlip, physics, airPose, settle, blend, POSES, FOOT } from './physics.js';
import { Gym, Tramp, MAT } from './scenery.js';
import { Figure } from './figure.js';
import { Athlete, starPoints } from './athlete.js';
import { Fx, FONT } from './fx.js';
import { TX } from './assets.js';
import { sfx } from './audio.js';
import { outline } from './figure.js';

const rectOf = (el) => el.getBoundingClientRect();

/* ---------- home ---------- */
export class Home extends Container {
  constructor(app, box) {
    super();
    this.box = box;
    this.gym = new Gym(app.renderer);
    this.world = new Container();
    this.tramp = new Tramp(); this.figure = new Figure(); this.fx = new Fx();
    this.world.addChild(this.tramp, this.figure, this.fx);
    this.addChild(this.gym, this.world);
    this.b = body(); this.b.state = 'tramp'; hop(this.b, 380); this.timer = 1;
  }
  tap() {
    const b = this.b;
    if (!b.flips) { takeoff(b, 1150, Math.random() < 0.5 ? -1 : 1); sfx.boing(); } else if (moreFlip(b, 4, 600)) sfx.flip();
    this.timer = 3;
  }
  frame(dt) {
    const r = rectOf(this.box), W = r.width, H = r.height, S = Math.min(H / 330, W / 400, 1.6), b = this.b;
    this.timer -= dt;
    if (this.timer < 0 && !b.flips) { takeoff(b, 1150, Math.random() < 0.5 ? -1 : 1); this.timer = 2.8; }
    physics(b, dt, 2300, null, (n) => { if (n) this.fx.burst(0, -MAT - 30, 8, 's'); hop(b, 380); b.cele = n ? 0.7 : 0; });
    b.cele = Math.max(0, (b.cele || 0) - dt);
    blend(b.pose, b.flips ? airPose(b) : b.cele ? POSES.jump : POSES.open, Math.min(1, dt * 16)); settle(b, dt);
    const top = MAT + FOOT + b.y + 90, cam = Math.max(0, top - (H - 10) / S + 10);
    this.gym.layout(ctx.W, ctx.H, r.bottom, Math.max(0.55, S * 0.62), false); this.gym.y = r.bottom + cam * S * 0.35; this.gym.scroll(0);
    this.world.position.set(r.left + W / 2, r.bottom - 6 + cam * S); this.world.scale.set(S);
    const dip = this.tramp.update(b);
    this.figure.update(b, 0, -MAT + dip, 1, 0, b.y > 30 ? -MAT + 4 : null);
    this.fx.update(dt);
  }
}

/* ---------- dress up ---------- */
export class Dress extends Container {
  constructor(app, box) {
    super();
    this.box = box;
    this.gym = new Gym(app.renderer);
    this.beam = new Graphics();
    this.world = new Container();
    this.podium = new Graphics();
    this.podium.ellipse(0, 6, 62, 10).fill({ color: 0x000000, alpha: 0.15 });
    this.podium.roundRect(-70, 0, 140, 20, 10).fill(0xffd23f);
    this.podium.roundRect(-64, 2, 128, 5, 2.5).fill({ color: 0xffffff, alpha: 0.45 });
    this.podium.poly(starPoints(0, 11, 6)).fill(0xff9f1c);
    this.figure = new Figure(); this.fx = new Fx();
    this.world.addChild(this.podium, this.figure, this.fx);
    this.addChild(this.gym, this.beam, this.world);
    this.b = body();
  }
  flip() { const b = this.b; if (!b.flips) takeoff(b, 950, -1); else moreFlip(b, 3, 450); }
  frame(dt) {
    const r = rectOf(this.box), W = r.width, H = r.height, S = Math.min((H - 170) / 260, W / 220, 2.4), b = this.b, fy = H - 178;
    physics(b, dt, 2300, null, (n) => { if (n) { this.fx.burst(0, -80, 10, 's'); sfx.land(); } });
    blend(b.pose, b.air ? airPose(b) : b.landT > 0.22 ? POSES.crouch : b.landT > 0 ? POSES.stick : POSES.stand, Math.min(1, dt * 16)); settle(b, dt);
    const floor = r.top + fy + 20 * S;
    this.gym.layout(ctx.W, ctx.H, floor, Math.max(0.6, S * 0.7), false); this.gym.y = floor; this.gym.scroll(0);
    this.world.position.set(r.left + W / 2, r.top + fy); this.world.scale.set(S);
    const cx = r.left + W / 2, y0 = r.top, y1 = r.top + fy;
    const k = `${cx}|${y0}|${y1}|${S}`;
    if (k !== this.bk) {
      this.bk = k;
      const g = new FillGradient({ type: 'linear', start: { x: 0, y: y0 }, end: { x: 0, y: y1 }, colorStops: [{ offset: 0, color: 'rgba(255,248,210,0.0)' }, { offset: 1, color: 'rgba(255,248,210,0.28)' }], textureSpace: 'global' });
      this.beam.clear().poly([cx - 40 * S, y0, cx + 40 * S, y0, cx + 100 * S, y1 + 8 * S, cx - 100 * S, y1 + 8 * S]).fill(g);
      this.beam.ellipse(cx, y1 + 8 * S, 100 * S, 14 * S).fill({ color: 0xfff8d2, alpha: 0.25 });
    }
    this.figure.update(b, 0, 0, 1);
    this.fx.update(dt);
  }
}

/* ---------- rest (time is up) ---------- */
export class Rest extends Container {
  constructor() {
    super();
    this.bg = new Graphics();
    this.sky = new Container();
    this.stars = Array.from({ length: 40 }, () => {
      const s = new Sprite(TX.star_06); s.anchor.set(0.5); s.blendMode = 'add';
      s.u = { x: Math.random(), y: Math.random() * 0.55, p: Math.random() * TAU, sz: 0.6 + Math.random() * 0.8 };
      this.sky.addChild(s); return s;
    });
    this.moonGlow = new Sprite(TX.circle_05); this.moonGlow.anchor.set(0.5); this.moonGlow.blendMode = 'add'; this.moonGlow.tint = 0xffe9a8; this.moonGlow.alpha = 0.35;
    this.moon = new Graphics();
    this.floor = new Graphics();
    this.world = new Container();
    const bed = new Graphics();
    bed.roundRect(-150, -26, 300, 30, 14).fill(0x1e7bf0);
    bed.roundRect(-146, -24, 292, 6, 3).fill({ color: 0xffffff, alpha: 0.2 });
    bed.ellipse(-78, -36, 30, 12).fill(0xffffff);
    this.kid = new Athlete({ sleep: true });
    this.kid.position.set(-34, -48); this.kid.rotation = -Math.PI / 2; this.kid.pose(POSES.stand);
    outline(this.kid);
    const blanket = new Graphics();
    blanket.roundRect(-52, -72, 120, 46, 18).fill(0xff6fb5);
    for (let i = 0; i < 4; i++) blanket.poly(starPoints(-34 + i * 30, -49 + (i % 2 ? 7 : -7), 8)).fill(0xffd23f);
    this.zs = [0, 1, 2].map(() => {
      const t = new Text({ text: 'z', style: { fontFamily: FONT, fontWeight: '800', fontSize: 36, fill: 0xffffff } });
      t.anchor.set(0.5); return t;
    });
    this.world.addChild(bed, this.kid, blanket, ...this.zs);
    this.addChild(this.bg, this.sky, this.moonGlow, this.moon, this.floor, this.world);
    this.t = 0; this.k = '';
  }
  frame(dt) {
    const W = ctx.W, H = ctx.H, S = Math.min(H / 560, W / 480, 1.8), fl = H * 0.68;
    this.t += dt;
    const k = `${W}|${H}`;
    if (k !== this.k) {
      this.k = k;
      const g = new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: fl }, colorStops: [{ offset: 0, color: '#121a3d' }, { offset: 1, color: '#2a3470' }], textureSpace: 'global' });
      this.bg.clear().rect(0, 0, W, H).fill(g);
      this.moon.clear().circle(W * 0.78, H * 0.18, 46 * S).fill(0xffe9a8).circle(W * 0.78 + 22 * S, H * 0.18 - 12 * S, 42 * S).fill(0x161f48);
      this.moonGlow.position.set(W * 0.78, H * 0.18); this.moonGlow.scale.set((220 * S) / 128);
      this.floor.clear().rect(0, fl, W, H - fl).fill(0x3a2a55).rect(0, fl, W, 6 * S).fill({ color: 0x000000, alpha: 0.2 });
    }
    for (const s of this.stars) {
      s.position.set(s.u.x * W, s.u.y * H);
      s.alpha = 0.4 + 0.6 * Math.abs(Math.sin(this.t + s.u.p));
      s.scale.set((s.u.sz * 22 * S) / 128);
    }
    this.kid.pose(POSES.stand);
    this.world.position.set(W / 2, fl); this.world.scale.set(S);
    this.zs.forEach((z, i) => { const p = (this.t * 0.35 + i / 3) % 1; z.alpha = 1 - p; z.position.set(-90 + p * 50, -90 - p * 140); z.scale.set(0.7 + p * 0.6); });
  }
}

/* ---------- level map backdrop ---------- */
export class MapBg extends Container {
  constructor(app) { super(); this.gym = new Gym(app.renderer); this.addChild(this.gym); this.px = 0; }
  frame(dt) {
    const W = ctx.W, H = ctx.H, S = Math.min(H / 700, W / 560), floorY = H * 0.86;
    this.px += dt * 40;
    this.gym.layout(W, H, floorY, S, true); this.gym.y = floorY; this.gym.scroll(this.px);
  }
}

// The jointed side-view athlete as a PixiJS bone rig: one Graphics per body part,
// positioned and rotated from the pose each frame; head and outfit rebuilt only when changed.
import { Container, Graphics } from 'pixi.js';
import { TAU, SKIN, HAIRC, SHIRT, PANTS, kid, shade, hex, accentOf } from './state.js';
import { joints, up } from './physics.js';

const INK = 0x1d2433;
const HALF_PI = Math.PI / 2;

function capsule(len, w) {
  const g = new Graphics();
  g.roundRect(-w / 2, -w / 2, w, len + w, w / 2).fill(0xffffff);
  return g;
}
function place(part, ax, ay, bx, by) {
  part.position.set(ax, ay);
  part.rotation = Math.atan2(by - ay, bx - ax) - HALF_PI;
}

export function starPoints(x, y, r, rot = 0, inner = 0.45) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = rot - HALF_PI + (i * Math.PI) / 5, q = i % 2 ? r * inner : r;
    pts.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  return pts;
}

// Sutherland–Hodgman: a rotated rectangle clipped to a circle (for bands drawn across the head).
function bandInCircle(r, x0, y0, x1, y1, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const R = ([x, y]) => [x * c - y * s, x * s + y * c];
  let poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(R);
  const N = 48;
  for (let i = 0; i < N; i++) {
    const a1 = (i / N) * TAU, a2 = ((i + 1) / N) * TAU;
    const A = [Math.cos(a1) * r, Math.sin(a1) * r], B = [Math.cos(a2) * r, Math.sin(a2) * r];
    const inside = (p) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]) >= 0;
    const hit = (p, q) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], ex = B[0] - A[0], ey = B[1] - A[1];
      const t = ((A[0] - p[0]) * ey - (A[1] - p[1]) * ex) / (dx * ey - dy * ex);
      return [p[0] + dx * t, p[1] + dy * t];
    };
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const P = poly[k], Q = poly[(k + 1) % poly.length];
      if (inside(Q)) { if (!inside(P)) out.push(hit(P, Q)); out.push(Q); }
      else if (inside(P)) out.push(hit(P, Q));
    }
    poly = out;
    if (!poly.length) break;
  }
  return poly.flat();
}

export function drawHead(g, o) {
  const sk = hex(SKIN[o.skin]), hc = hex(HAIRC[o.hairC]), ac = hex(accentOf(o));
  if (o.hair === 2) { g.circle(-13, -11, 9).fill(hc); g.circle(-5, -17, 8).fill(hc); }
  if (o.hair === 3) for (let i = 0; i <= 8; i++) { const q = Math.PI * (0.62 + i * 0.16); g.circle(Math.cos(q) * 15, Math.sin(q) * 15, 6.5).fill(hc); }
  g.circle(13.5, 1.5, 3.4).fill(sk);
  g.circle(0, 0, 15).fill(sk);
  g.circle(-2, 2, 4).fill(shade(sk, 0.86));
  // soft cheek light for a rounder, less flat face
  g.circle(-4, -6, 7).fill({ color: 0xffffff, alpha: 0.12 });
  if (o.acc === 7) g.poly(bandInCircle(15.5, -20, -7, 20, 1)).fill(0xff4d4d);
  if (o.sleep) {
    g.moveTo(7 + Math.cos(0.1 * Math.PI) * 2.6, -2 + Math.sin(0.1 * Math.PI) * 2.6).arc(7, -2, 2.6, 0.1 * Math.PI, 0.9 * Math.PI).stroke({ width: 2, color: INK, cap: 'round' });
  } else {
    g.ellipse(7.5, -2, 2.3, 3).fill(INK);
    g.circle(8.2, -3, 0.9).fill(0xffffff);
  }
  g.circle(6, 6, 3.4).fill({ color: 0xff5a78, alpha: 0.35 });
  g.moveTo(9 + Math.cos(0.15 * Math.PI) * 3.6, 5 + Math.sin(0.15 * Math.PI) * 3.6).arc(9, 5, 3.6, 0.15 * Math.PI, 0.75 * Math.PI).stroke({ width: 1.8, color: 0x7a2a2a, cap: 'round' });
  if (o.hair <= 1) {
    g.moveTo(Math.cos(0.72 * Math.PI) * 17, Math.sin(0.72 * Math.PI) * 17).arc(0, 0, 17, 0.72 * Math.PI, 1.88 * Math.PI)
      .lineTo(9, -9).quadraticCurveTo(1, -6, -5, -4).quadraticCurveTo(-10, 2, -10.5, 13).closePath().fill(hc);
  }
  if (o.hair === 1) for (const q of [1.18, 1.34, 1.5, 1.66]) {
    const a1 = q * Math.PI;
    g.poly([Math.cos(a1 - 0.17) * 15, Math.sin(a1 - 0.17) * 15, Math.cos(a1 - 0.05) * 27, Math.sin(a1 - 0.05) * 27, Math.cos(a1 + 0.17) * 15, Math.sin(a1 + 0.17) * 15]).fill(hc);
  }
  if (o.hair >= 2) {
    g.moveTo(Math.cos(0.82 * Math.PI) * 16.3, Math.sin(0.82 * Math.PI) * 16.3).arc(0, 0, 16.3, 0.82 * Math.PI, 1.86 * Math.PI)
      .quadraticCurveTo(0, -8, -11, 5).closePath().fill({ color: hc, alpha: o.hair === 4 ? 0.6 : 1 });
  }
  // glossy hair highlight
  if (o.hair !== 4) g.moveTo(-9, -10).quadraticCurveTo(-2, -16, 6, -14).stroke({ width: 2.2, color: 0xffffff, alpha: 0.25, cap: 'round' });
  if (o.acc === 1) {
    g.poly(bandInCircle(17.5, -20, -12, 20, -7, -0.12)).fill(ac);
    g.poly([-15, -7, -24, -2, -21, -9]).fill(ac);
  }
  if (o.acc === 2) {
    g.moveTo(-17.5, -2).arc(0, -2, 17.5, Math.PI, TAU).closePath().fill(ac);
    g.ellipse(17, -3, 12, 3.2).fill(ac);
    g.circle(0, -19, 2.5).fill(0xff4d4d);
  }
  if (o.acc === 3) {
    g.poly([-9, -14, -20, -22, -18, -8]).fill(0xff6fb5);
    g.poly([-9, -14, -2, -26, -14, -24]).fill(0xff6fb5);
    g.circle(-9, -14, 3.5).fill(0xff4d4d);
  }
  if (o.acc === 5) {
    g.poly([-11, -11, -12, -25, -5, -18, 0, -28, 5, -18, 12, -25, 11, -11]).fill(0xffc61a).stroke({ width: 1.5, color: 0xc98f00, join: 'round' });
    g.circle(0, -15, 2.2).fill(0xff4d4d);
  }
  if (o.acc === 6) {
    g.moveTo(3, -4).lineTo(-13, -2).stroke({ width: 2, color: INK });
    g.roundRect(2, -6.5, 12, 7, 3).fill(INK);
    g.rect(5, -5, 4, 1.6).fill({ color: 0xffffff, alpha: 0.5 });
  }
  return g;
}

export class Athlete extends Container {
  constructor(outfit) {
    super();
    this.outfit = outfit || null; // null = live outfit from `kid`
    this.cape = new Graphics();
    this.armB = this.makeArm(); this.legB = this.makeLeg();
    this.neck = capsule(19, 9);
    this.torso = capsule(34, 24);
    this.pants = capsule(9, 25);
    this.star = new Graphics();
    this.legF = this.makeLeg();
    this.headC = new Container(); this.headG = new Graphics(); this.headC.addChild(this.headG);
    this.armF = this.makeArm();
    this.addChild(this.cape, this.armB.c, this.legB.c, this.neck, this.torso, this.pants, this.star, this.legF.c, this.headC, this.armF.c);
    this.key = '';
    this.refresh();
  }
  makeArm() {
    const c = new Container(), upper = capsule(18, 9), fore = capsule(17, 9), sleeve = capsule(10, 12), hand = new Graphics();
    hand.circle(0, 0, 5.3).fill(0xffffff);
    c.addChild(upper, fore, sleeve, hand);
    return { c, upper, fore, sleeve, hand };
  }
  makeLeg() {
    const c = new Container(), thigh = capsule(24, 13), shin = capsule(24, 13), sole = capsule(12, 11), shoe = capsule(12, 7);
    sole.tint = INK;
    c.addChild(thigh, shin, sole, shoe);
    return { c, thigh, shin, sole, shoe };
  }
  get o() { return this.outfit ? Object.assign({}, kid, this.outfit) : kid; }
  refresh() {
    const o = this.o, key = JSON.stringify(o);
    if (key === this.key) return;
    this.key = key;
    const sk = hex(SKIN[o.skin]), sh = hex(SHIRT[o.shirt]), pa = hex(PANTS[o.pants]);
    const tintArm = (a, back) => { const k = back ? shade(sk, 0.84) : sk; a.upper.tint = a.fore.tint = a.hand.tint = k; a.sleeve.tint = back ? shade(sh, 0.84) : sh; };
    tintArm(this.armB, true); tintArm(this.armF, false);
    const tintLeg = (l, back) => { l.thigh.tint = l.shin.tint = back ? shade(pa, 0.75) : pa; l.shoe.tint = back ? 0xcfd6e0 : 0xffffff; };
    tintLeg(this.legB, true); tintLeg(this.legF, false);
    this.neck.tint = sk; this.torso.tint = sh; this.pants.tint = pa;
    this.star.clear().poly(starPoints(0, 0, 6)).fill(hex(accentOf(o)));
    if (o.shirt === 7) this.star.stroke({ width: 1, color: 0x000000, alpha: 0.08 });
    this.headG.clear(); drawHead(this.headG, o);
    this.cape.visible = o.acc === 4;
  }
  pose(p) {
    this.refresh();
    const j = joints(p), o = this.o;
    const arm = (a, J) => {
      const [E, Hd, d] = J;
      place(a.upper, j.sh[0], j.sh[1], E[0], E[1]);
      place(a.fore, E[0], E[1], Hd[0], Hd[1]);
      place(a.sleeve, j.sh[0], j.sh[1], j.sh[0] + d[0], j.sh[1] + d[1]);
      a.hand.position.set(Hd[0], Hd[1]);
    };
    const leg = (l, J) => {
      const [K, F, b] = J, f = [b[1], -b[0]];
      place(l.thigh, 0, 14, K[0], K[1]);
      place(l.shin, K[0], K[1], F[0], F[1]);
      const ax = F[0] - f[0] * 3, ay = F[1] - f[1] * 3, bx = F[0] + f[0] * 9, by = F[1] + f[1] * 9;
      place(l.sole, ax, ay, bx, by); place(l.shoe, ax, ay, bx, by);
    };
    arm(this.armB, j.ab); arm(this.armF, j.af); leg(this.legB, j.lb); leg(this.legF, j.lf);
    place(this.neck, j.sh[0], j.sh[1], j.head[0], j.head[1]);
    place(this.torso, 0, 14, j.sh[0], j.sh[1]);
    const u = up(p.t);
    place(this.pants, 0, 14, u[0], 14 + u[1]);
    this.star.position.set(u[0] * 22 + 1, 14 + u[1] * 22); this.star.rotation = p.t;
    this.headC.position.set(j.head[0], j.head[1]); this.headC.rotation = p.t + p.h;
    if (o.acc === 4) {
      const w = Math.sin(performance.now() / 120) * 5, s = j.sh, h = j.hip;
      this.cape.clear().moveTo(s[0] - 3, s[1] - 2).quadraticCurveTo(s[0] - 30, s[1] + 18 + w, h[0] - 38, h[1] + 26 + w)
        .lineTo(h[0] - 20, h[1] + 30).quadraticCurveTo(h[0] - 6, h[1] + 8, s[0] + 4, s[1] + 2).closePath().fill(o.shirt === 0 ? 0x3b5bdb : 0xff4d4d);
    }
  }
}

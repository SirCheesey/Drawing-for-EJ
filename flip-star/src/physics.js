// Body physics, poses and joint maths for the side-view athlete (ported from Flip Star V2).
import { TAU } from './state.js';

export const POSES = {
  stand: { t: 0, h: 0, hf: 0.06, kf: 0.08, hb: -0.06, kb: 0.06, sf: 0.15, ef: 0.3, sb: -0.15, eb: 0.3 },
  stick: { t: 0.15, h: -0.15, hf: 0.5, kf: 0.9, hb: 0.45, kb: 0.85, sf: 2.75, ef: 0.05, sb: 2.5, eb: 0.05 },
  crouch: { t: 0.6, h: -0.35, hf: 1.3, kf: 2.2, hb: 1.2, kb: 2.1, sf: -0.8, ef: 0.3, sb: -0.95, eb: 0.3 },
  jump: { t: -0.05, h: 0.1, hf: -0.08, kf: 0.12, hb: -0.18, kb: 0.22, sf: 2.95, ef: 0, sb: 2.8, eb: 0 },
  open: { t: 0.05, h: 0, hf: 0.25, kf: 0.3, hb: 0.15, kb: 0.25, sf: 2.3, ef: 0.1, sb: 2.1, eb: 0.1 },
  tuck: { t: 0.35, h: -0.4, hf: 2.3, kf: 2.6, hb: 2.2, kb: 2.5, sf: 0.6, ef: -1.25, sb: 0.5, eb: -1.15 },
  sit: { t: -0.25, h: 0.15, hf: 1.5, kf: 0.2, hb: 1.45, kb: 0.25, sf: -0.6, ef: 0.3, sb: -0.7, eb: 0.3 },
  oops: { t: -0.45, h: 0.35, hf: 0.9, kf: 0.5, hb: 0.6, kb: 0.4, sf: 2.2, ef: 0.6, sb: 1.7, eb: 0.7 },
  wall: { t: -0.1, h: 0.05, hf: 1.6, kf: 1.4, hb: -0.25, kb: 0.7, sf: 2.6, ef: 0.1, sb: 2.3, eb: 0.1 },
};
const PKEYS = Object.keys(POSES.stand);
export function runPose(p, lean) {
  const s = Math.sin(p), c = Math.cos(p);
  return { t: lean || 0.28, h: -0.15, hf: 0.9 * s, kf: 0.3 + 1.1 * (0.5 + 0.5 * c), hb: -0.9 * s, kb: 0.3 + 1.1 * (0.5 - 0.5 * c), sf: -0.95 * s, ef: 1.5, sb: 0.95 * s, eb: 1.5 };
}
export const copyPose = (p) => Object.assign({}, p);
export function blend(cur, tgt, k) { for (const key of PKEYS) cur[key] += (tgt[key] - cur[key]) * k; }

export const up = (a) => [Math.sin(a), -Math.cos(a)];
export const dn = (a) => [Math.sin(a), Math.cos(a)];
export function joints(p) {
  const hip = [0, 14], u = up(p.t), sh = [u[0] * 34, 14 + u[1] * 34];
  const L = (ha, ka) => { const a = dn(ha), K = [a[0] * 24, 14 + a[1] * 24], b = dn(ha - ka); return [K, [K[0] + b[0] * 24, K[1] + b[1] * 24], b]; };
  const A = (sa, ea) => { const a = dn(sa), E = [sh[0] + a[0] * 18, sh[1] + a[1] * 18], b = dn(sa + ea); return [E, [E[0] + b[0] * 17, E[1] + b[1] * 17], a]; };
  const hu = up(p.t + p.h);
  return { hip, sh, head: [sh[0] + hu[0] * 19, sh[1] + hu[1] * 19], lf: L(p.hf, p.kf), lb: L(p.hb, p.kb), af: A(p.sf, p.ef), ab: A(p.sb, p.eb), u };
}
export function poseLow(p) {
  const j = joints(p);
  return Math.max(j.hip[1] + 10, j.lf[0][1] + 7, j.lb[0][1] + 7, j.lf[1][1] + 6, j.lb[1][1] + 6, j.head[1] + 16);
}

export const FOOT = 64;
export function body() {
  return { x: 0, y: 0, vx: 0, vy: 0, ang: 0, target: 0, flips: 0, done: 0, dir: -1, air: false, tt: 0, landT: 0, sq: 0, run: 0, stumble: 0, ph: FOOT, state: 'idle', pose: copyPose(POSES.stand), trail: [], trT: 0, cele: 0 };
}
export function takeoff(b, vy, dir) { b.air = true; b.vy = vy; b.y = Math.max(b.y, 1); b.flips = 1; b.done = 0; b.dir = dir; b.ang = 0; b.target = dir * TAU; b.tt = 0; b.trail = []; }
export function hop(b, vy) { b.air = true; b.vy = vy; b.y = Math.max(b.y, 1); b.flips = 0; b.done = 0; b.tt = 0; }
export function moreFlip(b, max, lift) {
  if (!b.air || !b.flips || b.flips >= max) return false;
  b.flips++; b.target += b.dir * TAU; b.vy = Math.max(b.vy, lift); return true;
}
export function physics(b, dt, g, onDone, onLand) {
  b.x += b.vx * dt;
  if (b.air) {
    b.tt += dt; b.vy -= g * dt; b.y += b.vy * dt;
    const rem = b.target - b.ang;
    if (Math.abs(rem) > 1e-3) {
      const tl = (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * g * Math.max(0, b.y)))) / g;
      const sp = Math.max(7, Math.abs(rem) / Math.max(0.1, tl - 0.1));
      b.ang += Math.sign(rem) * Math.min(Math.abs(rem), sp * dt);
    }
    const done = Math.floor(Math.abs(b.ang) / TAU + 1e-4);
    if (done > b.done) { b.done = done; onDone && onDone(done); }
    b.trT -= dt;
    if (b.flips && b.trT <= 0) { b.trT = 0.035; b.trail.push({ x: b.x, y: b.y, a: b.ang, p: copyPose(b.pose), l: 1 }); if (b.trail.length > 5) b.trail.shift(); }
    if (b.y <= 0 && b.vy < 0) {
      const n = b.flips; b.y = 0; b.vy = 0; b.air = false; b.ang = b.target = 0; b.flips = 0; b.landT = 0.36; b.sq = 1;
      onLand && onLand(n);
    }
  }
  for (const t of b.trail) t.l -= dt * 3;
  b.trail = b.trail.filter((t) => t.l > 0);
  b.landT = Math.max(0, b.landT - dt); b.sq = Math.max(0, b.sq - dt * 4); b.stumble = Math.max(0, b.stumble - dt);
}
export function airPose(b) {
  if (!b.flips) return b.vy > 0 ? POSES.jump : POSES.open;
  if (b.tt < 0.08) return POSES.jump;
  return Math.abs(b.target - b.ang) > 0.75 ? POSES.tuck : POSES.open;
}
export function settle(b, dt) {
  const tgt = b.air ? FOOT + b.y : poseLow(b.pose) + b.y;
  b.ph = b.air ? tgt : b.ph + (tgt - b.ph) * Math.min(1, dt * 22);
}

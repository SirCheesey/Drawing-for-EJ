// Athlete + motion-trail ghosts + flip swoosh + floor shadow, driven by a physics body.
import { Container, Sprite } from 'pixi.js';
import { OutlineFilter } from 'pixi-filters';
import { Athlete } from './athlete.js';
import { FOOT } from './physics.js';
import { TX } from './assets.js';

export function outline(target, thickness = 2.5) {
  const f = new OutlineFilter({ thickness, color: 0x1d2433, alpha: 0.85, quality: 0.25 });
  f.resolution = Math.min(2, window.devicePixelRatio || 1);
  target.filters = [f];
  return f;
}

export class Figure extends Container {
  constructor(outfit) {
    super();
    this.shadow = new Sprite(TX.dot); this.shadow.anchor.set(0.5); this.shadow.tint = 0x000000;
    this.ghosts = [];
    const gc = new Container();
    for (let i = 0; i < 5; i++) { const g = new Athlete(outfit); g.visible = false; this.ghosts.push(g); gc.addChild(g); }
    this.swoosh = new Sprite(TX.twirl_02); this.swoosh.anchor.set(0.5); this.swoosh.blendMode = 'add'; this.swoosh.visible = false;
    this.athlete = new Athlete(outfit);
    outline(this.athlete);
    this.addChild(this.shadow, gc, this.swoosh, this.athlete);
  }
  // shadowY: local y of the floor under the athlete (null hides it)
  update(b, x, baseY, s = 1, wob = 0, shadowY = null) {
    for (let i = 0; i < 5; i++) {
      const g = this.ghosts[i], t = b.trail[i];
      g.visible = !!t;
      if (!t) continue;
      g.alpha = 0.16 * t.l;
      g.position.set(x + (t.x - b.x), baseY - (FOOT + t.y) * s); g.rotation = t.a; g.scale.set(s);
      g.pose(t.p);
    }
    const a = this.athlete;
    a.position.set(x, baseY - b.ph * s); a.rotation = b.ang + wob; a.scale.set(s);
    a.pose(b.pose);
    const sw = this.swoosh, spin = b.air && b.flips > 0;
    sw.visible = spin;
    if (spin) {
      sw.position.set(x, baseY - (b.ph - 8) * s);
      sw.rotation = b.ang + (b.dir > 0 ? Math.PI * 0.75 : -Math.PI * 0.25);
      sw.scale.set((b.dir > 0 ? 1 : -1) * 150 * s / 256, 150 * s / 256);
      sw.alpha = Math.min(0.75, Math.abs(b.target - b.ang) * 0.5);
      sw.tint = 0xfff7d6;
    }
    const sh = this.shadow;
    sh.visible = shadowY != null;
    if (shadowY != null) {
      const w = Math.max(14, 40 - b.y * 0.05);
      sh.position.set(x, shadowY); sh.scale.set((w * s) / 16, (6 * s) / 16);
      sh.alpha = b.air ? 0.14 : 0.2;
    }
  }
}

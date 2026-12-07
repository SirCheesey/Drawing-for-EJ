// The kids' gym: parallax wall, Kenney-pane windows, pennants, padded mats and a honey wood floor,
// baked into textures once per layout and scrolled as TilingSprites. Plus trampoline, obstacles, wall and flag.
import { Container, Graphics, Sprite, TilingSprite, Rectangle, FillGradient } from 'pixi.js';
import { TX } from './assets.js';
import { starPoints } from './athlete.js';

const INK = 0x1d2433;

export class Gym extends Container {
  constructor(renderer) {
    super();
    this.r = renderer;
    this.key = '';
    this.layers = [];
  }
  bake(g, w, h) {
    const t = this.r.generateTexture({ target: g, frame: new Rectangle(0, 0, w, h), resolution: Math.min(2, window.devicePixelRatio || 1), antialias: true });
    g.destroy({ children: true });
    return t;
  }
  layout(W, H, floorY, S, runway) {
    const key = [W, H, Math.round(floorY), S.toFixed(3), runway].join();
    if (key === this.key) return;
    this.key = key;
    for (const l of this.layers) { l.texture?.destroy(true); l.destroy(); }
    this.layers = [];
    this.removeChildren();

    // wall: teal gradient, darker up high; extends far above for camera lifts
    const wall = new Graphics();
    wall.rect(0, -floorY - 4000, W, 4000).fill(0x0e8a83);
    const grad = new FillGradient({ type: 'linear', start: { x: 0, y: -floorY }, end: { x: 0, y: 0 }, colorStops: [{ offset: 0, color: '#0e8a83' }, { offset: 1, color: '#1db3aa' }], textureSpace: 'global' });
    wall.rect(0, -floorY, W, floorY).fill(grad);
    // big soft spotlight on the wall
    const spot = new Sprite(TX.light_01); spot.anchor.set(0.5); spot.blendMode = 'add'; spot.alpha = 0.22; spot.tint = 0xfff3c4;
    spot.position.set(W / 2, -floorY * 0.45); spot.scale.set((Math.max(W, floorY) * 1.1) / 256);
    this.addChild(wall, spot);

    // windows (Kenney window panes in a frame) with light beams
    const gap = 440 * S, ww = 190 * S, wy = floorY * 0.07, wh = floorY * 0.3;
    {
      const g = new Container(), b = new Graphics();
      b.poly([0, wy + wh, ww, wy + wh, ww + 160 * S, floorY, 60 * S, floorY]).fill({ color: 0xffffff, alpha: 0.06 });
      b.roundRect(-6 * S, wy - 6 * S, ww + 12 * S, wh + 12 * S, 14 * S).fill(0x0b6e69);
      const sky = new FillGradient({ type: 'linear', start: { x: 0, y: wy }, end: { x: 0, y: wy + wh }, colorStops: [{ offset: 0, color: '#8fd8ff' }, { offset: 1, color: '#e6fbff' }], textureSpace: 'global' });
      b.roundRect(0, wy, ww, wh, 10 * S).fill(sky);
      // a little cloud outside
      b.circle(ww * 0.62, wy + wh * 0.34, 16 * S).circle(ww * 0.75, wy + wh * 0.3, 20 * S).circle(ww * 0.86, wy + wh * 0.36, 14 * S).fill({ color: 0xffffff, alpha: 0.9 });
      g.addChild(b);
      const pane = new Sprite(TX.window_01); pane.tint = 0xffffff; pane.alpha = 0.35;
      pane.position.set(-ww * 0.02, wy - wh * 0.02); pane.width = ww * 1.04; pane.height = wh * 1.04;
      const bars = new Graphics();
      bars.moveTo(ww / 2, wy).lineTo(ww / 2, wy + wh).moveTo(0, wy + wh / 2).lineTo(ww, wy + wh / 2).stroke({ width: 6 * S, color: 0x0b6e69 });
      bars.roundRect(8 * S, wy + 8 * S, ww * 0.3, wh - 16 * S, 6 * S).fill({ color: 0xffffff, alpha: 0.35 });
      g.addChild(pane, bars);
      const ts = new TilingSprite({ texture: this.bake(g, gap, floorY), width: W, height: floorY });
      ts.y = -floorY; ts.f = 0.25; this.add(ts);
    }
    // pennant bunting
    {
      const sp = 230 * S, py = floorY * 0.47, cols = [0xff4d4d, 0xffd23f, 0x1ea7fd, 0xffffff, 0xff9f1c], g = new Graphics(), h = 90 * S;
      for (let k = 0; k < 5; k++) {
        const x0 = k * sp;
        g.moveTo(x0, 6 * S).quadraticCurveTo(x0 + sp / 2, 6 * S + 44 * S, x0 + sp, 6 * S).stroke({ width: 2.5, color: 0xffffff, alpha: 0.85 });
        for (let j = 0; j < 5; j++) {
          const u = (j + 0.5) / 5, x = x0 + u * sp, y = 6 * S + 4 * u * (1 - u) * 22 * S;
          g.poly([x - 14 * S, y, x + 14 * S, y, x, y + 30 * S]).fill(cols[(j + k * 2) % 5]);
          g.poly([x - 14 * S, y, x, y, x, y + 30 * S]).fill({ color: 0x000000, alpha: 0.08 });
        }
      }
      const ts = new TilingSprite({ texture: this.bake(g, 5 * sp, h), width: W, height: h });
      ts.y = -floorY + py - 6 * S; ts.f = 0.4; this.add(ts);
    }
    // padded mats along the wall
    {
      const pw = 120 * S, ph = 95 * S, g = new Graphics();
      const mg = new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: ph }, colorStops: [{ offset: 0, color: '#3a70e8' }, { offset: 1, color: '#2453c4' }], textureSpace: 'global' });
      g.rect(0, 0, pw, ph).fill(mg);
      g.rect(0, 0, pw, 10 * S).fill(0x4f83f2);
      g.rect(0, 0, 3 * S, ph).fill({ color: 0x000000, alpha: 0.18 });
      g.rect(3 * S, 10 * S, 2 * S, ph - 10 * S).fill({ color: 0xffffff, alpha: 0.12 });
      const ts = new TilingSprite({ texture: this.bake(g, pw, ph), width: W, height: ph });
      ts.y = -ph; ts.f = 0.7; this.add(ts);
    }
    // honey wood floor
    {
      const bw = 260 * S, rh = 26 * S, rows = Math.ceil((H - floorY + 2) / rh) + 1, fh = rows * rh, g = new Graphics();
      g.rect(0, 0, bw, fh).fill(0xeaa53e);
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        g.rect(0, y + rh * 0.35, bw, rh * 0.18).fill({ color: 0xffffff, alpha: 0.07 });
        g.rect(0, y + rh - 2, bw, 2).fill(0xd48e2c);
        const sx = (r * 90 * S) % bw;
        g.rect(sx, y, 2, rh).fill(0xd48e2c);
      }
      const ts = new TilingSprite({ texture: this.bake(g, bw, fh), width: W, height: fh });
      ts.y = 0; ts.f = 1; this.add(ts);
      const shadow = new Graphics();
      const sg = new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 18 * S }, colorStops: [{ offset: 0, color: 'rgba(0,0,0,0.25)' }, { offset: 1, color: 'rgba(0,0,0,0)' }], textureSpace: 'global' });
      shadow.rect(0, 0, W, 18 * S).fill(sg);
      this.addChild(shadow);
    }
    if (runway) {
      const g = new Graphics();
      g.rect(0, 0, W, 30 * S).fill(0x2f6fe0).rect(0, 2 * S, W, 3 * S).fill(0xffffff).rect(0, 26 * S, W, 4 * S).fill({ color: 0x000000, alpha: 0.15 });
      this.addChild(g);
    }
  }
  add(ts) { this.layers.push(ts); this.addChild(ts); }
  scroll(px) { for (const l of this.layers) l.tilePosition.x = -px * l.f; }
}

export const MAT = 95;
export class Tramp extends Container {
  constructor() {
    super();
    this.shadow = new Sprite(TX.dot); this.shadow.anchor.set(0.5); this.shadow.tint = 0x000000; this.shadow.alpha = 0.2;
    this.shadow.position.set(0, 2); this.shadow.scale.set((150 * 1.05) / 16, 8 / 16);
    this.g = new Graphics();
    this.addChild(this.shadow, this.g);
  }
  update(b) {
    const w = 150, dip = b.sq * 24, g = this.g.clear();
    for (const m of [-1, 1]) {
      g.moveTo(m * w * 0.82, -MAT).lineTo(m * w * 0.98, 0).stroke({ width: 10, color: INK, cap: 'round' });
      g.roundRect(m * w * 0.98 - 12, -4, 24, 8, 4).fill(0x39415a);
    }
    for (let i = -6; i <= 6; i++) {
      const x = i * w / 6.5;
      g.moveTo(x, -MAT - 6).lineTo(x * 0.98, -MAT + dip * (1 - Math.abs(i) / 7) * 1.6).stroke({ width: 2, color: 0x9aa4b2 });
    }
    g.roundRect(-w - 16, -MAT - 8, 2 * w + 32, 16, 8).fill(0x3b5bdb);
    g.roundRect(-w - 12, -MAT - 7, 2 * w + 24, 4, 2).fill({ color: 0xffffff, alpha: 0.25 });
    for (let i = -4; i <= 4; i++) g.roundRect(i * w * 0.22 - 9, -MAT - 6, 18, 12, 4).fill(0xffd23f);
    g.moveTo(-w, -MAT).quadraticCurveTo(0, -MAT + dip * 2, w, -MAT).stroke({ width: 8, color: INK, cap: 'round' });
    return dip;
  }
}

export function makeObstacle(o) {
  const c = new Container(), glow = new Graphics(), body = new Graphics(), shadow = new Graphics();
  glow.ellipse(-120, 2, 60, 9).fill(0xffd23f);
  shadow.ellipse(0, 2, o.w * 0.6, 6).fill({ color: 0x000000, alpha: 0.15 });
  if (o.t === 1) {
    body.roundRect(-o.w / 2, -o.h, o.w, o.h, 12).fill(o.col);
    body.roundRect(-o.w / 2, -o.h, o.w, 12, 6).fill({ color: 0xffffff, alpha: 0.35 });
    body.roundRect(-o.w / 2 + 6, -o.h * 0.45, o.w - 12, 4, 2).fill({ color: 0x000000, alpha: 0.12 });
  } else if (o.t === 0) {
    body.poly([-o.w / 2, 0, -5, -o.h, 5, -o.h, o.w / 2, 0]).fill(0xff8a1c);
    body.poly([-4, -o.h + 4, 1, -o.h + 4, -o.w * 0.18, -4, -o.w * 0.34, -4]).fill({ color: 0xffffff, alpha: 0.25 });
    body.rect(-o.w * 0.3, -o.h * 0.55, o.w * 0.6, 8).fill(0xffffff);
    body.roundRect(-o.w / 2 - 6, -6, o.w + 12, 8, 3).fill(0xe06d00);
  } else {
    for (const m of [-1, 1]) body.moveTo(m * o.w / 2, 0).lineTo(m * o.w / 2, -o.h).stroke({ width: 8, color: 0xffffff, cap: 'round' });
    body.roundRect(-o.w / 2 - 6, -o.h - 8, o.w + 12, 16, 8).fill(o.col);
    body.roundRect(-o.w / 2 - 2, -o.h - 6, o.w + 4, 4, 2).fill({ color: 0xffffff, alpha: 0.35 });
  }
  const bodyC = new Container(); bodyC.addChild(shadow, body);
  c.addChild(glow, bodyC);
  c.glow = glow; c.bodyC = bodyC; c.shadowG = shadow;
  return c;
}

export class Wall extends Container {
  constructor(x) {
    super();
    const g = new Graphics();
    g.roundRect(x - 520, -4, 520, 12, 6).fill(0xff4d4d);
    g.roundRect(x - 4, -524, 118, 532, 10).fill({ color: 0x000000, alpha: 0.12 });
    g.roundRect(x, -520, 110, 524, 8).fill(0xdfe6ee).stroke({ width: 3, color: 0xb9c4d0 });
    for (let y = -500; y < 0; y += 100) g.moveTo(x, y).lineTo(x + 110, y).stroke({ width: 3, color: 0xb9c4d0 });
    g.rect(x + 6, -516, 10, 516).fill({ color: 0xffffff, alpha: 0.5 });
    this.halo = new Graphics().roundRect(x - 26, -190, 40, 170, 14).fill({ color: 0xffd23f, alpha: 0.35 });
    this.pad = new Graphics().roundRect(x - 8, -170, 16, 130, 7).fill(0xffffff);
    this.glowS = new Sprite(TX.circle_05); this.glowS.anchor.set(0.5); this.glowS.blendMode = 'add'; this.glowS.tint = 0xffd23f;
    this.glowS.position.set(x, -105); this.glowS.scale.set(2.4, 3.2);
    const marks = new Graphics();
    for (const [dx, dy] of [[-2, -120], [3, -96], [-1, -74]]) marks.rect(x + dx - 3, dy, 7, 7).fill({ color: 0xffffff, alpha: 0.7 });
    this.addChild(g, this.glowS, this.halo, this.pad, marks);
  }
  update(glow) {
    const a = glow ? 0.6 + 0.4 * Math.sin(performance.now() / 80) : 0.9;
    this.halo.visible = glow; this.glowS.visible = glow; this.glowS.alpha = a * 0.8;
    this.pad.tint = glow ? 0xffd23f : 0xffbe28; this.pad.alpha = a;
  }
}

export class Finish extends Container {
  constructor(x) {
    super();
    this.fx = x;
    const g = new Graphics();
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) g.rect(x - 12 + k * 12, r * 7, 12, 7).fill((r + k) % 2 ? 0xffffff : INK);
    g.moveTo(x + 40, 0).lineTo(x + 40, -260).stroke({ width: 7, color: INK, cap: 'round' });
    g.circle(x + 40, -262, 7).fill(0xffd23f);
    this.flag = new Graphics();
    this.addChild(g, this.flag);
  }
  update() {
    const x = this.fx, w = Math.sin(performance.now() / 200) * 6;
    this.flag.clear().moveTo(x + 43, -258).quadraticCurveTo(x + 80, -250 + w, x + 120, -255).lineTo(x + 115, -200)
      .quadraticCurveTo(x + 80, -205 - w, x + 43, -200).closePath().fill(0xff4d4d)
      .poly(starPoints(x + 80, -228, 13)).fill(0xffd23f);
  }
}

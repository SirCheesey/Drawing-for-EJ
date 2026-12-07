// Small outfit pictures for the dress-up buttons and the "New!" unlock badge, rendered by Pixi.
import { Container, Graphics, Rectangle } from 'pixi.js';
import { ctx } from './ctx.js';
import { kid } from './state.js';
import { drawHead, Athlete } from './athlete.js';
import { POSES } from './physics.js';

const cache = new Map();
export function thumb(ov, px) {
  const o = Object.assign({}, kid, ov), key = JSON.stringify(o) + px;
  let url = cache.get(key);
  if (!url) {
    const c = new Container();
    let frame;
    if (ov.acc === 4) {
      const a = new Athlete(o); a.pose(POSES.stand); c.addChild(a);
      frame = new Rectangle(-95, -95, 190, 190);
    } else {
      const g = new Graphics(); drawHead(g, o); c.addChild(g);
      frame = new Rectangle(1 - 23, -3 - 23, 46, 46);
    }
    const r = ctx.app.renderer;
    const tex = r.generateTexture({ target: c, frame, resolution: (px * 2) / frame.width, antialias: true });
    url = r.extract.canvas(tex).toDataURL();
    tex.destroy(true); c.destroy({ children: true });
    cache.set(key, url);
  }
  const img = new Image();
  img.src = url; img.className = 'thumb'; img.alt = ''; img.draggable = false;
  return img;
}

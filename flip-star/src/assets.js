// Loads the Kenney CC0 particle textures and bakes a few shapes into textures.
import { Assets, Graphics, Texture } from 'pixi.js';
import { starPoints } from './athlete.js';

const BASE = import.meta.env.BASE_URL;
export const TX = {};
const FX = ['star_06', 'star_09', 'magic_05', 'circle_05', 'smoke_04', 'circle_02', 'twirl_02', 'window_01', 'symbol_01', 'light_01'];

export async function loadAssets(renderer) {
  // Decode on the main thread: worker fetches bypass the service worker, which breaks offline play.
  Assets.setPreferences({ preferWorkers: false });
  await Promise.all(FX.map(async (k) => {
    try { TX[k] = await Assets.load({ alias: k, src: `${BASE}media/fx/${k}.png` }); } catch (e) { TX[k] = Texture.WHITE; }
  }));
  const bake = (g, res = 3) => renderer.generateTexture({ target: g, resolution: res, antialias: true });
  // crisp 5-point star with a rim, drawn white so it can be tinted
  TX.star = bake(new Graphics().poly(starPoints(0, 0, 24, 0, 0.47)).fill(0xffffff));
  TX.starRim = bake(new Graphics().poly(starPoints(0, 0, 24, 0, 0.47)).fill(0xffffff).stroke({ width: 5, color: 0xffffff, join: 'round' }));
  TX.rect = bake(new Graphics().roundRect(0, 0, 14, 7, 2).fill(0xffffff));
  TX.gem = bake(new Graphics().poly(starPoints(0, 0, 20)).fill(0xffd23f).stroke({ width: 4, color: 0xffffff, join: 'round' }));
  TX.dot = bake(new Graphics().circle(0, 0, 16).fill(0xffffff));
}

// Saved data, levels and shared constants.
export const TAU = Math.PI * 2;
export const rnd = (n) => Math.floor(Math.random() * n);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const store = {
  get(k, d) {
    try { const v = localStorage.getItem('flipstar.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  },
  set(k, v) {
    try { localStorage.setItem('flipstar.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ }
  },
};

export const SKIN = ['#fbdcc0', '#efc097', '#d49a6a', '#a96c43', '#7b4a2b', '#4f2f1c'];
export const HAIRC = ['#2b1b12', '#5a3520', '#a0522d', '#e8b64c', '#e0603a', '#3a6df0'];
export const SHIRT = ['#ff4d4d', '#ff9f1c', '#ffd23f', '#2ec46b', '#1ea7fd', '#3b5bdb', '#ff6fb5', '#ffffff'];
export const PANTS = ['#1f2a44', '#3b5bdb', '#2ec46b', '#ff4d4d', '#6b4f3a', '#ff9f1c'];
export const ACC_REQ = [0, 0, 0, 0, 5, 12, 20, 28];
export const ACC_NAME = ['', 'headband', 'cap', 'bow', 'super cape', 'gold crown', 'cool shades', 'hero mask'];

export const kid = Object.assign({ skin: 2, hairC: 0, hair: 0, shirt: 4, pants: 0, acc: 1 }, store.get('kid', {}));
export const settings = Object.assign({ music: true, sfx: true, voice: true, name: 'EJ', unlockAll: false }, store.get('settings', {}));
export const prog = store.get('prog', {});
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
export const T = Object.assign({ limit: 15, used: 0, day: today() }, store.get('timer', {}));
export const totalStars = () => Object.values(prog).reduce((a, b) => a + b, 0);
export const saveSettings = () => store.set('settings', settings);
export const nm = () => (settings.name || '').trim();

// w: world (0 trampoline, 1 tumble track, 2 wall flips)
export const LV = [
  { w: 0, k: 'tramp', dir: -1, n: 1, reps: 2, say: 'Do a backflip! Tap one time.' },
  { w: 0, k: 'tramp', dir: 1, n: 1, reps: 2, say: 'Now a front flip! Tap one time.' },
  { w: 0, k: 'tramp', dir: -1, n: 2, reps: 1, say: 'Double backflip! Tap two times.' },
  { w: 0, k: 'tramp', dir: 1, n: 2, reps: 2, say: 'Two double front flips!' },
  { w: 0, k: 'tramp', dir: -1, n: 3, reps: 1, say: 'Triple backflip! Tap three times, fast!' },
  { w: 1, k: 'run', obs: [0, 0, 0], say: 'Run to the flag! Tap when it glows to flip over the cones.' },
  { w: 1, k: 'run', obs: [0, 1, 0, 2], say: 'Flip over everything and run to the flag!' },
  { w: 1, k: 'run', obs: [2, 1, 0, 2, 1, 0], say: 'The big tumble track! Run to the flag!' },
  { w: 2, k: 'wall', n: 1, reps: 1, obs: [], say: 'Run at the wall! When it glows, tap to flip off it!' },
  { w: 2, k: 'wall', n: 1, reps: 2, obs: [0], say: 'Two wall flips!' },
  { w: 2, k: 'wall', n: 2, reps: 1, obs: [], say: 'Double wall flip! Tap, then tap again in the air!' },
  { w: 2, k: 'wall', n: 2, reps: 1, obs: [0, 1, 2], say: 'Flip over the cones, then a double wall flip!' },
  { w: 2, k: 'wall', n: 3, reps: 1, obs: [0, 2, 1], say: 'The big finale! Triple wall flip!' },
];
export const unlocked = (i) => settings.unlockAll || i === 0 || (prog[i - 1] || 0) > 0;
export const OB = [{ w: 46, h: 62 }, { w: 84, h: 48 }, { w: 74, h: 58 }];

export const hex = (s) => parseInt(s.slice(1), 16);
export function shade(c, f) {
  const n = typeof c === 'string' ? hex(c) : c;
  return (Math.round((n >> 16) * f) << 16) | (Math.round(((n >> 8) & 255) * f) << 8) | Math.round((n & 255) * f);
}
export const accentOf = (o) => (o.shirt === 2 ? '#ff4d4d' : '#ffd23f');
export const COLS = [0xff4d4d, 0xffd23f, 0x1ea7fd, 0x2ec46b, 0xff6fb5, 0xffffff];

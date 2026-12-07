# Flip Star ⭐

A bouncy, toddler-proof flipping game for iPad, rebuilt on **PixiJS 8** as an installable web app.
Nothing needs reading to play: a coach voice says the goals, and every button is a big picture.

## What's in it

- **Free Bounce**: tap the trampoline to flip; tap again in the air for doubles, triples and more.
- **Challenges**: a level map with three worlds:
  - Trampoline: back flips and front flips, singles to triples
  - Tumble track: run to the flag, tapping when the cones glow to flip over them
  - Wall flips: run at the padded wall and tap when it glows to kick off into a flip
- **Jointed side-view athlete**: a PixiJS bone rig with tuck, open, stick, crouch, run and oops poses, plus motion trails
- **Coach voice**: speech synthesis cheers for your child by name
- **Dress Up**: skin, hair, colours, shirts, pants, plus hats and gear that unlock with challenge stars
- **Grown-up controls** (lock icon → math question): daily play timer, +5 minutes, sound and voice toggles, the cheer name, unlock-all and reset progress.
  When time is up, a calm bedtime screen stays until a grown-up unlocks it.

## Install on iPad

Open the site in **Safari** → Share → **Add to Home Screen**. It launches full screen and works offline
(everything is precached by a service worker after the first visit).

## Develop

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
npm run preview  # serve the build
```

Pushing to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`
(Settings → Pages → Source: **GitHub Actions**).

## Code map

| File | What it does |
| --- | --- |
| `src/main.js` | Boots Pixi, screens, dress-up, map, timer, grown-up gate |
| `src/game.js` | Trampoline, tumble track and wall-flip gameplay |
| `src/physics.js` | Body physics, flip timing, poses and joint maths |
| `src/athlete.js` | The jointed athlete rig and head/outfit drawing |
| `src/figure.js` | Athlete + trail ghosts + flip swoosh + shadow |
| `src/scenery.js` | Parallax gym (baked TilingSprites), trampoline, cones, wall, flag |
| `src/scenes.js` | Home hero, dress-up podium, bedtime screen, map backdrop |
| `src/fx.js` | Particles, confetti, pop-up words, tap ripples |
| `src/audio.js` | Kenney samples, synth blips, chiptune loop, coach voice |

## Credits

All third-party art and sound is **CC0 1.0** (public domain) by [Kenney](https://kenney.nl):

- [Particle Pack](https://kenney.nl/assets/particle-pack): sparkles, glows, dust, swoosh, window panes, hearts (`public/media/fx`)
- [Interface Sounds](https://kenney.nl/assets/interface-sounds): pop, ding, stuck-it, nope
- [Impact Sounds](https://kenney.nl/assets/impact-sounds): landings and bonks
- [Digital Audio](https://kenney.nl/assets/digital-audio): star pickup, jump
- [Music Jingles](https://kenney.nl/assets/music-jingles): win, unlock and bedtime jingles

Font: [Baloo 2](https://fonts.google.com/specimen/Baloo+2) (SIL Open Font License), bundled via Fontsource for offline use.
Rendering: [PixiJS](https://pixijs.com) and [pixi-filters](https://github.com/pixijs/filters) (MIT).

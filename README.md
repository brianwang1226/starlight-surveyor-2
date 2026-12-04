# Starlight Surveyor

A 2D space exploration game for the make.fun bounty
[Make the best space exploration game](https://make.fun/c/best-space-exploration-game-20261204-1200).

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/brianwang1226/starlight-surveyor-2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/brianwang1226/starlight-surveyor-2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Fly the survey skiff SS Starling across the Veridian Reach (2600×1800): six
worlds to survey — molten Pyre, ocean Thale, desert Dustfall, ice Frostbite,
ringed giant Halcyon, and the anomaly called the Whisper. Hold E in range to
scan a world (3 seconds each); pocket crystals in the belt (+5 CR each);
mind the fuel (it burns on thrust, free refuel docked at Beacon Station)
and the 6:00 mission clock. Survey all six, dock at Beacon Station, and file
the report for a score and a rank.

Far worlds pay more, so the route is the decision — and the tank only holds
so much.

## Play

Run with `node main.ts` to hand the game in (it writes game/, screenshots/
and dossier.json to `/output`), or play it locally:

```
node serve.ts
# open http://localhost:8080
```

WASD / arrows — thrust (real drift) · E — hold to scan · click a world —
set a beacon (dotted line + distance) · 1–6 — jump the beacon · R —
restart · P — pause · M — mute.

Sounds are synthesised WebAudio; no audio files, no network, no library.

## Structure

- `game/src/config.js` — tuning, places, colours
- `game/src/rng.js` — seeded randomness
- `game/src/world.js` — the simulation: fuel, scanning, crystals, log, win/lose
- `game/src/ship.js` — steering: velocity-matching autopilot with obstacle detour + crystal latch
- `game/src/audio.js` — synthesised sounds
- `game/src/render.js` — all drawing: nebulae, worlds, ship, HUD, discovery log
- `game/src/game.js` — loop, keyboard/mouse input
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot

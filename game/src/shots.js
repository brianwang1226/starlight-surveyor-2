// Starlight Surveyor — deterministic screenshot scenes.
// One job: build the exact world each of the four screenshots shows, by
// flying the real autopilot against the real simulation. No hand-placed
// ships, no fake numbers: what the screenshot shows is what the game
// actually did.

import { SEED, STEP } from './config.js';
import { driveAutopilot } from './ship.js';
import { newWorld, startMission, stepWorld } from './world.js';

function fly(world, until, maxSeconds) {
  const limit = Math.round(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    stepWorld(world, STEP, driveAutopilot(world));
    if (until(world)) break;
  }
  return world;
}

export function stageShot(name, seed) {
  const world = newWorld(seed === undefined ? SEED : seed);
  if (name === 'start') return world;
  startMission(world);
  if (name === 'survey') {
    // Fly until the first world is surveyed, then keep flying until the
    // scan ring is visibly filling on the next one.
    fly(world, (w) => w.surveyedCount >= 1, 300);
    fly(world, (w) => w.scanProgress > 0.05, 120);
    return world;
  }
  if (name === 'belt') {
    // Wait until the ship is deep in the belt — several crystals in the
    // hold and worlds already surveyed — so the frame shows the belt, the
    // ringed giant and the log, not empty space at the mission's start.
    fly(world, (w) => (w.stats.crystals >= 6 && w.surveyedCount >= 3)
      || w.screen !== 'playing', 300);
    return world;
  }
  if (name === 'complete') {
    fly(world, (w) => w.screen === 'complete', 460);
    return world;
  }
  throw new Error(`unknown shot: ${name}`);
}

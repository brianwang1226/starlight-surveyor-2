// Starlight Surveyor — the game shell.
// One job: keyboard and mouse in, frames out. It owns the canvas, the
// loop and the screens; the simulation itself lives in world.js and the
// drawing in render.js.

import { STEP } from './config.js';
import { driveAutopilot } from './ship.js';
import { newWorld, startMission, stepWorld } from './world.js';
import { render } from './render.js';
import {
  isMuted, playClick, playComplete, playCrystal, playScanTick,
  playSurvey, setMuted, setThrust,
} from './audio.js';

export function createGame(canvas, seed) {
  const ctx = canvas.getContext('2d');
  let world = newWorld(seed);
  let paused = false;
  let autopilot = false;
  let muted = false;
  let lastScore = 0;
  let lastCrystals = 0;
  let lastSurveyed = 0;
  let lastScan = 0;
  const keys = new Set();

  function resize() {
    canvas.width = canvas.clientWidth || 1280;
    canvas.height = canvas.clientHeight || 720;
  }

  function screenPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  // The camera recentres on the ship; invert it to find what world point
  // a screen click lands on.
  function toWorld(sx, sy) {
    const w = canvas.width;
    const h = canvas.height;
    let cx;
    let cy;
    if (world.screen === 'title') { cx = 510; cy = 660; } else { cx = world.ship.x; cy = world.ship.y; }
    const camX = Math.max(w / 2, Math.min(2600 - w / 2, cx)) - w / 2;
    const camY = Math.max(h / 2, Math.min(1800 - h / 2, cy)) - h / 2;
    return { x: sx + camX, y: sy + camY };
  }

  function readInput() {
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    let thrust = 0;
    let turn = 0;
    if (up) thrust = 1;
    if (down) thrust = 0.4;
    if (left) turn -= 1;
    if (right) turn += 1;
    // Keyboard thrust is always along the nose; turning re-aims it.
    // (The autopilot drives the same shape through driveAutopilot.)
    return { thrust, turn, scan: keys.has('KeyE') };
  }

  function soundEffects() {
    if (world.credits !== lastScore || world.stats.crystals !== lastCrystals) {
      if (world.stats.crystals !== lastCrystals) playCrystal();
      lastScore = world.credits;
      lastCrystals = world.stats.crystals;
    }
    if (world.surveyedCount !== lastSurveyed) {
      playSurvey();
      lastSurveyed = world.surveyedCount;
    }
    if (world.scanTarget >= 0 && Math.floor(world.scanProgress * 20) !== lastScan) {
      lastScan = Math.floor(world.scanProgress * 20);
      playScanTick(world.scanProgress);
    }
    if (world.screen === 'complete') playComplete();
  }

  function restart() {
    world = newWorld(seed);
    paused = false;
    lastScore = 0;
    lastCrystals = 0;
    lastSurveyed = 0;
    lastScan = 0;
  }

  function onKeyDown(ev) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    if (ev.code === 'KeyM') {
      muted = !muted;
      setMuted(muted);
      return;
    }
    if (ev.code === 'KeyR') {
      restart();
      startMission(world);
      return;
    }
    if (ev.code === 'KeyP') {
      if (world.screen === 'playing') { paused = true; world.screen = 'paused'; }
      else if (world.screen === 'paused') { paused = false; world.screen = 'playing'; }
      return;
    }
    if ((ev.code === 'Enter' || ev.code === 'Space') && world.screen === 'title') {
      playClick();
      startMission(world);
      return;
    }
    if (ev.code >= 'Digit1' && ev.code <= 'Digit6') {
      const i = Number(ev.code.slice(5)) - 1;
      if (world.planets[i] && !world.planets[i].surveyed) {
        world.beacon = i;
        playClick();
      }
      return;
    }
    keys.add(ev.code);
  }

  function onKeyUp(ev) {
    keys.delete(ev.code);
  }

  function onClick(ev) {
    if (world.screen === 'title') {
      playClick();
      startMission(world);
      return;
    }
    if (world.screen !== 'playing') return;
    const p = toWorld(...Object.values(screenPos(ev.clientX, ev.clientY)));
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < world.planets.length; i += 1) {
      const pl = world.planets[i];
      const d = Math.hypot(pl.x - p.x, pl.y - p.y);
      if (d < pl.radius + 30 && d < bestDist) { best = i; bestDist = d; }
    }
    if (best >= 0) {
      world.beacon = best;
      playClick();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  window.addEventListener('resize', resize);
  resize();

  let last = performance.now();
  let acc = 0;
  let frames = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    frames += 1;
    const blink = Math.floor(now / 500) % 2 === 0;
    if (world.screen === 'playing' && !paused) {
      acc += dt;
      let input = readInput();
      if (autopilot) input = driveAutopilot(world);
      let n = 0;
      while (acc >= STEP && n < 5) {
        stepWorld(world, STEP, input);
        acc -= STEP;
        n += 1;
        if (world.screen !== 'playing') break;
      }
      if (n === 5) acc = 0;
      world.ship.thrusting = input.thrust > 0 && world.fuel > 0;
      setThrust(world.ship.thrusting);
      soundEffects();
    } else {
      world.ship.thrusting = false;
      setThrust(false);
    }
    render(ctx, world, canvas.width, canvas.height, blink);
    if (frames === 1) window.__shotReady = false;
    requestAnimationFrame(frame);
  }

  return {
    start() {
      requestAnimationFrame(frame);
    },
    world() {
      return world;
    },
    enableAutopilot() {
      autopilot = true;
    },
  };
}

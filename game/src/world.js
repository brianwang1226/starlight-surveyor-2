// Starlight Surveyor — the simulation.
// One job: the world and its rules. No DOM, no canvas, no input here, so
// the headless sim test can fly whole missions against these functions
// alone: fuel, thrust and drift, scanning, crystals, the clock, adrift,
// filing the report, and the score.
//
// The physics notes are deliberate, not bugs:
// - steering is velocity matching (ship.js): the desired velocity scales
//   with distance to the target, which is what stops the ship orbiting a
//   crystal or a world instead of ever arriving;
// - the ship spawns docked at Beacon Station, so fuel reads 100 until it
//   flies clear of the refuel ring;
// - crystals never spawn inside a planet (placement rejects them).

import {
  BELT, CRYSTAL_PICKUP, MISSION, PLANETS, RANKS, SCAN_RANGE,
  SHIP, STATION, WORLD,
} from './config.js';
import { mulberry32, range } from './rng.js';

export function newWorld(seed) {
  const rng = mulberry32(seed);
  const planets = PLANETS.map((p) => ({ ...p, surveyed: false }));
  const crystals = [];
  let guard = 0;
  while (crystals.length < MISSION.crystalCount && guard < 4000) {
    guard += 1;
    const c = { x: range(rng, BELT.x0, BELT.x1), y: range(rng, BELT.y0, BELT.y1), taken: false };
    let ok = true;
    for (const p of planets) {
      if (Math.hypot(p.x - c.x, p.y - c.y) < p.radius + 30) { ok = false; break; }
    }
    if (ok) {
      for (const o of crystals) {
        if (Math.hypot(o.x - c.x, o.y - c.y) < 70) { ok = false; break; }
      }
    }
    if (ok) crystals.push(c);
  }
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      size: range(rng, 0.6, 2.2), phase: rng() * Math.PI * 2,
    });
  }
  const nebulae = [];
  const hues = [265, 210, 320, 180, 20];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: range(rng, 200, WORLD.width - 200), y: range(rng, 200, WORLD.height - 200),
      radius: range(rng, 260, 520), hue: hues[i % hues.length],
    });
  }
  return {
    seed,
    rng,
    screen: 'title', // title | playing | complete | adrift | timeout | paused
    time: 0,
    fuel: MISSION.fuelMax,
    credits: 0,
    surveyedCount: 0,
    score: 0,
    rank: '',
    log: [],
    planets,
    crystals,
    stars,
    nebulae,
    particles: [],
    ship: { x: STATION.x, y: STATION.y, vx: 0, vy: 0, angle: 0 },
    scanTarget: -1,
    scanProgress: 0,
    beacon: -1, // planet index, or -1 for none
    autopilot: { crystal: -1, waypoint: null },
    stats: { crystals: 0, distance: 0, scans: 0 },
  };
}

export function startMission(world) {
  world.screen = 'playing';
  world.time = 0;
  world.log = ['06:00 on the clock. Six worlds. One tank. Go survey them.'];
}

function log(world, text) {
  world.log.push(text);
  if (world.log.length > 9) world.log.shift();
}

function rankFor(score) {
  for (const r of RANKS) if (score >= r.min) return r.title;
  return 'ROOKIE SURVEYOR';
}

function fileReport(world, reason) {
  const timeLeft = Math.max(0, MISSION.timeLimit - world.time);
  world.score = Math.round(
    world.credits + world.fuel * 2 + timeLeft + world.surveyedCount * 10,
  );
  world.rank = rankFor(world.score);
  if (reason === 'complete') {
    log(world, `Report filed. Score ${world.score} — ${world.rank}.`);
  } else {
    log(world, `Mission over. Score ${world.score} — ${world.rank}.`);
  }
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: range(world.rng, 0.4, 0.9), maxLife: 0.9, color,
      size: range(world.rng, 1.5, 3.5),
    });
  }
  if (world.particles.length > 500) {
    world.particles.splice(0, world.particles.length - 500);
  }
}

function nearestScannable(world) {
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < world.planets.length; i += 1) {
    const p = world.planets[i];
    if (p.surveyed) continue;
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
    if (d < p.radius + SCAN_RANGE && d < bestDist) { best = i; bestDist = d; }
  }
  return best;
}

// One fixed step. `input` is { thrust: 0..1, turn: -1..1, scan: bool }.
export function stepWorld(world, dt, input) {
  if (world.screen !== 'playing') return;
  const ship = world.ship;
  let thrust = Math.max(0, Math.min(1, input.thrust || 0));
  const turn = Math.max(-1, Math.min(1, input.turn || 0));

  world.time += dt;

  // Steering: turn, then thrust along the nose.
  ship.angle += turn * SHIP.turnRate * dt;
  if (world.fuel <= 0) thrust = 0;
  if (thrust > 0) {
    world.fuel = Math.max(0, world.fuel - SHIP.fuelBurn * thrust * dt);
    ship.vx += Math.cos(ship.angle) * SHIP.accel * thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * thrust * dt;
    // Exhaust, seeded so staged shots are byte-identical.
    for (let i = 0; i < 2; i += 1) {
      const back = ship.angle + Math.PI + (world.rng() - 0.5) * 0.7;
      world.particles.push({
        x: ship.x - Math.cos(ship.angle) * 16,
        y: ship.y - Math.sin(ship.angle) * 16,
        vx: Math.cos(back) * 90 + (world.rng() - 0.5) * 30,
        vy: Math.sin(back) * 90 + (world.rng() - 0.5) * 30,
        life: 0.45, maxLife: 0.45, color: '#ffb347', size: 2.5,
      });
    }
  }
  if (world.particles.length > 500) {
    world.particles.splice(0, world.particles.length - 500);
  }

  // Drift: velocity damps a little every step, never to a dead stop.
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  world.stats.distance += Math.hypot(ship.vx, ship.vy) * dt;

  // World edge: a soft bounce, not a wall stop.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // Planets are solid: push out and bounce with restitution 0.4.
  for (const p of world.planets) {
    const dx = ship.x - p.x;
    const dy = ship.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = p.radius + SHIP.radius;
    if (d < min && d > 0.001) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = p.x + nx * min;
      ship.y = p.y + ny * min;
      const vn = ship.vx * nx + ship.vy * ny;
      if (vn < 0) {
        ship.vx -= 1.4 * vn * nx;
        ship.vy -= 1.4 * vn * ny;
      }
    }
  }

  // Docked at Beacon Station the tank refills: docked means slow as well
  // as close — flying through the ring at speed does not refuel, and
  // filing the report on arrival does not top the tank up first.
  const stationDist = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  if (stationDist < STATION.refuelRadius && speed < 25) {
    world.fuel = MISSION.fuelMax;
  }

  // Particles age.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const pt = world.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }

  // Scanning: hold E in range and the ring fills over 3 seconds.
  const target = nearestScannable(world);
  if (input.scan && target >= 0) {
    world.scanTarget = target;
    world.scanProgress += dt / MISSION.scanSeconds;
    const p = world.planets[target];
    if (world.rng() < 0.35) {
      const a = world.rng() * Math.PI * 2;
      const r = p.radius + 8;
      world.particles.push({
        x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r,
        vx: Math.cos(a) * 20, vy: Math.sin(a) * 20,
        life: 0.5, maxLife: 0.5, color: '#7fe7ff', size: 2,
      });
    }
    if (world.scanProgress >= 1) {
      p.surveyed = true;
      world.surveyedCount += 1;
      world.stats.scans += 1;
      world.credits += p.value;
      world.scanProgress = 0;
      world.scanTarget = -1;
      log(world, `${p.name} surveyed +${p.value} CR — ${p.finding}`);
      burst(world, p.x, p.y, p.color, 26, 140);
    }
  } else {
    world.scanTarget = -1;
    world.scanProgress = Math.max(0, world.scanProgress - dt * 2);
  }

  // Crystals: fly through one and it is pocketed.
  for (const c of world.crystals) {
    if (c.taken) continue;
    if (Math.hypot(c.x - ship.x, c.y - ship.y) < CRYSTAL_PICKUP) {
      c.taken = true;
      world.stats.crystals += 1;
      world.credits += MISSION.crystalValue;
      log(world, `Crystal pocketed +${MISSION.crystalValue} CR (${world.stats.crystals} in the hold)`);
      burst(world, c.x, c.y, '#7fe7ff', 14, 110);
    }
  }

  // Filing: all six surveyed and back inside the dock ring.
  if (world.surveyedCount >= world.planets.length && stationDist < STATION.dockRadius) {
    world.screen = 'complete';
    fileReport(world, 'complete');
    return;
  }

  // Out of fuel and stopped means adrift.
  if (world.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 8) {
    world.screen = 'adrift';
    log(world, 'Out of fuel and stopped. Adrift in the Reach.');
    return;
  }

  // The clock runs out.
  if (world.time >= MISSION.timeLimit) {
    world.screen = 'timeout';
    fileReport(world, 'timeout');
  }
}

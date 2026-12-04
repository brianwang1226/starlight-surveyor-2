// Starlight Surveyor — steering.
// One job: the autopilot that flies the mission in the sim test and stages
// the screenshots. It is velocity matching: the desired velocity scales
// with the distance to the target, so the ship slows as it arrives instead
// of orbiting a crystal or a world forever. It latches onto one crystal
// until it is pocketed, and it swings around a planet that blocks the
// direct line instead of pushing through it.
//
// The same { thrust, turn, scan } shape the human keys produce, so the
// autopilot flies through the real stepWorld, never a shortcut.

import { SHIP, STATION } from './config.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Distance from point (px, py) to the segment a->b.
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = clamp(t, 0, 1);
  return { dist: Math.hypot(px - (ax + t * dx), py - (ay + t * dy)), t };
}

function nearestUnsurveyed(world) {
  let best = null;
  let bestDist = Infinity;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
    if (d < bestDist) { best = p; bestDist = d; }
  }
  return best;
}

// Steer toward (tx, ty), arriving at `arriveDist` from it. Returns the
// input stepWorld wants.
function steerTo(world, tx, ty, arriveDist, scan) {
  const ship = world.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const closing = Math.max(0, dist - arriveDist);
  const ux = dist > 0.001 ? dx / dist : 0;
  const uy = dist > 0.001 ? dy / dist : 0;
  // Moving away from the target fast: stop first, then go. Without this
  // the ship orbits its waypoint, braking too late and burning the tank.
  const toward = ship.vx * ux + ship.vy * uy;
  let want = clamp(closing * 1.15, 0, SHIP.maxSpeed);
  if (toward < -60) want = 0;
  const dvx = ux * want - ship.vx;
  const dvy = uy * want - ship.vy;
  const dv = Math.hypot(dvx, dvy);
  if (dv < 4) return { thrust: 0, turn: 0, scan: !!scan };
  const heading = Math.atan2(dvy, dvx);
  const diff = wrapAngle(heading - ship.angle);
  return {
    thrust: Math.abs(diff) < 0.9 ? clamp(dv / 100, 0.15, 1) : 0,
    turn: clamp(diff * 2.5, -1, 1),
    scan: !!scan,
  };
}

export function driveAutopilot(world) {
  if (world.screen !== 'playing') return { thrust: 0, turn: 0, scan: false };
  const ship = world.ship;
  const ap = world.autopilot;

  // All six surveyed: fly home and dock.
  if (world.surveyedCount >= 6) {
    return steerTo(world, STATION.x, STATION.y, 0, false);
  }

  // A latched crystal stays the target until it is pocketed; drop the
  // latch if it drifted too far away to be worth the detour.
  let crystal = null;
  if (ap.crystal >= 0) {
    const c = world.crystals[ap.crystal];
    if (c && !c.taken && Math.hypot(c.x - ship.x, c.y - ship.y) < 800) {
      crystal = c;
    } else {
      ap.crystal = -1;
    }
  }
  const planet = nearestUnsurveyed(world);
  if (!planet) return { thrust: 0, turn: 0, scan: false };

  if (!crystal) {
    // A crystal close by is worth the detour; so is one sitting on the
    // direct line to the next world.
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < world.crystals.length; i += 1) {
      const c = world.crystals[i];
      if (c.taken) continue;
      const dShip = Math.hypot(c.x - ship.x, c.y - ship.y);
      if (dShip < 320 && dShip < bestDist) { best = i; bestDist = dShip; continue; }
      const seg = distToSegment(c.x, c.y, ship.x, ship.y, planet.x, planet.y);
      if (seg.dist < 180 && seg.t > 0.05 && seg.t < 0.9 && dShip < bestDist) {
        best = i; bestDist = dShip;
      }
    }
    if (best !== null) {
      ap.crystal = best;
      crystal = world.crystals[best];
    }
  }

  let tx;
  let ty;
  let arrive = 0;
  let scanning = false;
  if (crystal) {
    tx = crystal.x;
    ty = crystal.y;
    arrive = 10; // close enough: the pickup radius is 28
  } else {
    // Stop just outside the world at scan range and hold E.
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    const stopAt = planet.radius + 55;
    if (d <= planet.radius + 120 && Math.hypot(ship.vx, ship.vy) < 140) {
      scanning = true;
    }
    // Aim at the stop point, not the centre: arrive, then hold still.
    const ux = d > 0.001 ? (ship.x - planet.x) / d : 1;
    const uy = d > 0.001 ? (ship.y - planet.y) / d : 0;
    tx = planet.x + ux * stopAt;
    ty = planet.y + uy * stopAt;
    arrive = 0;
  }

  // Detour: a planet (not the one we are flying to) blocking the direct
  // line gets a waypoint swung around it. The waypoint clears once we
  // are close, or once the line is clear again.
  if (!crystal) {
    // A waypoint goes stale the moment the direct line is clear again,
    // or the ship has arrived at it; never chase a stale one.
    if (ap.waypoint) {
      const wd = Math.hypot(ap.waypoint.x - ship.x, ap.waypoint.y - ship.y);
      const wp = world.planets[ap.waypoint.planet];
      const seg = wp ? distToSegment(wp.x, wp.y, ship.x, ship.y, tx, ty) : null;
      if (wd < 130 || (seg && seg.dist > wp.radius + 70)) ap.waypoint = null;
    }
    // Only detour while still in transit: close to the destination the
    // line may graze a world just left behind, and that is not a block.
    const farFromTarget = Math.hypot(planet.x - ship.x, planet.y - ship.y)
      > planet.radius + 300;
    if (!ap.waypoint && farFromTarget) {
      for (let pi = 0; pi < world.planets.length; pi += 1) {
        const p = world.planets[pi];
        if (p === planet) continue;
        if (Math.hypot(p.x - ship.x, p.y - ship.y) < p.radius + 200) continue;
        const seg = distToSegment(p.x, p.y, ship.x, ship.y, tx, ty);
        if (seg.dist < p.radius + 70 && seg.t > 0.08 && seg.t < 0.95) {
          const dx = tx - ship.x;
          const dy = ty - ship.y;
          const len = Math.hypot(dx, dy) || 1;
          // Perpendicular, on the planet's side of the line: swing around it.
          const px = -dy / len;
          const py = dx / len;
          const toP = (p.x - ship.x) * px + (p.y - ship.y) * py;
          const side = toP >= 0 ? 1 : -1;
          ap.waypoint = {
            planet: pi,
            x: Math.max(60, Math.min(2540, p.x + px * side * (p.radius + 170))),
            y: Math.max(60, Math.min(1740, p.y + py * side * (p.radius + 170))),
          };
          break;
        }
      }
    }
    if (ap.waypoint) {
      return steerTo(world, ap.waypoint.x, ap.waypoint.y, 0, false);
    }
  } else {
    // Chasing a crystal makes the old detour stale: drop it.
    ap.waypoint = null;
  }

  return steerTo(world, tx, ty, arrive, scanning);
}

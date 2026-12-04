// Starlight Surveyor — all drawing.
// One job: turn a world into a frame. Canvas 2D only, no images, no
// fonts from the network. Every twinkle and swirl reads world.time, never
// the wall clock, so a staged shot renders the same frame every time.

import { MISSION, STATION, WORLD } from './config.js';

const FONT = '"Courier New", ui-monospace, monospace';

function cameraFor(world, w, h) {
  let cx;
  let cy;
  if (world.screen === 'title') {
    // Frame Beacon Station, the docked ship and Pyre together.
    cx = 510;
    cy = 660;
  } else {
    cx = world.ship.x;
    cy = world.ship.y;
  }
  const x = Math.max(w / 2, Math.min(WORLD.width - w / 2, cx));
  const y = Math.max(h / 2, Math.min(WORLD.height - h / 2, cy));
  return { x: x - w / 2, y: y - h / 2 };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function planetFill(ctx, p, time) {
  const g = ctx.createRadialGradient(
    p.x - p.radius * 0.35, p.y - p.radius * 0.4, p.radius * 0.1,
    p.x, p.y, p.radius,
  );
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.dark);
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.clip();
  if (p.kind === 'molten') {
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const a = time * 0.25 + i * 1.7;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (0.3 + i * 0.16), a, a + 1.9);
      ctx.stroke();
    }
  } else if (p.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.radius * 0.3 + i * p.radius * 0.3,
        p.radius * 0.75, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    circle(ctx, p.x - p.radius * 0.3, p.y - p.radius * 0.25, p.radius * 0.16, 'rgba(20,90,40,0.8)');
    circle(ctx, p.x + p.radius * 0.35, p.y + p.radius * 0.3, p.radius * 0.12, 'rgba(20,90,40,0.8)');
  } else if (p.kind === 'desert') {
    ctx.strokeStyle = 'rgba(120,85,30,0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(p.x, p.y + p.radius * (0.5 - i * 0.35), p.radius * 0.9, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }
    circle(ctx, p.x + p.radius * 0.2, p.y - p.radius * 0.1, 5, '#5a4a2a');
  } else if (p.kind === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const a = i * 1.9 + 0.4;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * p.radius * 0.2, p.y + Math.sin(a) * p.radius * 0.2);
      ctx.lineTo(p.x + Math.cos(a + 0.8) * p.radius * 0.85, p.y + Math.sin(a + 0.8) * p.radius * 0.85);
      ctx.stroke();
    }
    circle(ctx, p.x, p.y - p.radius * 0.2, p.radius * 0.35, 'rgba(255,255,255,0.55)');
  } else if (p.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(230,210,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (0.35 + i * 0.2), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (p.kind === 'anomaly') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const a = time * 0.6 + i * 2.1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (0.3 + i * 0.22), a, a + 2.4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPlanet(ctx, p, time) {
  // Glow.
  const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.8, p.x, p.y, p.radius * 1.7);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, p.color + '00');
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 1.7, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();
  if (p.kind === 'ringed') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(220,200,255,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.75, p.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,200,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.95, p.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  planetFill(ctx, p, time);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawShip(ctx, world) {
  const s = world.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  if (s.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#eaf6ff';
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff5f6d';
  circle(ctx, 2, 0, 3, '#ff5f6d');
  ctx.restore();
}

function drawHud(ctx, world, w) {
  const timeLeft = Math.max(0, MISSION.timeLimit - world.time);
  const mm = Math.floor(timeLeft / 60);
  const ss = Math.floor(timeLeft % 60).toString().padStart(2, '0');
  ctx.fillStyle = 'rgba(4, 10, 24, 0.72)';
  ctx.fillRect(0, 0, w, 52);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ${world.credits} CR`, 16, 33);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`DATA ${world.surveyedCount}/6`, 190, 33);
  ctx.textAlign = 'center';
  ctx.fillStyle = timeLeft < 60 ? '#ff5f6d' : '#ffffff';
  ctx.fillText(`T-${mm}:${ss}`, w / 2, 33);
  // Fuel bar, top right.
  const bx = w - 240;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('FUEL', bx, 31);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(bx + 56, 18, 150, 14);
  ctx.fillStyle = world.fuel < 25 ? '#ff5f6d' : '#7fe7a8';
  ctx.fillRect(bx + 56, 18, 150 * (world.fuel / MISSION.fuelMax), 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.floor(world.fuel)}`, bx + 212, 31);
}

function drawLog(ctx, world, w, h) {
  const entries = world.log.slice(-4);
  if (entries.length === 0) return;
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'left';
  let y = h - 16 - (entries.length - 1) * 20;
  ctx.fillStyle = 'rgba(4, 10, 24, 0.6)';
  ctx.fillRect(12, y - 20, Math.min(600, w - 24), entries.length * 20 + 12);
  for (const line of entries) {
    ctx.fillStyle = '#cfe9ff';
    ctx.fillText(`› ${line.slice(0, 66)}`, 20, y);
    y += 20;
  }
}

function drawBeacon(ctx, world) {
  if (world.beacon < 0) return;
  const p = world.planets[world.beacon];
  if (!p || p.surveyed) return;
  const s = world.ship;
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.restore();
  const d = Math.round(Math.hypot(p.x - s.x, p.y - s.y));
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`BEACON ${p.name} — ${d}m`, s.x + 22, s.y - 22);
}

function drawScan(ctx, world) {
  if (world.scanTarget < 0) return;
  const p = world.planets[world.scanTarget];
  const r = p.radius + 24;
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + world.scanProgress * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'center';
  const pct = Math.floor(world.scanProgress * 100);
  ctx.fillText(
    world.scanProgress > 0 ? `SCANNING ${p.name}… ${pct}%` : `HOLD E TO SCAN ${p.name}`,
    p.x, p.y - r - 12,
  );
}

function drawHints(ctx, w, h) {
  ctx.fillStyle = 'rgba(207, 233, 255, 0.75)';
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('WASD thrust · E scan · click: beacon · 1–6 jump · R restart · P pause · M mute', w - 16, h - 14);
}

function panel(ctx, x, y, pw, ph) {
  ctx.fillStyle = 'rgba(4, 10, 24, 0.82)';
  ctx.fillRect(x, y, pw, ph);
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, pw, ph);
}

function drawTitle(ctx, world, w, h, blink) {
  ctx.fillStyle = 'rgba(2, 6, 16, 0.45)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold 54px ${FONT}`;
  ctx.fillText('STARLIGHT SURVEYOR', w / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Six worlds. One ship. One tank of fuel.', w / 2, 232);
  ctx.fillStyle = '#cfe9ff';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('6 WORLDS · 1 SHIP · 100 FUEL · 6:00 ON THE CLOCK', w / 2, 276);
  ctx.font = `16px ${FONT}`;
  ctx.fillText('WASD / arrows — thrust    E — hold to scan    Click a world — set beacon', w / 2, 330);
  ctx.fillText('Survey all six worlds, dock at Beacon Station, file the report.', w / 2, 360);
  ctx.fillText('Far worlds pay more. The route is the decision.', w / 2, 390);
  if (blink) {
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', w / 2, 452);
  }
}

function drawEnd(ctx, world, w, h, blink) {
  ctx.fillStyle = 'rgba(2, 6, 16, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const pw = 560;
  const ph = 380;
  const x = (w - pw) / 2;
  const y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph);
  ctx.textAlign = 'center';
  if (world.screen === 'complete') {
    ctx.fillStyle = '#7fe7a8';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('SURVEY COMPLETE', w / 2, y + 58);
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(world.rank, w / 2, y + 96);
  } else if (world.screen === 'adrift') {
    ctx.fillStyle = '#ff5f6d';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('ADRIFT', w / 2, y + 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Out of fuel. The Reach keeps your ship.', w / 2, y + 96);
  } else {
    ctx.fillStyle = '#ff5f6d';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('MISSION OVER', w / 2, y + 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = `20px ${FONT}`;
    ctx.fillText('The clock ran out.', w / 2, y + 96);
  }
  const timeLeft = Math.max(0, MISSION.timeLimit - world.time);
  const mm = Math.floor(timeLeft / 60);
  const ss = Math.floor(timeLeft % 60).toString().padStart(2, '0');
  ctx.fillStyle = '#ffffff';
  ctx.font = `18px ${FONT}`;
  const rows = [
    `Credits earned ......... ${world.credits} CR`,
    `Fuel bonus (x2) ........ ${Math.round(world.fuel * 2)}`,
    `Time to spare .......... ${mm}:${ss}  (+${Math.round(timeLeft)})`,
    `Worlds surveyed ........ ${world.surveyedCount}/6  (+${world.surveyedCount * 10})`,
    `Crystals pocketed ...... ${world.stats.crystals}`,
    `Distance flown ......... ${Math.round(world.stats.distance)}m`,
  ];
  let ry = y + 140;
  for (const row of rows) {
    ctx.fillText(row, w / 2, ry);
    ry += 30;
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`SCORE ${world.score}`, w / 2, y + 336);
  if (blink) {
    ctx.fillStyle = '#cfe9ff';
    ctx.font = `16px ${FONT}`;
    ctx.fillText('PRESS R TO FLY AGAIN', w / 2, y + 366);
  }
}

export function render(ctx, world, w, h, blink) {
  ctx.fillStyle = '#04081a';
  ctx.fillRect(0, 0, w, h);
  const cam = cameraFor(world, w, h);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius);
    g.addColorStop(0, `hsla(${n.hue}, 80%, 45%, 0.16)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.stars) {
    const tw = 0.5 + 0.5 * Math.sin(world.time * 1.5 + s.phase);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + 0.55 * tw})`;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  // Beacon Station: a ringed dock with a refuel halo.
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 231, 168, 0.3)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.arc(STATION.x, STATION.y, STATION.refuelRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#7fe7a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#123524';
  circle(ctx, STATION.x, STATION.y, STATION.radius, '#123524');
  ctx.fillStyle = '#7fe7a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BEACON', STATION.x, STATION.y - 4);
  ctx.fillText('STATION', STATION.x, STATION.y + 14);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('FREE REFUEL · DOCK HERE', STATION.x, STATION.y + STATION.radius + 18);

  for (const p of world.planets) drawPlanet(ctx, p, world.time);
  // Planet labels.
  ctx.textAlign = 'center';
  for (const p of world.planets) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 15px ${FONT}`;
    const mark = p.surveyed ? ' ✓ SURVEYED' : `  ·  ${p.value} CR`;
    ctx.fillText(`${p.name}${mark}`, p.x, p.y + p.radius + 20);
  }
  // Crystals.
  for (const c of world.crystals) {
    if (c.taken) continue;
    const pulse = 1 + 0.18 * Math.sin(world.time * 3 + c.x);
    const r = 9 * pulse;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#7fe7ff';
    ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-r / 3.2, -r / 3.2, r / 1.6, r / 1.6);
    ctx.restore();
  }
  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    circle(ctx, pt.x, pt.y, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;
  drawBeacon(ctx, world);
  drawScan(ctx, world);
  drawShip(ctx, world);
  ctx.restore();

  if (world.screen === 'playing' || world.screen === 'paused') {
    drawHud(ctx, world, w);
    drawLog(ctx, world, w, h);
    drawHints(ctx, w, h);
    if (world.screen === 'paused') {
      ctx.fillStyle = 'rgba(2, 6, 16, 0.5)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 36px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — PRESS P TO RESUME', w / 2, h / 2);
    }
  } else if (world.screen === 'title') {
    drawTitle(ctx, world, w, h, blink);
  } else if (world.screen === 'complete' || world.screen === 'adrift' || world.screen === 'timeout') {
    drawHud(ctx, world, w);
    drawEnd(ctx, world, w, h, blink);
  }
}

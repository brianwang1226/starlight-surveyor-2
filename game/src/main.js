// Starlight Surveyor — boot.
// One job: start the game. With ?shot=start|survey|belt|complete in the
// URL it stages that scene once, renders one frame and raises
// window.__shotReady for the screenshot script; otherwise it starts the
// interactive loop.

import { SEED } from './config.js';
import { stageShot } from './shots.js';
import { render } from './render.js';
import { createGame } from './game.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || SEED);
const canvas = document.getElementById('game');

function sizeCanvas() {
  canvas.width = 1280;
  canvas.height = 720;
}

if (shot) {
  sizeCanvas();
  const world = stageShot(shot, seed);
  const ctx = canvas.getContext('2d');
  render(ctx, world, canvas.width, canvas.height, true);
  window.__shotReady = true;
  window.__shotWorld = world;
} else {
  const game = createGame(canvas, seed);
  game.start();
  window.__game = game;
}

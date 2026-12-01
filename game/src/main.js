// Firekeeper Hollow — the boot and the heartbeat. Opens the canvas, runs
// the fixed-step simulation behind requestAnimationFrame, routes clicks to
// the HUD's cards before they become axe swings, and stages the frozen
// ?shot= scenes the screenshots are taken from.

import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { createState } from './state.js';
import { stepGame } from './systems.js';
import { cameraFor, drawScene } from './render.js';
import { drawHud } from './hud.js';
import { drawDawnReport, drawGameOver, drawTitle } from './screens.js';
import { stageShot } from './shots.js';
import { sfx, wakeAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = createInput(canvas);
input.setScale({ x: VIEW.width / canvas.clientWidth || 1, y: VIEW.height / canvas.clientHeight || 1 });
window.addEventListener('resize', () => {
  input.setScale({ x: VIEW.width / canvas.clientWidth || 1, y: VIEW.height / canvas.clientHeight || 1 });
});

let state = createState(seed);
let lastMouseDown = false;

function draw() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawScene(ctx, state);
  if (state.screen === 'title') {
    drawHud(ctx, state, null);
    drawTitle(ctx, state);
  } else if (state.screen === 'dawn') {
    drawHud(ctx, state, null);
    drawDawnReport(ctx, state);
  } else if (state.screen === 'over') {
    drawHud(ctx, state, null);
    drawGameOver(ctx, state);
  } else {
    drawHud(ctx, state, input);
  }
}

/** A click on a HUD card or food slot runs it and never becomes a swing. */
function routeClick(frame) {
  const down = input.mouse.down;
  const clicked = down && !lastMouseDown;
  lastMouseDown = down;
  if (!clicked || state.screen !== 'play') return;
  const { x, y } = input.mouse;
  for (const zone of input.clickZones) {
    if (x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h) {
      zone.action();
      frame.swing = false;
      frame.confirm = false;
      return;
    }
  }
}

/** Small sound cues, read off the state's edges each step. */
const heard = { swingAt: -1, floaters: 0, health: 100, screen: 'title', bannerUntil: 0 };
function hear() {
  if (state.player.swingAt !== heard.swingAt) {
    heard.swingAt = state.player.swingAt;
    if (state.screen === 'play') sfx.swing();
  }
  if (state.floaters.length > heard.floaters && state.screen === 'play') sfx.pickup();
  heard.floaters = state.floaters.length;
  if (state.health < heard.health - 5) sfx.bite();
  heard.health = state.health;
  if (state.banner && state.banner.until !== heard.bannerUntil) {
    heard.bannerUntil = state.banner.until;
    if (state.banner.text.startsWith('NIGHT')) sfx.growl();
  }
  if (state.screen === 'dawn' && heard.screen !== 'dawn') sfx.dawn();
  heard.screen = state.screen;
}

if (shotName) {
  // A frozen scene for the screenshots: stage it, draw it, say so.
  state = stageShot(shotName, seed);
  draw();
  draw();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      acc -= STEP;
      const cam = cameraFor(state);
      const step = input.poll(cam);
      routeClick(step);
      if (step.confirm) wakeAudio();
      if (state.screen === 'title' && step.confirm) {
        state.screen = 'play';
      } else if (state.screen === 'over' && step.confirm) {
        state = createState(seed);
        state.screen = 'play';
      } else if (state.screen === 'dawn' && step.confirm) {
        state.dawnTimer = 0;
      }
      stepGame(state, step, STEP);
      hear();
      // The title and end screens idle the world's clock but keep its sway.
      if (state.screen === 'title' || state.screen === 'over') state.time += STEP;
    }
    draw();
  };
  requestAnimationFrame(frame);
}

// A handle for the play-test driver: the live state, nothing more.
window.firekeeper = { get state() { return state; }, stageShot };

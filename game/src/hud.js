// The frame around the world: health and hunger, the day dial, the quest
// line, the pack, the build cards and the minimap — all in the same wood,
// parchment and ember colours as the camp itself. Drawn last, every frame.

import { DAY_LENGTH, OBJECTIVES, RECIPES, VIEW, WORLD } from './config.js';
import { CAMP, POND } from './world.js';
import { campfireOf, contextPrompt, eatItem, phaseAt, tryBuild } from './systems.js';

const INK = '#fff6df';
const DIM = '#d8c9a3';
const PANEL = 'rgba(26, 21, 14, 0.80)';
const EDGE = 'rgba(201, 168, 106, 0.9)';

function panel(ctx, x, y, w, h, r = 10) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.font = '700 14px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.fillText(label, x + 9, y + h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 9, y + h - 5);
}

/** Little canvas-drawn icons for the pack and the recipe cards. */
export function drawItemIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.strokeStyle = '#8a6b48';
    ctx.lineWidth = s * 0.22;
    ctx.beginPath();
    ctx.moveTo(-s * 0.36, s * 0.3);
    ctx.lineTo(s * 0.3, -s * 0.34);
    ctx.stroke();
    ctx.strokeStyle = '#6d4c2c';
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.42);
    ctx.lineTo(s * 0.38, -s * 0.2);
    ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.ellipse(s * 0.33, -s * 0.3, s * 0.13, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa1a9';
    ctx.beginPath();
    ctx.moveTo(-s * 0.38, s * 0.28);
    ctx.lineTo(-s * 0.2, -s * 0.22);
    ctx.lineTo(s * 0.16, -s * 0.34);
    ctx.lineTo(s * 0.38, s * 0.05);
    ctx.lineTo(s * 0.3, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(235, 240, 244, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.05, -s * 0.18, s * 0.13, s * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = '#d63c30';
    for (const [dx, dy] of [[-0.16, 0.05], [0.14, -0.08], [0.02, 0.2]]) {
      ctx.beginPath();
      ctx.ellipse(dx * s, dy * s, s * 0.17, s * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3c7031';
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.12);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.3, s * 0.24, -s * 0.3);
    ctx.stroke();
  } else if (item === 'meat') {
    ctx.fillStyle = '#9c4038';
    ctx.beginPath();
    ctx.ellipse(-s * 0.06, 0, s * 0.3, s * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8ddc8';
    ctx.lineWidth = s * 0.11;
    ctx.beginPath();
    ctx.moveTo(s * 0.14, s * 0.12);
    ctx.lineTo(s * 0.34, s * 0.3);
    ctx.stroke();
  } else if (item === 'roast') {
    ctx.fillStyle = '#b35c26';
    ctx.beginPath();
    ctx.ellipse(-s * 0.06, -s * 0.02, s * 0.3, s * 0.23, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.moveTo(-s * 0.26, -s * 0.2);
    ctx.quadraticCurveTo(0, -s * 0.42, s * 0.2, -s * 0.18);
    ctx.stroke();
    ctx.strokeStyle = '#e8ddc8';
    ctx.lineWidth = s * 0.11;
    ctx.beginPath();
    ctx.moveTo(s * 0.14, s * 0.1);
    ctx.lineTo(s * 0.34, s * 0.28);
    ctx.stroke();
  } else if (item === 'campfire') {
    ctx.strokeStyle = '#6d4c2c';
    ctx.lineWidth = s * 0.13;
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, s * 0.3);
    ctx.lineTo(s * 0.3, -s * 0.02);
    ctx.moveTo(-s * 0.3, -s * 0.02);
    ctx.lineTo(s * 0.32, s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#ff8a2a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.44);
    ctx.quadraticCurveTo(s * 0.24, -s * 0.05, s * 0.12, s * 0.16);
    ctx.lineTo(-s * 0.12, s * 0.16);
    ctx.quadraticCurveTo(-s * 0.24, -s * 0.05, 0, -s * 0.44);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.05, s * 0.09, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'shelter') {
    ctx.fillStyle = '#a9803e';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.05);
    ctx.lineTo(0, -s * 0.36);
    ctx.lineTo(s * 0.4, s * 0.05);
    ctx.lineTo(s * 0.28, s * 0.05);
    ctx.lineTo(0, -s * 0.2);
    ctx.lineTo(-s * 0.28, s * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6b48';
    ctx.fillRect(-s * 0.26, s * 0.05, s * 0.52, s * 0.3);
  } else if (item === 'fence') {
    ctx.fillStyle = '#96754c';
    ctx.fillRect(-s * 0.4, -s * 0.16, s * 0.8, s * 0.13);
    ctx.fillRect(-s * 0.4, s * 0.06, s * 0.8, s * 0.13);
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(-s * 0.34, -s * 0.3, s * 0.11, s * 0.62);
    ctx.fillRect(s * 0.23, -s * 0.3, s * 0.11, s * 0.62);
  } else if (item === 'cook') {
    ctx.fillStyle = '#3d3d44';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.08, s * 0.34, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b35c26';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.02, s * 0.24, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, -s * 0.14);
    ctx.quadraticCurveTo(-s * 0.05, -s * 0.3, -s * 0.14, -s * 0.4);
    ctx.moveTo(s * 0.1, -s * 0.14);
    ctx.quadraticCurveTo(s * 0.17, -s * 0.3, s * 0.08, -s * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNeeds(ctx, state) {
  panel(ctx, 16, 16, 300, state.buildings.some((b) => b.kind === 'campfire') ? 108 : 82);
  bar(ctx, 30, 30, 272, 24, state.health / 100, state.health < 28 ? '#e2483d' : '#c93a30', '♥ HEALTH', `${Math.ceil(state.health)}`);
  bar(ctx, 30, 62, 272, 24, state.hunger / 100, '#e09a2b', 'HUNGER', `${Math.ceil(state.hunger)}`);
  const fire = campfireOf(state);
  if (fire) {
    const lit = fire.fuel > 12;
    ctx.font = '600 13.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = DIM;
    ctx.fillText(lit ? 'CAMPFIRE' : 'FIRE OUT', 30, 113);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(112, 102, 190, 12, 6);
    ctx.fill();
    ctx.fillStyle = lit ? '#ff8a2a' : '#6b6b6b';
    ctx.beginPath();
    ctx.roundRect(112, 102, Math.max(12, 190 * (fire.fuel / 100)), 12, 6);
    ctx.fill();
  }
}

function drawClockAndMap(ctx, state) {
  panel(ctx, VIEW.width - 216, 16, 200, 196);
  const { name, darkness } = phaseAt(state.clock);
  // The day dial: a sun (or moon) travelling an arc over a horizon line.
  const cx = VIEW.width - 116;
  const cy = 62;
  const frac = state.clock / DAY_LENGTH;
  const ang = Math.PI * (1 - frac);
  ctx.strokeStyle = 'rgba(216, 201, 163, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 34, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 16);
  ctx.lineTo(cx + 42, cy + 16);
  ctx.stroke();
  const bx = cx + Math.cos(ang) * 34;
  const by = cy + 16 + Math.sin(ang) * -34;
  if (darkness < 0.55) {
    ctx.fillStyle = '#ffd76a';
    ctx.shadowColor = '#ffd76a';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PANEL;
    ctx.beginPath();
    ctx.arc(bx + 3, by - 2, 5.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '800 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText(`DAY ${state.day} · ${name.toUpperCase()}`, cx, 116);
  // The minimap.
  const mx = VIEW.width - 200;
  const my = 128;
  const mw = 168;
  const mh = 68;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  ctx.fillStyle = 'rgba(46, 84, 40, 0.9)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#3f7ea3';
  ctx.beginPath();
  ctx.ellipse(mx + POND.x * sx, my + POND.y * sy, POND.rx * sx, POND.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(201, 168, 106, 0.65)';
  ctx.beginPath();
  ctx.arc(mx + CAMP.x * sx, my + CAMP.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const b of state.buildings) {
    ctx.fillStyle = b.kind === 'campfire' ? '#ff8a2a' : b.kind === 'shelter' ? '#d8b988' : '#a9803e';
    ctx.fillRect(mx + b.x * sx - 2.4, my + b.y * sy - 2.4, 4.8, 4.8);
  }
  if (darkness > 0.3) {
    ctx.fillStyle = '#ff3b26';
    for (const w of state.wolves) {
      if (w.fleeing) continue;
      ctx.beginPath();
      ctx.arc(mx + w.x * sx, my + w.y * sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const px = mx + state.player.x * sx;
  const py = my + state.player.y * sy;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1c2a18';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(px, py, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(mx, my, mw, mh);
}

function drawObjective(ctx, state) {
  const objective = OBJECTIVES[state.objectiveIndex];
  panel(ctx, VIEW.width / 2 - 218, 16, 436, 52);
  ctx.textAlign = 'center';
  ctx.font = '700 11.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(objective ? '— OBJECTIVE —' : '— FREE SURVIVAL —', VIEW.width / 2, 35);
  ctx.font = '800 19px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  if (objective) {
    const [have, want] = objective.progress(state);
    ctx.fillText(`${objective.text}   ·   ${Math.min(have, want)} / ${want}`, VIEW.width / 2, 59);
  } else {
    ctx.fillText('Survive as many nights as you can', VIEW.width / 2, 59);
  }
}

const PACK_ORDER = ['wood', 'stone', 'berry', 'meat', 'roast'];

function drawPack(ctx, state, input) {
  const size = 58;
  const gap = 8;
  const x0 = 16;
  const y0 = VIEW.height - size - 16;
  PACK_ORDER.forEach((item, i) => {
    const x = x0 + i * (size + gap);
    panel(ctx, x, y0, size, size, 9);
    drawItemIcon(ctx, item, x + size / 2, y0 + size / 2 - 5, 30);
    ctx.font = '800 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.fillText(String(state.pack[item]), x + size - 6, y0 + size - 6);
    if (input && (item === 'berry' || item === 'meat' || item === 'roast') && state.pack[item] > 0) {
      input.clickZones.push({ x, y: y0, w: size, h: size, action: () => eatItem(state, item) });
    }
  });
  ctx.font = '600 12.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.fillText('F — eat best food · click a food to eat it', x0 + 2, y0 - 8);
}

function drawBuildCards(ctx, state, input) {
  const w = 128;
  const h = 96;
  const gap = 8;
  const kinds = Object.keys(RECIPES);
  const totalW = kinds.length * w + (kinds.length - 1) * gap;
  const x0 = VIEW.width - totalW - 16;
  const y0 = VIEW.height - h - 16;
  kinds.forEach((kind, i) => {
    const recipe = RECIPES[kind];
    const x = x0 + i * (w + gap);
    const costs = Object.entries(recipe.cost);
    const affordable = costs.every(([item, count]) => state.pack[item] >= count);
    panel(ctx, x, y0, w, h, 9);
    if (state.selectedRecipe === kind) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(x, y0, w, h, 9);
      ctx.stroke();
    }
    ctx.globalAlpha = affordable || kind === 'cook' ? 1 : 0.45;
    drawItemIcon(ctx, kind, x + 24, y0 + 25, 30);
    ctx.font = '800 14.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.fillText(recipe.name, x + 44, y0 + 21);
    ctx.font = '700 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`[${recipe.key}]`, x + 44, y0 + 39);
    ctx.font = '600 12.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = DIM;
    if (kind === 'cook') {
      ctx.fillText('meat or 2 berries', x + 9, y0 + 58);
      ctx.fillText('at a lit fire', x + 9, y0 + 74);
    } else {
      costs.forEach(([item, count], j) => {
        drawItemIcon(ctx, item, x + 16, y0 + 56 + j * 19, 14);
        ctx.fillStyle = state.pack[item] >= count ? DIM : '#e2483d';
        ctx.fillText(`${count} ${item}`, x + 28, y0 + 60 + j * 19);
      });
    }
    ctx.globalAlpha = 1;
    if (input) input.clickZones.push({ x, y: y0, w, h, action: () => tryBuild(state, kind) });
  });
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const age = state.time - (state.banner.at ?? state.time);
  const remain = state.banner.until - state.time;
  const alpha = Math.min(1, age / 0.25, remain / 0.8);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.font = '900 44px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#ffb0a0';
  ctx.strokeStyle = 'rgba(20, 8, 4, 0.9)';
  ctx.lineWidth = 7;
  ctx.strokeText(state.banner.text, VIEW.width / 2, 168);
  ctx.fillText(state.banner.text, VIEW.width / 2, 168);
  ctx.font = '700 19px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.strokeStyle = 'rgba(20, 8, 4, 0.85)';
  ctx.lineWidth = 4.4;
  ctx.strokeText(state.banner.sub, VIEW.width / 2, 200);
  ctx.fillText(state.banner.sub, VIEW.width / 2, 200);
  ctx.restore();
}

function drawPrompt(ctx, state) {
  if (state.screen !== 'play') return;
  let text = '';
  if (state.time - state.messageAt < 2.6 && state.message) text = state.message;
  else text = contextPrompt(state);
  if (!text) return;
  ctx.font = '700 16.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(text).width + 34;
  panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 148, w, 34, 17);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 126);
}

/** Everything over the world. `input` may be null (screenshot scenes). */
export function drawHud(ctx, state, input) {
  if (input) input.clickZones.length = 0;
  drawNeeds(ctx, state);
  drawObjective(ctx, state);
  drawClockAndMap(ctx, state);
  drawPack(ctx, state, input);
  drawBuildCards(ctx, state, input);
  drawPrompt(ctx, state);
  drawBanner(ctx, state);
  if (state.health < 26) {
    const pulse = 0.16 + 0.1 * Math.sin(state.time * 5);
    const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.36, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.8);
    g.addColorStop(0, 'rgba(160, 20, 10, 0)');
    g.addColorStop(1, `rgba(160, 20, 10, ${pulse})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

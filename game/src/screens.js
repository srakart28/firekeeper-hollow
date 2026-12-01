// The three full-screen moments: the title that opens the game, the dawn
// report that closes each night, and the end of a run. All drawn over the
// world itself, so the camp is always visible behind the words.

import { VIEW } from './config.js';

const INK = '#fff6df';
const DIM = '#d8c9a3';

function shade(ctx, alpha) {
  ctx.fillStyle = `rgba(10, 14, 8, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(26, 21, 14, 0.88)';
  ctx.strokeStyle = 'rgba(201, 168, 106, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function statRows(ctx, state, cx, y, lineH = 27) {
  const rows = [
    ['Nights survived', state.stats.nightsSurvived],
    ['Wood gathered', state.stats.woodGathered],
    ['Stone gathered', state.stats.stoneGathered],
    ['Berries picked', state.stats.berriesPicked],
    ['Things built', state.stats.built],
    ['Wolves repelled', state.stats.wolvesRepelled],
  ];
  ctx.font = '600 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = DIM;
    ctx.fillText(label, cx - 128, y + i * lineH);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = '800 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(value), cx + 128, y + i * lineH);
    ctx.font = '600 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  });
  return y + rows.length * lineH;
}

export function drawTitle(ctx, state) {
  shade(ctx, 0.45);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.font = '900 74px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#ffd76a';
  ctx.strokeStyle = 'rgba(30, 18, 4, 0.9)';
  ctx.lineWidth = 9;
  ctx.strokeText('FIREKEEPER HOLLOW', cx, 168);
  ctx.fillText('FIREKEEPER HOLLOW', cx, 168);
  ctx.font = 'italic 600 21px Georgia, "Times New Roman", serif';
  ctx.fillStyle = INK;
  ctx.fillText('Gather by day. Build before dusk. Keep the fire alive — the wolves are counting on it going out.', cx, 208);
  panel(ctx, cx - 268, 246, 536, 218);
  ctx.font = '700 16.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  const lines = [
    ['W A S D / arrows', 'walk the hollow'],
    ['Mouse', 'aim your axe'],
    ['Click / SPACE', 'chop, mine and fight'],
    ['E', 'feed the campfire a log'],
    ['F', 'eat the best food in your pack'],
    ['1 – 4', 'build: fire · shelter · fence · cook'],
  ];
  lines.forEach(([key, what], i) => {
    const y = 282 + i * 30;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(key, cx - 24, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = DIM;
    ctx.fillText(what, cx - 8, y);
  });
  ctx.font = '800 23px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = INK;
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Click or press ENTER to step into the hollow', cx, 522);
  ctx.globalAlpha = 1;
}

export function drawDawnReport(ctx, state) {
  shade(ctx, 0.5);
  const cx = VIEW.width / 2;
  panel(ctx, cx - 235, 128, 470, 380);
  ctx.textAlign = 'center';
  ctx.font = '900 37px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`DAWN OF DAY ${state.day}`, cx, 196);
  ctx.font = 'italic 600 17.5px Georgia, "Times New Roman", serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`You kept the fire through night ${state.day - 1}.`, cx, 228);
  const endY = statRows(ctx, state, cx, 272);
  ctx.font = '700 16.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText('The day is yours — gather, build, eat.', cx, endY + 26);
}

export function drawGameOver(ctx, state) {
  shade(ctx, 0.62);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.font = '900 52px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#e2483d';
  ctx.strokeStyle = 'rgba(24, 6, 4, 0.9)';
  ctx.lineWidth = 8;
  ctx.strokeText('THE FIRE WENT OUT', cx, 158);
  ctx.fillText('THE FIRE WENT OUT', cx, 158);
  ctx.font = 'italic 600 19px Georgia, "Times New Roman", serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`The hollow keeps your camp. You lasted ${state.stats.nightsSurvived} night${state.stats.nightsSurvived === 1 ? '' : 's'}.`, cx, 196);
  panel(ctx, cx - 210, 224, 420, 226);
  statRows(ctx, state, cx, 262);
  ctx.font = '800 20px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText('Press ENTER to try again', cx, 496);
}

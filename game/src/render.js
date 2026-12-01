// Everything the eye gets: the painted ground, pines and boulders sorted by
// depth, the camp and its fire, the survivor, the wolves — and over it all
// the dark, with holes of firelight punched through. Pure canvas, no images.

import { FIRE, VIEW, WORLD } from './config.js';
import { campfireOf, firelightRadius, phaseAt } from './systems.js';

let lightCanvas = null;

export function cameraFor(state) {
  const p = state.player;
  return {
    x: Math.min(Math.max(p.x - VIEW.width / 2, 0), WORLD.width - VIEW.width),
    y: Math.min(Math.max(p.y - VIEW.height / 2, 0), WORLD.height - VIEW.height),
  };
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawDecor(ctx, state, cam) {
  for (const d of state.world.decor) {
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    if (x < -30 || y < -30 || x > VIEW.width + 30 || y > VIEW.height + 30) continue;
    if (d.kind === 'tuft') {
      ctx.strokeStyle = d.tone > 0.5 ? '#5d9046' : '#3f6d31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let b = -1; b <= 1; b += 1) {
        ctx.moveTo(x + b * 4 * d.scale, y);
        ctx.quadraticCurveTo(x + b * 6 * d.scale, y - 7 * d.scale, x + b * 8 * d.scale, y - 12 * d.scale);
      }
      ctx.stroke();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = d.tone > 0.5 ? '#e8e4f2' : '#e5b84e';
      ellipse(ctx, x, y, 2.6 * d.scale, 2.6 * d.scale);
      ctx.fillStyle = '#c96f2e';
      ellipse(ctx, x, y, 1.1 * d.scale, 1.1 * d.scale);
    } else if (d.kind === 'pebble') {
      ctx.fillStyle = 'rgba(150, 148, 138, 0.8)';
      ellipse(ctx, x, y, 3.6 * d.scale, 2.4 * d.scale);
    } else {
      ctx.fillStyle = '#b8452f';
      ellipse(ctx, x, y, 3.4 * d.scale, 2.8 * d.scale);
      ctx.fillStyle = '#e8ddc8';
      ellipse(ctx, x, y - 2 * d.scale, 2 * d.scale, 1.4 * d.scale);
    }
  }
}

function drawTree(ctx, n, t) {
  const sway = Math.sin(t * 0.9 + n.sway) * 2.2;
  ctx.fillStyle = 'rgba(20, 40, 18, 0.30)';
  ellipse(ctx, n.x + 6, n.y + 4, 26 * n.scale, 9 * n.scale);
  if (n.gone) {
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(n.x - 7 * n.scale, n.y - 8 * n.scale, 14 * n.scale, 10 * n.scale);
    ctx.fillStyle = '#c9a86a';
    ellipse(ctx, n.x, n.y - 8 * n.scale, 7 * n.scale, 2.6 * n.scale);
    return;
  }
  const shake = n.shakeAt && t - n.shakeAt < 0.22 ? Math.sin((t - n.shakeAt) * 60) * 2.4 : 0;
  const ox = sway + shake;
  ctx.fillStyle = '#6d4c2c';
  ctx.fillRect(n.x - 4 * n.scale + ox * 0.3, n.y - 16 * n.scale, 8 * n.scale, 18 * n.scale);
  // A pine: four tiers narrowing to a point, each fringed along its lower
  // edge so the silhouette reads as conifer, not lollipop.
  const tiers = [
    { dy: -30, r: 30, c: '#2c5a2e' },
    { dy: -48, r: 24, c: '#356b35' },
    { dy: -64, r: 18, c: '#3f7d3c' },
    { dy: -78, r: 12, c: '#4c8a44' },
  ];
  for (const tier of tiers) {
    const cx = n.x + ox * (1 - (tier.dy + 30) / 90);
    const cy = n.y + tier.dy * n.scale;
    const r = tier.r * n.scale;
    ctx.fillStyle = tier.c;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r * 0.42);
    for (let f = 0; f <= 6; f += 1) {
      const fx = cx - r + (f / 6) * r * 2;
      const fy = cy + r * 0.42 + (f % 2 === 0 ? 0 : r * 0.16);
      ctx.lineTo(fx, fy);
    }
    ctx.quadraticCurveTo(cx + r * 0.4, cy - r * 0.9, cx, cy - r * 1.02);
    ctx.quadraticCurveTo(cx - r * 0.4, cy - r * 0.9, cx - r, cy + r * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(150, 210, 115, 0.30)';
  ellipse(ctx, n.x - 7 * n.scale + ox, n.y - 66 * n.scale, 8 * n.scale, 5 * n.scale);
}

function drawRock(ctx, n) {
  ctx.fillStyle = 'rgba(20, 30, 20, 0.28)';
  ellipse(ctx, n.x + 4, n.y + 4, 24 * n.scale, 8 * n.scale);
  if (n.gone) {
    ctx.fillStyle = '#8d9299';
    ellipse(ctx, n.x - 6, n.y, 7, 4);
    ellipse(ctx, n.x + 7, n.y + 2, 5, 3);
    return;
  }
  ctx.fillStyle = '#7e858d';
  ctx.beginPath();
  ctx.moveTo(n.x - 22 * n.scale, n.y + 2);
  ctx.lineTo(n.x - 12 * n.scale, n.y - 20 * n.scale);
  ctx.lineTo(n.x + 4 * n.scale, n.y - 26 * n.scale);
  ctx.lineTo(n.x + 21 * n.scale, n.y - 10 * n.scale);
  ctx.lineTo(n.x + 23 * n.scale, n.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9aa1a9';
  ctx.beginPath();
  ctx.moveTo(n.x - 12 * n.scale, n.y - 20 * n.scale);
  ctx.lineTo(n.x + 4 * n.scale, n.y - 26 * n.scale);
  ctx.lineTo(n.x + 8 * n.scale, n.y - 4 * n.scale);
  ctx.lineTo(n.x - 6 * n.scale, n.y - 2 * n.scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(230, 236, 240, 0.5)';
  ellipse(ctx, n.x - 2 * n.scale, n.y - 19 * n.scale, 5 * n.scale, 2.6 * n.scale);
}

function drawBush(ctx, n, t) {
  ctx.fillStyle = 'rgba(20, 40, 18, 0.25)';
  ellipse(ctx, n.x + 3, n.y + 3, 17 * n.scale, 6 * n.scale);
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(n.x - 8, n.y + 2);
  ctx.quadraticCurveTo(n.x - 4, n.y - 10 * n.scale, n.x - 11, n.y - 13 * n.scale);
  ctx.moveTo(n.x + 7, n.y + 2);
  ctx.quadraticCurveTo(n.x + 5, n.y - 11 * n.scale, n.x + 11, n.y - 12 * n.scale);
  ctx.stroke();
  if (n.gone) return;
  const sway = Math.sin(t * 1.1 + n.sway) * 1.4;
  for (const [dx, dy, r, c] of [[-9, -12, 11, '#3c7031'], [8, -14, 12, '#468239'], [0, -20, 10, '#528c42']]) {
    ctx.fillStyle = c;
    ellipse(ctx, n.x + dx * n.scale + sway, n.y + dy * n.scale, r * n.scale, r * 0.8 * n.scale);
  }
  ctx.fillStyle = '#d63c30';
  for (const [dx, dy] of [[-11, -14], [4, -22], [11, -10], [-2, -12], [7, -17]]) {
    ellipse(ctx, n.x + dx * n.scale + sway, n.y + dy * n.scale, 2.7, 2.7);
  }
}

function drawCampfire(ctx, b, state) {
  ctx.fillStyle = 'rgba(30, 22, 14, 0.35)';
  ellipse(ctx, b.x + 3, b.y + 5, 30, 10);
  // The stone ring.
  ctx.fillStyle = '#8d9299';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ellipse(ctx, b.x + Math.cos(a) * 21, b.y + Math.sin(a) * 11, 5.4, 4);
  }
  ctx.fillStyle = '#3d2c1c';
  ellipse(ctx, b.x, b.y, 17, 8);
  // Crossed logs.
  ctx.strokeStyle = '#6d4c2c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(b.x - 13, b.y + 4);
  ctx.lineTo(b.x + 12, b.y - 5);
  ctx.moveTo(b.x - 11, b.y - 5);
  ctx.lineTo(b.x + 13, b.y + 4);
  ctx.stroke();
  const lit = b.fuel > FIRE.litThreshold && b.built >= 1;
  if (!lit) {
    ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
    ellipse(ctx, b.x, b.y - 3, 7, 3);
    return;
  }
  const t = state.time;
  const strength = 0.55 + 0.45 * (b.fuel / FIRE.maxFuel);
  const flick = Math.sin(t * 11) * 0.12 + Math.sin(t * 23 + 1.7) * 0.08;
  const h = (26 + 10 * flick) * strength + 8;
  const flame = (w, hh, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(b.x - w, b.y - 2);
    ctx.quadraticCurveTo(b.x - w * 0.7, b.y - hh * 0.6, b.x + Math.sin(t * 9) * 3, b.y - hh);
    ctx.quadraticCurveTo(b.x + w * 0.7, b.y - hh * 0.6, b.x + w, b.y - 2);
    ctx.closePath();
    ctx.fill();
  };
  flame(11, h, '#e86a17');
  flame(7.5, h * 0.74, '#ffb347');
  flame(4, h * 0.46, '#ffe9a8');
}

function drawShelter(ctx, b, darkness) {
  const w = 128;
  const h = 92;
  const x = b.x - w / 2;
  const y = b.y - h + 16;
  ctx.fillStyle = 'rgba(25, 30, 16, 0.32)';
  ellipse(ctx, b.x + 5, b.y + 6, 70, 15);
  if (b.built < 1) {
    // Half-raised: log rows stacked as far as the work has got, the roof
    // frame up, and the finished roof ghosted where it will sit.
    const rows = Math.max(1, Math.round(b.built * 5));
    ctx.fillStyle = '#8a6b48';
    ctx.fillRect(x + 7, b.y - rows * 11, w - 14, rows * 11);
    ctx.strokeStyle = 'rgba(70, 50, 28, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 1; i < rows; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 7, b.y - i * 11);
      ctx.lineTo(x + w - 7, b.y - i * 11);
      ctx.stroke();
    }
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 8, b.y + 6);
    ctx.lineTo(x + 8, y + 24);
    ctx.moveTo(x + w - 8, b.y + 6);
    ctx.lineTo(x + w - 8, y + 24);
    ctx.moveTo(x + 8, y + 24);
    ctx.lineTo(b.x, y - 6);
    ctx.lineTo(x + w - 8, y + 24);
    ctx.stroke();
    ctx.globalAlpha = 0.30;
    ctx.fillStyle = '#a9803e';
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 30);
    ctx.lineTo(b.x, y - 10);
    ctx.lineTo(x + w + 4, y + 30);
    ctx.lineTo(x + w - 12, y + 30);
    ctx.lineTo(b.x, y + 8);
    ctx.lineTo(x + 12, y + 30);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Walls of horizontal logs.
  ctx.fillStyle = '#8a6b48';
  ctx.fillRect(x + 6, y + 24, w - 12, h - 24);
  ctx.strokeStyle = 'rgba(70, 50, 28, 0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 34 + i * 11);
    ctx.lineTo(x + w - 6, y + 34 + i * 11);
    ctx.stroke();
  }
  // The door, and a window that glows once dark falls.
  ctx.fillStyle = '#463322';
  ctx.fillRect(b.x - 11, y + 36, 22, h - 36);
  ctx.fillStyle = darkness > 0.25 ? '#ffca7a' : '#5d7a8a';
  ctx.fillRect(x + w - 30, y + 34, 13, 12);
  ctx.strokeStyle = '#463322';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + w - 30, y + 34, 13, 12);
  // The roof: two thatched slopes and a ridge.
  ctx.fillStyle = '#a9803e';
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 28);
  ctx.lineTo(b.x, y - 10);
  ctx.lineTo(x + w + 6, y + 28);
  ctx.lineTo(x + w - 8, y + 28);
  ctx.lineTo(b.x, y + 4);
  ctx.lineTo(x + 8, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 88, 40, 0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 8 + i * 22, y + 25);
    ctx.lineTo(b.x + (i - 2) * 7, y + 2);
    ctx.stroke();
  }
}

function drawFence(ctx, b) {
  ctx.fillStyle = 'rgba(25, 30, 16, 0.28)';
  ellipse(ctx, b.x + 3, b.y + 4, 30, 7);
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(b.x - 27, b.y - 24, 6, 27);
  ctx.fillRect(b.x + 21, b.y - 24, 6, 27);
  ctx.fillStyle = '#96754c';
  ctx.fillRect(b.x - 30, b.y - 21, 60, 6);
  ctx.fillRect(b.x - 30, b.y - 11, 60, 6);
  if (b.hp < 30) {
    ctx.strokeStyle = 'rgba(40, 26, 14, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(b.x - 8, b.y - 21);
    ctx.lineTo(b.x - 2, b.y - 15);
    ctx.lineTo(b.x - 10, b.y - 11);
    ctx.stroke();
  }
}

/** Where a wolf's eyes sit in world space — shared by the wolf and the glow pass. */
function wolfEyeSpots(w) {
  const dir = Math.cos(w.face ?? 0) >= 0 ? 1 : -1;
  return [
    { x: w.x + dir * 24.4 * 1.3, y: w.y - 13.6 * 1.3, r: 2.7 },
    { x: w.x + dir * 28.6 * 1.3, y: w.y - 13.2 * 1.3, r: 2.4 },
  ];
}

function drawWolf(ctx, w, state) {
  const t = state.time;
  const dir = Math.cos(w.face ?? 0) >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.scale(1.3, 1.3);
  ctx.translate(-w.x, -w.y);
  ctx.fillStyle = 'rgba(10, 12, 20, 0.35)';
  ellipse(ctx, w.x + 3, w.y + 5, 24, 7);
  const trot = Math.sin(t * 9 + (w.phase ?? 0)) * 3;
  ctx.strokeStyle = '#2e3442';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(w.x - 12, w.y + 2);
  ctx.lineTo(w.x - 13, w.y + 11 + trot);
  ctx.moveTo(w.x + 12, w.y + 2);
  ctx.lineTo(w.x + 13, w.y + 11 - trot);
  ctx.stroke();
  // Tail, low and stiff.
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w.x - dir * 20, w.y - 6);
  ctx.lineTo(w.x - dir * 31, w.y - 2 + Math.sin(t * 3 + w.phase) * 1.6);
  ctx.stroke();
  // Body and shoulders, with a pale rim along the back so the shape still
  // reads when the dark comes down over it.
  ctx.fillStyle = '#454e61';
  ellipse(ctx, w.x, w.y - 6, 21, 10.5);
  ctx.fillStyle = '#525d73';
  ellipse(ctx, w.x + dir * 6, w.y - 9, 13, 8);
  ctx.strokeStyle = 'rgba(190, 205, 225, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w.x, w.y - 6, 20, 10, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  // Head: snout, ears, and — in the dark — two red eyes.
  const hx = w.x + dir * 21;
  const hy = w.y - 12;
  ctx.fillStyle = '#454e61';
  ellipse(ctx, hx, hy, 9, 7);
  ctx.beginPath();
  ctx.moveTo(hx + dir * 5, hy + 1);
  ctx.lineTo(hx + dir * 14, hy + 3.4);
  ctx.lineTo(hx + dir * 5, hy + 5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 5, hy - 4);
  ctx.lineTo(hx - 3, hy - 11);
  ctx.lineTo(hx, hy - 5);
  ctx.closePath();
  ctx.moveTo(hx + 3, hy - 5);
  ctx.lineTo(hx + 6, hy - 11);
  ctx.lineTo(hx + 8, hy - 4);
  ctx.closePath();
  ctx.fill();
  const { darkness } = phaseAt(state.clock);
  if (darkness > 0.2) {
    ctx.fillStyle = '#ff3b26';
    ctx.shadowColor = '#ff3b26';
    ctx.shadowBlur = 6;
    ellipse(ctx, hx + dir * 3.4, hy - 1.6, 1.7, 1.7);
    ellipse(ctx, hx + dir * 7.6, hy - 1.2, 1.5, 1.5);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = '#14161c';
    ellipse(ctx, hx + dir * 4.6, hy - 1.6, 1.6, 1.6);
  }
  if (w.hp < 3 && !w.fleeing) {
    ctx.fillStyle = 'rgba(10, 10, 10, 0.55)';
    ctx.fillRect(w.x - 14, w.y - 30, 28, 4.6);
    ctx.fillStyle = '#e2483d';
    ctx.fillRect(w.x - 14, w.y - 30, (28 * w.hp) / 3, 4.6);
  }
  ctx.restore();
}

/** The eyes again, over the dark: two ember points that give the pack away. */
function drawWolfEyes(ctx, state, cam) {
  const { darkness } = phaseAt(state.clock);
  if (darkness <= 0.2) return;
  ctx.fillStyle = '#ff4433';
  ctx.shadowColor = '#ff2a1a';
  ctx.shadowBlur = 9;
  for (const w of state.wolves) {
    if (w.dead) continue;
    for (const spot of wolfEyeSpots(w)) {
      const x = spot.x - cam.x;
      const y = spot.y - cam.y;
      if (x < -20 || y < -20 || x > VIEW.width + 20 || y > VIEW.height + 20) continue;
      ctx.beginPath();
      ctx.arc(x, y, spot.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const t = state.time;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.45, 1.45);
  ctx.translate(-p.x, -p.y);
  const bob = p.moving ? Math.abs(Math.sin(t * 10)) * 2.4 : Math.sin(t * 2) * 0.7;
  const dir = Math.cos(p.face) >= 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(20, 34, 18, 0.34)';
  ellipse(ctx, p.x + 3, p.y + 6, 16, 5.6);
  // Legs.
  const stride = p.moving ? Math.sin(t * 10) * 5 : 0;
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 3, p.y + 2);
  ctx.lineTo(p.x - 3 + stride, p.y + 10);
  ctx.moveTo(p.x + 4, p.y + 2);
  ctx.lineTo(p.x + 4 - stride, p.y + 10);
  ctx.stroke();
  // Cloak: a teal travelling cloak with a satchel at the back.
  ctx.fillStyle = '#2e7d74';
  ctx.beginPath();
  ctx.moveTo(p.x - 10, p.y + 6 - bob);
  ctx.quadraticCurveTo(p.x - 12, p.y - 12 - bob, p.x - 5, p.y - 16 - bob);
  ctx.lineTo(p.x + 6, p.y - 16 - bob);
  ctx.quadraticCurveTo(p.x + 12, p.y - 12 - bob, p.x + 10, p.y + 6 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6b48';
  ctx.fillRect(p.x - dir * 12 - 3, p.y - 8 - bob, 7, 9);
  // Head under the hood, face toward the aim.
  ctx.fillStyle = '#e8b98d';
  ellipse(ctx, p.x + dir * 2, p.y - 20 - bob, 6.4, 6.8);
  ctx.fillStyle = '#256a61';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 21 - bob, 8.4, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(p.x + dir * 4, p.y - 26 - bob, p.x + dir * 2, p.y - 19 - bob);
  ctx.closePath();
  ctx.fill();
  // The axe: carried at the side, swung in an arc when it falls.
  const swinging = p.swingAt >= 0 && t - p.swingAt < 0.42;
  let angle;
  if (swinging) {
    const k = (t - p.swingAt) / 0.42;
    angle = p.face - 1.9 + k * 2.6;
  } else {
    angle = p.face + 0.7;
  }
  const hx = p.x + dir * 9;
  const hy = p.y - 8 - bob;
  const ax = hx + Math.cos(angle) * 17;
  const ay = hy + Math.sin(angle) * 17;
  ctx.strokeStyle = '#7a5a38';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(ax, ay, 6.4, angle - 0.9, angle + 0.9);
  ctx.lineTo(ax, ay);
  ctx.closePath();
  ctx.fill();
  // A fresh hurt shows as a red flash over the cloak.
  if (t - p.hurtAt < 0.28) {
    ctx.fillStyle = `rgba(226, 72, 61, ${0.45 * (1 - (t - p.hurtAt) / 0.28)})`;
    ellipse(ctx, p.x, p.y - 10 - bob, 14, 17);
  }
  ctx.restore();
}

function drawDrop(ctx, drop, t) {
  const bob = Math.sin(t * 3 + drop.x) * 1.4;
  ctx.fillStyle = 'rgba(20, 30, 16, 0.3)';
  ellipse(ctx, drop.x + 2, drop.y + 4, 11, 4);
  ctx.fillStyle = '#9c4038';
  ellipse(ctx, drop.x, drop.y - 2 + bob, 9.5, 7);
  ctx.fillStyle = '#e8ddc8';
  ellipse(ctx, drop.x + 6, drop.y - 5 + bob, 3, 2.4);
}

/** Punch the dark and the firelight into one overlay, then lay it on top. */
function drawLighting(ctx, state, cam) {
  const { darkness } = phaseAt(state.clock);
  if (darkness <= 0.01) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW.width;
    lightCanvas.height = VIEW.height;
  }
  const lc = lightCanvas.getContext('2d');
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, VIEW.width, VIEW.height);
  lc.fillStyle = `rgba(7, 10, 34, ${darkness * 0.8})`;
  lc.fillRect(0, 0, VIEW.width, VIEW.height);
  lc.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength) => {
    const g = lc.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
    g.addColorStop(0.7, `rgba(0, 0, 0, ${strength * 0.55})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(x, y, r, 0, Math.PI * 2);
    lc.fill();
  };
  const fire = campfireOf(state);
  if (fire && fire.built >= 1) {
    const r = firelightRadius(state);
    if (r > 0) {
      const flick = 1 + Math.sin(state.time * 9) * 0.045 + Math.sin(state.time * 17.3) * 0.03;
      hole(fire.x - cam.x, fire.y - cam.y, r * flick, 0.96);
    }
  }
  const shelter = state.buildings.find((b) => b.kind === 'shelter' && b.built >= 1);
  if (shelter) hole(shelter.x - cam.x + 22, shelter.y - cam.y - 26, 44, 0.5);
  hole(state.player.x - cam.x, state.player.y - cam.y, 74, 0.34);
  ctx.drawImage(lightCanvas, 0, 0);
  // Warm tint pooled in the firelight, over the dark.
  if (fire && fire.built >= 1 && firelightRadius(state) > 0) {
    const r = firelightRadius(state);
    const g = ctx.createRadialGradient(fire.x - cam.x, fire.y - cam.y, 0, fire.x - cam.x, fire.y - cam.y, r);
    g.addColorStop(0, 'rgba(255, 150, 50, 0.16)');
    g.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fire.x - cam.x, fire.y - cam.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Drifting cloud shadows by day; the hollow's weather, such as it is. */
function drawClouds(ctx, state) {
  const { darkness } = phaseAt(state.clock);
  if (darkness > 0.4) return;
  ctx.fillStyle = `rgba(24, 44, 30, ${0.10 * (1 - darkness)})`;
  for (let i = 0; i < 4; i += 1) {
    const speed = 9 + i * 3;
    const x = ((state.time * speed + i * 420) % (VIEW.width + 520)) - 260;
    const y = 90 + i * 160 + Math.sin(state.time * 0.11 + i * 2) * 22;
    ellipse(ctx, x, y, 190, 44);
    ellipse(ctx, x + 90, y + 14, 130, 34);
  }
}

/** The whole frame: world first, then light, then the floating notes. */
export function drawScene(ctx, state) {
  const cam = cameraFor(state);
  const t = state.time;
  ctx.fillStyle = '#2c4a26';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.drawImage(state.world.ground, cam.x, cam.y, VIEW.width, VIEW.height, 0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawDecor(ctx, state, cam);
  // Depth-sorted: everything that stands on the ground, by its base line.
  const drawables = [];
  for (const n of state.world.nodes) {
    if (n.x < cam.x - 90 || n.y < cam.y - 120 || n.x > cam.x + VIEW.width + 90 || n.y > cam.y + VIEW.height + 60) continue;
    drawables.push({ y: n.y, draw: () => (n.kind === 'tree' ? drawTree(ctx, n, t) : n.kind === 'rock' ? drawRock(ctx, n) : drawBush(ctx, n, t)) });
  }
  for (const drop of state.drops) drawables.push({ y: drop.y, draw: () => drawDrop(ctx, drop, t) });
  for (const b of state.buildings) {
    drawables.push({
      y: b.y + 4,
      draw: () => (b.kind === 'campfire' ? drawCampfire(ctx, b, state) : b.kind === 'shelter' ? drawShelter(ctx, b, phaseAt(state.clock).darkness) : drawFence(ctx, b)),
    });
  }
  for (const w of state.wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, state) });
  drawables.push({ y: state.player.y + 2, draw: () => drawPlayer(ctx, state) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // Particles over everything that stands.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawClouds(ctx, state);
  drawLighting(ctx, state, cam);
  drawWolfEyes(ctx, state, cam);
  // Floating notes ("+3 wood") rise and fade in world space.
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.font = '700 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const age = t - f.at;
    if (age < 0 || age > 1.15) continue;
    ctx.globalAlpha = Math.min(1, (1.15 - age) * 2.4);
    ctx.fillStyle = '#fff6df';
    ctx.strokeStyle = 'rgba(30, 22, 10, 0.85)';
    ctx.lineWidth = 3.4;
    const y = f.y - age * 30;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillText(f.text, f.x, y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // A soft vignette to hold the frame's mood.
  const v = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.86);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(10, 14, 8, 0.30)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

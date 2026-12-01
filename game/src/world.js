// The hollow itself: a seeded clearing in a pine wood, generated once per run.
// Holds the resource nodes (pines, boulders, bramble bushes), the pond, the
// camp clearing at its heart, and the pre-rendered ground the renderer blits.

import { WORLD } from './config.js';
import { mulberry32, rngFrom } from './random.js';

/** The camp clearing: bare earth where the fire belongs, near the middle. */
export const CAMP = { x: WORLD.width / 2, y: WORLD.height / 2 + 60, radius: 190 };
/** The pond, south-west of camp: scenery, a landmark for the minimap. */
export const POND = { x: 620, y: 1330, rx: 300, ry: 170 };

let nodeId = 0;
function node(kind, x, y, rng) {
  nodeId += 1;
  return {
    id: nodeId,
    kind,
    x,
    y,
    scale: rng.range(0.85, 1.25),
    sway: rng.range(0, Math.PI * 2),
    hits: 0,
    gone: false,
    regrowAt: 0,
  };
}

/** Keep a candidate point out of the camp clearing, the pond and other nodes. */
function clearOf(x, y, placed, gap) {
  if (Math.hypot(x - CAMP.x, y - CAMP.y) < CAMP.radius + 40) return false;
  const px = (x - POND.x) / (POND.rx + 50);
  const py = (y - POND.y) / (POND.ry + 50);
  if (px * px + py * py < 1) return false;
  if (x < 70 || y < 70 || x > WORLD.width - 70 || y > WORLD.height - 70) return false;
  return placed.every((p) => Math.hypot(p.x - x, p.y - y) > gap);
}

export function generateWorld(seed) {
  nodeId = 0;
  const rng = rngFrom(seed * 7919 + 13);
  const nodes = [];
  const tries = (kind, count, gap) => {
    let made = 0;
    let attempts = 0;
    while (made < count && attempts < count * 60) {
      attempts += 1;
      const x = rng.range(80, WORLD.width - 80);
      const y = rng.range(80, WORLD.height - 80);
      if (!clearOf(x, y, nodes, gap)) continue;
      nodes.push(node(kind, x, y, rng));
      made += 1;
    }
  };
  tries('tree', 74, 74);
  tries('rock', 42, 92);
  tries('bush', 28, 84);

  // Decor the renderer scatters over the ground: tufts, flowers, pebbles.
  const decor = [];
  const decorRng = rngFrom(seed * 104729 + 7);
  for (let i = 0; i < 950; i += 1) {
    decor.push({
      x: decorRng.range(20, WORLD.width - 20),
      y: decorRng.range(20, WORLD.height - 20),
      kind: decorRng.pick(['tuft', 'tuft', 'tuft', 'flower', 'pebble', 'mushroom']),
      scale: decorRng.range(0.7, 1.4),
      tone: decorRng.next(),
    });
  }

  // Stars for the night sky, in screen space, fixed per seed.
  const starRng = rngFrom(seed * 31 + 101);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({ x: starRng.next(), y: starRng.next() * 0.72, r: starRng.range(0.7, 1.9), tw: starRng.range(0, 6) });
  }

  return { nodes, decor, stars, ground: prerenderGround(seed) };
}

/** Paint the whole ground once onto an offscreen canvas; frames just blit it. */
function prerenderGround(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');
  const rng = rngFrom(seed * 15485863 + 3);
  const shade = mulberry32(seed * 31 + 5);

  ctx.fillStyle = '#4a7c3a';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Large soft patches of lighter and darker grass.
  for (let i = 0; i < 240; i += 1) {
    const x = rng.range(0, WORLD.width);
    const y = rng.range(0, WORLD.height);
    const r = rng.range(80, 240);
    const light = shade() > 0.5;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, light ? 'rgba(122, 168, 82, 0.12)' : 'rgba(38, 84, 40, 0.13)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine speckle so the grass never reads as flat colour.
  for (let i = 0; i < 5200; i += 1) {
    const v = shade();
    ctx.fillStyle = v > 0.5 ? 'rgba(140, 185, 95, 0.13)' : 'rgba(30, 66, 30, 0.13)';
    ctx.fillRect(rng.range(0, WORLD.width), rng.range(0, WORLD.height), rng.range(2, 6), rng.range(2, 5));
  }

  // The pond: sand rim, then water with a lighter heart.
  ctx.fillStyle = '#c9b078';
  ctx.beginPath();
  ctx.ellipse(POND.x, POND.y, POND.rx + 26, POND.ry + 22, 0, 0, Math.PI * 2);
  ctx.fill();
  const water = ctx.createRadialGradient(POND.x - 60, POND.y - 40, 40, POND.x, POND.y, POND.rx);
  water.addColorStop(0, '#5e9db8');
  water.addColorStop(0.7, '#3f7ea3');
  water.addColorStop(1, '#2f6484');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 244, 250, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i += 1) {
    const y = POND.y - POND.ry + 26 + i * (POND.ry * 2 - 52) / 7;
    const w = POND.rx * Math.sqrt(Math.max(0.1, 1 - ((y - POND.y) / POND.ry) ** 2)) * 0.55;
    ctx.beginPath();
    ctx.moveTo(POND.x - w, y);
    ctx.quadraticCurveTo(POND.x, y - 6, POND.x + w, y);
    ctx.stroke();
  }

  // The camp clearing: trodden earth, a ring of stones where fires belong.
  const earth = ctx.createRadialGradient(CAMP.x, CAMP.y, 20, CAMP.x, CAMP.y, CAMP.radius);
  earth.addColorStop(0, '#8a6b48');
  earth.addColorStop(0.75, '#7d6242');
  earth.addColorStop(1, 'rgba(125, 98, 66, 0)');
  ctx.fillStyle = earth;
  ctx.beginPath();
  ctx.arc(CAMP.x, CAMP.y, CAMP.radius, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 260; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const d = rng.range(0, CAMP.radius * 0.95);
    ctx.fillStyle = shade() > 0.5 ? 'rgba(160, 128, 88, 0.25)' : 'rgba(96, 72, 46, 0.25)';
    ctx.fillRect(CAMP.x + Math.cos(a) * d, CAMP.y + Math.sin(a) * d, rng.range(2, 7), rng.range(2, 4));
  }
  return canvas;
}

/** The nearest standing node within `reach` of a point, or null. */
export function nearestNode(world, x, y, reach) {
  let best = null;
  let bestDist = reach;
  for (const n of world.nodes) {
    if (n.gone) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}

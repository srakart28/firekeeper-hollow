// The four screenshot scenes behind ?shot=gather|build|night|dawn.
// Each one builds a real game state with the game's own constructors and
// arranges it the way honest play would — mid-swing at a pine, a shelter
// half-raised, wolves at the firelight's edge, the dawn report over a
// finished camp — then freezes it. Same seed, same frame, every time.

import { CAMP } from './world.js';
import { createState } from './state.js';

function building(kind, x, y, built, fuel = 0) {
  return { kind, x, y, hp: kind === 'fence' ? 30 : 999, built, fuel };
}

function wolf(x, y, face, hp) {
  return { x, y, hp, biteAt: 0, fleeing: false, dead: false, circleDir: 1, phase: x * 0.01, knockX: 0, knockY: 0, face };
}

function chips(state, x, y, color) {
  const spots = [[-8, -20, 0.16], [10, -27, 0.22], [-16, -11, 0.1], [16, -16, 0.26], [0, -32, 0.19], [6, -9, 0.13], [-3, -24, 0.2]];
  for (const [dx, dy, life] of spots) {
    state.particles.push({ x: x + dx, y: y + dy, vx: 0, vy: 0, life, maxLife: 0.7, color, size: 4.6 });
  }
}

/**
 * The most photogenic pine: the one with the richest company — rocks,
 * bushes and other pines within a camera frame of it — so the cover shot
 * opens on a lived-in corner of the hollow, not an empty field.
 */
function pineNear(state, tx, ty) {
  let best = null;
  let bestScore = -Infinity;
  for (const n of state.world.nodes) {
    if (n.kind !== 'tree') continue;
    let score = -Math.hypot(n.x - tx, n.y - ty) / 900;
    for (const other of state.world.nodes) {
      if (other === n) continue;
      const d = Math.hypot(other.x - n.x, other.y - n.y);
      if (d < 300) score += other.kind === 'tree' ? 0.7 : 1.3;
    }
    if (score > bestScore) {
      bestScore = score;
      best = n;
    }
  }
  return best;
}

function stageGather(state) {
  state.clock = 26; // mid-morning, sun high
  state.time = 30;
  const tree = pineNear(state, 900, 760);
  const p = state.player;
  p.x = tree.x - 36;
  p.y = tree.y + 12;
  p.face = Math.atan2(tree.y - 14 - p.y, tree.x - p.x);
  p.swingAt = state.time - 0.15; // the axe is mid-fall
  p.swingHitDone = true;
  tree.hits = 2;
  tree.shakeAt = state.time - 0.05;
  chips(state, tree.x, tree.y - 6, '#a97c50');
  state.pack.wood = 6;
  state.pack.stone = 2;
  state.pack.berry = 3;
  state.stats.woodGathered = 6;
  state.stats.stoneGathered = 2;
  state.stats.berriesPicked = 1;
  state.stats.gathered = 9;
  state.hunger = 84;
  return state;
}

function stageBuild(state) {
  state.clock = 64; // afternoon
  state.time = 90;
  const fire = building('campfire', CAMP.x + 6, CAMP.y - 6, 1, 82);
  const shelter = building('shelter', CAMP.x - 128, CAMP.y - 78, 0.55);
  state.buildings.push(fire, shelter);
  const p = state.player;
  p.x = shelter.x + 66;
  p.y = shelter.y + 34;
  p.face = Math.atan2(shelter.y - 10 - p.y, shelter.x - p.x);
  p.swingAt = state.time - 0.2; // hammering the frame up
  p.swingHitDone = true;
  chips(state, shelter.x + 20, shelter.y - 16, '#c9a86a');
  state.selectedRecipe = 'shelter';
  state.pack.wood = 3;
  state.pack.stone = 1;
  state.pack.berry = 4;
  state.pack.roast = 1;
  state.stats.woodGathered = 20;
  state.stats.stoneGathered = 10;
  state.stats.berriesPicked = 4;
  state.stats.gathered = 34;
  state.stats.built = 2;
  state.objectiveIndex = 3;
  state.hunger = 71;
  state.health = 100;
  return state;
}

function stageNight(state) {
  state.clock = 126; // deep night
  state.time = 200;
  const fire = building('campfire', CAMP.x + 6, CAMP.y - 6, 1, 62);
  const shelter = building('shelter', CAMP.x - 128, CAMP.y - 78, 1);
  const fenceA = building('fence', CAMP.x + 104, CAMP.y - 44, 1);
  const fenceB = building('fence', CAMP.x + 104, CAMP.y + 48, 1);
  state.buildings.push(fire, shelter, fenceA, fenceB);
  const p = state.player;
  p.x = CAMP.x + 34;
  p.y = CAMP.y + 42;
  // Three wolves at the light's very edge, bodies half-lit, eyes on her.
  const spots = [[0.35, 228], [1.85, 240], [-0.95, 222]];
  for (const [ang, dist] of spots) {
    const wx = fire.x + Math.cos(ang) * dist;
    const wy = fire.y + Math.sin(ang) * dist * 0.82;
    state.wolves.push(wolf(wx, wy, Math.atan2(p.y - wy, p.x - wx), ang === 1.85 ? 2 : 3));
  }
  p.face = Math.atan2(state.wolves[0].y - p.y, state.wolves[0].x - p.x);
  p.swingAt = state.time - 0.1; // axe raised toward the nearest wolf
  p.swingHitDone = true;
  state.banner = { text: 'NIGHT 1', sub: 'The wolves are circling — stay in the firelight', at: state.time - 1, until: state.time + 99 };
  state.pack.wood = 7;
  state.pack.stone = 2;
  state.pack.berry = 1;
  state.pack.meat = 1;
  state.pack.roast = 1;
  state.stats.woodGathered = 24;
  state.stats.stoneGathered = 9;
  state.stats.berriesPicked = 5;
  state.stats.gathered = 38;
  state.stats.built = 4;
  state.objectiveIndex = 4;
  state.health = 76;
  state.hunger = 38;
  return state;
}

function stageDawn(state) {
  state.clock = 167; // first light, the dark nearly gone
  state.time = 320;
  state.day = 2;
  state.screen = 'dawn';
  state.dawnTimer = 5;
  const fire = building('campfire', CAMP.x + 6, CAMP.y - 6, 1, 34);
  const shelter = building('shelter', CAMP.x - 128, CAMP.y - 78, 1);
  const fenceA = building('fence', CAMP.x + 104, CAMP.y - 44, 1);
  const fenceB = building('fence', CAMP.x + 104, CAMP.y + 48, 1);
  const fenceC = building('fence', CAMP.x + 30, CAMP.y + 118, 1);
  state.buildings.push(fire, shelter, fenceA, fenceB, fenceC);
  // The survivor stands east of camp, so the finished camp shows beside
  // the report panel instead of hiding behind it.
  const p = state.player;
  p.x = CAMP.x + 330;
  p.y = CAMP.y + 150;
  p.face = -0.6;
  const fled = wolf(CAMP.x + 330, CAMP.y - 190, 0.7, 1);
  fled.fleeing = true;
  state.wolves.push(fled);
  state.pack.wood = 9;
  state.pack.stone = 3;
  state.pack.berry = 2;
  state.pack.roast = 1;
  state.stats.nightsSurvived = 1;
  state.stats.woodGathered = 34;
  state.stats.stoneGathered = 12;
  state.stats.berriesPicked = 6;
  state.stats.gathered = 52;
  state.stats.built = 5;
  state.stats.wolvesRepelled = 2;
  state.objectiveIndex = 6;
  state.health = 88;
  state.hunger = 64;
  return state;
}

/** Build the named scene on a fresh state and return it, ready to draw. */
export function stageShot(name, seed) {
  const state = createState(seed);
  state.screen = 'play';
  if (name === 'build') return stageBuild(state);
  if (name === 'night') return stageNight(state);
  if (name === 'dawn') return stageDawn(state);
  return stageGather(state);
}

// The whole mutable game in one object: the survivor, their pack, the camp
// they have built, the clock, and the tallies the results screen reads.
// systems.js steps it; render.js and hud.js only ever read it.

import { CAMP } from './world.js';
import { generateWorld } from './world.js';

export function createState(seed) {
  return {
    seed,
    world: generateWorld(seed),
    time: 0, // seconds since the run began
    clock: 8, // seconds into the current day; a run starts in the morning
    day: 1,
    phase: 'morning',
    screen: 'title', // title | play | dawn | over
    dawnTimer: 0,
    banner: null, // { text, sub, until } — the centre-screen announcement
    player: {
      x: CAMP.x - 40,
      y: CAMP.y + 96,
      face: -Math.PI / 2, // radians; -y is up-screen
      moving: false,
      swingAt: -1, // time the current axe swing began, -1 when idle
      hurtAt: -9,
    },
    health: 100,
    hunger: 82,
    pack: { wood: 0, stone: 0, berry: 2, meat: 0, roast: 0 },
    buildings: [], // { kind, x, y, hp, built: 0..1, fuel }
    wolves: [], // { x, y, hp, state, angle, biteAt, fleeing }
    drops: [], // { kind, x, y } — meat a felled wolf leaves behind
    particles: [], // { x, y, vx, vy, life, maxLife, color, size }
    floaters: [], // { x, y, text, at } — "+3 wood" and friends
    selectedRecipe: null,
    message: '', // the context prompt along the bottom
    messageAt: -9,
    stats: {
      woodGathered: 0,
      stoneGathered: 0,
      berriesPicked: 0,
      gathered: 0,
      built: 0,
      wolvesRepelled: 0,
      nightsSurvived: 0,
    },
    objectiveIndex: 0,
    wolvesSpawnedThisNight: 0,
    nightAnnounced: false,
  };
}

export function giveItem(state, item, count) {
  state.pack[item] += count;
  state.stats.gathered += count;
  if (item === 'wood') state.stats.woodGathered += count;
  if (item === 'stone') state.stats.stoneGathered += count;
  if (item === 'berry') state.stats.berriesPicked += count;
}

export function addFloater(state, x, y, text) {
  state.floaters.push({ x, y, text, at: state.time });
  if (state.floaters.length > 14) state.floaters.shift();
}

export function announce(state, text, sub, seconds = 3.4) {
  state.banner = { text, sub, at: state.time, until: state.time + seconds };
}

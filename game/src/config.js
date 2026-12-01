// Firekeeper Hollow — tuning constants for the whole game.
// One place for the numbers every other file reads: the world size, the length
// of a day, how fast hunger drains, what each recipe costs and yields.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1900 };

/** Fixed simulation step, seconds. The game never steps by a variable amount. */
export const STEP = 1 / 60;

/** One full day, in seconds, split into the four phases below. */
export const DAY_LENGTH = 170;
export const PHASES = [
  { name: 'morning', until: 40 },
  { name: 'midday', until: 85 },
  { name: 'dusk', until: 105 },
  { name: 'night', until: 155 },
  { name: 'dawn', until: DAY_LENGTH },
];

export const PLAYER = {
  radius: 15,
  speed: 178,
  reach: 62,
  swingSeconds: 0.42,
  swingArc: 1.9,
};

export const NEEDS = {
  hungerDrainPerSecond: 0.4,
  hungerDrainNightBonus: 0.12,
  starveHealthPerSecond: 1.15,
  recoverHealthPerSecond: 1.6,
  biteDamage: 9,
};

/** What a swing at each kind of node gives, and how many swings it takes. */
export const NODES = {
  tree: { swings: 3, yieldItem: 'wood', yieldCount: 3, label: 'Chop the pine' },
  rock: { swings: 4, yieldItem: 'stone', yieldCount: 3, label: 'Mine the boulder' },
  bush: { swings: 1, yieldItem: 'berry', yieldCount: 2, label: 'Pick berries' },
};

/** Buildable things: the recipe card, its cost and what it answers. */
export const RECIPES = {
  campfire: { name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, blurb: 'Light that holds the wolves back' },
  shelter: { name: 'Shelter', key: '2', cost: { wood: 12, stone: 6 }, blurb: 'A roof: rest here to mend' },
  fence: { name: 'Fence', key: '3', cost: { wood: 4 }, blurb: 'A wooden wall wolves must chew through' },
  cook: { name: 'Cook food', key: '4', cost: {}, blurb: 'Roast berries or meat at a lit fire' },
};

export const FOODS = {
  berry: { hunger: 20, name: 'Bramble berries' },
  meat: { hunger: 12, name: 'Raw wolf meat' },
  roast: { hunger: 46, name: 'Fire-roasted food' },
};

export const FIRE = {
  maxFuel: 100,
  burnPerSecond: 0.85,
  woodFuel: 26,
  litThreshold: 12,
  lightRadius: 265,
};

export const WOLF = {
  radius: 16,
  speed: 118,
  circleSpeed: 64,
  hp: 3,
  biteRange: 30,
  biteCooldown: 1.15,
};

/** The quest line, in order; systems.js checks each `done` against the state. */
export const OBJECTIVES = [
  { text: 'Gather 8 wood', progress: (s) => [s.stats.woodGathered, 8], done: (s) => s.stats.woodGathered >= 8 },
  { text: 'Gather 4 stone', progress: (s) => [s.stats.stoneGathered, 4], done: (s) => s.stats.stoneGathered >= 4 },
  { text: 'Build a campfire before dark', progress: (s) => [s.buildings.some((b) => b.kind === 'campfire') ? 1 : 0, 1], done: (s) => s.buildings.some((b) => b.kind === 'campfire') },
  { text: 'Build a shelter', progress: (s) => [s.buildings.some((b) => b.kind === 'shelter' && b.built >= 1) ? 1 : 0, 1], done: (s) => s.buildings.some((b) => b.kind === 'shelter' && b.built >= 1) },
  { text: 'Survive the first night', progress: (s) => [s.day >= 2 ? 1 : 0, 1], done: (s) => s.day >= 2 },
  { text: 'Raise 2 fences', progress: (s) => [s.buildings.filter((b) => b.kind === 'fence').length, 2], done: (s) => s.buildings.filter((b) => b.kind === 'fence').length >= 2 },
  { text: 'Survive the second night', progress: (s) => [s.day >= 3 ? 1 : 0, 1], done: (s) => s.day >= 3 },
];

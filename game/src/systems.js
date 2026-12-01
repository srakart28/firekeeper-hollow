// Every rule of the game, stepped at a fixed rate: the clock and its light,
// walking and swinging, gathering and building, the fire's appetite, hunger
// and health, and the wolves that come with the dark.

import { DAY_LENGTH, FIRE, FOODS, NEEDS, NODES, OBJECTIVES, PHASES, PLAYER, RECIPES, WOLF, WORLD } from './config.js';
import { CAMP, POND, nearestNode } from './world.js';
import { addFloater, announce, giveItem } from './state.js';
import { mulberry32 } from './random.js';

const fx = mulberry32(20261201); // particle jitter only; never touches the world seed

/** The phase a clock reading falls in, and how dark the world is (0 day, 1 deep night). */
export function phaseAt(clock) {
  let name = 'dawn';
  for (const phase of PHASES) {
    if (clock < phase.until) {
      name = phase.name;
      break;
    }
  }
  let darkness = 0;
  if (clock < 85) darkness = 0;
  else if (clock < 105) darkness = (clock - 85) / 20; // dusk settles
  else if (clock < 150) darkness = 1;
  else if (clock < DAY_LENGTH) darkness = 1 - (clock - 150) / 20; // dawn breaks
  return { name, darkness };
}

export function campfireOf(state) {
  return state.buildings.find((b) => b.kind === 'campfire') ?? null;
}

/** How far the firelight reaches right now; 0 when there is no lit fire. */
export function firelightRadius(state) {
  const fire = campfireOf(state);
  if (!fire || fire.fuel <= FIRE.litThreshold) return 0;
  return FIRE.lightRadius * (0.45 + 0.55 * (fire.fuel / FIRE.maxFuel));
}

/** Is a point inside any safety the camp offers — firelight, or the shelter's walls? */
export function isSheltered(state, x, y) {
  const fire = campfireOf(state);
  if (fire && Math.hypot(x - fire.x, y - fire.y) < firelightRadius(state)) return true;
  const shelter = state.buildings.find((b) => b.kind === 'shelter' && b.built >= 1);
  if (shelter && Math.hypot(x - shelter.x, y - shelter.y) < 96) return true;
  return false;
}

function burst(state, x, y, color, count, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const a = fx() * Math.PI * 2;
    const v = speed * (0.3 + fx() * 0.9);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0,
      maxLife: 0.45 + fx() * 0.4,
      color,
      size: 2 + fx() * 3,
    });
  }
}

/** Begin an axe swing, if the last one has finished. */
export function trySwing(state) {
  if (state.screen !== 'play') return;
  if (state.time - state.player.swingAt < PLAYER.swingSeconds) return;
  state.player.swingAt = state.time;
  state.player.swingHitDone = false;
}

/** Resolve the swing's hit, once, at the swing's midpoint. */
function resolveSwing(state) {
  const p = state.player;
  const reach = PLAYER.reach + 14;
  // A wolf in the arc is hit before any tree: survival first.
  for (const wolf of state.wolves) {
    if (wolf.fleeing) continue;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d > reach + WOLF.radius) continue;
    const ang = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    if (Math.abs(angleDelta(ang, p.face)) > PLAYER.swingArc / 2 + 0.35) continue;
    wolf.hp -= 1;
    wolf.knockX = Math.cos(ang) * 190;
    wolf.knockY = Math.sin(ang) * 190;
    burst(state, wolf.x, wolf.y - 8, '#d8d3c8', 7, 120);
    if (wolf.hp <= 0) {
      state.stats.wolvesRepelled += 1;
      state.drops.push({ kind: 'meat', x: wolf.x, y: wolf.y });
      addFloater(state, wolf.x, wolf.y - 26, 'Wolf down! +meat');
      wolf.dead = true;
    } else if (wolf.hp === 1) {
      wolf.fleeing = true;
      state.stats.wolvesRepelled += 1;
      addFloater(state, wolf.x, wolf.y - 26, 'Driven off!');
    }
    return;
  }
  const target = nearestNode(state.world, p.x + Math.cos(p.face) * 26, p.y + Math.sin(p.face) * 26, PLAYER.reach + 16);
  if (!target) return;
  const rule = NODES[target.kind];
  target.hits += 1;
  target.shakeAt = state.time;
  const color = target.kind === 'tree' ? '#a97c50' : target.kind === 'rock' ? '#cfd4d8' : '#7fae4c';
  burst(state, target.x, target.y - 14, color, target.kind === 'bush' ? 5 : 8, 100);
  if (target.hits < rule.swings) return;
  target.hits = 0;
  giveItem(state, rule.yieldItem, rule.yieldCount);
  addFloater(state, target.x, target.y - 34, `+${rule.yieldCount} ${rule.yieldItem}`);
  if (target.kind === 'bush') {
    target.gone = true;
    target.regrowAt = state.time + 75;
  } else {
    target.gone = true;
  }
}

export function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Place a building in front of the survivor, if the pack can pay for it. */
export function tryBuild(state, kind) {
  const recipe = RECIPES[kind];
  state.selectedRecipe = kind;
  if (kind === 'cook') return tryCook(state);
  if (kind === 'campfire' && campfireOf(state)) {
    state.message = 'The camp already has its fire';
    state.messageAt = state.time;
    return false;
  }
  for (const [item, count] of Object.entries(recipe.cost)) {
    if (state.pack[item] < count) {
      state.message = `Not enough ${item} for a ${recipe.name.toLowerCase()}`;
      state.messageAt = state.time;
      return false;
    }
  }
  const p = state.player;
  const dist = kind === 'shelter' ? 74 : 52;
  const x = clamp(p.x + Math.cos(p.face) * dist, 60, WORLD.width - 60);
  const y = clamp(p.y + Math.sin(p.face) * dist, 60, WORLD.height - 60);
  for (const [item, count] of Object.entries(recipe.cost)) state.pack[item] -= count;
  state.buildings.push({ kind, x, y, hp: kind === 'fence' ? 30 : 999, built: 0, fuel: kind === 'campfire' ? 55 : 0 });
  state.stats.built += 1;
  burst(state, x, y - 6, '#c9a86a', 10, 80);
  addFloater(state, x, y - 40, `${recipe.name} raised`);
  return true;
}

/** Roast food at a lit fire: meat first, then a pair of berries. */
export function tryCook(state) {
  const fire = campfireOf(state);
  const p = state.player;
  if (!fire || fire.fuel <= FIRE.litThreshold || Math.hypot(p.x - fire.x, p.y - fire.y) > 110) {
    state.message = 'Cooking needs a lit campfire, close by';
    state.messageAt = state.time;
    return false;
  }
  if (state.pack.meat >= 1) state.pack.meat -= 1;
  else if (state.pack.berry >= 2) state.pack.berry -= 2;
  else {
    state.message = 'Nothing to cook: bring meat or 2 berries';
    state.messageAt = state.time;
    return false;
  }
  state.pack.roast += 1;
  addFloater(state, fire.x, fire.y - 44, '+1 roast');
  burst(state, fire.x, fire.y - 12, '#ffb347', 8, 60);
  return true;
}

/** Eat one named food from the pack, if there is one. */
export function eatItem(state, item) {
  if (state.pack[item] <= 0) return false;
  state.pack[item] -= 1;
  state.hunger = Math.min(100, state.hunger + FOODS[item].hunger);
  addFloater(state, state.player.x, state.player.y - 34, `Ate ${FOODS[item].name.toLowerCase()} +${FOODS[item].hunger}`);
  return true;
}

/** Eat the best food in the pack (roast, then berries, then raw meat). */
export function eatBest(state) {
  for (const item of ['roast', 'berry', 'meat']) {
    if (eatItem(state, item)) return true;
  }
  state.message = 'Nothing to eat — pick berries by day';
  state.messageAt = state.time;
  return false;
}

/** E key: feed the fire a log when close; the fire is the only E-interact. */
export function interact(state) {
  const fire = campfireOf(state);
  const p = state.player;
  if (fire && Math.hypot(p.x - fire.x, p.y - fire.y) < 96) {
    if (state.pack.wood < 1) {
      state.message = 'No wood to feed the fire';
      state.messageAt = state.time;
      return;
    }
    if (fire.fuel > FIRE.maxFuel - 4) {
      state.message = 'The fire is roaring already';
      state.messageAt = state.time;
      return;
    }
    state.pack.wood -= 1;
    fire.fuel = Math.min(FIRE.maxFuel, fire.fuel + FIRE.woodFuel);
    addFloater(state, fire.x, fire.y - 44, 'Fire fed +fuel');
    burst(state, fire.x, fire.y - 10, '#ff9a3c', 9, 70);
  }
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function movePlayer(state, input, dt) {
  const p = state.player;
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  p.moving = len > 0.05;
  if (p.moving) {
    mx /= Math.max(1, len);
    my /= Math.max(1, len);
    p.x += mx * PLAYER.speed * dt;
    p.y += my * PLAYER.speed * dt;
    if (!input.aiming) p.face = Math.atan2(my, mx);
  }
  if (input.aiming && input.aimX !== null) {
    p.face = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  }
  // World edge, pond water and solid things push back.
  p.x = clamp(p.x, 30, WORLD.width - 30);
  p.y = clamp(p.y, 30, WORLD.height - 30);
  const px = (p.x - POND.x) / (POND.rx * 0.94);
  const py = (p.y - POND.y) / (POND.ry * 0.94);
  const pd = px * px + py * py;
  if (pd < 1 && pd > 0.0001) {
    const d = Math.sqrt(pd);
    p.x = POND.x + (px / d) * POND.rx * 0.94;
    p.y = POND.y + (py / d) * POND.ry * 0.94;
  }
  for (const n of state.world.nodes) {
    if (n.gone || n.kind === 'bush') continue;
    const rr = n.kind === 'tree' ? 13 : 20;
    const d = Math.hypot(p.x - n.x, p.y - n.y);
    if (d < rr + PLAYER.radius && d > 0.01) {
      p.x = n.x + ((p.x - n.x) / d) * (rr + PLAYER.radius);
      p.y = n.y + ((p.y - n.y) / d) * (rr + PLAYER.radius);
    }
  }
  for (const b of state.buildings) {
    const rr = b.kind === 'shelter' ? 44 : b.kind === 'fence' ? 20 : 18;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < rr + PLAYER.radius && d > 0.01) {
      p.x = b.x + ((p.x - b.x) / d) * (rr + PLAYER.radius);
      p.y = b.y + ((p.y - b.y) / d) * (rr + PLAYER.radius);
    }
  }
  // Walking over a drop picks it up.
  state.drops = state.drops.filter((drop) => {
    if (Math.hypot(drop.x - p.x, drop.y - p.y) < 30) {
      giveItem(state, drop.kind, 1);
      addFloater(state, p.x, p.y - 30, `+1 ${drop.kind}`);
      return false;
    }
    return true;
  });
}

function stepWolves(state, dt) {
  const p = state.player;
  const { name } = phaseAt(state.clock);
  const isNight = name === 'night' || name === 'dusk';
  // Arrivals: at night the pack keeps a pressure of wolves near the camp.
  if (name === 'night') {
    const wanted = Math.min(2 + state.day, 5);
    state.wolfTimer = (state.wolfTimer ?? 0) - dt;
    if (state.wolves.filter((w) => !w.fleeing).length < wanted && state.wolfTimer <= 0) {
      state.wolfTimer = 6;
      const a = fx() * Math.PI * 2;
      const d = 560 + fx() * 160;
      state.wolves.push({
        x: clamp(p.x + Math.cos(a) * d, 40, WORLD.width - 40),
        y: clamp(p.y + Math.sin(a) * d, 40, WORLD.height - 40),
        hp: WOLF.hp,
        biteAt: 0,
        fleeing: false,
        dead: false,
        circleDir: fx() > 0.5 ? 1 : -1,
        phase: fx() * 6,
        knockX: 0,
        knockY: 0,
      });
    }
  }
  if (name === 'dawn' || name === 'morning') {
    for (const w of state.wolves) w.fleeing = true;
  }
  const fire = campfireOf(state);
  const lightR = firelightRadius(state);
  for (const w of state.wolves) {
    if (w.dead) continue;
    w.x += (w.knockX ?? 0) * dt * 4;
    w.y += (w.knockY ?? 0) * dt * 4;
    w.knockX = (w.knockX ?? 0) * Math.max(0, 1 - dt * 7);
    w.knockY = (w.knockY ?? 0) * Math.max(0, 1 - dt * 7);
    const toPlayer = Math.hypot(p.x - w.x, p.y - w.y);
    if (w.fleeing) {
      const away = Math.atan2(w.y - p.y, w.x - p.x);
      w.x += Math.cos(away) * WOLF.speed * 1.5 * dt;
      w.y += Math.sin(away) * WOLF.speed * 1.5 * dt;
      w.face = away;
      continue;
    }
    if (!isNight) continue;
    // Where the wolf wants to be: circling the light's edge, or on the player.
    const playerSafe = isSheltered(state, p.x, p.y);
    let tx;
    let ty;
    let speed = WOLF.circleSpeed;
    if (!playerSafe) {
      tx = p.x;
      ty = p.y;
      speed = WOLF.speed;
    } else if (fire) {
      const ang = Math.atan2(w.y - fire.y, w.x - fire.x) + w.circleDir * dt * 0.45;
      const ring = Math.max(lightR + 34, 120);
      tx = fire.x + Math.cos(ang) * ring;
      ty = fire.y + Math.sin(ang) * ring;
      speed = WOLF.circleSpeed;
      w.circleAngle = ang;
    } else {
      tx = CAMP.x;
      ty = CAMP.y;
    }
    const dx = tx - w.x;
    const dy = ty - w.y;
    const dd = Math.hypot(dx, dy);
    if (dd > 4) {
      let nx = w.x + (dx / dd) * speed * dt;
      let ny = w.y + (dy / dd) * speed * dt;
      // Fences block: a wolf at a fence chews it instead of passing.
      let blocked = false;
      for (const b of state.buildings) {
        if (b.kind !== 'fence' || b.built < 1) continue;
        if (Math.hypot(nx - b.x, ny - b.y) < 30) {
          blocked = true;
          b.hp -= dt * 5;
          if (fx() < dt * 6) burst(state, b.x, b.y - 8, '#a97c50', 2, 60);
          if (b.hp <= 0) {
            b.ruined = true;
            addFloater(state, b.x, b.y - 30, 'A fence is chewed through!');
          }
        }
      }
      if (!blocked) {
        w.x = clamp(nx, 24, WORLD.width - 24);
        w.y = clamp(ny, 24, WORLD.height - 24);
      }
      w.face = Math.atan2(dy, dx);
    }
    // The bite.
    if (!playerSafe && toPlayer < WOLF.biteRange + PLAYER.radius && state.time > w.biteAt) {
      w.biteAt = state.time + WOLF.biteCooldown;
      state.health = Math.max(0, state.health - NEEDS.biteDamage);
      state.player.hurtAt = state.time;
      burst(state, p.x, p.y - 10, '#e2483d', 8, 110);
      addFloater(state, p.x, p.y - 40, `-${NEEDS.biteDamage} health — wolf bite!`);
    }
  }
  state.wolves = state.wolves.filter((w) => !w.dead && Math.hypot(w.x - p.x, w.y - p.y) < 1400);
  state.buildings = state.buildings.filter((b) => !b.ruined);
}

/** Advance the whole game one fixed step. Input edges are consumed by main.js. */
export function stepGame(state, input, dt) {
  if (state.screen === 'dawn') {
    state.dawnTimer -= dt;
    updateParticles(state, dt);
    if (state.dawnTimer <= 0) state.screen = 'play';
    return;
  }
  if (state.screen !== 'play') return;
  state.time += dt;
  state.clock += dt;

  // A day rolls over: night survived, report at dawn.
  if (state.clock >= DAY_LENGTH) {
    state.clock -= DAY_LENGTH;
    state.day += 1;
    state.stats.nightsSurvived += 1;
    state.screen = 'dawn';
    state.dawnTimer = 5;
    return;
  }
  const { name } = phaseAt(state.clock);
  if (name !== state.phase) {
    state.phase = name;
    if (name === 'night') announce(state, `NIGHT ${state.day}`, 'The wolves are circling — stay in the firelight');
    if (name === 'dusk') announce(state, 'DUSK', 'Night is coming — get back to camp');
  }

  movePlayer(state, input, dt);
  if (input.swing) trySwing(state);
  const p = state.player;
  if (p.swingAt >= 0 && !p.swingHitDone && state.time - p.swingAt >= PLAYER.swingSeconds * 0.45) {
    p.swingHitDone = true;
    resolveSwing(state);
  }
  if (input.interact) interact(state);
  if (input.eat) eatBest(state);
  if (input.recipe) tryBuild(state, input.recipe);

  // Buildings finish rising; the fire eats its fuel.
  for (const b of state.buildings) {
    if (b.built < 1) {
      b.built = Math.min(1, b.built + dt / 1.15);
      if (fx() < dt * 8) burst(state, b.x + (fx() - 0.5) * 30, b.y - 10, '#c9a86a', 1, 50);
    }
    if (b.kind === 'campfire' && b.built >= 1) {
      b.fuel = Math.max(0, b.fuel - FIRE.burnPerSecond * dt);
      if (fx() < dt * 5 && b.fuel > FIRE.litThreshold) {
        state.particles.push({
          x: b.x + (fx() - 0.5) * 14, y: b.y - 12,
          vx: (fx() - 0.5) * 12, vy: -34 - fx() * 26,
          life: 0, maxLife: 0.8 + fx() * 0.5, color: fx() > 0.4 ? '#ffb347' : '#ff7847', size: 2 + fx() * 2.5,
        });
      }
    }
  }

  stepWolves(state, dt);

  // Needs: hunger always drains, faster in the dark; the body follows.
  const drain = NEEDS.hungerDrainPerSecond + (name === 'night' ? NEEDS.hungerDrainNightBonus : 0);
  state.hunger = Math.max(0, state.hunger - drain * dt);
  if (state.hunger <= 0) state.health = Math.max(0, state.health - NEEDS.starveHealthPerSecond * dt);
  else if (state.hunger > 55 && isSheltered(state, p.x, p.y)) {
    state.health = Math.min(100, state.health + NEEDS.recoverHealthPerSecond * dt);
  }
  if (state.health <= 0) {
    state.screen = 'over';
    return;
  }

  // Bushes grow back.
  for (const n of state.world.nodes) {
    if (n.kind === 'bush' && n.gone && state.time > n.regrowAt) {
      n.gone = false;
      n.hits = 0;
    }
  }

  // The quest line advances itself.
  const objective = OBJECTIVES[state.objectiveIndex];
  if (objective && objective.done(state)) {
    state.objectiveIndex += 1;
    addFloater(state, p.x, p.y - 52, 'Objective complete!');
  }

  updateParticles(state, dt);
  state.floaters = state.floaters.filter((f) => state.time - f.at < 1.15);
  if (state.banner && state.time > state.banner.until) state.banner = null;
}

function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 130 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life < pt.maxLife);
}

/** The context prompt for whatever the survivor is standing next to. */
export function contextPrompt(state) {
  const p = state.player;
  const fire = campfireOf(state);
  if (fire && Math.hypot(p.x - fire.x, p.y - fire.y) < 96) {
    return fire.fuel > FIRE.litThreshold ? 'E — Feed the fire a log · 4 — Cook food' : 'E — Feed wood to relight the fire';
  }
  const target = nearestNode(state.world, p.x + Math.cos(p.face) * 26, p.y + Math.sin(p.face) * 26, PLAYER.reach + 16);
  if (target) return `Click / SPACE — ${NODES[target.kind].label}`;
  for (const w of state.wolves) {
    if (!w.fleeing && Math.hypot(w.x - p.x, w.y - p.y) < 130) return 'Click / SPACE — Swing your axe!';
  }
  return '';
}

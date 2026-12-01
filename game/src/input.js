// Keyboard and mouse, gathered in one place. main.js polls this each frame
// and turns it into the plain input object systems.js consumes; the edge
// presses (swing, eat, a recipe key) are latched until a frame takes them.

import { RECIPES } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const latched = { swing: false, interact: false, eat: false, recipe: null, confirm: false };
  const mouse = { x: 0, y: 0, down: false, seen: false };
  let scale = { x: 1, y: 1 };

  const recipeByKey = {};
  for (const [kind, recipe] of Object.entries(RECIPES)) recipeByKey[recipe.key] = kind;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * scale.x,
      y: (event.clientY - rect.top) * scale.y,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      latched.swing = true;
      latched.confirm = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') latched.confirm = true;
    if (event.code === 'KeyE') latched.interact = true;
    if (event.code === 'KeyF') latched.eat = true;
    if (recipeByKey[event.key]) latched.recipe = recipeByKey[event.key];
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const pos = toCanvas(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
    mouse.seen = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const pos = toCanvas(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
    mouse.seen = true;
    mouse.down = true;
    latched.swing = true;
    latched.confirm = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    mouse,
    setScale(next) {
      scale = next;
    },
    /** Click zones other files register (build cards, food slots): {x,y,w,h,action}. */
    clickZones: [],
    poll(camera) {
      const moveX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const moveY = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      const input = {
        moveX,
        moveY,
        aiming: mouse.seen,
        aimX: mouse.seen ? mouse.x + camera.x : null,
        aimY: mouse.seen ? mouse.y + camera.y : null,
        swing: latched.swing,
        interact: latched.interact,
        eat: latched.eat,
        recipe: latched.recipe,
        confirm: latched.confirm,
      };
      latched.swing = false;
      latched.interact = false;
      latched.eat = false;
      latched.recipe = null;
      latched.confirm = false;
      return input;
    },
  };
}

// Keyboard and pointer input. Held keys steer the gardener's cursor; one-shot presses
// (confirm, end day, shop, tools, seed picks) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice.
// Pointer clicks are queued with their logical field coordinates (the canvas is scaled).

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_SHOP = 4;
export const ACTION_TOOL_PLANT = 8;
export const ACTION_TOOL_WATER = 16;
export const ACTION_TOOL_HARVEST = 32;
export const ACTION_RESTART = 64;
export const ACTION_HELP = 128;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const END_DAY = new Set(['KeyN']);
const SHOP = new Set(['KeyB']);
const RESTART = new Set(['KeyR']);
const HELP = new Set(['KeyH']);
const TOOL_PLANT = new Set(['KeyQ']);
const TOOL_WATER = new Set(['KeyE']);
const TOOL_HARVEST = new Set(['KeyF']);
const SEED_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let seedPick = -1;
  const clicks = [];
  const hovers = { x: -1, y: -1 };

  function logicalPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (END_DAY.has(event.code)) { if (!event.repeat) actions |= ACTION_END_DAY; }
    else if (SHOP.has(event.code)) { if (!event.repeat) actions |= ACTION_SHOP; }
    else if (RESTART.has(event.code)) { if (!event.repeat) actions |= ACTION_RESTART; }
    else if (HELP.has(event.code)) { if (!event.repeat) actions |= ACTION_HELP; }
    else if (TOOL_PLANT.has(event.code)) { if (!event.repeat) actions |= ACTION_TOOL_PLANT; }
    else if (TOOL_WATER.has(event.code)) { if (!event.repeat) actions |= ACTION_TOOL_WATER; }
    else if (TOOL_HARVEST.has(event.code)) { if (!event.repeat) actions |= ACTION_TOOL_HARVEST; }
    else if (event.code in SEED_KEYS) { if (!event.repeat) seedPick = SEED_KEYS[event.code]; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(logicalPoint(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = logicalPoint(event);
    hovers.x = point.x;
    hovers.y = point.y;
  });

  return {
    /** -1/0/1 steering of the cursor, from the held arrow/WASD keys. */
    steer() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The seed index (0..3) picked with keys 1-4 since the last call, or -1. */
    takeSeedPick() {
      const picked = seedPick;
      seedPick = -1;
      return picked;
    },
    /** Clicks since the last call, as logical {x, y} points. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** The last pointer position in logical coordinates. */
    hover() {
      return hovers;
    },
  };
}

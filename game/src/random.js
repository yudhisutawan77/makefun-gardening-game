// A small seeded random number generator (mulberry32): the same seed gives the same
// weather and the same garden, which is what makes the screenshot scenes repeatable.

export function createSeededRandom(seed) {
  let state = seed | 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from 0 to `max - 1` using `random`. */
export function randomInt(random, max) {
  return Math.floor(random() * max);
}

/** One element of `items`, chosen with `random`. */
export function randomPick(random, items) {
  return items[randomInt(random, items.length)];
}

// A small seeded random source (mulberry32). A session's starting ring offsets and its star
// field come from one seed, so a given seed always opens on the same night sky — which is
// what lets the screenshot scenes be staged exactly, and a returning player meet the same sky.

/** Create a random source from a 32-bit seed: next() gives fractions in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A fraction in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** A whole number in [min, max], both ends included. */
    whole(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
  };
}

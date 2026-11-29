// The puzzle itself: three rings of petals around a moon medallion, each ring turned away
// from where its pattern completes. There is nothing to lose here — no wrong move, no clock.
// A ring the player brings close to its resting angle settles the last little way on its own,
// like a lid finding its thread, and once every ring has settled the moon is whole. Rings the
// player leaves alone begin, very late in the dusk, to drift home by themselves: the session
// always ends with the moon whole, whether it was solved or simply drifted into.
import { MAX_TURN_SPEED, REST_EASE, RING_RADII, SETTLE_WINDOW, TURN_EASE } from './config.js';

/** Petals on each ring, innermost first: the pattern each ring carries around its band. */
export const RING_PETALS = [8, 12, 16];
/** The colour each ring is painted in, as a palette name. */
export const RING_COLOURS = ['ringGold', 'ringLilac', 'ringSage'];

const TAU = Math.PI * 2;

/** Wrap an angle to [-π, π), so "how far from home" is always the short way round. */
export function wrapAngle(angle) {
  let a = angle % TAU;
  if (a >= Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

/**
 * A fresh puzzle from a seeded random source. Each ring starts turned away from home by a
 * comfortable, unhurried amount — never a whisker (that would already be settled) and never
 * upside down (that would be a long evening).
 */
export function createPuzzle(random) {
  const rings = RING_RADII.map((radius, index) => {
    const direction = index % 2 === 0 ? 1 : -1;
    const offset = direction * random.range(0.7, 2.4);
    return {
      radius,
      petals: RING_PETALS[index],
      colour: RING_COLOURS[index],
      angle: offset,
      speed: 0,
      settled: false,
      held: false,
    };
  });
  return { rings, whole: false };
}

/** How far a ring is from home, as a fraction: 0 at rest, 1 a half-turn away. */
export function distanceHome(ring) {
  return Math.abs(wrapAngle(ring.angle)) / Math.PI;
}

/**
 * Advance the puzzle one step. `turn` is the player's hand: { ring, dragAngle, key } —
 * dragAngle is the angle the held ring is being drawn toward (null when no drag), key is
 * -1, 0 or 1 for the arrow keys. `drift` is 0 until late dusk, then rises toward 1 as the
 * unsettled rings are drawn home on their own.
 */
export function stepPuzzle(puzzle, dt, turn, drift) {
  let allSettled = true;
  for (let index = 0; index < puzzle.rings.length; index += 1) {
    const ring = puzzle.rings[index];
    const home = wrapAngle(ring.angle);
    const active = turn.ring === index;

    if (active && turn.dragAngle !== null) {
      // The hand is on this ring: ease toward where the pointer draws it, never faster than
      // the cap, so even a hurried hand only ever turns it slowly.
      const gap = wrapAngle(turn.dragAngle - ring.angle);
      const wanted = Math.max(-MAX_TURN_SPEED, Math.min(MAX_TURN_SPEED, gap * TURN_EASE));
      ring.speed += (wanted - ring.speed) * Math.min(1, dt * 8);
      ring.held = true;
    } else if (active && turn.key !== 0) {
      const wanted = turn.key * MAX_TURN_SPEED * 0.55;
      ring.speed += (wanted - ring.speed) * Math.min(1, dt * 6);
      ring.held = false;
    } else {
      // No hand on it: whatever turn it had drains away.
      ring.speed *= Math.max(0, 1 - dt * REST_EASE);
      if (Math.abs(ring.speed) < 0.0004) ring.speed = 0;
      ring.held = false;
    }
    ring.angle = wrapAngle(ring.angle + ring.speed * dt);

    // Settling: close to home, the ring finds the last of the way itself — unless a hand is
    // genuinely drawing it away (a drag aimed well off home, or a held key). A hand merely
    // resting on a nearly-home ring does not hold it off: it settles under the fingers.
    const handAway = active && ((turn.dragAngle !== null && Math.abs(wrapAngle(turn.dragAngle)) >= SETTLE_WINDOW) || turn.key !== 0);
    if (!handAway && Math.abs(wrapAngle(ring.angle)) < SETTLE_WINDOW) {
      ring.angle = wrapAngle(ring.angle * Math.max(0, 1 - dt * 3.2));
      if (Math.abs(ring.angle) < 0.0015) {
        ring.angle = 0;
        ring.speed = 0;
        if (!ring.settled) ring.settled = true;
      }
    } else if (Math.abs(wrapAngle(ring.angle)) >= SETTLE_WINDOW) {
      ring.settled = false;
    }

    // Late in the dusk the room itself tidies up: unsettled rings drift home, slower than
    // any hand would turn them.
    if (drift > 0 && !ring.settled && !ring.held) {
      ring.angle = wrapAngle(ring.angle * Math.max(0, 1 - dt * 0.14 * drift));
      if (Math.abs(ring.angle) < 0.002) {
        ring.angle = 0;
        ring.speed = 0;
        ring.settled = true;
      }
    }

    if (!ring.settled) allSettled = false;
  }
  puzzle.whole = allSettled;
  return puzzle.whole;
}

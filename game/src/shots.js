// The screenshot scenes behind ?shot=start|dim|breathe|rest. Each one plays the real rules
// forward from a fresh session at a fixed step, with a gentle scripted hand that turns the
// ring furthest from home the way a drowsy player would — a little at a time, never in a
// hurry — so every frame is a moment a real session passes through, and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { stepPuzzle, wrapAngle } from './puzzle.js';
import { beginSession, driftHome, PHASE_BREATHE, PHASE_REST, stepSession } from './session.js';

/** The scripted hand: draw the unsettled ring furthest from home a little way toward it. */
function gentleHand(puzzle) {
  let index = 0;
  let worst = -1;
  for (let i = 0; i < puzzle.rings.length; i += 1) {
    const ring = puzzle.rings[i];
    if (ring.settled) continue;
    const distance = Math.abs(wrapAngle(ring.angle));
    if (distance > worst) {
      worst = distance;
      index = i;
    }
  }
  const ring = puzzle.rings[index];
  const toward = -wrapAngle(ring.angle);
  const reach = Math.max(-0.35, Math.min(0.35, toward));
  return { ring: index, dragAngle: ring.angle + reach, key: 0 };
}

/** The scripted hand at its kindest: bring the unsettled ring nearest home the last way in. */
function nearestHand(puzzle) {
  let index = 0;
  let nearest = Infinity;
  for (let i = 0; i < puzzle.rings.length; i += 1) {
    const ring = puzzle.rings[i];
    if (ring.settled) continue;
    const distance = Math.abs(wrapAngle(ring.angle));
    if (distance < nearest) {
      nearest = distance;
      index = i;
    }
  }
  const ring = puzzle.rings[index];
  const toward = -wrapAngle(ring.angle);
  const reach = Math.max(-0.35, Math.min(0.35, toward));
  return { ring: index, dragAngle: ring.angle + reach, key: 0 };
}

const NO_HAND = { ring: -1, dragAngle: null, key: 0 };

/** Play the world forward for `seconds` of session time, steered by the given hand (or none). */
function play(world, seconds, hand) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const turn = hand ? hand(world.puzzle) : NO_HAND;
    const whole = stepPuzzle(world.puzzle, STEP, turn, driftHome(world.session));
    stepSession(world.session, STEP, whole);
  }
}

/** Play until the session reaches a phase (or the cap runs out — it should not). */
function playUntil(world, phase, capSeconds) {
  const cap = Math.round(capSeconds / STEP);
  for (let i = 0; i < cap && world.session.phase !== phase; i += 1) {
    const whole = stepPuzzle(world.puzzle, STEP, gentleHand(world.puzzle), driftHome(world.session));
    stepSession(world.session, STEP, whole);
  }
}

/**
 * Set the world to the named scene and return which ring the hand rests on. Any name but
 * dim, breathe or rest is the opening scene.
 */
export function stageShot(name, world) {
  beginSession(world.session);
  if (name === 'dim') {
    // Deep into the dusk: the light well down, the stars out, one ring brought home and the
    // moon's crescent part filled — a session most of the way to sleep.
    play(world, 140, null);
    play(world, 4, nearestHand);
    play(world, 2, null);
    return { selected: 0 };
  }
  if (name === 'breathe') {
    // The moon whole, the rings faded away, the first breath swelling.
    playUntil(world, PHASE_BREATHE, 240);
    play(world, 3.0, null);
    return { selected: 0 };
  }
  if (name === 'rest') {
    // After the last breath: the good night.
    playUntil(world, PHASE_REST, 400);
    play(world, 2.5, null);
    return { selected: 0 };
  }
  // The opening: lamplit, the rings as they were left, one just beginning to turn.
  play(world, 3.5, gentleHand);
  return { selected: 2 };
}

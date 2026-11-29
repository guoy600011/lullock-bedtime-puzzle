// The shape of one session, and the only clock Lullock keeps — though it is never shown.
// Title, then play: while the player turns the rings, the dusk deepens over minutes, on a
// curve that starts and ends gently, and the hush deepens with it. When the moon is whole
// the scene softens into the breathing cue — four slow breaths — and then rests on a good
// night. Left to itself, the dusk alone will carry a session to the same ending.
import {
  BREATH_COUNT, BREATH_HOLD_SECONDS, BREATH_IN_SECONDS, BREATH_OUT_SECONDS,
  DRIFT_HOME_AT, DUSK_SECONDS, NIGHT_FLOOR, SOFTEN_SECONDS,
} from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_SOFTEN = 'soften';
export const PHASE_BREATHE = 'breathe';
export const PHASE_REST = 'rest';

/** A curve that leaves and arrives gently: 0 at 0, 1 at 1, flat at both ends. */
function smootherstep(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** A fresh session, waiting on its title. */
export function createSession() {
  return {
    phase: PHASE_TITLE,
    elapsed: 0, // seconds of play so far
    dusk: 0, // 0 at lamplit dusk, 1 at the bottom of the night
    soften: 0, // 0–1 through the softening into the breathing cue
    breathIndex: 0,
    breathStage: 'in', // 'in' | 'hold' | 'out'
    breathStageT: 0,
    breathSwell: 0, // 0 resting, 1 at the top of a breath
    restT: 0,
  };
}

/** The light level the palette is mixed at: 1 at dusk, NIGHT_FLOOR at deepest night. */
export function lightLevel(session) {
  const base = 1 - session.dusk * (1 - NIGHT_FLOOR);
  // During the breathing cue the room itself breathes, a touch lighter at the top of a breath.
  if (session.phase === PHASE_BREATHE || session.phase === PHASE_REST) {
    return Math.min(1, base + session.breathSwell * 0.05);
  }
  return base;
}

/** How far the hush has fallen, 0 (opening softness) to 1 (barely there). */
export function quietLevel(session) {
  return session.dusk;
}

/** How strongly unsettled rings are drawn home on their own: nothing until late dusk. */
export function driftHome(session) {
  if (session.phase !== PHASE_PLAY) return session.phase === PHASE_SOFTEN ? 1 : 0;
  return smootherstep((session.dusk - DRIFT_HOME_AT) / (1 - DRIFT_HOME_AT));
}

/** Begin: the title gives way to play. */
export function beginSession(session) {
  if (session.phase === PHASE_TITLE) session.phase = PHASE_PLAY;
}

/** The words for the breathing stage the session is in, or '' outside the cue. */
export function breathWords(session) {
  if (session.phase !== PHASE_BREATHE) return '';
  if (session.breathStage === 'in') return 'breathe in';
  if (session.breathStage === 'hold') return 'and hold';
  return 'let it go';
}

/** Advance the breathing cue by dt; returns true on the step the last breath ends. */
function stepBreath(session, dt) {
  session.breathStageT += dt;
  const stages = { in: BREATH_IN_SECONDS, hold: BREATH_HOLD_SECONDS, out: BREATH_OUT_SECONDS };
  const length = stages[session.breathStage];
  const t = Math.min(1, session.breathStageT / length);
  if (session.breathStage === 'in') session.breathSwell = smootherstep(t);
  else if (session.breathStage === 'out') session.breathSwell = 1 - smootherstep(t);
  if (session.breathStageT < length) return false;
  session.breathStageT = 0;
  if (session.breathStage === 'in') session.breathStage = 'hold';
  else if (session.breathStage === 'hold') session.breathStage = 'out';
  else {
    session.breathIndex += 1;
    session.breathStage = 'in';
    if (session.breathIndex >= BREATH_COUNT) return true;
  }
  return false;
}

/**
 * Advance the session one step. `moonWhole` is the puzzle's word on whether every ring has
 * settled. The dusk deepens in play; the softening carries the light the rest of the way
 * down once the moon is whole, however early that comes.
 */
export function stepSession(session, dt, moonWhole) {
  if (session.phase === PHASE_PLAY) {
    session.elapsed += dt;
    session.dusk = Math.max(session.dusk, smootherstep(session.elapsed / DUSK_SECONDS));
    if (moonWhole) session.phase = PHASE_SOFTEN;
  } else if (session.phase === PHASE_SOFTEN) {
    session.soften = Math.min(1, session.soften + dt / SOFTEN_SECONDS);
    session.dusk = Math.max(session.dusk, smootherstep(session.soften));
    if (session.soften >= 1) {
      session.phase = PHASE_BREATHE;
      session.breathIndex = 0;
      session.breathStage = 'in';
      session.breathStageT = 0;
    }
  } else if (session.phase === PHASE_BREATHE) {
    if (stepBreath(session, dt)) {
      session.phase = PHASE_REST;
      session.restT = 0;
    }
  } else if (session.phase === PHASE_REST) {
    session.restT += dt;
    session.breathSwell = Math.max(0, session.breathSwell - dt * 0.1);
  }
}

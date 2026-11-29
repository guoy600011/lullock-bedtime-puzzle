// Lullock's tuning: every number that shapes the session lives here, so the pace of the
// turning, the length of the dusk and the rhythm of the breathing cue can be read at a glance.
// Nothing in Lullock is quick: the fastest a ring may ever turn is a slow drift, the dusk
// takes minutes, and the breathing cue is paced like someone already half asleep.

/** The fixed step the world advances in, in seconds: sixty small steps a second. */
export const STEP = 1 / 60;

/** The field the scene is composed in; the renderer scales it to the window. */
export const FIELD = { width: 1280, height: 800 };

/** Where the moon medallion sits, and the radii of the three rings around it. */
export const CENTRE = { x: 640, y: 392 };
export const RING_RADII = [118, 182, 246];
/** The width of each ring's band, and of the moon medallion at the centre. */
export const RING_BAND = 44;
export const MEDALLION_RADIUS = 74;

/** How close a ring must be to its resting angle, in radians, before it settles the last way on its own. */
export const SETTLE_WINDOW = 0.055;
/** The fastest a ring may turn, in radians a second — a slow drift, never a spin. */
export const MAX_TURN_SPEED = 0.55;
/** How quickly a dragged ring eases toward the pointer, and a released ring eases to rest. */
export const TURN_EASE = 5.5;
export const REST_EASE = 2.2;

/** Seconds from the first turn to full night, if the puzzle is left to itself. */
export const DUSK_SECONDS = 250;
/** The dusk never quite reaches black: this is the light left at the bottom of the night. */
export const NIGHT_FLOOR = 0.16;
/** Once the dusk is this far along, unsettled rings begin to drift home on their own. */
export const DRIFT_HOME_AT = 0.82;
/** Seconds the scene takes to soften into the breathing cue once the moon is whole. */
export const SOFTEN_SECONDS = 7;

/** The breathing cue: four slow breaths, in through the swell, out through the fall. */
export const BREATH_COUNT = 4;
export const BREATH_IN_SECONDS = 4.2;
export const BREATH_HOLD_SECONDS = 1.6;
export const BREATH_OUT_SECONDS = 5.8;

/** Sound: the hush starts soft and ends softer still; gains are fractions of full volume. */
export const HUSH_START = 0.13;
export const HUSH_END = 0.035;

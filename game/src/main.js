// Boot and the one loop. The world advances in fixed small steps — the puzzle turns, the
// dusk deepens, the breathing cue swells and falls — and the renderer paints what is there.
// There are no other screens than the session itself: title, play, the softening, the
// breathing cue and the rest, told apart only by the session's phase.
//
// ?seed=N fixes the night sky and the rings' starting turn. ?shot=start|dim|breathe|rest
// (with &seed=N) stages that moment of a session instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createInput } from './input.js';
import { createPuzzle, stepPuzzle } from './puzzle.js';
import { createRandom } from './random.js';
import { createRenderer, createStars } from './render.js';
import {
  beginSession, createSession, driftHome, PHASE_BREATHE, PHASE_REST, PHASE_TITLE, quietLevel, stepSession,
} from './session.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const sound = createSound();

function freshWorld(aSeed) {
  const random = createRandom(aSeed);
  return { puzzle: createPuzzle(random), session: createSession(), stars: createStars(random) };
}

function runShot(name) {
  const world = freshWorld(seed);
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw({ ...world, selected: scene.selected, now: 4 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let world = freshWorld(seed);
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let announcedPhase = world.session.phase;

  function announce(message) {
    status.textContent = message;
  }

  function stepWorld(dt) {
    const turn = input.state();
    const settledBefore = world.puzzle.rings.map((ring) => ring.settled);
    const whole = stepPuzzle(world.puzzle, dt, turn, driftHome(world.session));
    stepSession(world.session, dt, whole);
    // A ring settling is answered by one soft tone, at whatever depth the hush has reached.
    for (let i = 0; i < world.puzzle.rings.length; i += 1) {
      if (world.puzzle.rings[i].settled && !settledBefore[i]) sound.chime(quietLevel(world.session));
    }
  }

  function handleGestures() {
    if (input.takeGestures() === 0) return;
    sound.start();
    if (world.session.phase === PHASE_TITLE) {
      beginSession(world.session);
      announce('The session has begun. Turn the rings until the moon is whole.');
    } else if (world.session.phase === PHASE_REST && world.session.restT > 1) {
      world = freshWorld(Math.floor(Math.random() * 4294967296));
      beginSession(world.session);
      announcedPhase = world.session.phase;
      announce('A new session. The rings are turned, the room is lamplit again.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleGestures();
    while (accumulator >= STEP) {
      stepWorld(STEP);
      accumulator -= STEP;
    }
    if (world.session.phase !== announcedPhase) {
      announcedPhase = world.session.phase;
      if (announcedPhase === PHASE_BREATHE) announce('The moon is whole. Breathe in, and let it go.');
      if (announcedPhase === PHASE_REST) announce('Good night.');
    }
    sound.follow(quietLevel(world.session), world.session.phase === PHASE_BREATHE ? world.session.breathSwell : 0);
    renderer.draw({ ...world, selected: input.state().ring, now: now / 1000 });
  }

  announce('Lullock, a bedtime puzzle. Click or press any key to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

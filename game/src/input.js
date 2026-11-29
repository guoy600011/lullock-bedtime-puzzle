// The player's hand. Turning a ring is done the way you would turn a dial: press on or near
// it and draw round the centre, and the ring follows — slowly, whatever the hand does. The
// keys do the same work for those who prefer them: 1, 2, 3 (or ↑ and ↓) choose a ring, ← and
// → turn it. Every press, of anything, is also a gesture: the first one opens the session
// from its title, and one on the resting screen begins again. Nothing here can be pressed
// in a hurry — there is no button to mash and no gesture the game rewards for speed.
import { CENTRE, RING_BAND, RING_RADII } from './config.js';
import { computeView, toField } from './view.js';

/** Create the input for a canvas. Read it each frame with state(); drain gestures with takeGestures(). */
export function createInput(canvas) {
  let selected = 2; // the outer ring: the first a hand would reach for
  let dragging = false;
  let dragAngle = null;
  let keyTurn = 0;
  let gestures = 0;

  function pointerField(event) {
    const box = canvas.getBoundingClientRect();
    const view = computeView(box.width, box.height);
    return toField(view, event.clientX, event.clientY, box);
  }

  function ringAt(point) {
    const distance = Math.hypot(point.x - CENTRE.x, point.y - CENTRE.y);
    let best = 0;
    let bestGap = Infinity;
    for (let index = 0; index < RING_RADII.length; index += 1) {
      const gap = Math.abs(distance - RING_RADII[index]);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    }
    return bestGap <= RING_BAND * 1.4 ? best : selected;
  }

  function angleOf(point) {
    return Math.atan2(point.y - CENTRE.y, point.x - CENTRE.x);
  }

  canvas.addEventListener('pointerdown', (event) => {
    gestures += 1;
    const point = pointerField(event);
    selected = ringAt(point);
    dragging = true;
    dragAngle = angleOf(point);
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    dragAngle = angleOf(pointerField(event));
  });
  const release = () => {
    dragging = false;
    dragAngle = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const held = new Set();
  function readKeys() {
    keyTurn = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
  }
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    gestures += 1;
    if (event.key === '1' || event.key === '2' || event.key === '3') selected = Number(event.key) - 1;
    else if (event.key === 'ArrowUp') selected = (selected + RING_RADII.length - 1) % RING_RADII.length;
    else if (event.key === 'ArrowDown') selected = (selected + 1) % RING_RADII.length;
    held.add(event.key);
    readKeys();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key);
    readKeys();
  });

  return {
    /** The turn to hand the puzzle this frame: which ring, where the drag draws it, the keys. */
    state() {
      return { ring: selected, dragAngle: dragging ? dragAngle : null, key: keyTurn };
    },
    /** How many presses have arrived since the last call (and clear the count). */
    takeGestures() {
      const count = gestures;
      gestures = 0;
      return count;
    },
  };
}

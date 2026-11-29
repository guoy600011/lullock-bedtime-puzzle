// How the composed field sits in the window: the scene is drawn in a fixed 1280×800 field
// and scaled to fit the window whole, centred, with the night sky filling whatever is left
// around it. The renderer paints through this and the input reads the pointer back through
// it, so a ring is always exactly where it looks like it is.
import { FIELD } from './config.js';

/** The transform for a canvas of the given pixel size: scale and offset of the field. */
export function computeView(width, height) {
  const scale = Math.min(width / FIELD.width, height / FIELD.height);
  return {
    scale,
    ox: (width - FIELD.width * scale) / 2,
    oy: (height - FIELD.height * scale) / 2,
  };
}

/** A pointer position, in client pixels against the canvas's own box, as field coordinates. */
export function toField(view, clientX, clientY, box) {
  return {
    x: (clientX - box.left - view.ox) / view.scale,
    y: (clientY - box.top - view.oy) / view.scale,
  };
}

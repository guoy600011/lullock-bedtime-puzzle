// The night's colours. Every colour in Lullock is a blend between a dusk stop (the room as
// the session opens, lamplit and readable) and a night stop (the same room near sleep),
// mixed by the session's light level. Nothing is ever switched: the light only ever slides,
// so the eye is never startled by a jump. The palette stays low-contrast throughout, and the
// shapes carry the picture as much as the colours do, so it stays readable as it darkens.

/** One colour as [red, green, blue], each 0–255. */
function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** The dusk and night stops of every colour the renderer paints with. */
const STOPS = {
  skyTop: [rgb('#3d4a7d'), rgb('#05070f')],
  skyBottom: [rgb('#7d7396'), rgb('#0d1020')],
  horizonGlow: [rgb('#c99a6b'), rgb('#1c1a2e')],
  star: [rgb('#f4ecd8'), rgb('#dfe8ff')],
  moonFace: [rgb('#f7ecd2'), rgb('#cdd8ee')],
  moonShade: [rgb('#8f8672'), rgb('#5d6a86')],
  ringGold: [rgb('#e6c584'), rgb('#7a6a44')],
  ringLilac: [rgb('#b9a8d9'), rgb('#6b5f8c')],
  ringSage: [rgb('#a9c2a4'), rgb('#5e7a57')],
  ringBand: [rgb('#2e3350'), rgb('#12152a')],
  ringRim: [rgb('#8f96c4'), rgb('#3c4266')],
  petalLit: [rgb('#f2ddab'), rgb('#8a7c52')],
  textSoft: [rgb('#efe9dc'), rgb('#aab4cc')],
  textFaint: [rgb('#cfc9bd'), rgb('#6d7690')],
};

/** Mix two [r, g, b] stops by t in [0, 1] and give back a CSS colour. */
function mix(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * The palette at a light level: light 1 is the dusk the session opens in, light at the night
 * floor is the bottom of the night. Returns every colour the renderer needs, ready to use.
 */
export function paletteAt(light) {
  const t = 1 - light; // 0 at dusk, 1 at deepest night
  const out = {};
  for (const name of Object.keys(STOPS)) {
    const [dusk, night] = STOPS[name];
    out[name] = mix(dusk, night, t);
  }
  return out;
}

/** A CSS colour with an alpha, from one paletteAt returns: `withAlpha(colours.moonFace, 0.4)`. */
export function withAlpha(cssRgb, alpha) {
  return cssRgb.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
}

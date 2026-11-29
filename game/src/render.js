// The painting. Everything is drawn on one canvas in the composed field: a night sky that
// deepens as the session's light falls, a field of stars that comes out as it darkens, and
// the three petal rings around a moon medallion whose crescent fills in as the rings come
// home. The words are few and slow to change — a title, one line of how to play that fades
// as the room dims, the breathing words, and a good night. Nothing flashes, nothing moves
// quickly, and no number is ever shown: there is no score and no clock to watch.
import { CENTRE, FIELD, MEDALLION_RADIUS, RING_BAND } from './config.js';
import { paletteAt, withAlpha } from './palette.js';
import { distanceHome } from './puzzle.js';
import { breathWords, lightLevel, PHASE_BREATHE, PHASE_PLAY, PHASE_REST, PHASE_SOFTEN, PHASE_TITLE } from './session.js';
import { computeView } from './view.js';

const TAU = Math.PI * 2;
const FONT = 'Georgia, "Times New Roman", serif';

/** The star field for a night: fixed points with their own twinkle phases, from the seed. */
export function createStars(random) {
  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, FIELD.height * 0.92),
      r: random.range(0.7, 2.1),
      phase: random.range(0, TAU),
    });
  }
  return stars;
}

/** How whole the moon is: the settled rings count most, the nearness of the rest a little. */
function wholeness(puzzle) {
  let sum = 0;
  for (const ring of puzzle.rings) sum += 1 - distanceHome(ring);
  return sum / puzzle.rings.length;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    return dpr;
  }

  function drawSky(colours, light) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, colours.skyTop);
    grad.addColorStop(0.62, colours.skyBottom);
    grad.addColorStop(1, colours.skyTop);
    ctx.fillStyle = grad;
    ctx.fillRect(-80, -80, FIELD.width + 160, FIELD.height + 160);
    // The last of the day, low behind the medallion, going out as the light falls.
    const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 40, CENTRE.x, CENTRE.y, 430);
    glow.addColorStop(0, withAlpha(colours.horizonGlow, 0.34 * light));
    glow.addColorStop(1, withAlpha(colours.horizonGlow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE.x - 430, CENTRE.y - 430, 860, 860);
  }

  function drawStars(stars, colours, light, now) {
    const out = 1 - light; // the stars come out as the light goes down
    if (out <= 0.02) return;
    for (const star of stars) {
      const twinkle = 0.72 + 0.28 * Math.sin(now * 0.6 + star.phase);
      ctx.globalAlpha = out * twinkle * 0.85;
      ctx.fillStyle = colours.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPetal(x, y, angle, length, width, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -length / 2);
    ctx.bezierCurveTo(width / 2, -length / 6, width / 2, length / 6, 0, length / 2);
    ctx.bezierCurveTo(-width / 2, length / 6, -width / 2, -length / 6, 0, -length / 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRing(ring, colours, selected, dimmed) {
    // The band the petals ride on, and its two rims.
    ctx.lineWidth = RING_BAND;
    ctx.strokeStyle = colours.ringBand;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, ring.radius, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = withAlpha(colours.ringRim, selected ? 0.85 : 0.4);
    for (const edge of [-RING_BAND / 2, RING_BAND / 2]) {
      ctx.beginPath();
      ctx.arc(CENTRE.x, CENTRE.y, ring.radius + edge, 0, TAU);
      ctx.stroke();
    }
    // The petals, each turned to point along the ring; the first of each ring is its moon
    // petal, drawn lit, so the eye can follow where home is. A settled ring rests lit.
    const step = TAU / ring.petals;
    for (let i = 0; i < ring.petals; i += 1) {
      const a = ring.angle + i * step;
      const x = CENTRE.x + Math.cos(a) * ring.radius;
      const y = CENTRE.y + Math.sin(a) * ring.radius;
      const isMoonPetal = i === 0;
      const colour = isMoonPetal || ring.settled ? colours.petalLit : colours[ring.colour];
      drawPetal(x, y, a + Math.PI / 2, RING_BAND * 0.92, RING_BAND * 0.44, colour);
      if (isMoonPetal) {
        ctx.fillStyle = colours.moonFace;
        ctx.beginPath();
        ctx.arc(x, y, 3.4, 0, TAU);
        ctx.fill();
      }
    }
    if (dimmed) return;
  }

  function drawMedallion(puzzle, colours) {
    const whole = wholeness(puzzle);
    // A soft halo that grows as the moon comes whole.
    const halo = ctx.createRadialGradient(CENTRE.x, CENTRE.y, MEDALLION_RADIUS * 0.4, CENTRE.x, CENTRE.y, MEDALLION_RADIUS * 2.3);
    halo.addColorStop(0, withAlpha(colours.moonFace, 0.10 + whole * 0.13));
    halo.addColorStop(1, withAlpha(colours.moonFace, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(CENTRE.x - 180, CENTRE.y - 180, 360, 360);
    // The moon itself, and the shadow that makes it a crescent, sliding away as the rings
    // come home — both clipped to the moon's disc, so the shadow is a terminator across the
    // face and never a second disc spilling past its edge.
    ctx.save();
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, MEDALLION_RADIUS, 0, TAU);
    ctx.clip();
    ctx.fillStyle = colours.moonFace;
    ctx.fillRect(CENTRE.x - MEDALLION_RADIUS, CENTRE.y - MEDALLION_RADIUS, MEDALLION_RADIUS * 2, MEDALLION_RADIUS * 2);
    const shadowX = CENTRE.x - (1 - whole) * MEDALLION_RADIUS * 1.15;
    ctx.fillStyle = colours.moonShade;
    ctx.beginPath();
    ctx.arc(shadowX, CENTRE.y - 6, MEDALLION_RADIUS * 0.92, 0, TAU);
    ctx.fill();
    // Two quiet crater rings on the lit part.
    ctx.strokeStyle = withAlpha(colours.moonShade, 0.5);
    ctx.lineWidth = 1.4;
    for (const [dx, dy, r] of [[26, 14, 11], [38, -22, 7]]) {
      ctx.beginPath();
      ctx.arc(CENTRE.x + dx, CENTRE.y + dy, r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWords(lines, colours) {
    ctx.textAlign = 'center';
    for (const line of lines) {
      ctx.font = line.font;
      ctx.fillStyle = withAlpha(colours[line.colour], line.alpha);
      ctx.fillText(line.text, FIELD.width / 2, line.y);
    }
  }

  function drawBreathing(session, colours, light) {
    const swell = session.breathSwell;
    const radius = 96 + swell * 58;
    const cx = CENTRE.x;
    const cy = CENTRE.y - 30;
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 2.1);
    glow.addColorStop(0, withAlpha(colours.moonFace, 0.13));
    glow.addColorStop(1, withAlpha(colours.moonFace, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 340, cy - 340, 680, 680);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = withAlpha(colours.moonFace, 0.75);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = withAlpha(colours.ringLilac, 0.6);
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 13, 0, TAU);
    ctx.stroke();
    // The breaths so far, as four faint seeds under the words; the one breathing is lit.
    for (let i = 0; i < 4; i += 1) {
      const lit = i < session.breathIndex || (i === session.breathIndex && session.phase === PHASE_BREATHE);
      ctx.fillStyle = withAlpha(colours.moonFace, lit ? 0.8 : 0.25);
      ctx.beginPath();
      ctx.arc(cx - 33 + i * 22, cy + 218, 3.2, 0, TAU);
      ctx.fill();
    }
    void light;
  }

  function drawVignette(light) {
    const grad = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 300, CENTRE.x, CENTRE.y, 880);
    grad.addColorStop(0, 'rgba(2, 3, 8, 0)');
    grad.addColorStop(1, `rgba(2, 3, 8, ${0.18 + (1 - light) * 0.3})`);
    ctx.fillStyle = grad;
    ctx.fillRect(-80, -80, FIELD.width + 160, FIELD.height + 160);
  }

  /**
   * Paint one frame. `scene` is everything the frame needs: the puzzle, the session, the
   * stars, which ring is selected, and the seconds since the page opened (for the twinkle).
   */
  function draw(scene) {
    const { puzzle, session, stars, selected, now } = scene;
    const dpr = resize();
    const view = computeView(canvas.clientWidth, canvas.clientHeight);
    const light = lightLevel(session);
    const colours = paletteAt(light);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = colours.skyTop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.ox, dpr * view.oy);

    drawSky(colours, light);
    drawStars(stars, colours, light, now);

    const soften = session.phase === PHASE_SOFTEN ? session.soften : session.phase === PHASE_BREATHE || session.phase === PHASE_REST ? 1 : 0;
    if (soften < 1) {
      // On the title the rings wait dimmed behind the words; in play they are full.
      ctx.globalAlpha = (1 - soften * 0.92) * (session.phase === PHASE_TITLE ? 0.55 : 1);
      for (let index = 0; index < puzzle.rings.length; index += 1) {
        drawRing(puzzle.rings[index], colours, session.phase === PHASE_PLAY && selected === index, false);
      }
      drawMedallion(puzzle, colours);
      ctx.globalAlpha = 1;
    }

    if (session.phase === PHASE_TITLE) {
      drawWords([
        { text: 'Lullock', font: `64px ${FONT}`, colour: 'textSoft', alpha: 0.96, y: 132 },
        { text: 'a bedtime puzzle', font: `italic 25px ${FONT}`, colour: 'textFaint', alpha: 0.9, y: 172 },
        { text: 'turn the rings until the moon is whole — the room dims as you go', font: `20px ${FONT}`, colour: 'textFaint', alpha: 0.85, y: 716 },
        { text: 'click, or press any key, to begin', font: `20px ${FONT}`, colour: 'textSoft', alpha: 0.9, y: 748 },
      ], colours);
    } else if (session.phase === PHASE_PLAY) {
      const hintAlpha = Math.max(0, 0.75 - session.dusk * 0.55);
      if (hintAlpha > 0.03) {
        drawWords([
          { text: 'drag a ring round the moon · arrow keys turn · 1 2 3 choose the ring', font: `19px ${FONT}`, colour: 'textFaint', alpha: hintAlpha, y: 752 },
        ], colours);
      }
    } else if (session.phase === PHASE_BREATHE || session.phase === PHASE_SOFTEN) {
      if (session.phase === PHASE_BREATHE) {
        drawBreathing(session, colours, light);
        drawWords([
          { text: breathWords(session), font: `italic 30px ${FONT}`, colour: 'textSoft', alpha: 0.92, y: CENTRE.y + 168 },
        ], colours);
      }
    } else if (session.phase === PHASE_REST) {
      drawWords([
        { text: 'good night', font: `italic 40px ${FONT}`, colour: 'textSoft', alpha: 0.85, y: CENTRE.y + 6 },
        ...(session.restT > 5 ? [{ text: 'click to drift again', font: `18px ${FONT}`, colour: 'textFaint', alpha: 0.55, y: 748 }] : []),
      ], colours);
    }

    drawVignette(light);
  }

  return { draw };
}

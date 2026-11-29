// The hush: Lullock's sound is made, not recorded — a low warm chord and a breath of
// filtered noise, like a room at night, woven in WebAudio from oscillators alone. It starts
// only when the player first touches the game (a browser asks for that), it never rises
// above a murmur, and as the dusk deepens it quiets along the same curve, until by the
// breathing cue it is barely there — swelling just a little with each breath, the way a
// sleeper's room seems to. A ring settling is answered by one soft tone, quieter the later
// it comes. If the browser gives no audio, the hush is simply absent and nothing else changes.
import { HUSH_END, HUSH_START } from './config.js';

/** Create the hush. Nothing sounds until start() is called from a player's gesture. */
export function createSound() {
  let ctx = null;
  let master = null;
  let started = false;

  function buildGraph() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // The chord: three soft voices a fifth and a third apart, slightly detuned against each
    // other so the sound breathes very slowly on its own.
    const padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;
    padGain.connect(padFilter);
    padFilter.connect(master);
    for (const [freq, type, detune] of [[130.81, 'sine', 0], [196.0, 'triangle', 4], [329.63, 'sine', -5]]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const voice = ctx.createGain();
      voice.gain.value = 0.16;
      osc.connect(voice);
      voice.connect(padGain);
      osc.start();
    }

    // The night air: a looped buffer of soft noise, lowpassed until it is only a hush.
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish: the hiss taken out of it
      data[i] = last * 3.2;
    }
    const air = ctx.createBufferSource();
    air.buffer = buffer;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 380;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.35;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(master);
    air.start();
  }

  return {
    /** Begin the hush; safe to call on every gesture — only the first does anything. */
    start() {
      if (started) return;
      started = true;
      try {
        buildGraph();
        if (ctx.state === 'suspended') ctx.resume();
      } catch {
        ctx = null; // No audio in this browser: the game goes on in silence.
      }
    },
    /**
     * Follow the session: quiet 0–1 is how far the dusk has fallen, swell 0–1 is the top of
     * a breath. The gain only ever glides — setTargetAtTime sees to that.
     */
    follow(quiet, swell) {
      if (!ctx || !master) return;
      const base = HUSH_START + (HUSH_END - HUSH_START) * quiet;
      const target = base * (1 + swell * 0.35);
      master.gain.setTargetAtTime(target, ctx.currentTime, 0.8);
    },
    /** One soft tone for a ring settling, at the hush's current depth. */
    chime(quiet) {
      if (!ctx || !master) return;
      try {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 523.25;
        const gain = ctx.createGain();
        const peak = 0.12 * (1 - quiet * 0.6);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(peak, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        osc.stop(ctx.currentTime + 2.5);
      } catch {
        // A chime that cannot sound is no loss.
      }
    },
  };
}

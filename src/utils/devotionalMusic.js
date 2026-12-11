// Slow devotional music, made in the browser (no recordings, nothing to download, no copyright):
//  - a tanpura: Pa – Sa – Sa – low Sa, plucked over and over, each pluck ringing with the
//    buzzing shimmer ("jawari") of the real instrument
//  - a very soft drone of Sa and Pa underneath
//  - a bansuri-like flute playing short, slow phrases in raga Bhupali (Sa Re Ga Pa Dha), sliding
//    between notes, with long silences in between – never the same twice
//  - now and then, a soft temple bell
// Everything passes through a gentle echo. Works on a live AudioContext, or an OfflineAudioContext
// (to record a sample).

import { unlockAudio } from "./audioContext";

export { unlockAudio };

const SA = 138.59; // C#3, a common tanpura pitch
const RATIO = { S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3 };
// The flute's notes, low to high (two octaves above the tanpura's Sa)
const FLUTE = [
  ["P", 0.5],
  ["D", 0.5],
  ["S", 1],
  ["R", 1],
  ["G", 1],
  ["P", 1],
  ["D", 1],
  ["S", 2],
  ["R", 2],
].map(([n, o]) => SA * 4 * RATIO[n] * o);
const HOME = [2, 4, 5, 7]; // notes a phrase likes to rest on: Sa, Ga, Pa, high Sa

const VOLUME_KEY = "gita-music-volume";
export const savedVolume = () => {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY));
    return v > 0 && v <= 1 ? v : 0.7;
  } catch {
    return 0.7;
  }
};

const noiseBuffer = (ctx, seconds) => {
  const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
};

// A soft, wide echo: two channels of fading noise
const reverbBuffer = (ctx, seconds = 4.5) => {
  const len = Math.round(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  return buf;
};

// The tanpura string's sound: many overtones, the higher ones strong (that is the buzz)
const stringWave = (ctx) => {
  const n = 40;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) imag[k] = (1 / k) * (k > 6 && k < 22 ? 1.8 : 1);
  return ctx.createPeriodicWave(real, imag);
};

export function createMusic(ctx = unlockAudio()) {
  if (!ctx) return null;
  const now = () => ctx.currentTime;

  // master volume → gentle limiter → speakers
  const master = ctx.createGain();
  master.gain.value = 0;
  const duckGain = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 4;
  const makeUp = ctx.createGain(); // the parts are mixed quietly; this brings the whole up to a good level
  makeUp.gain.value = 3.4;
  duckGain.connect(master).connect(makeUp).connect(limiter).connect(ctx.destination);

  const dry = ctx.createGain();
  dry.gain.value = 0.75;
  const echo = ctx.createConvolver();
  echo.buffer = reverbBuffer(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.42;
  dry.connect(duckGain);
  echo.connect(wet).connect(duckGain);
  const bus = ctx.createGain(); // every instrument plays into this
  bus.connect(dry);
  bus.connect(echo);

  const wave = stringWave(ctx);
  const noise = noiseBuffer(ctx, 2);
  const nodes = []; // long-running nodes, stopped at the end

  // --- drone ------------------------------------------------------------------------------------
  const drone = ctx.createGain();
  drone.gain.value = 0.022;
  const droneTone = ctx.createBiquadFilter();
  droneTone.type = "lowpass";
  droneTone.frequency.value = 900;
  droneTone.connect(drone).connect(bus);
  [SA, SA * 1.5, SA * 2].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = i ? "sine" : "triangle";
    o.frequency.value = f;
    o.detune.value = (i - 1) * 3;
    o.connect(droneTone);
    o.start();
    nodes.push(o);
  });
  const breathe = ctx.createOscillator(); // the drone swells very slowly
  breathe.frequency.value = 0.05;
  const breatheDepth = ctx.createGain();
  breatheDepth.gain.value = 0.008;
  breathe.connect(breatheDepth).connect(drone.gain);
  breathe.start();
  nodes.push(breathe);

  // --- tanpura ----------------------------------------------------------------------------------
  const pluck = (t, freq, level) => {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + 0.012);
    env.gain.exponentialRampToValueAtTime(level * 0.35, t + 1.2);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 5.5);
    // body: warm, slowly darkening
    const body = ctx.createBiquadFilter();
    body.type = "lowpass";
    body.frequency.setValueAtTime(2800, t);
    body.frequency.exponentialRampToValueAtTime(900, t + 4);
    // shimmer: a narrow band that sweeps down through the overtones
    const swirl = ctx.createBiquadFilter();
    swirl.type = "bandpass";
    swirl.Q.value = 7;
    swirl.frequency.setValueAtTime(freq * 16, t);
    swirl.frequency.exponentialRampToValueAtTime(freq * 5, t + 4.5);
    const swirlGain = ctx.createGain();
    swirlGain.gain.value = 0.55;
    body.connect(env);
    swirl.connect(swirlGain).connect(env);
    env.connect(bus);
    [-2.5, 2.5].forEach((cents) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(wave);
      o.frequency.value = freq;
      o.detune.value = cents;
      o.connect(body);
      o.connect(swirl);
      o.start(t);
      o.stop(t + 5.6);
    });
  };
  const STRINGS = [
    [SA * 0.75, 0.05], // Pa, lower octave
    [SA, 0.045],
    [SA, 0.045],
    [SA * 0.5, 0.06], // low Sa
  ];
  const BEAT = 1.25;
  const CYCLE = BEAT * 4 + 0.6;
  let nextCycle = 0.2;
  const tanpuraUntil = (end) => {
    while (nextCycle < end) {
      STRINGS.forEach(([f, l], i) => pluck(nextCycle + i * BEAT + Math.random() * 0.03, f, l));
      nextCycle += CYCLE;
    }
  };

  // --- flute ------------------------------------------------------------------------------------
  // one note: swells in, holds, and fades as the next one comes in (release: how long the fade is)
  const fluteNote = (t, from, to, dur, level, release) => {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + 0.35);
    env.gain.setValueAtTime(level, t + dur);
    env.gain.linearRampToValueAtTime(0, t + dur + release);
    env.connect(bus);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = to * 3;
    tone.connect(env);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + Math.min(0.35, dur / 3)); // the slide (meend)
    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(from, t);
    body.frequency.exponentialRampToValueAtTime(to, t + Math.min(0.35, dur / 3));
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.18;
    // vibrato that grows in after the note settles
    const vib = ctx.createOscillator();
    vib.frequency.value = 4.8 + Math.random() * 0.6;
    const vibDepth = ctx.createGain();
    vibDepth.gain.setValueAtTime(0, t);
    vibDepth.gain.linearRampToValueAtTime(to * 0.007, t + Math.min(1.2, dur * 0.6));
    vib.connect(vibDepth);
    vibDepth.connect(o.frequency);
    vibDepth.connect(body.frequency);
    o.connect(tone);
    body.connect(bodyGain).connect(tone);
    // breath
    const air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    const airTone = ctx.createBiquadFilter();
    airTone.type = "bandpass";
    airTone.frequency.value = to * 2;
    airTone.Q.value = 1.2;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.07;
    air.connect(airTone).connect(airGain).connect(env);
    [o, body, vib, air].forEach((n) => {
      n.start(t);
      n.stop(t + dur + release + 0.05);
    });
  };

  let note = 4; // start on Ga
  let nextPhrase = 5;
  const phrase = (t) => {
    const count = 3 + Math.floor(Math.random() * 4);
    let from = FLUTE[note];
    for (let i = 0; i < count; i++) {
      const last = i === count - 1;
      if (last) {
        // land on a resting note near where we are
        note = HOME.reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a));
      } else {
        const steps = [-2, -1, -1, 1, 1, 2];
        note = Math.min(FLUTE.length - 1, Math.max(0, note + steps[Math.floor(Math.random() * steps.length)]));
      }
      const dur = last ? 3.2 + Math.random() * 1.2 : 1.4 + Math.random() * 1.4;
      const to = FLUTE[note];
      fluteNote(t, from, to, dur, 0.075, last ? 2.2 : 0.45);
      t += dur - 0.15; // the next note comes in as this one fades
      from = to;
    }
    return t + 2.2;
  };
  const fluteUntil = (end) => {
    while (nextPhrase < end) {
      const done = phrase(nextPhrase);
      nextPhrase = done + 6 + Math.random() * 8;
    }
  };

  // --- temple bell ------------------------------------------------------------------------------
  const bell = (t) => {
    const base = 690 + Math.random() * 40;
    const out = ctx.createGain();
    out.gain.value = 0.045;
    out.connect(bus);
    [
      [1, 1, 7],
      [2.02, 0.45, 4.5],
      [2.76, 0.55, 3.5],
      [5.4, 0.25, 1.8],
      [8.93, 0.12, 0.9],
    ].forEach(([r, l, d]) => {
      const o = ctx.createOscillator();
      o.frequency.value = base * r;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(l, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + d + 0.05);
    });
  };
  let nextBell = 9;
  const bellUntil = (end) => {
    while (nextBell < end) {
      bell(nextBell);
      nextBell += 45 + Math.random() * 45;
    }
  };

  // --- playing ----------------------------------------------------------------------------------
  let started = 0;
  let timer = 0;
  let volume = savedVolume();
  // times above are counted from the start
  const scheduleUntil = (secondsFromStart) => {
    const end = started + secondsFromStart;
    tanpuraUntil(end);
    fluteUntil(end);
    bellUntil(end);
  };

  const start = () => {
    started = now();
    nextCycle += started;
    nextPhrase += started;
    nextBell += started;
    master.gain.cancelScheduledValues(started);
    master.gain.setValueAtTime(0, started);
    master.gain.linearRampToValueAtTime(volume, started + 4);
    scheduleUntil(1.5);
    const offline = typeof OfflineAudioContext !== "undefined" && ctx instanceof OfflineAudioContext;
    if (!offline) {
      timer = setInterval(() => scheduleUntil(now() - started + 1.5), 250);
    }
  };

  const stop = (fade = 2) =>
    new Promise((resolve) => {
      clearInterval(timer);
      const t = now();
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + fade);
      setTimeout(() => {
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            // already stopped
          }
        });
        master.disconnect();
        resolve();
      }, fade * 1000 + 100);
    });

  const setVolume = (v) => {
    volume = v;
    try {
      localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      // ignore
    }
    const t = now();
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(v, t + 0.3);
  };

  // softer while a recitation plays
  const duck = (on) => {
    const t = now();
    duckGain.gain.cancelScheduledValues(t);
    duckGain.gain.setValueAtTime(duckGain.gain.value, t);
    duckGain.gain.linearRampToValueAtTime(on ? 0.25 : 1, t + 0.8);
  };

  return { start, stop, setVolume, duck, scheduleUntil, context: ctx };
}

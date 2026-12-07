import { makeHarborMusic } from './music.js';

const SAMPLE_RATE = 16000;
const LOOP_SECONDS = 8;
const SILENCE = 0.0001;
const NIGHT_LEVEL = { day: 0, dusk: 0.32, night: 1 };

// Water, crickets, wind, birds, bamboo leaves and wooden moorings.
const REGION_MIX = {
  lang: [0.85, 0.65, 0.22, 0.8, 0, 0.08],
  'doi-truc': [0.1, 0.85, 0.55, 0.68, 1, 0],
  'hai-dang': [1.45, 0.18, 0.74, 0.1, 0, 0],
  'cho-noi': [1, 0.7, 0.12, 0.25, 0.12, 1],
  'dao-suong-mu': [0.32, 0.28, 1.4, 0, 0.16, 0],
};

function makeAmbience(context) {
  const buffer = context.createBuffer(6, LOOP_SECONDS * SAMPLE_RATE, SAMPLE_RATE);
  const [water, crickets, wind, birds, leaves, moorings] = Array.from(
    { length: buffer.numberOfChannels },
    (_, index) => buffer.getChannelData(index),
  );
  let surf = 0;
  let breeze = 0;
  let rustle = 0;
  for (let i = 0; i < buffer.length; i++) {
    const t = i / SAMPLE_RATE;
    const phase = 2 * Math.PI * t;
    const edge = Math.min(1, t * 18, (LOOP_SECONDS - t) * 18);
    const noise = Math.random() * 2 - 1;
    surf = 0.965 * surf + 0.035 * noise;
    breeze = 0.996 * breeze + 0.004 * noise;
    rustle = 0.57 * rustle + 0.43 * noise;
    const swell = 0.55 + 0.45 * Math.cos(phase / 2);
    const gust = 0.35 + 0.65 * Math.max(0, Math.cos(phase / 4)) ** 2;
    const chirp = Math.max(0, Math.sin(phase * 7)) ** 5;
    const flock = Math.max(0, Math.sin(phase / 4)) ** 14 * Math.max(0, Math.sin(phase * 3)) ** 3;
    const creak = Math.max(0, Math.sin(phase / 4 + 1)) ** 16;
    water[i] = surf * (0.24 + 0.42 * swell) * edge;
    crickets[i] = Math.sin(phase * 2580 + 0.64 * Math.sin(phase * 43)) * chirp * gust * edge * 0.043;
    wind[i] = breeze * gust * edge * 1.65;
    birds[i] = Math.sin(phase * 1530 + 14 * Math.sin(phase * 2)) * flock * edge * 0.055;
    leaves[i] = (noise - rustle) * gust * (0.4 + 0.6 * Math.sin(phase * 1.5) ** 2) * edge * 0.12;
    moorings[i] = Math.sin(phase * 105 + 13 * Math.sin(phase * 1.75)) * creak * edge * 0.044;
  }
  return buffer;
}

function makeEffectNoise(context) {
  const buffer = context.createBuffer(1, SAMPLE_RATE / 2, SAMPLE_RATE);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
  return buffer;
}

export function soundscape(context) {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  const music = makeHarborMusic(context, master);

  const ambience = context.createBufferSource();
  ambience.buffer = makeAmbience(context);
  ambience.loop = true;
  const splitter = context.createChannelSplitter(ambience.buffer.numberOfChannels);
  ambience.connect(splitter);
  const layers = Array.from({ length: ambience.buffer.numberOfChannels }, (_, channel) => {
    const gain = context.createGain();
    gain.gain.value = 0;
    splitter.connect(gain, channel);
    gain.connect(master);
    return gain.gain;
  });
  const effectNoise = makeEffectNoise(context);
  ambience.start();

  function voice(source, output, start, duration, level, attack) {
    const amp = context.createGain();
    amp.gain.setValueAtTime(SILENCE, start);
    amp.gain.exponentialRampToValueAtTime(level, start + attack);
    amp.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
    output.connect(amp);
    amp.connect(master);
    source.onended = () => {
      source.disconnect();
      if (output !== source) output.disconnect();
      amp.disconnect();
    };
    source.start(start);
    source.stop(start + duration);
  }

  function tone(start, pitch, end, duration, level, type = 'sine') {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + duration);
    voice(osc, osc, start, duration, level, 0.012);
  }

  function noise(start, pitch, duration, level, type = 'bandpass') {
    const source = context.createBufferSource();
    source.buffer = effectNoise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    source.connect(filter);
    voice(source, filter, start, duration, level, 0.008);
  }

  function notes(now, pitches, spacing, { delay = 0, duration = 0.42, level = 0.085, type = 'sine' } = {}) {
    pitches.forEach((pitch, index) => {
      if (!pitch) return;
      tone(now + delay + index * spacing, pitch, pitch, duration, level, type);
    });
  }

  return {
    context,
    music,
    mix(region, mood) {
      const weights = REGION_MIX[region] ?? REGION_MIX.lang;
      const night = NIGHT_LEVEL[mood] ?? 0;
      layers.forEach((gain, channel) => {
        const daylight = channel === 1 ? night : channel === 3 ? 1 - night : 1;
        gain.setTargetAtTime(weights[channel] * daylight, context.currentTime, 0.55);
      });
    },
    volume(value) {
      master.gain.setTargetAtTime(value * 0.006, context.currentTime, 0.045);
    },
    play(kind, warmth = 0) {
      if (context.state !== 'running') return;
      const now = context.currentTime;
      switch (kind) {
        case 'stamp':
          tone(now, 145, 42, 0.28, 0.28, 'triangle');
          notes(now, [523.25, 659.25, 783.99, 1046.5], 0.085, { delay: 0.14, duration: 0.55, level: 0.09 });
          break;
        case 'festival':
          // D, E, F♯, A, B form the pentatonic festival melody.
          notes(now, [587.33, 659.25, 739.99, 0, 880, 987.77, 0, 880, 739.99, 0, 659.25, 0, 587.33], 0.19, { type: 'triangle' });
          break;
        case 'reward':
        case 'chime':
          notes(now, [587.33, 739.99, 880], 0.075);
          break;
        case 'ink':
          tone(now, 587, 880, 0.48, 0.12);
          break;
        case 'radar': {
          const proximity = Math.max(0, Math.min(1, warmth));
          const pitch = 480 + 310 * proximity;
          tone(now, pitch, pitch * 1.28, 0.13, 0.055 + proximity * 0.035);
          break;
        }
        case 'drum':
          tone(now, 220, 141, 0.22, 0.24, 'triangle');
          break;
        case 'wood':
          tone(now, 170, 60, 0.085, 0.073, 'triangle');
          break;
        case 'splash':
          tone(now, 420, 147, 0.22, 0.073);
          break;
        case 'sand':
          tone(now, 92 + Math.random() * 4, 33, 0.085, 0.073);
          break;
        case 'dig':
          noise(now, 920, 0.19, 0.22);
          tone(now, 123, 46, 0.19, 0.14, 'triangle');
          break;
        case 'latch':
          tone(now, 285, 138, 0.09, 0.14, 'triangle');
          break;
        case 'chest':
          tone(now, 149, 88, 0.18, 0.16, 'triangle');
          notes(now, [392, 587.33], 0.085, { delay: 0.08, duration: 0.29 });
          break;
        case 'fish-cast':
          noise(now, 1960, 0.15, 0.14);
          tone(now, 610, 260, 0.16, 0.07);
          break;
        case 'fish-catch':
          noise(now, 1320, 0.18, 0.18);
          notes(now, [493.88, 659.25, 987.77], 0.07, { delay: 0.08, duration: 0.25 });
          break;
        case 'fish-miss':
          noise(now, 630, 0.21, 0.15);
          tone(now, 340, 175, 0.18, 0.055);
          break;
        case 'puzzle-complete':
          notes(now, [329.63, 493.88, 659.25], 0.11, { duration: 0.58, type: 'triangle' });
          break;
        case 'seal':
          notes(now, [587.33, 739.99, 880, 1174.66], 0.1, { delay: 0.24, duration: 0.6, level: 0.09 });
          break;
      }
    },
    close() {
      music.close();
      master.disconnect();
      ambience.stop();
      ambience.disconnect();
      splitter.disconnect();
      return context.close();
    },
  };
}

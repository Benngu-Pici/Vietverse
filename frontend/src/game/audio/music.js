const DAY_SCALE = [0, 2, 4, 7, 9];
const NIGHT_SCALE = [0, 3, 5, 7, 10];
const REGIONS = {
  lang: [60, 78, [0, 1, 2, 4, 2, 1, 0, null]],
  'doi-truc': [62, 70, [0, 2, 1, 3, null, 1, 4, 3]],
  'hai-dang': [57, 64, [0, 0, 2, null, 3, 4, 2, null]],
  'cho-noi': [65, 86, [0, 2, 4, 3, 1, 4, 2, 1]],
  'dao-suong-mu': [55, 60, [0, null, 3, 2, 0, 1, null, 4]],
};

export function musicPattern(region, mood) {
  const night = mood === 'night';
  const [root, tempo, motif] = REGIONS[region] || REGIONS.lang;
  const scale = night ? NIGHT_SCALE : DAY_SCALE;
  return { tempo: tempo - (night ? 9 : 0), notes: motif.map((step) => step === null ? null : root + scale[step]) };
}

function createLoop(context, pattern) {
  const rate = 22050;
  const beat = 60 / pattern.tempo;
  const buffer = context.createBuffer(1, Math.round(beat * pattern.notes.length * rate), rate);
  const samples = buffer.getChannelData(0);
  pattern.notes.forEach((midi, index) => {
    if (midi === null) return;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const start = Math.floor(index * beat * rate);
    const length = Math.min(Math.floor(beat * rate * 0.91), samples.length - start);
    for (let i = 0; i < length; i += 1) {
      const t = i / rate;
      const envelope = Math.min(t / 0.018, (length - i) / 700, 1) * Math.exp(-t * 5);
      const angle = t * frequency * 2 * Math.PI;
      samples[start + i] = (Math.sin(angle) + 0.21 * Math.sin(angle * 2)) * envelope * 0.23;
    }
  });
  return buffer;
}

export function makeHarborMusic(context, output) {
  const bus = context.createGain();
  bus.gain.value = 0.26;
  bus.connect(output);
  const playing = new Set();
  let current = null;
  let selected = '';

  function dispose(voice) {
    if (!playing.delete(voice)) return;
    voice.source.disconnect();
    voice.gain.disconnect();
  }

  return {
    select(region, mood, enabled) {
      const key = enabled ? `${region}:${mood === 'night'}` : '';
      if (key === selected) return;
      selected = key;
      const now = context.currentTime;
      const end = now + 2.5;
      if (current) {
        const { source, gain } = current;
        if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now);
        else {
          const level = gain.gain.value;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(level, now);
        }
        gain.gain.linearRampToValueAtTime(0, end);
        source.stop(end);
        current = null;
      }
      if (!enabled) return;
      const source = context.createBufferSource();
      source.buffer = createLoop(context, musicPattern(region, mood));
      source.loop = true;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, end);
      source.connect(gain).connect(bus);
      current = { source, gain };
      const voice = current;
      playing.add(voice);
      source.onended = () => dispose(voice);
      source.start();
    },
    duck(on) {
      bus.gain.setTargetAtTime(on ? 0.085 : 0.26, context.currentTime, 0.18);
    },
    close() {
      for (const voice of playing) {
        voice.source.stop();
        dispose(voice);
      }
      bus.disconnect();
    },
  };
}

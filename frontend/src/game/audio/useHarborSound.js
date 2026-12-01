import { useCallback, useEffect, useRef, useState } from 'react';

const preference = 'vietverse.harbor.sound';
const nights = { day: 0, dusk: 0.32, night: 1 };

// Two short mono loops, synthesized once per visit after a user gesture.
// A filtered wash of water carries both scenes. Crickets enter after sunset.
function soundscape(context) {
  const master = context.createGain();
  master.gain.value = 0.42;
  master.connect(context.destination);
  const bed = context.createBuffer(2, 6 * 22050, 22050);
  const water = bed.getChannelData(0);
  const insects = bed.getChannelData(1);
  let brown = 0;
  for (let i = 0; i < water.length; i++) {
    const t = i / 22050;
    const phase = Math.PI * 2 * t;
    const fade = Math.min(1, t * 25, (6 - t) * 25);
    brown = brown * 0.965 + (Math.random() * 2 - 1) * 0.035;
    water[i] = brown * (0.38 + 0.16 * Math.cos(phase / 3)) * fade;
    const chirp = Math.max(0, Math.sin(phase * 7)) ** 5;
    const group = Math.max(0, Math.cos(phase / 2)) ** 3;
    insects[i] = Math.sin(phase * 2580 + 0.64 * Math.sin(phase * 43)) * chirp * group * fade * 0.048;
  }
  const source = context.createBufferSource();
  source.buffer = bed;
  source.loop = true;
  const split = context.createChannelSplitter(2);
  const cricket = context.createGain();
  cricket.gain.value = 0;
  source.connect(split);
  split.connect(master, 0);
  split.connect(cricket, 1);
  cricket.connect(master);
  source.start();

  return {
    context,
    mood(value) {
      cricket.gain.setTargetAtTime(nights[value] ?? 0, context.currentTime, 0.5);
    },
    play(kind) {
      if (context.state !== 'running') return;
      const now = context.currentTime;
      if (kind === 'stamp') {
        // Resonant lacquer-woodblock thud + matte bronze seal shimmer
        const thud = context.createOscillator();
        const thudAmp = context.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(145, now);
        thud.frequency.exponentialRampToValueAtTime(42, now + 0.24);
        thudAmp.gain.setValueAtTime(0.0001, now);
        thudAmp.gain.exponentialRampToValueAtTime(0.28, now + 0.01);
        thudAmp.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        thud.connect(thudAmp);
        thudAmp.connect(master);
        thud.onended = () => { thud.disconnect(); thudAmp.disconnect(); };
        thud.start(now);
        thud.stop(now + 0.29);

        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const chime = context.createOscillator();
          const cAmp = context.createGain();
          chime.type = 'sine';
          const t0 = now + 0.14 + idx * 0.085;
          chime.frequency.setValueAtTime(freq, t0);
          cAmp.gain.setValueAtTime(0.0001, t0);
          cAmp.gain.exponentialRampToValueAtTime(0.09, t0 + 0.015);
          cAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
          chime.connect(cAmp);
          cAmp.connect(master);
          chime.onended = () => { chime.disconnect(); cAmp.disconnect(); };
          chime.start(t0);
          chime.stop(t0 + 0.56);
        });
        return;
      }
      if (kind === 'chime') {
        // Gentle pentatonic đàn tranh motif for solved steps / card unlock
        [587.33, 739.99, 880].forEach((freq, idx) => {
          const osc = context.createOscillator();
          const amp = context.createGain();
          osc.type = 'sine';
          const t0 = now + idx * 0.075;
          osc.frequency.setValueAtTime(freq, t0);
          amp.gain.setValueAtTime(0.0001, t0);
          amp.gain.exponentialRampToValueAtTime(0.085, t0 + 0.014);
          amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
          osc.connect(amp);
          amp.connect(master);
          osc.onended = () => { osc.disconnect(); amp.disconnect(); };
          osc.start(t0);
          osc.stop(t0 + 0.44);
        });
        return;
      }
      const ink = kind === 'ink';
      const splash = kind === 'splash';
      const duration = ink ? 0.48 : splash ? 0.18 : 0.085;
      const tone = context.createOscillator();
      const amp = context.createGain();
      tone.type = kind === 'wood' ? 'triangle' : 'sine';
      const pitch = ink ? 587 : splash ? 420 : kind === 'wood' ? 170 : 94;
      tone.frequency.setValueAtTime(pitch * (0.98 + Math.random() * 0.04), now);
      tone.frequency.exponentialRampToValueAtTime(ink ? 880 : pitch * 0.35, now + duration);
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.exponentialRampToValueAtTime(ink ? 0.12 : 0.073, now + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      tone.connect(amp);
      amp.connect(master);
      tone.onended = () => { tone.disconnect(); amp.disconnect(); };
      tone.start(now);
      tone.stop(now + duration);
    },
  };
}

export function useHarborSound(mood) {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(preference) === 'on'; } catch { return false; }
  });
  const engine = useRef(null);
  const moodRef = useRef(mood);
  useEffect(() => {
    moodRef.current = mood;
    engine.current?.mood(mood);
  }, [mood]);

  const start = useCallback(() => {
    if (document.hidden) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!engine.current) engine.current = soundscape(new Context());
    engine.current.mood(moodRef.current);
    engine.current.context.resume().catch(() => {});
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const wake = () => {
      start();
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
    const visibility = () => {
      if (document.hidden) engine.current?.context.suspend().catch(() => {});
      else if (engine.current) start();
    };
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      document.removeEventListener('visibilitychange', visibility);
      const previous = engine.current;
      engine.current = null;
      previous?.context.close().catch(() => {});
    };
  }, [enabled, start]);

  const toggle = () => {
    if (!enabled) start();
    setEnabled(!enabled);
    try { localStorage.setItem(preference, enabled ? 'off' : 'on'); } catch { /* session only */ }
  };
  const play = useCallback(kind => engine.current?.play(kind), []);
  return { enabled, toggle, play };
}

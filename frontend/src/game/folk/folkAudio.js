// Âm thanh tổng hợp Web Audio cho Sảnh Hội Làng (không tải file). Có định vị trái/phải cho Bịt Mắt Bắt Dê.

let sharedCtx = null;
function ctx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') sharedCtx = new AC();
  if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
  return sharedCtx;
}

function noiseBuffer(ac, seconds) {
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
  return buf;
}

function tone(ac, out, { type = 'sine', f0, f1 = f0, at = 0, dur = 0.15, gain = 0.3, attack = 0.005 }) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function burst(ac, out, { at = 0, dur = 0.08, gain = 0.4, freq = 1800, q = 1 }) {
  const t = ac.currentTime + at;
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, dur);
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t);
}

const SOUNDS = {
  warp(ac, out) {
    tone(ac, out, { type: 'sine', f0: 220, f1: 880, dur: 1.0, gain: 0.18, attack: 0.3 });
    tone(ac, out, { type: 'triangle', f0: 330, f1: 1320, dur: 1.0, gain: 0.1, attack: 0.3, at: 0.05 });
  },
  pick(ac, out) { burst(ac, out, { dur: 0.06, gain: 0.25, freq: 900, q: 2 }); },
  drop(ac, out) {
    burst(ac, out, { dur: 0.045, gain: 0.35, freq: 2600, q: 4 });
    tone(ac, out, { type: 'sine', f0: 1500, f1: 900, dur: 0.06, gain: 0.08 });
  },
  capture(ac, out) {
    [0, 0.07, 0.14].forEach((at, i) => tone(ac, out, { type: 'triangle', f0: 523 * (1 + i * 0.26), dur: 0.18, gain: 0.16, at }));
  },
  flick(ac, out) { burst(ac, out, { dur: 0.05, gain: 0.5, freq: 1400, q: 3 }); },
  whack(ac, out) {
    burst(ac, out, { dur: 0.09, gain: 0.7, freq: 1100, q: 1.5 });
    tone(ac, out, { type: 'square', f0: 240, f1: 120, dur: 0.09, gain: 0.08 });
  },
  miss(ac, out) { tone(ac, out, { type: 'sine', f0: 380, f1: 160, dur: 0.3, gain: 0.12 }); },
  tick(ac, out) { tone(ac, out, { type: 'sine', f0: 1000, dur: 0.05, gain: 0.08 }); },
  win(ac, out) {
    [523, 659, 784, 1046].forEach((f0, i) => tone(ac, out, { type: 'triangle', f0, dur: 0.3, gain: 0.16, at: i * 0.12 }));
  },
  lose(ac, out) {
    [392, 330, 262].forEach((f0, i) => tone(ac, out, { type: 'sine', f0, dur: 0.32, gain: 0.14, at: i * 0.16 }));
  },
  grab(ac, out) { burst(ac, out, { dur: 0.12, gain: 0.45, freq: 500, q: 0.8 }); },
  // Tiếng riêng của 4 bạn làm dê
  lucLac(ac, out) {
    for (let i = 0; i < 6; i += 1) tone(ac, out, { type: 'sine', f0: 2900 + (i % 2) * 420, dur: 0.07, gain: 0.12, at: i * 0.06 });
  },
  voTay(ac, out) {
    [0, 0.18, 0.36].forEach((at) => burst(ac, out, { at, dur: 0.06, gain: 0.6, freq: 1300, q: 0.9 }));
  },
  huytSao(ac, out) {
    tone(ac, out, { type: 'sine', f0: 1300, f1: 2200, dur: 0.28, gain: 0.16, attack: 0.03 });
    tone(ac, out, { type: 'sine', f0: 2200, f1: 1500, dur: 0.3, gain: 0.14, attack: 0.03, at: 0.3 });
  },
  beBe(ac, out) {
    [0, 0.34].forEach((at) => {
      const t = ac.currentTime + at;
      const o = ac.createOscillator();
      const lfo = ac.createOscillator();
      const lg = ac.createGain();
      const g = ac.createGain();
      o.type = 'sawtooth';
      o.frequency.value = 420;
      lfo.frequency.value = 22;
      lg.gain.value = 26;
      lfo.connect(lg).connect(o.frequency);
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1500;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(f).connect(g).connect(out);
      o.start(t);
      lfo.start(t);
      o.stop(t + 0.32);
      lfo.stop(t + 0.32);
    });
  },
};

/**
 * @param {{ enabled:boolean, volume:number }} opt volume 0..100
 * @returns {{ play:(name:string, opt?:{ pan?:number, gain?:number })=>void }}
 */
export function createFolkAudio({ enabled = true, volume = 70 } = {}) {
  return {
    play(name, { pan = 0, gain = 1 } = {}) {
      if (!enabled || !SOUNDS[name]) return;
      const ac = ctx();
      if (!ac) return;
      try {
        const master = ac.createGain();
        master.gain.value = Math.max(0, Math.min(1, (Number(volume) || 0) / 100)) * Math.max(0, gain);
        let out = master;
        if (ac.createStereoPanner) {
          const p = ac.createStereoPanner();
          p.pan.value = Math.max(-1, Math.min(1, pan));
          master.connect(p).connect(ac.destination);
        } else {
          master.connect(ac.destination);
        }
        SOUNDS[name](ac, out);
        setTimeout(() => { try { master.disconnect(); } catch { /* đã ngắt */ } }, 2000);
      } catch {
        // trình duyệt chặn âm thanh: bỏ qua
      }
    },
  };
}

import { useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

const profiles = [
  { scale: 1, shadow: 1024, updates: 18 },
  { scale: 0.85, shadow: 768, updates: 14 },
  { scale: 0.7, shadow: 512, updates: 10 },
];

// Adjust only the 3D buffer. Text, touch targets and projection stay in CSS pixels.
export function useHarborQuality(compact, sunRef, onDpr, mode = 'auto') {
  const gl = useThree(state => state.gl);
  const [level, setLevel] = useState(0);
  const sample = useRef({ seconds: 0, frames: 0, fastSeconds: 0, nextShadow: 0 });
  const low = mode === 'low' || (mode === 'auto' && compact && level === profiles.length - 1);
  const profile = profiles[low ? profiles.length - 1 : compact && mode === 'auto' ? level : 0];
  const shadowSize = compact ? profile.shadow : 2048;

  useLayoutEffect(() => {
    const shadow = sunRef.current?.shadow;
    return () => {
      if (!shadow) return;
      shadow.dispose();
      shadow.map = null;
      shadow.mapPass = null;
    };
  }, [sunRef]);

  useLayoutEffect(() => {
    const maxDpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.75);
    onDpr(low ? Math.min(1, maxDpr) : maxDpr * profile.scale);
    gl.shadowMap.autoUpdate = !compact;
    gl.shadowMap.needsUpdate = true;
    const shadow = sunRef.current?.shadow;
    if (shadow) {
      if (shadow.map && shadow.map.width !== shadowSize) {
        shadow.map.dispose();
        shadow.map = null;
      }
      shadow.mapSize.set(shadowSize, shadowSize);
    }
  }, [compact, gl, profile, low, onDpr, shadowSize, sunRef]);

  useFrame(({ clock }, dt) => {
    if (!compact || mode !== 'auto') return;
    const sampleWindow = sample.current;
    if (clock.elapsedTime >= sampleWindow.nextShadow) {
      gl.shadowMap.needsUpdate = true;
      sampleWindow.nextShadow = clock.elapsedTime + 1 / profile.updates;
    }
    if (document.hidden || dt <= 0) {
      sampleWindow.seconds = sampleWindow.frames = sampleWindow.fastSeconds = 0;
      return;
    }
    sampleWindow.seconds += Math.min(dt, 0.25);
    sampleWindow.frames++;
    if (sampleWindow.seconds < 1.25 || sampleWindow.frames < 20) return;
    const average = sampleWindow.seconds / sampleWindow.frames;
    sampleWindow.fastSeconds = average < 0.017 ? sampleWindow.fastSeconds + sampleWindow.seconds : 0;
    if (average > 0.024 && level < profiles.length - 1) setLevel(level + 1);
    if (sampleWindow.fastSeconds >= 10 && level > 0) {
      setLevel(level - 1);
      sampleWindow.fastSeconds = 0;
    }
    sampleWindow.seconds = sampleWindow.frames = 0;
  });
  return { shadowSize, low };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { soundscape } from './soundscape';

const SOUND_KEY = 'vietverse.harbor.sound';
const VOLUME_KEY = 'vietverse.harbor.volume';
const MUSIC_KEY = 'vietverse.harbor.music';
const DEFAULT_VOLUME = 70;

function readPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Session only. */ }
}

export function useHarborSound(mood, region) {
  const [enabled, setEnabled] = useState(() => readPreference(SOUND_KEY) === 'on');
  const [musicEnabled, setMusicEnabled] = useState(() => readPreference(MUSIC_KEY) !== 'off');
  const [volume, setVolume] = useState(() => {
    const stored = readPreference(VOLUME_KEY);
    const level = Number(stored);
    return stored !== null && stored.trim() !== '' && Number.isInteger(level) && level >= 0 && level <= 100
      ? level
      : DEFAULT_VOLUME;
  });
  const settings = useRef({ enabled, volume, mood, region, musicEnabled, ducked: false });
  const engine = useRef(null);

  useEffect(() => {
    settings.current.mood = mood;
    settings.current.region = region;
    engine.current?.mix(region, mood);
    settings.current.musicEnabled = musicEnabled;
    engine.current?.music.select(region, mood, musicEnabled);
  }, [mood, region, musicEnabled]);

  const start = useCallback(() => {
    if (document.hidden || !settings.current.enabled) return;
    if (!engine.current) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;

      let context;
      try {
        context = new Context();
        const audio = soundscape(context);
        audio.mix(settings.current.region, settings.current.mood);
        audio.volume(settings.current.volume);
        audio.music.select(settings.current.region, settings.current.mood, settings.current.musicEnabled);
        audio.music.duck(settings.current.ducked);
        engine.current = audio;
      } catch {
        context?.close().catch(() => {});
        return;
      }
    }
    const { context } = engine.current;
    if (context.state !== 'running') context.resume().catch(() => {});
  }, []);

  const stop = useCallback(() => {
    const previous = engine.current;
    engine.current = null;
    previous?.close().catch(() => {});
  }, []);

  useEffect(() => {
    const wake = (event) => {
      if (!event.isTrusted || event.repeat || (event.type === 'pointerdown' && event.pointerType !== 'mouse')) return;
      start();
    };
    const visibility = () => {
      const context = engine.current?.context;
      if (!context) return;
      if (document.hidden) context.suspend().catch(() => {});
      else start();
    };
    // Mouse presses and key presses unlock immediately. Touch unlocks on release.
    window.addEventListener('pointerdown', wake);
    window.addEventListener('pointerup', wake);
    window.addEventListener('keydown', wake);
    window.addEventListener('click', wake);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('pointerup', wake);
      window.removeEventListener('keydown', wake);
      window.removeEventListener('click', wake);
      document.removeEventListener('visibilitychange', visibility);
      stop();
    };
  }, [start, stop]);

  const toggle = useCallback((event) => {
    const next = !settings.current.enabled;
    settings.current.enabled = next;
    setEnabled(next);
    savePreference(SOUND_KEY, next ? 'on' : 'off');
    if (!next) stop();
    else if (event.isTrusted) start();
  }, [start, stop]);

  const changeVolume = useCallback((level) => {
    settings.current.volume = level;
    setVolume(level);
    engine.current?.volume(level);
    savePreference(VOLUME_KEY, String(level));
  }, []);

  const play = useCallback((kind, warmth) => {
    if (!document.hidden && settings.current.volume > 0) engine.current?.play(kind, warmth);
  }, []);
  const toggleMusic = useCallback(() => {
    const next = !settings.current.musicEnabled;
    settings.current.musicEnabled = next;
    setMusicEnabled(next);
    savePreference(MUSIC_KEY, next ? 'on' : 'off');
  }, []);
  const duckMusic = useCallback((on) => {
    settings.current.ducked = on;
    engine.current?.music.duck(on);
  }, []);

  return { enabled, toggle, volume, changeVolume, play, musicEnabled, toggleMusic, duckMusic };
}

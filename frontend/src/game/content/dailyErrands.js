import { FISH } from './fishing.js';
import { HERITAGE_SEALS, MIST_SHRINE_SEAL } from './chapters.js';

export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function dailyErrands(day, progress) {
  let seed = 0;
  for (const char of day) seed = Math.imul(seed, 31) + char.charCodeAt(0) >>> 0;
  const fish = FISH[seed % FISH.length];
  const seals = HERITAGE_SEALS.filter(({ id }) => progress.heritageSeals?.[id]);
  const seal = seals[Math.floor(seed / 8) % seals.length] || HERITAGE_SEALS[0];
  const seconds = 40 + Math.floor(seed / 56) % 5;
  return [
    { id: 'fish', title: `Câu được ${fish.name.toLowerCase()}`, target: fish.id },
    { id: 'card', title: `Xem lại thẻ ${seal.name}`, target: seal.id },
    { id: 'race', title: `Đua Thuyền Hoa Đăng dưới ${seconds} giây`, target: seconds },
  ];
}

export function dailyState(progress, day) {
  const saved = progress.dailyErrands;
  if (!progress.placedSeals?.[MIST_SHRINE_SEAL] || saved?.day > day) return null;
  return saved?.day === day ? saved : { day, done: {}, rewarded: false, tasks: dailyErrands(day, progress) };
}

export function recordErrand(progress, day, kind, value) {
  const state = dailyState(progress, day);
  if (!state || state.done[kind]) return progress;
  const task = state.tasks.find(({ id }) => id === kind);
  if (!task || !(kind === 'race' ? value < task.target : value === task.target)) return progress;
  const done = { ...state.done, [kind]: true };
  const rewarded = state.tasks.every(({ id }) => done[id]);
  return {
    ...progress,
    hints: progress.hints + Number(rewarded && !state.rewarded),
    dailyErrands: { ...state, done, rewarded },
  };
}

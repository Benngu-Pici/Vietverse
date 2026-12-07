import { countHeritageSeals, MIST_SHRINE_SEAL } from './chapters.js';
import { countFishingHauls, FISH } from './fishing.js';
import { TREASURES } from './treasures.js';

export const BADGES = [
  { id: 'first-chest', name: 'Người Mở Rương', mark: 'R', earned: (p) => TREASURES.some(({ id }) => p.treasuresFound?.[id]) },
  { id: 'chest-hunter', name: 'Thợ Săn Kho Báu', mark: 'K', earned: (p) => TREASURES.filter(({ id }) => p.treasuresFound?.[id]).length >= 8 },
  { id: 'angler', name: 'Ngư Ông', mark: 'C', earned: (p) => {
    const counts = countFishingHauls(p.fishingHauls || {});
    return FISH.filter(({ id }) => counts[id] > 0).length >= 4;
  } },
  { id: 'rower', name: 'Tay Chèo', mark: 'T', earned: (p) => Number.isFinite(p.bestRaceSec) },
  { id: 'printer', name: 'Thợ In', mark: 'I', earned: (p) => Object.values(p.printed || {}).some(Boolean) },
  { id: 'keeper', name: 'Người Giữ Ấn', mark: 'Ấ', earned: (p) => countHeritageSeals(p.heritageSeals) >= 4 },
  { id: 'light', name: 'Người Thắp Đèn', mark: 'Đ', earned: (p) => p.lighthouseLit === true },
  { id: 'festival', name: 'Bạn Của Bến', mark: 'B', earned: (p) => p.placedSeals?.[MIST_SHRINE_SEAL] === true },
];

export const earnedBadges = (progress) => BADGES.filter((badge) => badge.earned(progress));

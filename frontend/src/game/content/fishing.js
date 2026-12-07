import { FISHING_COINS } from './economy.js';

import { CHAPTER_BY_ID } from './chapters.js';

export const FISH = [
  { id: 'ca-chep', name: 'Cá chép', coins: FISHING_COINS['ca-chep'], weight: 14 },
  { id: 'ca-ro-dong', name: 'Cá rô đồng', coins: FISHING_COINS['ca-ro-dong'], weight: 14 },
  { id: 'ca-loc', name: 'Cá lóc', coins: FISHING_COINS['ca-loc'], weight: 11 },
  { id: 'ca-tre', name: 'Cá trê', coins: FISHING_COINS['ca-tre'], weight: 11 },
  { id: 'ca-sac-ran', name: 'Cá sặc rằn', coins: FISHING_COINS['ca-sac-ran'], weight: 8 },
  { id: 'ca-linh', name: 'Cá linh', coins: FISHING_COINS['ca-linh'], weight: 7 },
  { id: 'ca-thac-lac', name: 'Cá thát lát', coins: FISHING_COINS['ca-thac-lac'], weight: 6 },
  { id: 'ca-bong-tuong', name: 'Cá bống tượng', coins: FISHING_COINS['ca-bong-tuong'], weight: 5 },
];

export const POTTERY = { id: 'pottery', name: 'Đồ Gốm Cổ', coins: FISHING_COINS['pottery'], weight: 11 };
export const MEMORY_BOTTLE = {
  id: 'memory-bottle', name: 'Chai Thư Ký Ức', coins: FISHING_COINS['memory-bottle'], weight: 13,
  fragment: 'river-bottle',
  story: 'Năm 1698, Nguyễn Hữu Cảnh lập phủ Gia Định. Hai đơn vị trực thuộc là huyện Tân Bình, thuộc dinh Phiên Trấn, và huyện Phước Long, thuộc dinh Trấn Biên.',
  exploreUrl: CHAPTER_BY_ID.saigon.exploreUrl,
};

const LOOT = [...FISH, POTTERY, MEMORY_BOTTLE];
const TOTAL_WEIGHT = LOOT.reduce((total, item) => total + item.weight, 0);
export const FISHING_LOOT_BY_ID = Object.fromEntries(LOOT.map((item) => [item.id, item]));

export const FISHING_DURATION = 9;
const SWEEP_SECONDS = 1.45;

export function fishingNeedle(seconds) {
  const sweep = Math.max(0, seconds) / SWEEP_SECONDS % 2;
  return 1 - Math.abs(1 - sweep);
}

export function fishingCatch(roll = Math.random()) {
  let remaining = roll * TOTAL_WEIGHT;
  for (const item of LOOT) {
    remaining -= item.weight;
    if (remaining < 0) return item;
  }
  return MEMORY_BOTTLE;
}

export function countFishingHauls(hauls) {
  const counts = {};
  for (const tally of Object.values(hauls)) {
    for (const [id, count] of Object.entries(tally || {})) {
      if (Object.hasOwn(FISHING_LOOT_BY_ID, id) && Number.isSafeInteger(count) && count > 0) {
        counts[id] = (counts[id] || 0) + count;
      }
    }
  }
  return counts;
}

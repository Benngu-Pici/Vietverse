import { canAccessMistIsland, countHeritageSeals, HERITAGE_SEALS, MIST_SEALS_REQUIRED, MIST_SHRINE_SEAL } from './chapters.js';
import { getNpcAnchor } from './npcAnchors.js';
import { MAP_PICKUPS, TREASURE_BY_ID } from './treasures.js';
import { FIREFLY_PATH, LIGHTHOUSE, LIGHTHOUSE_ITEMS, STONE_LANTERNS } from '../world/puzzleActivity.js';

const goal = (id, chapter, title, point) => ({ id, chapter, title, x: point?.x, z: point?.z });
const plaza = { x: 0, z: -2 };
const shrine = getNpcAnchor('mist_shrine', 'v2');

const sourceGoals = {
  the1: () => goal('drum', 1, HERITAGE_SEALS[0].source, plaza),
  the2: (p) => p.mapFragments?.['river-chest']
    ? goal('silk', 2, HERITAGE_SEALS[1].source, TREASURE_BY_ID['heritage-silk'])
    : goal('river-chest', 2, 'Tìm Mảnh Bờ Làng trong rương của người lái ghe.', TREASURE_BY_ID['market-chest']),
  the3: () => goal('stone', 2, HERITAGE_SEALS[2].source, STONE_LANTERNS[0]),
  the4: () => goal('mask', 2, HERITAGE_SEALS[3].source, TREASURE_BY_ID['east-mask']),
  the5: () => goal('fireflies', 2, HERITAGE_SEALS[4].source, FIREFLY_PATH[0]),
  the6: (p) => {
    const missing = MAP_PICKUPS.find(({ id }) => !p.mapFragments?.[id]);
    return missing ? goal(missing.id, 2, missing.label, missing)
      : goal('pagoda', 2, HERITAGE_SEALS[5].source, TREASURE_BY_ID['heritage-pagoda']);
  },
};

export function nextGoal(progress) {
  const found = progress.heritageSeals || {};
  const placed = progress.placedSeals || {};
  if (placed[MIST_SHRINE_SEAL]) return goal('festival', 4, 'Dạo Bến trong đêm Lễ hội.', plaza);
  if (canAccessMistIsland(progress)) {
    return found[MIST_SHRINE_SEAL]
      ? goal('place-shrine', 4, 'Đặt Mảnh Ấn Hội An ở Quảng Trường Trống Đồng.', plaza)
      : goal('mist-shrine', 3, 'Thỉnh Mảnh Ấn Hội An tại Miếu Cổ Rồng Lạc Hồng.', shrine);
  }
  if (!found.the1 && countHeritageSeals(found) === 0) return sourceGoals.the1();
  if (countHeritageSeals(placed) < MIST_SEALS_REQUIRED) {
    if (HERITAGE_SEALS.some(({ id }) => found[id] && !placed[id])) {
      return goal('place', 2, 'Mang Mảnh Ấn đã tìm được đến Quảng Trường Trống Đồng.', plaza);
    }
    const missing = ['the1', 'the3', 'the4', 'the5', 'the2', 'the6'].find((id) => !found[id] && !placed[id]);
    if (missing) return sourceGoals[missing](progress);
  }
  return goal('lighthouse', 2, 'Tìm thấu kính và dầu tràm để thắp Hải Đăng Đông.', LIGHTHOUSE_ITEMS[0] || LIGHTHOUSE);
}

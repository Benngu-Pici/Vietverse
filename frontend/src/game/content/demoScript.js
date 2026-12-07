import { TREASURE_BY_ID } from './treasures.js';
import { getNpcAnchor } from './npcAnchors.js';
import { MIST_SHRINE_SEAL } from './chapters.js';
import { SPAWN_V2 } from '../world/terrain.js';

export const DEMO_STORAGE_KEY = 'vietverse.harbor.progress.v1:demo';
const SETUP_SEALS = { the2: true, the3: true, the4: true };
const plaza = { x: 0, z: -2 };
export const DEMO_WAYPOINTS = {
  lang: SPAWN_V2,
  plaza: { x: 0, z: 0.75, facing: Math.PI },
  shrine: { x: -43.1, z: 4, facing: -Math.PI * 0.5 },
};

export function demoProgress(festival = false) {
  const seals = { ...SETUP_SEALS, ...(festival ? { the1: true, the7: true } : {}) };
  return { heritageSeals: { ...seals }, placedSeals: { ...seals }, lighthouseLit: true, onboardingDone: true };
}

export function demoStep(progress) {
  if (!progress.treasuresFound?.['village-sand']) return {
    event: 'demo-dig', step: 1, title: 'Đào Hạt Cườm Bến Làng', hint: 'Đến ghim đỏ và chọn Đào hoặc nhấn F.',
    ...TREASURE_BY_ID['village-sand'],
  };
  if (!progress.heritageSeals?.the1) return {
    ...plaza, event: 'demo-drum', step: 2, title: 'Gõ nhịp Trống Đồng',
    hint: 'Nghe mẫu nhịp rồi gõ ba tiếng theo hướng dẫn trên nút Gõ trống.',
    travel: 'plaza', travelLabel: 'Tới trống đồng',
  };
  if (!progress.placedSeals?.the1) return {
    ...plaza, event: 'demo-seal', step: 3, title: 'Đặt Mảnh Ấn Đông Sơn',
    hint: 'Mở Hốc Mảnh Ấn bằng E và đặt ấn vừa tìm được.',
  };
  if (!progress.heritageSeals?.[MIST_SHRINE_SEAL]) return {
    ...getNpcAnchor('mist_shrine', 'v2'), event: 'demo-shrine', step: 4, title: 'Thỉnh Mảnh Ấn Hội An',
    hint: 'Đến Miếu Cổ trên Đảo Sương Mù và chọn Thỉnh Mảnh Ấn.', travel: 'shrine', travelLabel: 'Tới Miếu Cổ',
  };
  if (!progress.placedSeals?.[MIST_SHRINE_SEAL]) return {
    ...plaza, event: 'demo-festival-seal', step: 5, title: 'Mở Lễ hội ở Quảng Trường',
    hint: 'Về Quảng Trường Trống Đồng rồi đặt Mảnh Ấn Hội An.', travel: 'plaza', travelLabel: 'Về quảng trường',
  };
  return { ...plaza, event: 'demo-festival', step: 5, title: 'Lễ hội Bến Vạn Sắc', hint: 'Dạo bến và nhìn hoa đăng lên đèn.' };
}

import { getNpcAnchor } from './npcAnchors.js';
import { TREASURE_BY_ID } from './treasures.js';
import { BRIDGES } from '../world/terrain.js';

const bridge = BRIDGES.find(({ id }) => id === 'south_arch');
export const ONBOARDING_STEPS = [
  { event: 'bridge', title: 'Đến Cầu Vòm Nam', hint: 'Đi theo ghim đỏ trên bản đồ nhỏ.', x: bridge.x0, z: bridge.z0 },
  { event: 'npc', title: 'Trò chuyện với Thu An', hint: 'Đến Sân Xưởng In và chọn Trò chuyện hoặc nhấn E.', ...getNpcAnchor('village_press', 'v2') },
  { event: 'treasure', title: 'Mở kho báu đầu tiên', hint: 'Đến chỗ ghim đỏ và chọn Khám phá hoặc nhấn F.', ...TREASURE_BY_ID['village-sand'] },
];

export function getOnboardingStep(progress) {
  if (progress.onboardingDone) return 3;
  if (progress.onboardingStep !== null && Number.isInteger(progress.onboardingStep)) return progress.onboardingStep;
  const milestones = [progress.rubbings, progress.solved, progress.printed, progress.heritageSeals, progress.treasuresFound, progress.fishingHauls, progress.raceWins];
  return milestones.some((group) => Object.keys(group || {}).length > 0) || progress.lighthouseLit ? 3 : 0;
}

export function advanceOnboarding(step, event) {
  if (event === 'skip') return ONBOARDING_STEPS.length;
  return ONBOARDING_STEPS[step]?.event === event ? step + 1 : step;
}

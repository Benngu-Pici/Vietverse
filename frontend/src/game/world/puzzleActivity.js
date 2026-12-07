import { BUILDINGS_V2, surface, terrainHeight } from './terrain.js';

const onGround = (id, x, z) => ({ id, x, z, y: surface(x, z) });

export const STONE_LANTERNS = [
  onGround('1010', -5, -27),
  onGround('1054', 3, -35),
  onGround('2010', 2, -45),
];
export const STONE_REWARD = onGround('stone-reward', -3, -44);
export const LIGHTHOUSE_ITEMS = [
  { ...onGround('lens', 37, -6), label: 'Nhặt Thấu kính' },
  { ...onGround('oil', 49, 1), label: 'Nhặt Dầu tràm' },
];

const tower = BUILDINGS_V2.find(({ id }) => id === 'lighthouse_tower');
const towerGround = terrainHeight(tower.x, tower.z);
export const LIGHTHOUSE = {
  x: tower.x,
  z: tower.z,
  lampY: towerGround + 7.96,
  stairsFootZ: 3.8,
  stairsTopZ: -4.24,
  railEndZ: -4.95,
  footY: surface(tower.x, 3.8),
  topY: towerGround + 7.28,
  halfWidth: 1.30,
};
const beacon = { id: 'beacon', x: tower.x, z: -4.48, y: LIGHTHOUSE.topY };

export function stairHeightAt(z) {
  const { stairsFootZ, stairsTopZ, footY, topY } = LIGHTHOUSE;
  const amount = Math.max(0, Math.min(1, (stairsFootZ - z) / (stairsFootZ - stairsTopZ)));
  return footY + (topY - footY) * amount;
}

export function lighthouseWalkOverride(x, z) {
  const { x: center, stairsFootZ, railEndZ, halfWidth } = LIGHTHOUSE;
  const offset = Math.abs(x - center);
  if (offset > halfWidth + 0.42 || z > stairsFootZ || z < railEndZ - 0.38) return null;
  if (z < railEndZ || offset > halfWidth - 0.25) {
    return stairHeightAt(z) - surface(x, z) > 0.40 ? false : null;
  }
  return true;
}

export function expeditionSurface(x, z) {
  const ground = surface(x, z);
  const { x: center, halfWidth, stairsFootZ, railEndZ } = LIGHTHOUSE;
  if (Math.abs(x - center) > halfWidth || z > stairsFootZ || z < railEndZ) return ground;
  return Math.max(ground, stairHeightAt(z));
}

export const FIREFLY_PATH = [
  onGround('start', -3.8, 32.6),
  onGround('bends', -2, 34.2),
  onGround('reeds', -0.7, 35.3),
  onGround('clearing', 1.65, 35.2),
  onGround('walkway', 2.45, 34.75),
  onGround('finish', 4, 36),
];

const DRUM_NOTES = [0, 0.46, 1.38];
const DRUM_TOLERANCE = 0.23;
const DRUM_RANGE = 3.62;
const PILLAR_RANGE = 1.9;

export function createPuzzleActivity() {
  return {
    drum: null,
    drumFlash: -Infinity,
    stoneCount: 0,
    fireflies: null,
  };
}

function distanceTo(player, site) {
  return Math.hypot(player.x - site.x, player.z - site.z);
}

export function findPuzzleAction(activity, { player, lantern, night, progress, drumSite, bestDistance, guidedDrum = false }) {
  const { puzzleSteps, lighthouseLit } = progress;
  let nearest = null;
  const offer = (kind, site, label, distance, range, disabled = false) => {
    if (distance >= range || distance >= bestDistance || Math.abs(player.y - site.y) > 1.25) return;
    bestDistance = distance;
    nearest = { kind, site, label, disabled };
  };

  if (!puzzleSteps.drum && distanceTo(player, drumSite) < DRUM_RANGE) {
    const label = activity.drum?.phase === 'demo' ? 'Nghe nhịp trống…'
      : !activity.drum ? 'Nghe nhịp Trống Đồng'
        : guidedDrum ? `Gõ trống · ${activity.drum.note}/3` : 'Gõ trống · gõ gần, rồi gõ cách một nhịp';
    offer('drum', drumSite, label, Math.max(0, distanceTo(player, drumSite) - drumSite.drumRadius), 2, activity.drum?.phase === 'demo');
  }

  if (!puzzleSteps.stoneGate) {
    for (let index = activity.stoneCount; index < STONE_LANTERNS.length; index++) {
      const site = STONE_LANTERNS[index];
      const lit = night && Math.hypot(lantern.x - site.x, lantern.y - site.y - 0.72, lantern.z - site.z) < 2.4;
      const label = !night ? `Trụ ${site.id} · thắp đèn ban đêm`
        : !lit ? `Đưa Đèn Lồng gần trụ ${site.id}` : `Thắp trụ ${site.id} · ${activity.stoneCount}/3 · thứ tự 1010 → 1054 → 2010`;
      offer('stone', site, label, distanceTo(player, site), PILLAR_RANGE, !lit);
    }
  } else if (!puzzleSteps.stoneReward) {
    offer('stone-reward', STONE_REWARD, 'Mở rương Trụ Đèn Đá', distanceTo(player, STONE_REWARD), 2.0);
  }

  if (!lighthouseLit) {
    for (const site of LIGHTHOUSE_ITEMS) {
      if (!puzzleSteps[site.id]) offer('lighthouse-item', site, site.label, distanceTo(player, site), 1.7);
    }
    const ready = Boolean(puzzleSteps.lens && puzzleSteps.oil);
    const missing = [!puzzleSteps.lens && 'Thấu kính', !puzzleSteps.oil && 'Dầu tràm'].filter(Boolean).join(' và ');
    offer('beacon', beacon, ready ? 'Thắp Hải Đăng Đông' : `Còn thiếu ${missing}`, distanceTo(player, beacon), 1.58, !ready);
  }
  return nearest;
}

function failDrum(activity, notify) {
  activity.drum = null;
  notify('Trống Đồng Cộng Hưởng', 'Nghe lại nhịp rồi thử gõ theo.');
}

export function activatePuzzle(activity, action, { time, playSound, record, notify, guidedDrum = false }) {
  const { kind, site } = action;
  if (action.disabled) return;

  if (kind === 'drum') {
    if (!activity.drum) {
      activity.drum = { phase: 'demo', start: time, note: 0, lastStrike: 0, deadline: 0 };
      return;
    }
    const drum = activity.drum;
    if (drum.phase !== 'echo') return;
    playSound('drum');
    activity.drumFlash = time;
    if (drum.note > 0 && !guidedDrum) {
      const expected = DRUM_NOTES[drum.note] - DRUM_NOTES[drum.note - 1];
      if (Math.abs(time - drum.lastStrike - expected) > DRUM_TOLERANCE) {
        failDrum(activity, notify);
        return;
      }
    }
    drum.lastStrike = time;
    drum.note++;
    if (drum.note === DRUM_NOTES.length) {
      activity.drum = null;
      record({ puzzleSteps: { drum: true }, heritageSeals: { the1: true } });
      playSound('seal');
      notify('Mảnh Ấn 1 · Trống đồng Đông Sơn', 'Đã lưu vào Bản Đồ Kho Báu.');
    }
    return;
  }

  if (kind === 'stone') {
    if (activity.stoneCount >= STONE_LANTERNS.length) return;
    if (STONE_LANTERNS[activity.stoneCount].id !== site.id) {
      activity.stoneCount = 0;
      playSound('wood');
      notify('Trụ đèn đã tắt', 'Thắp lại theo thứ tự 1010 → 1054 → 2010.');
      return;
    }
    activity.stoneCount++;
    playSound('ink');
    if (activity.stoneCount === STONE_LANTERNS.length) {
      record({ puzzleSteps: { stoneGate: true } });
      playSound('puzzle-complete');
      notify('Rương Trụ Đèn Đá đã hiện', 'Tìm rương ở lối lên Đài Vọng Cảnh phía tây.');
    }
    return;
  }

  if (kind === 'stone-reward') {
    record({ puzzleSteps: { stoneReward: true }, heritageSeals: { the3: true } });
    playSound('seal');
    notify('Mảnh Ấn 3 · Văn Miếu Quốc Tử Giám', 'Đã lưu vào Bản Đồ Kho Báu.');
  } else if (kind === 'lighthouse-item') {
    record({ puzzleSteps: { [site.id]: true } });
    playSound('ink');
    notify(site.label.replace('Nhặt ', 'Đã nhặt '), 'Mang Thấu kính và Dầu tràm lên đỉnh Hải Đăng Đông.');
  } else if (kind === 'beacon') {
    record({ lighthouseLit: true });
    playSound('puzzle-complete');
    notify('Hải Đăng Đông đã sáng', 'Luồng sáng đang quét ngang vịnh.');
  }
}

export function advancePuzzles(activity, { player, dt, time, available, night, progress, drumSite, playSound, record, notify, guidedDrum = false }) {
  const drum = activity.drum;
  if (drum && !progress.puzzleSteps.drum) {
    if (!available || distanceTo(player, drumSite) >= DRUM_RANGE) {
      activity.drum = null;
    } else if (drum.phase === 'demo') {
      if (drum.note < DRUM_NOTES.length && time - drum.start >= DRUM_NOTES[drum.note]) {
        playSound('drum');
        activity.drumFlash = time;
        drum.note++;
      } else if (drum.note === DRUM_NOTES.length && time - activity.drumFlash >= 0.32) {
        drum.phase = 'echo';
        drum.note = 0;
        drum.deadline = time + 7;
      }
    } else if (!guidedDrum) {
      const deadline = drum.note === 0 ? drum.deadline
        : drum.lastStrike + DRUM_NOTES[drum.note] - DRUM_NOTES[drum.note - 1] + DRUM_TOLERANCE;
      if (time > deadline) failDrum(activity, notify);
    }
  }

  if (!night || progress.puzzleSteps.fireflies) {
    activity.fireflies = null;
    return;
  }
  if (!available) return;

  const [start] = FIREFLY_PATH;
  if (!activity.fireflies) {
    if (distanceTo(player, start) < 1.18 && Math.abs(player.y - start.y) < 1.05) {
      activity.fireflies = { x: start.x, y: start.y, z: start.z, next: 1, lost: 0 };
      playSound('ink');
      notify('Đom Đóm Dẫn Đường', 'Bám theo đàn đom đóm qua lối ra cầu sàn phía đông.');
    }
    return;
  }

  const guide = activity.fireflies;
  const distance = distanceTo(player, guide);
  if (distance > 4.7) {
    guide.lost += dt;
    if (guide.lost > 4.0) {
      activity.fireflies = null;
      notify('Đom đóm đã bay về bến', 'Chạm lại đàn đom đóm ở bờ bắc Chợ Nổi Nam.');
    }
    return;
  }
  guide.lost = 0;
  const target = FIREFLY_PATH[guide.next];
  if (!target) {
    if (distance < 1.55 && Math.abs(player.y - guide.y) < 1.05) {
      activity.fireflies = null;
      record({ puzzleSteps: { fireflies: true } });
      playSound('puzzle-complete');
      notify('Rương Đom Đóm đã hiện', 'Mở rương trên cầu sàn để nhận kho báu.');
    }
    return;
  }

  const distanceRemaining = distanceTo(guide, target);
  const amount = Math.min(1, (1.8 * dt) / Math.max(0.001, distanceRemaining));
  guide.x += (target.x - guide.x) * amount;
  guide.y += (target.y - guide.y) * amount;
  guide.z += (target.z - guide.z) * amount;
  if (amount === 1) guide.next++;
}

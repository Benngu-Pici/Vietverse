import { NPC_ANCHOR_BY_ID } from './npcAnchors.js';
import { CARD_BY_ID, getCardImage } from './cardCatalog.js';

export const VALID_CHALLENGE_TYPES = ['proofread', 'match', 'timeline', 'quiz', 'treasure_clue'];
export const VALID_PROPS = ['book', 'scroll', 'postcards', 'lantern', 'none'];
export const VALID_HATS = ['bun', 'khandong', 'non', 'none'];

const DEFAULT_APPEARANCE = {
  coat: '#2e6b5b',
  accent: '#e6cfa3',
  hat: 'non',
  prop: 'lantern',
};

const RAW_DEFAULT_NPCS = [
  {
    id: 'hanoi',
    chapterId: 'hanoi',
    name: 'An Nhiên',
    role: 'Người chép sử Hoàng thành',
    provinceName: 'TP Hà Nội',
    anchorId: 'hill_gate',
    appearance: {
      coat: '#2e6b5b',
      accent: '#e6cfa3',
      hat: 'bun',
      prop: 'book',
    },
    dialogue: [
      'Chào bạn! Sương Lãng Quên vừa trôi qua bàn ngói, làm bản nháp thuyết minh Hoàng thành Thăng Long bị ghép nhầm chi tiết giữa hai triều vua.',
      'Bản thuyết minh Thăng Long của mình bị Sương Lãng Quên làm lẫn mốc năm… Bạn giúp mình kiểm chứng nhé?',
    ],
    challengeType: 'proofread',
    challengeData: {
      chapterId: 'hanoi',
      title: 'Thử thách 1 · Bắt Lỗi Sử Gia',
    },
    reward: {
      coins: 20,
      exp: 40,
      sealId: 'seal-1',
      cardId: 'the1',
    },
  },
  {
    id: 'danang',
    chapterId: 'danang',
    name: 'Hải An',
    role: 'Người giữ hải đồ cửa biển',
    provinceName: 'TP Đà Nẵng',
    anchorId: 'east_cove',
    appearance: {
      coat: '#2c4c63',
      accent: '#d6bc8b',
      hat: 'khandong',
      prop: 'scroll',
    },
    dialogue: [
      'Mình đang dựng góc triển lãm về trận chiến Đà Nẵng 1858–1860. Có người từng nghĩ tàu chiến mạnh sẽ nhanh chóng chiếm được đất liền — nhưng lịch sử đã chứng minh điều ngược lại!',
      'Tấm hải đồ 1858 bị sương làm mờ 3 tọa độ quan trọng. Bạn cùng mình đối chiếu lại sự thật mặt trận Đà Nẵng nhé!',
    ],
    challengeType: 'match',
    challengeData: {
      chapterId: 'danang',
      title: 'Thử thách 2 · Giải Mật Hải Đồ 1858',
    },
    reward: {
      coins: 20,
      exp: 40,
      sealId: 'seal-3',
      cardId: 'the3',
    },
  },
  {
    id: 'saigon',
    chapterId: 'saigon',
    name: 'Minh Khang',
    role: 'Người sưu tầm bưu ảnh phương Nam',
    provinceName: 'TP Hồ Chí Minh',
    anchorId: 'south_market',
    appearance: {
      coat: '#8b4636',
      accent: '#efe0be',
      hat: 'non',
      prop: 'postcards',
    },
    dialogue: [
      'Mình đang ghép bộ bưu ảnh lịch sử Sài Gòn – Gia Định. Nếu ghi “năm 1698 mới bắt đầu có người ở” là chưa chính xác đâu — 1698 là mốc tổ chức hành chính!',
      'Mấy tấm bưu ảnh Gia Định – Sài Gòn bị gió sương xáo trộn hết thứ tự rồi. Bạn sắp lại dòng thời gian cùng mình nhé!',
    ],
    challengeType: 'timeline',
    challengeData: {
      chapterId: 'saigon',
      title: 'Thử thách 3 · Xếp Dòng Thời Gian Bưu Ảnh',
    },
    reward: {
      coins: 20,
      exp: 40,
      sealId: 'seal-6',
      cardId: 'the6',
    },
  },
  {
    id: 'debug-minh-thu',
    name: 'Minh Thư (Thử nghiệm)',
    role: 'Người giữ đèn lồng Cố đô',
    provinceName: 'TP Huế',
    anchorId: 'village_plaza',
    appearance: {
      coat: '#5b3256',
      accent: '#e8cfa0',
      hat: 'non',
      prop: 'lantern',
    },
    dialogue: [
      'Chào bạn! Mình là NPC thử nghiệm được sinh hoàn toàn từ dữ liệu trong npcRegistry.js (cờ debugOnly: true nên chỉ hiện khi mở ?debug).',
      'Bạn có thể thêm NPC mới bằng JSON hoặc Firebase RTDB harborNpcs/ vào bất kỳ ô nào trong 12 ô neo mà không cần sửa code 3D!',
    ],
    challengeType: 'quiz',
    challengeData: {
      title: 'Thử thách dữ liệu · Nét duyên Cố đô Huế',
      quiz: [
        {
          q: 'Nón bài thơ là sản phẩm thủ công truyền thống nổi tiếng gắn liền với vùng đất nào?',
          options: ['TP Huế', 'Hà Giang', 'Cà Mau', 'Đắk Lắk'],
          correct: 0,
          explain: 'Nón bài thơ Huế nổi tiếng với những câu thơ và hình ảnh cầu Tràng Tiền, chùa Thiên Mụ hiện lên khi soi dưới ánh sáng.',
          hint: 'Gợi ý Rồng Hồng: Đây là kinh đô xưa của triều Nguyễn bên dòng sông Hương.',
        },
      ],
    },
    reward: {
      coins: 10,
      exp: 20,
      sealId: null,
      cardId: 'the2',
    },
    debugOnly: true,
  },
];

const STORY_NPCS = [
  {
    id: 'story-dong-ho', name: 'Thu An', role: 'Người kể chuyện quê mình', provinceName: 'Bắc Ninh',
    anchorId: 'village_press', appearance: { prop: 'book', hat: 'bun' },
    dialogue: [
      'Nghề in tranh Đông Hồ cần người học cách vẽ mẫu, khắc ván và in màu. UNESCO ghi danh nghề này vào danh sách cần bảo vệ khẩn cấp năm 2025.',
      'Nếu ghi lại một buổi học nghề, bạn sẽ hỏi nghệ nhân cách giữ ván khắc hay cách chuẩn bị giấy và màu?',
    ],
    source: 'https://ich.unesco.org/en/decisions/20.COM/7.A.1',
  },
  {
    id: 'story-hoi-an', name: 'Hạ Lam', role: 'Người kể chuyện quê mình', provinceName: 'Hội An',
    anchorId: 'east_lighthouse', appearance: { prop: 'scroll', hat: 'non', coat: '#8e4141' },
    dialogue: [
      'Phố cổ Hội An nằm bên sông Thu Bồn. Mùa mưa, nước có thể dâng vào khu phố có nhiều nhà di sản.',
      'Ghi lại vị trí và độ cao của vết nước sau trận lũ giúp người chăm sóc nhà cổ nhớ nơi nào cần kiểm tra sớm.',
    ],
    source: 'https://whc.unesco.org/document/139944#page=49',
  },
  {
    id: 'story-don-ca', name: 'Sáu Tâm', role: 'Người kể chuyện quê mình', provinceName: 'Nam Bộ',
    anchorId: 'south_fishing', appearance: { prop: 'postcards', hat: 'khandong', coat: '#375361' },
    dialogue: [
      'Đờn ca tài tử được truyền miệng. Người học lắng nghe và bắt chước cách đàn, cách ca của người đi trước.',
      'Một buổi tập mở giúp người mới nghe cùng một câu nhạc nhiều lần và thử lại với người hướng dẫn.',
    ],
    source: 'https://ich.unesco.org/en/RL/art-of-n-ca-tai-t-music-and-song-in-southern-viet-nam-00733',
  },
];

function normalizeDialogue(rawDialogue) {
  if (!Array.isArray(rawDialogue)) {
    if (typeof rawDialogue === 'string' && rawDialogue.trim()) return [rawDialogue.trim()];
    return [];
  }
  return rawDialogue
    .map((entry) => {
      if (typeof entry === 'string') return entry.trim();
      if (entry && typeof entry.text === 'string') return entry.text.trim();
      return '';
    })
    .filter(Boolean);
}

export function normalizeNpcRecord(raw, fallbackId = null) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || fallbackId || '').trim();
  const name = String(raw.name || '').trim();
  const anchorId = String(raw.anchorId || '').trim();
  if (!id || !name || !NPC_ANCHOR_BY_ID[anchorId]) return null;

  const rawApp = raw.appearance && typeof raw.appearance === 'object' ? raw.appearance : {};
  const appearance = {
    coat: typeof rawApp.coat === 'string' && rawApp.coat.trim() ? rawApp.coat.trim() : DEFAULT_APPEARANCE.coat,
    accent: typeof rawApp.accent === 'string' && rawApp.accent.trim() ? rawApp.accent.trim() : DEFAULT_APPEARANCE.accent,
    hat: VALID_HATS.includes(rawApp.hat) ? rawApp.hat : DEFAULT_APPEARANCE.hat,
    prop: VALID_PROPS.includes(rawApp.prop) ? rawApp.prop : DEFAULT_APPEARANCE.prop,
  };

  const challengeType = VALID_CHALLENGE_TYPES.includes(raw.challengeType)
    ? raw.challengeType
    : 'treasure_clue';

  const rawReward = raw.reward && typeof raw.reward === 'object' ? raw.reward : {};
  const cardId =
    typeof rawReward.cardId === 'string' && CARD_BY_ID[rawReward.cardId]
      ? rawReward.cardId
      : null;
  const source = typeof raw.source === 'string' && /^https:\/\/(ich|whc)\.unesco\.org\//.test(raw.source)
    ? raw.source : null;

  return {
    id,
    chapterId: typeof raw.chapterId === 'string' && raw.chapterId.trim() ? raw.chapterId.trim() : null,
    name,
    role: String(raw.role || 'Người giữ chuyện Bến Vạn Sắc').trim(),
    provinceName: String(raw.provinceName || 'Bến Vạn Sắc').trim(),
    anchorId,
    appearance,
    dialogue: normalizeDialogue(raw.dialogue),
    ...(source ? { source } : {}),
    challengeType,
    challengeData: raw.challengeData && typeof raw.challengeData === 'object' ? raw.challengeData : {},
    reward: {
      coins: Number.isFinite(Number(rawReward.coins)) ? Math.max(0, Number(rawReward.coins)) : 0,
      exp: Number.isFinite(Number(rawReward.exp)) ? Math.max(0, Number(rawReward.exp)) : 0,
      sealId: typeof rawReward.sealId === 'string' && rawReward.sealId.trim() ? rawReward.sealId.trim() : null,
      cardId,
    },
    debugOnly: Boolean(raw.debugOnly),
  };
}

export const DEFAULT_NPCS = RAW_DEFAULT_NPCS.map((entry) => normalizeNpcRecord(entry)).filter(Boolean);

export const DEFAULT_NPC_BY_ID = Object.fromEntries(DEFAULT_NPCS.map((npc) => [npc.id, npc]));

export function resolveNpcCardImage(npc) {
  return getCardImage(npc?.reward?.cardId);
}

export function getDefaultNpcs({ includeDebug = false, includeStories = false } = {}) {
  const list = includeStories ? [...DEFAULT_NPCS, ...STORY_NPCS.map((npc) => normalizeNpcRecord(npc))] : DEFAULT_NPCS;
  return includeDebug ? [...list] : list.filter((npc) => !npc.debugOnly);
}

export function mergeNpcRecords(baseList = DEFAULT_NPCS, remoteData = null, { includeDebug = false } = {}) {
  const byId = new Map();
  for (const item of baseList) {
    const normalized = normalizeNpcRecord(item);
    if (normalized) byId.set(normalized.id, normalized);
  }

  if (remoteData && typeof remoteData === 'object') {
    const entries = Array.isArray(remoteData)
      ? remoteData.map((v, idx) => [v?.id || `remote-${idx}`, v])
      : Object.entries(remoteData);
    for (const [key, value] of entries) {
      const normalized = normalizeNpcRecord(value, key);
      if (normalized) byId.set(normalized.id, normalized);
    }
  }

  const merged = Array.from(byId.values());
  return includeDebug ? merged : merged.filter((npc) => !npc.debugOnly);
}

export async function fetchHarborNpcs({ includeDebug = false } = {}) {
  try {
    const [{ get, ref }, { rtdb }] = await Promise.all([
      import('firebase/database'),
      import('../../config/firebase.js'),
    ]);
    const snap = await get(ref(rtdb, 'harborNpcs'));
    const remote = snap.exists() ? snap.val() : null;
    return mergeNpcRecords(DEFAULT_NPCS, remote, { includeDebug });
  } catch {
    return getDefaultNpcs({ includeDebug });
  }
}

export function subscribeHarborNpcs(onChange, { includeDebug = false, includeStories = false } = {}) {
  if (typeof onChange !== 'function') return () => {};

  const defaults = getDefaultNpcs({ includeDebug, includeStories });
  onChange(defaults);
  let cancelled = false;
  let unsubscribeRemote = null;

  Promise.all([import('firebase/database'), import('../../config/firebase.js')])
    .then(([{ onValue, ref }, { rtdb }]) => {
      if (cancelled) return;
      const npcsRef = ref(rtdb, 'harborNpcs');
      unsubscribeRemote = onValue(
        npcsRef,
        (snap) => {
          if (cancelled) return;
          const remote = snap.exists() ? snap.val() : null;
          onChange(mergeNpcRecords(defaults, remote, { includeDebug }));
        },
        () => {
          if (!cancelled) onChange(defaults);
        }
      );
    })
    .catch(() => {
      if (!cancelled) onChange(defaults);
    });

  return () => {
    cancelled = true;
    if (typeof unsubscribeRemote === 'function') {
      unsubscribeRemote();
    }
  };
}

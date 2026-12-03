// T28 — Bảng ánh xạ 7 Mảnh Ấn (the1..the7) → lá mới trong DECK_CARDS.
// Module nhẹ, KHÔNG import gì để trang chủ dùng được mà không kéo deckCards.js vào chunk chính.
// Đường dẫn khớp quy ước của scripts/cards/build-deck.mjs.

/**
 * @typedef {Object} SealCard
 * @property {1|2|3|4|5|6|7} seal      Số Mảnh Ấn.
 * @property {string} legacyId         'the1'..'the7' — id cũ, KHÔNG đổi.
 * @property {string} name             Tên Mảnh Ấn hiển thị (giữ tên cũ).
 * @property {string|null} deckId      id lá trong DECK_CARDS; null nếu không có lá tương ứng (seal 3).
 * @property {string} image            Ảnh lớn (~900px) — dùng khi phóng to / vẽ canvas PNG.
 * @property {string} thumb            Ảnh nhỏ (~400px) — dùng cho lưới, quạt, icon.
 */

export const DECK_IMAGE_DIR = '/assets/cards/full';
export const DECK_THUMB_DIR = '/assets/cards/thumb';

const LEGACY_IMAGE_DIR = '/assets/images';

const SEAL_SOURCE = [
  [1, 'Trống đồng Đông Sơn', 'phep-do-trongdong'],
  [2, 'Áo dài & Nón lá', 'xanhduong-1'],
  [3, 'Văn Miếu Quốc Tử Giám', null],
  [4, 'Nghệ thuật Hát Bội', 'do-5'],
  [5, 'Múa rối nước', 'dacbiet-muaroinuoc'],
  [6, 'Chùa Một Cột', 'vang-3'],
  [7, 'Phố cổ Hội An', 'xanhduong-3'],
];

/** @type {ReadonlyArray<Readonly<SealCard>>} */
export const SEAL_CARDS = Object.freeze(
  SEAL_SOURCE.map(([seal, name, deckId]) => {
    const legacyId = `the${seal}`;
    const legacyImage = `${LEGACY_IMAGE_DIR}/${legacyId}.png`;
    return Object.freeze({
      seal,
      legacyId,
      name,
      deckId,
      image: deckId ? `${DECK_IMAGE_DIR}/${deckId}.webp` : legacyImage,
      thumb: deckId ? `${DECK_THUMB_DIR}/${deckId}.webp` : legacyImage,
    });
  })
);

/** @type {Readonly<Record<string, SealCard>>} */
export const SEAL_CARD_BY_LEGACY_ID = Object.freeze(
  Object.fromEntries(SEAL_CARDS.map((card) => [card.legacyId, card]))
);

/**
 * @param {number|string} key  số seal (1..7, chấp nhận chuỗi '1') hoặc legacyId ('the1')
 * @returns {SealCard|null}
 */
export function getSealCard(key) {
  if (typeof key === 'number') {
    return Number.isInteger(key) && key >= 1 && key <= SEAL_CARDS.length ? SEAL_CARDS[key - 1] : null;
  }
  if (typeof key !== 'string') return null;
  if (Object.prototype.hasOwnProperty.call(SEAL_CARD_BY_LEGACY_ID, key)) return SEAL_CARD_BY_LEGACY_ID[key];
  if (/^[1-7]$/.test(key)) return SEAL_CARDS[Number(key) - 1];
  return null;
}

/**
 * Link trang AR cho một Mảnh Ấn.
 * @param {number|string} key  như getSealCard
 * @returns {string} '/ar?card=<deckId>' nếu có deckId; ngược lại '/ar'
 */
export function getArLink(key) {
  const deckId = getSealCard(key)?.deckId;
  return deckId ? `/ar?card=${encodeURIComponent(deckId)}` : '/ar';
}

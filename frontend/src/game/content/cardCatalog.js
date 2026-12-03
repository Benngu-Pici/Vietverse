// Card catalog.
// - CARD_CATALOG: 7 lá Mảnh Ấn (id cũ the1–the7, KHÔNG đổi). Từ T28 ảnh lấy từ SEAL_CARDS (sealCards.js):
//   lá mới trong DECK_CARDS, riêng Mảnh Ấn 3 giữ ảnh cũ.
// - DECK_CARDS: bộ bài mới 58 lá, sinh từ assets-src/cards/cards.csv (xem scripts/cards/build-deck.mjs).
import { DECK_CARDS } from './deckCards.js';
import { SEAL_CARDS } from './sealCards.js';

export { DECK_CARDS };
export { SEAL_CARDS, getSealCard, getArLink } from './sealCards.js';
export const DECK_CARD_BY_ID = Object.fromEntries(DECK_CARDS.map((card) => [card.id, card]));

export function getDeckCard(cardId) {
  return (cardId && DECK_CARD_BY_ID[cardId]) || null;
}

/**
 * @typedef {Object} LegacyCard
 * @property {string} id      'the1'..'the7' (= legacyId)
 * @property {string} name    tên Mảnh Ấn cũ
 * @property {string} image   ảnh lớn (= SealCard.image)
 * @property {string} thumb   ảnh nhỏ (= SealCard.thumb)
 * @property {number} seal    1..7
 * @property {string|null} deckId
 */

/** @type {LegacyCard[]} */
export const CARD_CATALOG = SEAL_CARDS.map((card) => ({
  id: card.legacyId,
  name: card.name,
  image: card.image,
  thumb: card.thumb,
  seal: card.seal,
  deckId: card.deckId,
}));

export const CARD_BY_ID = Object.fromEntries(CARD_CATALOG.map((card) => [card.id, card]));

export function getCardById(cardId) {
  return (cardId && CARD_BY_ID[cardId]) || null;
}

export function getCardImage(cardId) {
  return getCardById(cardId)?.image || null;
}

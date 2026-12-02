// Card catalog.
// - CARD_CATALOG: 7 lá Mảnh Ấn cũ (the1–the7), giữ nguyên cho đến khi chốt ánh xạ sang bộ bài mới.
// - DECK_CARDS: bộ bài mới 58 lá, sinh từ assets-src/cards/cards.csv (xem scripts/cards/build-deck.mjs).
import { DECK_CARDS } from './deckCards.js';

export { DECK_CARDS };
export const DECK_CARD_BY_ID = Object.fromEntries(DECK_CARDS.map((card) => [card.id, card]));

export function getDeckCard(cardId) {
  return (cardId && DECK_CARD_BY_ID[cardId]) || null;
}

export const CARD_CATALOG = [
  {
    id: 'the1',
    name: 'Trống đồng Đông Sơn',
    image: '/assets/images/the1.png',
    seal: 1,
  },
  {
    id: 'the2',
    name: 'Áo dài & Nón lá',
    image: '/assets/images/the2.png',
    seal: 2,
  },
  {
    id: 'the3',
    name: 'Văn Miếu Quốc Tử Giám',
    image: '/assets/images/the3.png',
    seal: 3,
  },
  {
    id: 'the4',
    name: 'Nghệ thuật Hát Bội',
    image: '/assets/images/the4.png',
    seal: 4,
  },
  {
    id: 'the5',
    name: 'Múa rối nước',
    image: '/assets/images/the5.png',
    seal: 5,
  },
  {
    id: 'the6',
    name: 'Chùa Một Cột',
    image: '/assets/images/the6.png',
    seal: 6,
  },
  {
    id: 'the7',
    name: 'Phố cổ Hội An',
    image: '/assets/images/the7.png',
    seal: 7,
  },
];

export const CARD_BY_ID = Object.fromEntries(CARD_CATALOG.map((card) => [card.id, card]));

export function getCardById(cardId) {
  return (cardId && CARD_BY_ID[cardId]) || null;
}

export function getCardImage(cardId) {
  return getCardById(cardId)?.image || null;
}

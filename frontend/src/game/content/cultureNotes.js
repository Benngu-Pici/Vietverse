import VV from '../../utils/vvLearn.js';
import { getDeckCard } from './cardCatalog.js';
import { CHAPTERS, HERITAGE_SEALS } from './chapters.js';

const sealProvinces = ['Thanh Hóa', 'TP Huế', 'TP Hà Nội', 'TP Hồ Chí Minh', 'TP Hà Nội', 'TP Hà Nội', 'TP Đà Nẵng'];

export function unlockedNotes(progress) {
  const cards = CHAPTERS.filter(({ id }) => progress.printed?.[id]).map((chapter) => ({
    id: chapter.id, title: chapter.cardTitle, summary: chapter.restoreDesc,
    region: chapter.provinceName, discovery: `In tại Bàn Triện sau thử thách của ${chapter.npc.name}.`,
    url: chapter.exploreUrl,
  }));
  const seals = HERITAGE_SEALS.filter(({ id }) => progress.heritageSeals?.[id]).map((seal) => {
    const region = sealProvinces[seal.seal - 1];
    return {
      id: seal.id, title: seal.name, region, discovery: seal.source,
      summary: getDeckCard(seal.deckId)?.description || 'Văn Miếu là di sản của truyền thống hiếu học ở Thăng Long.',
      url: VV.learnUrl('/explore', { provinces: [region] }),
    };
  });
  return [...cards, ...seals];
}

export function readCultureNote(progress, id) {
  if (progress.cultureRead?.[id] || !unlockedNotes(progress).some((note) => note.id === id)) return progress;
  const cultureRead = { ...progress.cultureRead, [id]: true };
  return { ...progress, cultureRead, hints: progress.hints + Number(Object.keys(cultureRead).length % 3 === 0) };
}

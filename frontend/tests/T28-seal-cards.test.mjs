// T28 — Thẻ bài phần 2 · Thay ảnh bài cũ bằng DECK_CARDS, gắn 7 Mảnh Ấn với lá mới.
// Spec: docs/specs/T28.md (mục 0–5), Brief: docs/briefs/t28-the-bai.md.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cardCatalog from '../src/game/content/cardCatalog.js';
import * as chaptersMod from '../src/game/content/chapters.js';
import { DEFAULT_NPCS, resolveNpcCardImage } from '../src/game/content/npcRegistry.js';
import { HERITAGE_CHESTS, TREASURES } from '../src/game/content/treasures.js';
import { RACE_REWARD } from '../src/game/content/boatRace.js';
import * as ground from '../src/game/world/ground.js';
import * as terrain from '../src/game/world/terrain.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.join(FRONTEND_DIR, 'src');
const PUBLIC_DIR = path.join(FRONTEND_DIR, 'public');

const loadSealCards = () => import('../src/game/content/sealCards.js');

const EXPECTED_SEALS = [
  { seal: 1, legacyId: 'the1', name: 'Trống đồng Đông Sơn', deckId: 'phep-do-trongdong' },
  { seal: 2, legacyId: 'the2', name: 'Áo dài & Nón lá', deckId: 'xanhduong-1' },
  { seal: 3, legacyId: 'the3', name: 'Văn Miếu Quốc Tử Giám', deckId: null },
  { seal: 4, legacyId: 'the4', name: 'Nghệ thuật Hát Bội', deckId: 'do-5' },
  { seal: 5, legacyId: 'the5', name: 'Múa rối nước', deckId: 'dacbiet-muaroinuoc' },
  { seal: 6, legacyId: 'the6', name: 'Chùa Một Cột', deckId: 'vang-3' },
  { seal: 7, legacyId: 'the7', name: 'Phố cổ Hội An', deckId: 'xanhduong-3' },
];

function stripJsComments(src) {
  return src.replace(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,
    (match, str) => str || ''
  );
}

function listJsFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listJsFiles(full, out);
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function extractImgTags(src) {
  const tags = [];
  const re = /<img(?=\s)/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const start = m.index;
    let i = start + 4;
    let braceDepth = 0;
    let quote = null;
    while (i < src.length) {
      const ch = src[i];
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
      } else if (ch === '{') {
        braceDepth += 1;
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (ch === '>' && braceDepth === 0) {
        tags.push(src.slice(start, i + 1));
        break;
      }
      i += 1;
    }
  }
  return tags;
}

describe('T28 · sealCards.js — bảng ánh xạ 7 Mảnh Ấn & link AR', () => {
  test('Ca 1: SEAL_CARDS có đúng 7 phần tử, seal 1..7 tăng dần, legacyId = the${seal}, bị Object.isFrozen & xuất hằng thư mục', async () => {
    const {
      DECK_IMAGE_DIR,
      DECK_THUMB_DIR,
      SEAL_CARDS,
      SEAL_CARD_BY_LEGACY_ID,
    } = await loadSealCards();

    assert.equal(DECK_IMAGE_DIR, '/assets/cards/full');
    assert.equal(DECK_THUMB_DIR, '/assets/cards/thumb');
    assert.equal(SEAL_CARDS.length, 7);
    assert.equal(Object.isFrozen(SEAL_CARDS), true, 'SEAL_CARDS phải được Object.freeze');

    SEAL_CARDS.forEach((item, idx) => {
      const expectedSeal = idx + 1;
      assert.equal(item.seal, expectedSeal);
      assert.equal(item.legacyId, `the${expectedSeal}`);
      assert.equal(Object.isFrozen(item), true, `SEAL_CARDS[${idx}] phải được Object.freeze`);
      assert.equal(SEAL_CARD_BY_LEGACY_ID[item.legacyId], item);
    });
  });

  test('Ca 2: getSealCard(2), getSealCard("2"), getSealCard("the2") trả cùng một object đúng dữ liệu', async () => {
    const { getSealCard } = await loadSealCards();

    const byNum = getSealCard(2);
    const byStr = getSealCard('2');
    const byLegacy = getSealCard('the2');
    assert.ok(byNum, 'getSealCard(2) không được trả null');
    assert.equal(byNum, byStr);
    assert.equal(byNum, byLegacy);
    assert.equal(byNum.deckId, 'xanhduong-1');
    assert.equal(byNum.name, 'Áo dài & Nón lá');

    for (let i = 1; i <= 7; i += 1) {
      const a = getSealCard(i);
      assert.equal(getSealCard(String(i)), a);
      assert.equal(getSealCard(`the${i}`), a);
    }
  });

  test('Ca 3: getSealCard với khóa ngoài phạm vi/không hợp lệ trả về null', async () => {
    const { getSealCard } = await loadSealCards();

    for (const invalid of [0, 8, -1, 1.5, NaN, '0', '8', 'x', 'the0', 'the8', '', null, undefined, 'toString', 'constructor', '__proto__', ' 1']) {
      assert.equal(getSealCard(invalid), null, `getSealCard(${String(invalid)}) phải trả null`);
    }
  });

  test('Ca 4: mỗi seal ≠ 3 trỏ tới lá hợp lệ trong DECK_CARDS và khớp image/thumb', async () => {
    const { SEAL_CARDS, DECK_IMAGE_DIR, DECK_THUMB_DIR } = await loadSealCards();

    for (const entry of SEAL_CARDS) {
      if (entry.seal === 3) continue;
      assert.equal(typeof entry.deckId, 'string', `seal ${entry.seal} phải có deckId`);
      const deckCard = cardCatalog.getDeckCard(entry.deckId);
      assert.ok(deckCard, `getDeckCard("${entry.deckId}") không tồn tại trong DECK_CARDS`);
      assert.equal(entry.image, deckCard.image, `seal ${entry.seal} image phải khớp DECK_CARDS`);
      assert.equal(entry.thumb, deckCard.thumb, `seal ${entry.seal} thumb phải khớp DECK_CARDS`);
      assert.equal(entry.image, `${DECK_IMAGE_DIR}/${entry.deckId}.webp`);
      assert.equal(entry.thumb, `${DECK_THUMB_DIR}/${entry.deckId}.webp`);
    }
  });

  test('Ca 5: seal 3 giữ ảnh cũ /assets/images/the3.png và deckId = null', async () => {
    const { getSealCard } = await loadSealCards();

    const seal3 = getSealCard(3);
    assert.ok(seal3);
    assert.equal(seal3.deckId, null);
    assert.equal(seal3.image, '/assets/images/the3.png');
    assert.equal(seal3.thumb, '/assets/images/the3.png');
    assert.equal(seal3.name, 'Văn Miếu Quốc Tử Giám');
  });

  test('Ca 6: ánh xạ 7 Mảnh Ấn khớp chính xác với brief đã chốt', async () => {
    const { getSealCard } = await loadSealCards();

    for (const exp of EXPECTED_SEALS) {
      const actual = getSealCard(exp.seal);
      assert.ok(actual, `thiếu seal ${exp.seal}`);
      assert.equal(actual.legacyId, exp.legacyId);
      assert.equal(actual.name, exp.name);
      assert.equal(actual.deckId, exp.deckId);
    }
  });

  test('Ca 9: getArLink trả /ar?card=<deckId> khi có deckId và /ar khi không có', async () => {
    const { getArLink } = await loadSealCards();

    assert.equal(getArLink(2), '/ar?card=xanhduong-1');
    assert.equal(getArLink('the2'), '/ar?card=xanhduong-1');
    assert.equal(getArLink(1), '/ar?card=phep-do-trongdong');
    assert.equal(getArLink(5), '/ar?card=dacbiet-muaroinuoc');
    assert.equal(getArLink('the3'), '/ar');
    assert.equal(getArLink(3), '/ar');
    assert.equal(getArLink(99), '/ar');
    assert.equal(getArLink(null), '/ar');
  });

  test('Ca 12: nguồn sealCards.js tồn tại và không chứa bất kỳ lệnh import nào', () => {
    const filePath = path.join(SRC_DIR, 'game/content/sealCards.js');
    assert.equal(fs.existsSync(filePath), true, 'frontend/src/game/content/sealCards.js chưa được tạo');
    const code = stripJsComments(fs.readFileSync(filePath, 'utf8'));
    assert.doesNotMatch(code, /^\s*import\b/m, 'sealCards.js không được có câu import tĩnh');
    assert.doesNotMatch(code, /\bimport\s*\(/, 'sealCards.js không được có import() động');
    assert.doesNotMatch(code, /\brequire\s*\(/, 'sealCards.js không được gọi require()');
  });

  test('Ca 16: mọi file ảnh image và thumb của SEAL_CARDS đều tồn tại trong frontend/public/', async () => {
    const { SEAL_CARDS } = await loadSealCards();

    for (const entry of SEAL_CARDS) {
      for (const field of ['image', 'thumb']) {
        const rel = entry[field];
        assert.equal(typeof rel, 'string', `seal ${entry.seal} thiếu ${field}`);
        assert.ok(rel.startsWith('/assets/'), `seal ${entry.seal}.${field} phải bắt đầu bằng /assets/`);
        const diskPath = path.join(PUBLIC_DIR, rel.replace(/^\//, ''));
        assert.equal(fs.existsSync(diskPath), true, `Không tìm thấy file ảnh trên đĩa: ${diskPath}`);
      }
    }
  });
});

describe('T28 · cardCatalog.js & chapters.js đồng bộ từ SEAL_CARDS', () => {
  test('Ca 7: getCardById("the1..the7") có seal, name cũ, image/thumb/deckId từ SEAL_CARDS và cardCatalog re-export API mới', async () => {
    const { SEAL_CARDS, getSealCard, getArLink } = await loadSealCards();

    assert.equal(cardCatalog.SEAL_CARDS, SEAL_CARDS, 'cardCatalog phải re-export SEAL_CARDS');
    assert.equal(cardCatalog.getSealCard, getSealCard, 'cardCatalog phải re-export getSealCard');
    assert.equal(cardCatalog.getArLink, getArLink, 'cardCatalog phải re-export getArLink');

    for (const exp of EXPECTED_SEALS) {
      const card = cardCatalog.getCardById(exp.legacyId);
      const seal = getSealCard(exp.seal);
      assert.ok(card, `thiếu ${exp.legacyId} trong CARD_CATALOG`);
      assert.equal(card.seal, exp.seal);
      assert.equal(card.name, exp.name);
      assert.equal(card.image, seal.image);
      assert.equal(card.thumb, seal.thumb);
      assert.equal(card.deckId, seal.deckId);
    }
  });

  test('Ca 8: getCardImage("the3") giữ ảnh cũ, getCardImage("the6") và các lá khác trả ảnh WebP mới', () => {
    assert.equal(cardCatalog.getCardImage('the3'), '/assets/images/the3.png');
    assert.equal(cardCatalog.getCardImage('the6'), '/assets/cards/full/vang-3.webp');
    assert.equal(cardCatalog.getCardImage('the1'), '/assets/cards/full/phep-do-trongdong.webp');
    assert.equal(cardCatalog.getCardImage('the2'), '/assets/cards/full/xanhduong-1.webp');
    assert.equal(cardCatalog.getCardImage('the4'), '/assets/cards/full/do-5.webp');
    assert.equal(cardCatalog.getCardImage('the5'), '/assets/cards/full/dacbiet-muaroinuoc.webp');
    assert.equal(cardCatalog.getCardImage('the7'), '/assets/cards/full/xanhduong-3.webp');
    assert.equal(cardCatalog.getCardImage('khong-ton-tai'), null);
  });

  test('Ca 10: CHAPTERS (hanoi→1, danang→3, saigon→6) cập nhật cardImage, thêm cardThumb & seal, giữ nguyên cardTitle/cardSubtitle', async () => {
    const { getSealCard } = await loadSealCards();
    const expected = [
      {
        id: 'hanoi',
        seal: 1,
        cardTitle: 'Chiếu Dời Đô · Thăng Long',
        cardSubtitle: 'Mốc 1010 & Lớp Di Sản Nghìn Năm',
      },
      {
        id: 'danang',
        seal: 3,
        cardTitle: 'Hải Đồ Phòng Tuyến Đà Nẵng',
        cardSubtitle: 'Ý Chí Giữ Bờ Cõi 1858–1860',
      },
      {
        id: 'saigon',
        seal: 6,
        cardTitle: 'Bưu Ảnh Dòng Chảy Gia Định',
        cardSubtitle: 'Từ 1698 Đến Thành Phố Mang Tên Bác',
      },
    ];

    for (const exp of expected) {
      const ch = chaptersMod.CHAPTER_BY_ID[exp.id];
      const seal = getSealCard(exp.seal);
      assert.ok(ch, `thiếu chương ${exp.id}`);
      assert.equal(ch.cardImage, seal.image, `${exp.id}.cardImage phải khớp seal ${exp.seal}`);
      assert.equal(ch.cardThumb, seal.thumb, `${exp.id}.cardThumb phải khớp seal ${exp.seal}`);
      assert.equal(ch.seal ?? ch.cardSeal, exp.seal, `${exp.id} phải ghi seal = ${exp.seal}`);
      assert.equal(ch.cardTitle, exp.cardTitle, `${exp.id}.cardTitle không được đổi`);
      assert.equal(ch.cardSubtitle, exp.cardSubtitle, `${exp.id}.cardSubtitle không được đổi`);
    }
    assert.equal(chaptersMod.CHAPTER_BY_ID.danang.cardImage, '/assets/images/the3.png');
  });

  test('Ca 11: HERITAGE_SEALS vẫn có 7 lá the1..the7 theo thứ tự kèm image, thumb, deckId mới', async () => {
    const { getSealCard } = await loadSealCards();

    assert.equal(chaptersMod.HERITAGE_SEALS.length, 7);
    chaptersMod.HERITAGE_SEALS.forEach((entry, idx) => {
      const sealNum = idx + 1;
      const seal = getSealCard(sealNum);
      assert.equal(entry.id, `the${sealNum}`);
      assert.equal(entry.seal, sealNum);
      assert.equal(entry.name, seal.name);
      assert.equal(entry.image, seal.image);
      assert.equal(entry.thumb, seal.thumb);
      assert.equal(entry.deckId, seal.deckId);
      assert.ok(typeof entry.source === 'string' && entry.source.length > 0);
    });
  });
});

describe('T28 · Kiểm tra tĩnh giao diện, lazy loading & cô lập chunk trang chủ', () => {
  test('Ca 13: HomePage.jsx dùng sealCards.js, không import cardCatalog/deckCards, không viết cứng the[124567].png', () => {
    const src = fs.readFileSync(path.join(SRC_DIR, 'pages/HomePage.jsx'), 'utf8');
    assert.doesNotMatch(src, /cardCatalog|deckCards/, 'HomePage.jsx không được tham chiếu cardCatalog hay deckCards');
    assert.doesNotMatch(src, /\/assets\/images\/the[124567]\.png/, 'HomePage.jsx không được còn đường dẫn /assets/images/the[124567].png');
    assert.match(src, /sealCards/, 'HomePage.jsx phải lấy ảnh 7 lá quạt từ sealCards.js');
  });

  test('Ca 14: mọi file .js/.jsx trong frontend/src/ (trừ sealCards.js) không còn /assets/images/the[124567].png', () => {
    const sealCardsPath = path.resolve(SRC_DIR, 'game/content/sealCards.js');
    const offenders = [];
    for (const file of listJsFiles(SRC_DIR)) {
      if (path.resolve(file) === sealCardsPath) continue;
      const src = fs.readFileSync(file, 'utf8');
      if (/\/assets\/images\/the[124567]\.png/.test(src)) {
        offenders.push(path.relative(SRC_DIR, file));
      }
    }
    assert.deepEqual(offenders, [], `Còn file chứa ảnh bài cũ the[124567].png: ${offenders.join(', ')}`);

    const exploreSrc = fs.readFileSync(path.join(SRC_DIR, 'pages/ExplorePage.jsx'), 'utf8');
    assert.doesNotMatch(exploreSrc, /\/assets\/images\/the[1-7]\.png/, 'ExplorePage.jsx không được dùng ảnh bài cũ');
  });

  test('Ca 15: các thẻ <img> lá bài dùng thumb + loading="lazy" và StampRitualModal giữ cardImage cho canvas + link getArLink', () => {
    // 1. HomePage.jsx: ảnh quạt lá bài dùng loading="lazy", decoding="async", srcSet và alt
    const homeSrc = fs.readFileSync(path.join(SRC_DIR, 'pages/HomePage.jsx'), 'utf8');
    const homeCardImgs = extractImgTags(homeSrc).filter((tag) => /\bcard\.src\b/.test(tag));
    assert.ok(homeCardImgs.length > 0, 'HomePage.jsx phải có <img> cho FAN_CARDS');
    for (const tag of homeCardImgs) {
      assert.match(tag, /loading=["']lazy["']/, `HomePage <img> thiếu loading="lazy": ${tag}`);
      assert.match(tag, /decoding=["']async["']/, `HomePage <img> thiếu decoding="async": ${tag}`);
      assert.match(tag, /\bsrcSet\s*=/, `HomePage <img> thiếu srcSet (400w/900w): ${tag}`);
      assert.match(tag, /\balt\s*=/, `HomePage <img> thiếu alt: ${tag}`);
    }

    // 2. AtlasDeckModal.jsx: ảnh thu nhỏ chương dùng cardThumb + loading="lazy"
    const atlasSrc = fs.readFileSync(path.join(SRC_DIR, 'game/ui/AtlasDeckModal.jsx'), 'utf8');
    const atlasImgs = extractImgTags(atlasSrc);
    assert.ok(atlasImgs.length > 0, 'AtlasDeckModal.jsx phải có <img> hiển thị lá bài');
    for (const tag of atlasImgs) {
      assert.match(tag, /\bcardThumb\b/, `AtlasDeckModal <img> phải dùng cardThumb: ${tag}`);
      assert.match(tag, /loading=["']lazy["']/, `AtlasDeckModal <img> thiếu loading="lazy": ${tag}`);
    }

    // 3. StampRitualModal.jsx: mọi <img> lazy và dùng thumb/cardThumb (gồm icon HeritageSealBoard 40×48px); canvas giữ cardImage; link AR dùng getArLink
    const stampSrc = fs.readFileSync(path.join(SRC_DIR, 'game/ui/StampRitualModal.jsx'), 'utf8');
    const stampImgs = extractImgTags(stampSrc);
    assert.ok(stampImgs.length >= 2, 'StampRitualModal.jsx phải có <img> cho HeritageSealBoard và ảnh xem trước');
    for (const tag of stampImgs) {
      assert.match(tag, /loading=["']lazy["']/, `StampRitualModal <img> thiếu loading="lazy": ${tag}`);
      assert.match(tag, /\b(cardThumb|thumb)\b/, `StampRitualModal <img> (gồm icon HeritageSealBoard 40×48px) phải dùng thumb/cardThumb thay vì ảnh full: ${tag}`);
    }
    const previewImgs = stampImgs.filter((tag) => /\bchapter\./.test(tag));
    assert.ok(previewImgs.length > 0, 'StampRitualModal.jsx thiếu <img> xem trước lá chương');
    for (const tag of previewImgs) {
      assert.match(tag, /\bcardThumb\b/, `StampRitualModal ảnh xem trước phải dùng chapter.cardThumb: ${tag}`);
    }
    assert.match(stampSrc, /img\.src\s*=\s*chapter\.cardImage\b/, 'downloadKeepsakeCard phải giữ chapter.cardImage (ảnh lớn) cho canvas PNG');
    assert.match(stampSrc, /getArLink\s*\(/, 'StampRitualModal phải tạo link AR qua getArLink(...)');
    assert.doesNotMatch(stampSrc, /<Link\b[^>]*\bto=["']\/ar["']/, 'StampRitualModal không được viết cứng to="/ar"');

    // 4. TreasureMapModal.jsx: icon Mảnh Ấn dùng thumb + loading="lazy"
    const treasureSrc = fs.readFileSync(path.join(SRC_DIR, 'game/ui/TreasureMapModal.jsx'), 'utf8');
    const treasureImgs = extractImgTags(treasureSrc);
    assert.ok(treasureImgs.length > 0, 'TreasureMapModal.jsx phải có <img> Mảnh Ấn');
    for (const tag of treasureImgs) {
      assert.match(tag, /\bthumb\b/, `TreasureMapModal <img> phải dùng card.thumb: ${tag}`);
      assert.match(tag, /loading=["']lazy["']/, `TreasureMapModal <img> thiếu loading="lazy": ${tag}`);
    }

    // 5. GameRoute.jsx: icon Mảnh Ấn trong RaceHud dùng seal.thumb + loading="lazy"
    const routeSrc = fs.readFileSync(path.join(SRC_DIR, 'game/GameRoute.jsx'), 'utf8');
    const sealImgs = extractImgTags(routeSrc).filter((tag) => /\bseal\./.test(tag));
    assert.ok(sealImgs.length > 0, 'GameRoute.jsx phải có <img> Mảnh Ấn trong RaceHud');
    for (const tag of sealImgs) {
      assert.match(tag, /\bthumb\b/, `GameRoute RaceHud <img> phải dùng seal.thumb: ${tag}`);
      assert.match(tag, /loading=["']lazy["']/, `GameRoute RaceHud <img> thiếu loading="lazy": ${tag}`);
    }
  });
});

describe('T28 · Hồi quy bảo vệ hành vi cũ (cardCatalog, chapters, NPC, tiến trình, ảnh public)', () => {
  test('Hồi quy 1: API cardCatalog the1–the7 và bộ bài 58 lá DECK_CARDS không đổi cấu trúc', () => {
    assert.equal(cardCatalog.CARD_CATALOG.length, 7);
    for (const exp of EXPECTED_SEALS) {
      const card = cardCatalog.getCardById(exp.legacyId);
      assert.ok(card);
      assert.equal(card.id, exp.legacyId);
      assert.equal(card.seal, exp.seal);
      assert.equal(card.name, exp.name);
      assert.equal(cardCatalog.CARD_BY_ID[exp.legacyId], card);
      assert.equal(cardCatalog.getCardImage(exp.legacyId), card.image);
    }
    assert.equal(cardCatalog.getCardById('khong-ton-tai'), null);
    assert.equal(cardCatalog.getCardImage('khong-ton-tai'), null);

    assert.equal(cardCatalog.DECK_CARDS.length, 58);
    assert.equal(cardCatalog.DECK_CARD_BY_ID['do-0']?.name, 'Nhà tù Côn Đảo');
    for (const exp of EXPECTED_SEALS) {
      if (exp.deckId) {
        assert.ok(cardCatalog.getDeckCard(exp.deckId), `DECK_CARDS bị mất lá ${exp.deckId}`);
      }
    }
  });

  test('Hồi quy 2: chapters.js giữ nguyên logic Mảnh Ấn, Đảo Sương Mù, 3 chương MVP và Địa đồ 36 vùng', () => {
    assert.equal(chaptersMod.MIST_SHRINE_SEAL, 'the7');
    assert.equal(chaptersMod.MIST_SEALS_REQUIRED, 4);
    assert.deepEqual(
      chaptersMod.HERITAGE_SEALS.map((s) => s.id),
      ['the1', 'the2', 'the3', 'the4', 'the5', 'the6', 'the7']
    );

    const legacyProgress = {
      lighthouseLit: true,
      heritageSeals: { the1: true, the2: true, the3: true, the4: true },
      placedSeals: { the1: true, the2: true, the3: true, the4: true },
    };
    assert.equal(chaptersMod.countHeritageSeals(legacyProgress.heritageSeals), 4);
    assert.equal(chaptersMod.canAccessMistIsland(legacyProgress), true);
    assert.equal(
      chaptersMod.canAccessMistIsland({ ...legacyProgress, lighthouseLit: false }),
      false
    );
    assert.match(chaptersMod.mistProgressText(legacyProgress), /4\/4/);

    assert.deepEqual(
      chaptersMod.CHAPTERS.map((c) => c.id),
      ['hanoi', 'danang', 'saigon']
    );
    assert.equal(chaptersMod.ATLAS_ENTRIES.length, 36);
    assert.equal(chaptersMod.ATLAS_ENTRIES.some((a) => a.id === 'PQ'), false);
  });

  test('Hồi quy 3: khóa the1..the7 trong NPC/treasures/boatRace, ảnh cũ public/ và địa hình V1/V2 không bị gãy', () => {
    const npcCardMap = Object.fromEntries(DEFAULT_NPCS.map((n) => [n.id, n.reward?.cardId]));
    assert.equal(npcCardMap.hanoi, 'the1');
    assert.equal(npcCardMap.danang, 'the3');
    assert.equal(npcCardMap.saigon, 'the6');

    for (const npc of DEFAULT_NPCS) {
      assert.equal(resolveNpcCardImage(npc), cardCatalog.getCardImage(npc.reward?.cardId));
    }
    assert.equal(resolveNpcCardImage({ reward: { cardId: 'custom-unknown' } }), null);

    assert.deepEqual(
      HERITAGE_CHESTS.map((t) => t.seal).sort(),
      ['the2', 'the6']
    );
    assert.equal(TREASURES.find((t) => t.id === 'east-mask')?.seal, 'the4');
    assert.equal(TREASURES.find((t) => t.id === 'market-fireflies')?.seal, 'the5');
    assert.equal(RACE_REWARD.seal, 'the5');

    // Không xóa ảnh bài cũ trong public/ (spec §1)
    for (let i = 1; i <= 7; i += 1) {
      const legacyImg = path.join(PUBLIC_DIR, `assets/images/the${i}.png`);
      assert.equal(fs.existsSync(legacyImg), true, `Không được xóa ảnh cũ: public/assets/images/the${i}.png`);
    }

    // Export V1/V2 địa hình nguyên vẹn
    assert.equal(typeof ground.surface, 'function');
    assert.equal(typeof terrain.walkable, 'function');
    assert.equal(typeof terrain.canRow, 'function');
  });

  test('Hồi quy 4: CSS quạt hero HomePage.css & icon TreasureMapModal game.css khóa tỉ lệ 2:3 và tránh tràn sheen', () => {
    const homeCss = fs.readFileSync(path.join(SRC_DIR, 'pages/HomePage.css'), 'utf8');
    assert.match(homeCss, /\.home-page\s+\.card-inner\s*\{[^}]*overflow:\s*hidden/s, '.card-inner phải giữ overflow: hidden để không tràn .card-sheen');
    assert.match(homeCss, /\.home-page\s+\.card-inner\s+img\s*\{[^}]*aspect-ratio:\s*2\s*\/\s*3/s, '.card-inner img phải khóa aspect-ratio: 2 / 3');
    assert.match(homeCss, /\.home-page\s+\.card-inner\s+img\s*\{[^}]*object-fit:\s*cover/s, '.card-inner img phải dùng object-fit: cover');

    // Desktop widths phải đối xứng và .card-4 là lá rộng/cao nhất
    const desktopSection = homeCss.split('@media (max-width: 760px)')[1] ? homeCss.slice(0, homeCss.indexOf('/* Mobile:')) : homeCss;
    const widthOf = (n) => {
      const m = desktopSection.match(new RegExp(`\\.home-page\\s+\\.card-${n}\\s*\\{[^}]*--w:\\s*(\\d+)px`));
      assert.ok(m, `Thiếu biến --w cho .card-${n} trong HomePage.css`);
      return Number(m[1]);
    };
    const widths = [1, 2, 3, 4, 5, 6, 7].map(widthOf);
    assert.equal(widths[0], widths[6], 'card-1 và card-7 phải đối xứng');
    assert.equal(widths[1], widths[5], 'card-2 và card-6 phải đối xứng');
    assert.equal(widths[2], widths[4], 'card-3 và card-5 phải đối xứng');
    assert.ok(widths[3] > widths[2] && widths[2] > widths[1] && widths[1] > widths[0], 'Chiều rộng lá phải tăng dần về giữa (.card-4 cao nhất)');

    const gameCss = fs.readFileSync(path.join(SRC_DIR, 'game/game.css'), 'utf8');
    assert.match(gameCss, /\.harbor-found-seals\s+img\s*\{[^}]*aspect-ratio:\s*2\s*\/\s*3/s, '.harbor-found-seals img phải khóa aspect-ratio: 2 / 3');
    assert.match(gameCss, /\.harbor-found-seals\s+img\s*\{[^}]*object-fit:\s*cover/s, '.harbor-found-seals img phải dùng object-fit: cover');
  });
});

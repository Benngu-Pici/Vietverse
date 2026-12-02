// Sinh frontend/src/game/content/deckCards.js từ assets-src/cards/cards.csv.
// Chạy lại mỗi khi sửa cards.csv:  node scripts/cards/build-deck.mjs
// Kiểm tra mỗi lá có đủ ảnh WebP (full + thumb) do convert-cards.mjs tạo ra.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CSV = join(ROOT, 'assets-src', 'cards', 'cards.csv');
const OUT = join(ROOT, 'frontend', 'src', 'game', 'content', 'deckCards.js');
const PUBLIC = join(ROOT, 'frontend', 'public');
const BASE = '/assets/cards';

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); cell = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((v) => v !== '')) rows.push(row);
  const [header, ...body] = rows;
  return body.map((values) => Object.fromEntries(header.map((key, idx) => [key, values[idx] ?? ''])));
}

const rows = parseCsv(readFileSync(CSV, 'utf8').replace(/^\uFEFF/, ''));
const missing = [];
const ids = new Set();

const cards = rows.map((r) => {
  if (ids.has(r.id)) throw new Error(`Trùng id trong cards.csv: ${r.id}`);
  ids.add(r.id);
  const hasOwnBack = r.loai === 'thuong';
  const card = {
    id: r.id,
    name: r.ten,
    type: r.loai,
    color: r.mau || null,
    number: r.so === '' ? null : Number(r.so),
    description: r.moTa || null,
    image: `${BASE}/full/${r.id}.webp`,
    thumb: `${BASE}/thumb/${r.id}.webp`,
    back: hasOwnBack ? `${BASE}/full/${r.id}-back.webp` : `${BASE}/full/back.webp`,
    backThumb: hasOwnBack ? `${BASE}/thumb/${r.id}-back.webp` : `${BASE}/thumb/back.webp`,
  };
  for (const key of ['image', 'thumb', 'back', 'backThumb']) {
    if (!existsSync(join(PUBLIC, card[key]))) missing.push(card[key]);
  }
  return card;
});

if (missing.length) {
  console.error(`Thiếu ${missing.length} ảnh WebP, chạy convert-cards.mjs trước:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

const body = `// FILE SINH TỰ ĐỘNG từ assets-src/cards/cards.csv bởi scripts/cards/build-deck.mjs. Không sửa tay.
// type: 'thuong' (lá số 0–9) | 'phep' (lá phép) | 'dacbiet' (lá đặc biệt).

export const DECK_CARDS = ${JSON.stringify(cards, null, 2)};
`;
writeFileSync(OUT, body, 'utf8');
const count = (t) => cards.filter((c) => c.type === t).length;
console.log(`Đã ghi ${cards.length} lá (thường ${count('thuong')}, phép ${count('phep')}, đặc biệt ${count('dacbiet')}) vào ${OUT}`);

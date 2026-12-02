// Chuyển ảnh PNG gốc của bộ bài (assets-src/cards/Cards/Final) sang WebP hai cỡ
// vào frontend/public/assets/cards/{full,thumb}/ với tên file chuẩn hóa theo id trong cards.csv.
//
// Cần thư viện `sharp` (KHÔNG cài vào dự án). Cài tạm ở thư mục ngoài rồi trỏ SHARP_DIR tới đó:
//   npm install --prefix <thu-muc-tam> sharp@0.33.5
//   SHARP_DIR=<thu-muc-tam> node scripts/cards/convert-cards.mjs
//
// Quy tắc tên file nguồn (tên mô tả phía sau bị bỏ qua, nên lỗi chính tả trong tên không ảnh hưởng):
//   Lá thường:  t_<mau>_<so>_<ten>_(front|back).png   -> <mau>-<so>.webp / <mau>-<so>-back.webp
//   Lá phép:    t_p_<mau>_<loai>_front.png            -> phep-<mau>-<loai>.webp
//   Lá đặc biệt: t_z_<loai>_front.png                 -> dacbiet-<loai>.webp
//   Mặt sau chung: back.png                           -> back.webp
// Mã màu: d=do, v=vang, xd=xanhduong, xl=xanhla.

import { createRequire } from 'node:module';
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(ROOT, 'assets-src', 'cards', 'Cards', 'Final');
const OUT = join(ROOT, 'frontend', 'public', 'assets', 'cards');
const SIZES = { full: { width: 900, quality: 82 }, thumb: { width: 400, quality: 76 } };
const COLORS = { d: 'do', v: 'vang', xd: 'xanhduong', xl: 'xanhla' };

const require = createRequire(process.env.SHARP_DIR ? join(resolve(process.env.SHARP_DIR), 'x.js') : import.meta.url);
const sharp = require('sharp');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function targetName(file) {
  const name = basename(file).toLowerCase();
  let m;
  if (name === 'back.png') return 'back';
  if ((m = name.match(/^t_(d|v|xd|xl)_(\d)_.+_(front|back)\.png$/))) {
    return `${COLORS[m[1]]}-${m[2]}${m[3] === 'back' ? '-back' : ''}`;
  }
  if ((m = name.match(/^t_p_(d|v|xd|xl)_([a-z]+)_front\.png$/))) return `phep-${COLORS[m[1]]}-${m[2]}`;
  if ((m = name.match(/^t_z_([a-z]+)_front\.png$/))) return `dacbiet-${m[1]}`;
  if (/^t_z_[a-z]+_back\.png$/.test(name)) return null; // trùng hệt back.png, dùng mặt sau chung
  throw new Error(`Không nhận ra tên file: ${file}`);
}

const files = walk(SRC).filter((f) => f.toLowerCase().endsWith('.png'));
const seen = new Map();
for (const size of Object.keys(SIZES)) mkdirSync(join(OUT, size), { recursive: true });

let bytes = 0;
for (const file of files) {
  const id = targetName(file);
  if (!id) continue;
  if (seen.has(id)) throw new Error(`Trùng id ${id}: ${seen.get(id)} và ${file}`);
  seen.set(id, file);
  for (const [size, { width, quality }] of Object.entries(SIZES)) {
    const out = join(OUT, size, `${id}.webp`);
    const info = await sharp(file).resize({ width }).webp({ quality, effort: 6 }).toFile(out);
    bytes += info.size;
  }
}

console.log(`Đã chuyển ${seen.size} ảnh -> ${seen.size * 2} file WebP, tổng ${(bytes / 1024 / 1024).toFixed(1)} MB`);

// Chuẩn hóa tên & avatar công khai (docs/specs/T19.md mục 5.3). Logic thuần.
import { NAME_MAX, NAME_MIN } from '../config.js';

const LOOK_MAX_KEYS = 12;
const LOOK_MAX_LEN = 32;
const COLOR_MAX_LEN = 16;
// Ký tự không hợp lệ trong khóa RTDB.
const BAD_KEY_RE = /[.#$[\]/\u0000-\u001f\u007f]/;

/** Khóa tìm kiếm: chữ thường, bỏ dấu tiếng Việt, 'đ'→'d', gộp khoảng trắng, trim, cắt NAME_MAX. */
export function nameKey(name) {
  return String(name ?? '')
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
}

/**
 * Làm sạch tên hiển thị: trim, gộp khoảng trắng, bỏ ký tự điều khiển và . # $ [ ] /, cắt NAME_MAX.
 * @returns {{ ok: boolean, value: string, reason?: 'too_short'|'empty' }}
 */
export function sanitizeDisplayName(name) {
  const value = String(name ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/[\u0000-\u001f\u007f.#$[\]/]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  if (!value) return { ok: false, value, reason: 'empty' };
  if (value.length < NAME_MIN) return { ok: false, value, reason: 'too_short' };
  return { ok: true, value };
}

/**
 * Rút gọn avatar công khai. look: chỉ giữ giá trị chuỗi ≤ 32 ký tự, tối đa 12 khóa; color mặc định 'blue'.
 * @returns {{ color: string, look: Record<string,string>|null }}
 */
export function publicAvatar({ color, look } = {}) {
  const safeColor = typeof color === 'string' && color.trim() && !BAD_KEY_RE.test(color)
    ? color.trim().slice(0, COLOR_MAX_LEN)
    : 'blue';
  let safeLook = null;
  if (look && typeof look === 'object' && !Array.isArray(look)) {
    const out = {};
    let count = 0;
    for (const [k, v] of Object.entries(look)) {
      if (count >= LOOK_MAX_KEYS) break;
      if (typeof v !== 'string' || v.length > LOOK_MAX_LEN) continue;
      if (!k || BAD_KEY_RE.test(k)) continue;
      out[k] = v;
      count += 1;
    }
    if (count > 0) safeLook = out;
  }
  return { color: safeColor, look: safeLook };
}

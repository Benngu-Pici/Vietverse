// Mã bạn VV-XXXXXX (docs/specs/T19.md mục 5.2). Logic thuần.
import { FRIEND_CODE_ALPHABET, FRIEND_CODE_LENGTH, FRIEND_CODE_PREFIX } from '../config.js';

const CODE_RE = /^[2-9A-HJKMNP-Z]{6}$/;

/** @param {() => number} [rand=Math.random] @returns {string} */
export function generateFriendCode(rand = Math.random) {
  const n = FRIEND_CODE_ALPHABET.length;
  let code = '';
  for (let i = 0; i < FRIEND_CODE_LENGTH; i += 1) {
    const r = Number(rand());
    const idx = Number.isFinite(r) ? Math.min(n - 1, Math.max(0, Math.floor(r * n))) : 0;
    code += FRIEND_CODE_ALPHABET[idx];
  }
  return code;
}

/** @param {string} code @returns {boolean} */
export function isValidFriendCode(code) {
  return typeof code === 'string' && CODE_RE.test(code);
}

/**
 * Chuẩn hóa mã người dùng nhập: bỏ khoảng trắng, chữ hoa, bỏ tiền tố 'VV-' / 'VV ' (chỉ khi
 * có gạch/khoảng trắng sau VV), bỏ '-'.
 * @param {string} input @returns {string|null}
 */
export function normalizeFriendCode(input) {
  if (typeof input !== 'string') return null;
  let s = input.trim().toUpperCase();
  s = s.replace(/^VV[\s-]+/, '');
  s = s.replace(/[\s-]+/g, '');
  return isValidFriendCode(s) ? s : null;
}

/** @param {string} code @returns {string} 'VV-ABC234' */
export function formatFriendCode(code) {
  return `${FRIEND_CODE_PREFIX}${code || ''}`;
}

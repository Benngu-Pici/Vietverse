// Làm sạch, che từ cấm và chọn tin hiển thị (docs/specs/T21.md mục 3). Logic thuần.
import { CHAT_MAX_LEN } from '../config.js';
import { BANNED_ASCII, BANNED_EXACT } from './bannedWords.js';

// Ký tự điều khiển C0/C1 (trừ khoảng trắng thường được gộp riêng) và ký tự định hướng/vô hình.
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤﻿]/g;
const SPACE_RE = /\s+/g;
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;
const COMBINING_RE = /[̀-ͯ]/g;

/** trim, gộp khoảng trắng, bỏ ký tự điều khiển, cắt CHAT_MAX_LEN. @returns {string} có thể '' */
export function sanitizeChatText(text) {
  if (typeof text !== 'string') return '';
  let s = text.normalize('NFC').replace(CONTROL_RE, '').replace(SPACE_RE, ' ').trim();
  if (s.length > CHAT_MAX_LEN) s = s.slice(0, CHAT_MAX_LEN).trimEnd();
  return s;
}

/** Bỏ dấu từng ký tự, giữ nguyên độ dài: 'đ'→'d', ký tự có dấu → chữ gốc, chữ thường. */
export function foldChar(ch) {
  if (ch === 'đ' || ch === 'Đ') return 'd';
  const lower = lowerChar(ch);
  const base = lower.normalize('NFD').replace(COMBINING_RE, '');
  return base.length === 1 ? base : lower;
}

/** Chữ thường một đơn vị, không đổi độ dài. */
function lowerChar(ch) {
  const l = ch.toLowerCase();
  return l.length === ch.length ? l : ch;
}

const isWordChar = (ch) => ch !== undefined && WORD_CHAR_RE.test(ch);

/** Đánh dấu các vị trí khớp nguyên từ `word` trong `hay` vào mảng `mask`. */
function markWord(hay, word, mask) {
  if (!word) return false;
  let found = false;
  let from = 0;
  for (;;) {
    const i = hay.indexOf(word, from);
    if (i < 0) break;
    const end = i + word.length;
    if (!isWordChar(hay[i - 1]) && !isWordChar(hay[end])) {
      for (let k = i; k < end; k += 1) mask[k] = true;
      found = true;
    }
    from = i + 1;
  }
  return found;
}

/**
 * Che từ cấm: mỗi ký tự của từ khớp thay bằng '*'. Khớp nguyên từ (biên là ký tự không phải chữ/số Unicode).
 * @returns {{ text:string, flagged:boolean }}
 */
export function filterChatText(text, lists = { exact: BANNED_EXACT, ascii: BANNED_ASCII }) {
  const src = typeof text === 'string' ? text : '';
  if (!src) return { text: src, flagged: false };
  const chars = src.split('');
  const lower = chars.map(lowerChar).join('');
  const folded = chars.map(foldChar).join('');
  const mask = new Array(src.length).fill(false);
  let flagged = false;
  for (const w of lists?.exact || []) {
    if (markWord(lower, String(w).normalize('NFC').toLowerCase(), mask)) flagged = true;
  }
  for (const w of lists?.ascii || []) {
    if (markWord(folded, String(w).toLowerCase(), mask)) flagged = true;
  }
  if (!flagged) return { text: src, flagged: false };
  const out = chars.map((c, i) => (mask[i] ? '*' : c)).join('');
  return { text: out, flagged: true };
}

/**
 * @param {{from:string, at:number}[]} messages
 * @param {{ blocks?:Record<string,any>, limit?:number }} opt
 * @returns lọc bỏ người bị chặn, sắp theo at tăng, giữ `limit` tin cuối (mặc định 30).
 */
export function selectVisible(messages, opt = {}) {
  const blocks = opt.blocks && typeof opt.blocks === 'object' ? opt.blocks : {};
  const limit = typeof opt.limit === 'number' && opt.limit >= 0 ? Math.floor(opt.limit) : 30;
  const list = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && !blocks[m.from])
    .map((m, i) => ({ m, i }))
    .sort((x, y) => (Number(x.m.at) || 0) - (Number(y.m.at) || 0) || x.i - y.i)
    .map((e) => e.m);
  return limit === 0 ? [] : list.slice(-limit);
}

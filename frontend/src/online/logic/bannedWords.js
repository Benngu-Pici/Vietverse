// Danh sách từ cấm khởi đầu cho chat (docs/specs/T21.md mục 3). Người dùng bổ sung sau (Câu hỏi Q2).

/** Từ cấm có dấu, chữ thường NFC, khớp nguyên từ trên văn bản chữ thường. */
export const BANNED_EXACT = [
  'địt', 'đụ', 'lồn', 'cặc', 'buồi', 'đéo', 'đĩ', 'óc chó',
];

/**
 * Dạng viết tắt/không dấu, khớp nguyên từ trên văn bản đã bỏ dấu.
 * KHÔNG đưa vào đây từ không dấu trùng từ thường (ví dụ 'cac', 'deo', 'lon', 'du').
 */
export const BANNED_ASCII = [
  'dm', 'dcm', 'dmm', 'dkm', 'dmcs', 'vcl', 'vkl', 'vcc', 'clgt', 'cmm', 'cmnr', 'oc cho',
  'fuck', 'fck', 'shit', 'bitch', 'cunt',
];

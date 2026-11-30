/**
 * Vietverse shared learning & matching helpers (ported from vv-learn.js)
 */

export function norm(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function key(s) {
  return norm(s).replace(/ /g, '');
}

export function toArr(v) {
  if (!v) return [];
  if (typeof v === 'string') {
    return v
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return Object.values(v).map(String).filter(Boolean);
}

export function levelInfo(exp) {
  let e = Math.max(0, Math.floor(exp || 0));
  let lv = 1;
  let need = 100;
  while (e >= need) {
    e -= need;
    lv++;
    need = 100 + 50 * (lv - 1);
  }
  return { level: lv, cur: e, need, pct: Math.round((e / need) * 100) };
}

export function relatedScore(a, b) {
  const set = (arr) => new Set(toArr(arr).map(norm));
  const ta = set(a.tags);
  const tb = set(b.tags);
  const setP = (arr) => new Set(toArr(arr).map(key));
  const pa = setP(a.provinces);
  const pb = setP(b.provinces);
  let s = 0;
  ta.forEach((t) => {
    if (tb.has(t)) s += 2;
  });
  pa.forEach((p) => {
    if (pb.has(p)) s += 3;
  });
  return s;
}

export function matchScore(target, q) {
  const tt = new Set(toArr(target.tags).map(norm));
  const tp = new Set(toArr(target.provinces).map(key));
  const text = ' ' + norm(target.text || '') + ' ';
  let s = 0;
  toArr(q.provinces).forEach((p) => {
    const k = key(p);
    if (!k) return;
    if (tp.has(k)) s += 3;
    else if (text.includes(' ' + norm(p) + ' ')) s += 1;
  });
  toArr(q.tags).forEach((t) => {
    const k = norm(t);
    if (!k) return;
    if (tt.has(k)) s += 2;
    else if (text.includes(' ' + k + ' ')) s += 1;
  });
  return s;
}

export function findRelated(target, items, limit = 6) {
  return items
    .map((item) => ({ item, score: relatedScore(target, item) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}

export function learnUrl(route, meta) {
  const q = [];
  const tags = toArr(meta && meta.tags);
  const prov = toArr(meta && meta.provinces);
  if (tags.length) q.push('tags=' + encodeURIComponent(tags.join(',')));
  if (prov.length) q.push('province=' + encodeURIComponent(prov.join(',')));
  return route + (q.length ? '?' + q.join('&') : '');
}

export function readQuery(search = window.location.search) {
  const p = new URLSearchParams(search);
  return { tags: toArr(p.get('tags')), provinces: toArr(p.get('province')) };
}

export const VV = {
  norm,
  key,
  toArr,
  levelInfo,
  relatedScore,
  matchScore,
  findRelated,
  learnUrl,
  readQuery,
};

export default VV;

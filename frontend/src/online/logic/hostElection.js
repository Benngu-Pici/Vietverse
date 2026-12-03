// Bầu chủ phòng (docs/specs/T22.md mục 3). Logic thuần.
import { PLAYER_STALE_MS } from '../config.js';

/**
 * @param {Record<string,{j:number, at:number}>} players
 * @param {{ now:number, staleMs?:number }} opt
 * @returns {string|null} uid có j nhỏ nhất trong số không treo; hòa thì uid nhỏ hơn theo so sánh chuỗi
 */
export function electHost(players, opt = {}) {
  if (!players || typeof players !== 'object') return null;
  const staleMs = opt.staleMs ?? PLAYER_STALE_MS;
  const now = Number(opt.now) || 0;
  let best = null;
  let bestJ = Infinity;
  for (const [uid, p] of Object.entries(players)) {
    if (!p || typeof p !== 'object') continue;
    if (now - (Number(p.at) || 0) > staleMs) continue;
    const j = Number.isFinite(p.j) ? p.j : Infinity;
    if (best === null || j < bestJ || (j === bestJ && uid < best)) {
      best = uid;
      bestJ = j;
    }
  }
  return best;
}

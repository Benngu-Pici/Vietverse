// Pure viewport math & POI catalog for the Google Maps-style interactive archipelago map.
// Shared by MinimapHud.jsx, WorldMapModal.jsx, and unit tests.

import {
  BRIDGES,
  BUILDINGS_V2,
  MIST_BARRIER,
  MOORING_V2,
  REGIONS,
  SEA_FLOOR,
  WATER_LEVEL,
  WORLD_HALF,
  WORLD_SIZE,
  terrainHeight,
} from '../world/terrain.js';
import { TREASURES, treasureIsVisible } from '../content/treasures.js';
import { LIGHTHOUSE, STONE_LANTERNS } from '../world/puzzleActivity.js';
import { getNpcAnchor } from '../content/npcAnchors.js';

export const MAP_MIN_ZOOM = 0.85;
export const MAP_MAX_ZOOM = 4.5;
export const MAP_DEFAULT_ZOOM = 1.15;

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Clamp viewport center (world meters) & zoom within safe archipelago bounds. */
export function clampViewport(view) {
  const zoom = clamp(Number.isFinite(view.zoom) ? view.zoom : MAP_DEFAULT_ZOOM, MAP_MIN_ZOOM, MAP_MAX_ZOOM);
  // Allow panning smoothly across the 140x140m world with gentle margin when zoomed in
  const limit = WORLD_HALF * 0.92;
  return {
    cx: clamp(Number.isFinite(view.cx) ? view.cx : 0, -limit, limit),
    cz: clamp(Number.isFinite(view.cz) ? view.cz : 0, -limit, limit),
    zoom,
  };
}

/** Pixels per world meter for a given canvas box & zoom level. */
export function pixelsPerMeter(width, height, zoom) {
  const base = Math.min(Math.max(1, width), Math.max(1, height));
  return (base / WORLD_SIZE) * zoom;
}

/** Convert world coordinates (wx, wz) -> canvas CSS pixel coordinates (sx, sy). */
export function worldToScreen(wx, wz, view, width, height) {
  const ppm = pixelsPerMeter(width, height, view.zoom);
  return {
    x: width * 0.5 + (wx - view.cx) * ppm,
    y: height * 0.5 + (wz - view.cz) * ppm,
  };
}

/** Convert canvas CSS pixel coordinates (sx, sy) -> world coordinates (wx, wz). */
export function screenToWorld(sx, sy, view, width, height) {
  const ppm = pixelsPerMeter(width, height, view.zoom);
  return {
    x: view.cx + (sx - width * 0.5) / ppm,
    z: view.cz + (sy - height * 0.5) / ppm,
  };
}

/** Pan viewport by screen pixel delta (dx, dy). */
export function panViewport(view, dx, dy, width, height) {
  const ppm = pixelsPerMeter(width, height, view.zoom);
  return clampViewport({
    cx: view.cx - dx / ppm,
    cz: view.cz - dy / ppm,
    zoom: view.zoom,
  });
}

/** Zoom viewport smoothly while keeping the world point under (anchorX, anchorY) fixed. */
export function zoomViewportAt(view, factor, anchorX, anchorY, width, height) {
  const nextZoom = clamp(view.zoom * factor, MAP_MIN_ZOOM, MAP_MAX_ZOOM);
  if (Math.abs(nextZoom - view.zoom) < 1e-4) return view;
  const before = screenToWorld(anchorX, anchorY, view, width, height);
  const nextPpm = pixelsPerMeter(width, height, nextZoom);
  const cx = before.x - (anchorX - width * 0.5) / nextPpm;
  const cz = before.z - (anchorY - height * 0.5) / nextPpm;
  return clampViewport({ cx, cz, zoom: nextZoom });
}

/** Level-of-detail tier based on zoom so labels never clutter the map. */
export function mapDetailTier(zoom) {
  if (zoom >= 2.15) return 'street';
  if (zoom >= 1.35) return 'district';
  return 'overview';
}

export function distanceMeters(ax, az, bx, bz) {
  return Math.hypot((bx ?? 0) - (ax ?? 0), (bz ?? 0) - (az ?? 0));
}

const LANDMARK_META = {
  press_house: {
    name: 'Xưởng In Vietverse',
    subtitle: 'Bàn Triện Rồng Vàng & In Thẻ Bản Sắc',
    category: 'landmark',
  },
  village_shop: {
    name: 'Sạp Làng Bến',
    subtitle: 'Trang phục truyền thống & phụ kiện Rồng Hồng',
    category: 'landmark',
  },
  lighthouse_tower: {
    name: 'Hải Đăng Đông',
    subtitle: 'Ngọn hải đăng quét ánh sáng xuyên vịnh',
    category: 'landmark',
  },
  mist_shrine_hall: {
    name: 'Miếu Cổ Rồng Lạc Hồng',
    subtitle: 'Nơi thỉnh Mảnh Ấn 7 · Phố cổ Hội An',
    category: 'landmark',
  },
};

const EXTRA_LANDMARKS = [
  {
    id: 'plaza_drum',
    region: 'lang',
    x: 0,
    z: -2,
    name: 'Quảng Trường Trống Đồng',
    subtitle: 'Trống Đồng Cộng Hưởng & Hốc đặt 7 Mảnh Ấn Di Sản',
    category: 'landmark',
  },
  {
    id: 'village_mooring',
    region: 'lang',
    x: MOORING_V2.x,
    z: MOORING_V2.z,
    name: 'Bến Thuyền Nan',
    subtitle: 'Lên thuyền chèo qua 5 vùng quần đảo & câu cá',
    category: 'landmark',
  },
  {
    id: 'boat_race_start',
    region: 'cho-noi',
    x: 12.4,
    z: 33.2,
    name: 'Đường Đua Thuyền Hoa Đăng',
    subtitle: 'Chèo vượt cổng hoa đăng trong 45 giây',
    category: 'activity',
  },
  {
    id: 'stone_lanterns',
    region: 'doi-truc',
    x: STONE_LANTERNS[0].x,
    z: STONE_LANTERNS[0].z,
    name: '3 Trụ Đèn Đá Cổ Thành',
    subtitle: 'Thắp đèn ban đêm theo thứ tự 1010 → 1054 → 2010',
    category: 'activity',
  },
];

/** Build unified interactive POI list from terrain, NPCs, treasures & progress. */
export function buildMapPois({ npcs = [], progress = {}, mistUnlocked = false }) {
  const pois = [];
  const printed = progress?.printed || {};
  const solved = progress?.solved || {};
  const treasuresFound = progress?.treasuresFound || {};

  // 1. Landmarks & buildings
  for (const b of BUILDINGS_V2) {
    const meta = LANDMARK_META[b.id];
    if (!meta) continue;
    const locked = b.region === 'dao-suong-mu' && !mistUnlocked;
    pois.push({
      id: `lm:${b.id}`,
      x: b.x,
      z: b.z,
      region: b.region,
      name: meta.name,
      subtitle: locked ? 'Ẩn sau rào Sương Lãng Quên' : meta.subtitle,
      category: meta.category,
      locked,
      done: b.id === 'lighthouse_tower' ? Boolean(progress?.lighthouseLit) : false,
    });
  }

  for (const lm of EXTRA_LANDMARKS) {
    pois.push({
      id: `lm:${lm.id}`,
      ...lm,
      locked: false,
      done: lm.id === 'stone_lanterns' ? Boolean(progress?.puzzleSteps?.stoneReward) : false,
    });
  }

  // 2. NPCs
  for (const npc of npcs) {
    const anchor = getNpcAnchor(npc.anchorId, 'v2');
    if (!anchor) continue;
    const locked = anchor.region === 'dao-suong-mu' && !mistUnlocked;
    const done = npc.chapterId ? Boolean(printed[npc.chapterId]) : Boolean(solved[npc.id]);
    pois.push({
      id: `npc:${npc.id}`,
      x: anchor.x,
      z: anchor.z,
      region: anchor.region,
      name: npc.name || npc.id,
      subtitle: npc.role || anchor.label || 'Nhân vật kể chuyện',
      category: 'npc',
      done,
      locked,
    });
  }

  // 3. Visible treasures
  for (const t of TREASURES) {
    if (!treasureIsVisible(t, progress)) continue;
    const locked = t.region === 'dao-suong-mu' && !mistUnlocked;
    const done = Boolean(treasuresFound[t.id]);
    pois.push({
      id: `tr:${t.id}`,
      x: t.x,
      z: t.z,
      region: t.region,
      name: t.name,
      subtitle: done ? 'Đã tìm thấy kho báu này' : t.type === 'heritage' ? 'Đại Rương Di Sản' : 'Gò kho báu trên đảo',
      category: 'treasure',
      done,
      locked,
    });
  }

  return pois;
}

/** Generate a crisp high-resolution offscreen canvas of the 5-island archipelago terrain. */
export function buildTerrainTextureCanvas(res = 420, palette = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = res;
  canvas.height = res;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(res, res);
  const data = img.data;
  const landMask = new Uint8Array(res * res);
  const tierMask = new Uint8Array(res * res);

  for (let py = 0; py < res; py++) {
    const wz = ((py + 0.5) / res) * WORLD_SIZE - WORLD_HALF;
    for (let px = 0; px < res; px++) {
      const wx = ((px + 0.5) / res) * WORLD_SIZE - WORLD_HALF;
      const h = terrainHeight(wx, wz);
      const idx = py * res + px;
      const o = idx * 4;

      if (h > WATER_LEVEL) {
        landMask[idx] = 1;
        const elev = clamp((h - 0.1) / 4.4, 0, 1);
        tierMask[idx] = Math.min(4, Math.floor(elev * 4.5));
        // Warm Dó paper topography getting gently richer with altitude
        data[o] = Math.round(246 - elev * 36);
        data[o + 1] = Math.round(238 - elev * 34);
        data[o + 2] = Math.round(217 - elev * 42);
        data[o + 3] = 255;
      } else {
        // Ink-wash jade/celadon water with gentle depth contour bands
        const shallow = clamp((h - SEA_FLOOR) / (WATER_LEVEL - SEA_FLOOR), 0, 1);
        const band = shallow > 0.72 ? 12 : shallow > 0.42 ? 5 : 0;
        data[o] = Math.round(196 + shallow * 26 + band * 0.6);
        data[o + 1] = Math.round(213 + shallow * 18 + band * 0.4);
        data[o + 2] = Math.round(207 + shallow * 14 + band * 0.3);
        data[o + 3] = 255;
      }
    }
  }

  // Crisp ink shoreline & subtle elevation contour lines (cartographic style)
  for (let py = 1; py < res - 1; py++) {
    for (let px = 1; px < res - 1; px++) {
      const idx = py * res + px;
      if (!landMask[idx]) continue;
      const isShore =
        !landMask[idx - 1] ||
        !landMask[idx + 1] ||
        !landMask[idx - res] ||
        !landMask[idx + res];
      if (isShore) {
        const o = idx * 4;
        data[o] = 74;
        data[o + 1] = 58;
        data[o + 2] = 52;
        continue;
      }
      const t = tierMask[idx];
      if (
        t > 0 &&
        (tierMask[idx - 1] < t || tierMask[idx + 1] < t || tierMask[idx - res] < t || tierMask[idx + res] < t)
      ) {
        const o = idx * 4;
        data[o] = Math.max(0, data[o] - 20);
        data[o + 1] = Math.max(0, data[o + 1] - 20);
        data[o + 2] = Math.max(0, data[o + 2] - 22);
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  // Subtle nautical rhumb grid
  ctx.save();
  ctx.strokeStyle = 'rgba(156, 122, 60, 0.14)';
  ctx.lineWidth = Math.max(1, res / 420);
  const step = res / 7;
  for (let i = 1; i < 7; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, res);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(res, p);
    ctx.stroke();
  }
  ctx.restore();

  // Bridges (Cầu Vòm Cao & cầu sàn)
  const coord = (v) => ((v + WORLD_HALF) / WORLD_SIZE) * res;
  ctx.save();
  ctx.lineCap = 'round';
  for (const bridge of BRIDGES) {
    ctx.strokeStyle = palette.paper || '#FAF7F0';
    ctx.lineWidth = (bridge.type === 'arch' ? 4.4 : 3.2) * (res / 280);
    ctx.beginPath();
    ctx.moveTo(coord(bridge.x0), coord(bridge.z0));
    ctx.lineTo(coord(bridge.x1), coord(bridge.z1));
    ctx.stroke();

    ctx.strokeStyle = palette.woodInk || '#52433D';
    ctx.lineWidth = (bridge.type === 'arch' ? 2.6 : 1.8) * (res / 280);
    ctx.beginPath();
    ctx.moveTo(coord(bridge.x0), coord(bridge.z0));
    ctx.lineTo(coord(bridge.x1), coord(bridge.z1));
    ctx.stroke();
  }
  ctx.restore();

  return canvas;
}

export { BRIDGES, MIST_BARRIER, REGIONS, WORLD_HALF, WORLD_SIZE, LIGHTHOUSE };

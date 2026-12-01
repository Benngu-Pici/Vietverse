import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getNpcAnchor } from '../content/npcAnchors';
import {
  BRIDGES,
  MIST_BARRIER,
  REGIONS,
  WORLD_HALF,
  WORLD_SIZE,
  terrainHeight,
} from '../world/terrain';

const MAP_RES = 160;
const GRID_STEP = 1; // 160x160 offscreen cache (~25k samples, built once)

function worldToMap(x, z, size = MAP_RES) {
  return [
    ((x + WORLD_HALF) / WORLD_SIZE) * size,
    ((z + WORLD_HALF) / WORLD_SIZE) * size,
  ];
}

// Pre-render giấy dó & mực tàu base map once offscreen
function buildBaseMapCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_RES;
  canvas.height = MAP_RES;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(MAP_RES, MAP_RES);
  const data = img.data;
  const landMask = new Uint8Array(MAP_RES * MAP_RES);

  for (let py = 0; py < MAP_RES; py += GRID_STEP) {
    const wz = ((py + 0.5) / MAP_RES) * WORLD_SIZE - WORLD_HALF;
    for (let px = 0; px < MAP_RES; px += GRID_STEP) {
      const wx = ((px + 0.5) / MAP_RES) * WORLD_SIZE - WORLD_HALF;
      const h = terrainHeight(wx, wz);
      const idx = py * MAP_RES + px;
      const o = idx * 4;

      if (h > 0.08) {
        landMask[idx] = 1;
        // Giấy dó tones darkening gently with elevation (Đồi Trúc 3 tiers)
        const elev = Math.min(1, Math.max(0, (h - 0.1) / 4.4));
        data[o] = Math.round(244 - elev * 34);
        data[o + 1] = Math.round(236 - elev * 32);
        data[o + 2] = Math.round(214 - elev * 38);
        data[o + 3] = 255;
      } else {
        // Soft ink-wash jade water
        const shallow = Math.min(1, Math.max(0, (h + 1.45) / 1.53));
        data[o] = Math.round(207 + shallow * 24);
        data[o + 1] = Math.round(221 + shallow * 16);
        data[o + 2] = Math.round(215 + shallow * 11);
        data[o + 3] = 255;
      }
    }
  }

  // Crisp ink shoreline contour around the 5 islands
  for (let py = 1; py < MAP_RES - 1; py++) {
    for (let px = 1; px < MAP_RES - 1; px++) {
      const idx = py * MAP_RES + px;
      if (!landMask[idx]) continue;
      if (
        !landMask[idx - 1] ||
        !landMask[idx + 1] ||
        !landMask[idx - MAP_RES] ||
        !landMask[idx + MAP_RES]
      ) {
        const o = idx * 4;
        data[o] = 82;
        data[o + 1] = 67;
        data[o + 2] = 61;
        data[o + 3] = 225;
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  // Bridges (Cầu Vòm Cao & cầu sàn gỗ)
  ctx.save();
  ctx.strokeStyle = '#8b5d3b';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const b of BRIDGES) {
    const [x0, y0] = worldToMap(b.x0, b.z0);
    const [x1, y1] = worldToMap(b.x1, b.z1);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle region labels
  ctx.save();
  ctx.font = '600 8.5px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(28, 21, 19, 0.72)';
  for (const reg of REGIONS) {
    const [cx, cy] = worldToMap(reg.center.x, reg.center.z);
    ctx.fillText(reg.shortName, cx, cy);
  }
  ctx.restore();

  return canvas;
}

export default function MinimapHud({ mapStateRef, npcs = [], progress, mistUnlocked = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const canvasRef = useRef(null);
  const baseMap = useMemo(buildBaseMapCanvas, []);

  const npcPins = useMemo(() => {
    return npcs
      .map((npc) => {
        const anchor = getNpcAnchor(npc.anchorId, 'v2');
        if (!anchor) return null;
        const key = npc.chapterId || npc.id;
        const done = npc.chapterId
          ? Boolean(progress?.printed?.[key])
          : Boolean(progress?.solved?.[key]);
        const [mx, my] = worldToMap(anchor.x, anchor.z);
        return { id: npc.id, mx, my, done };
      })
      .filter(Boolean);
  }, [npcs, progress?.printed, progress?.solved]);

  useEffect(() => {
    if (collapsed) return undefined;
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      const ms = mapStateRef?.current;
      if (canvas && ms) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, MAP_RES, MAP_RES);
        ctx.drawImage(baseMap, 0, 0);

        // Mist barrier ring on Đảo Sương Mù while locked
        if (!mistUnlocked) {
          const [mx, my] = worldToMap(MIST_BARRIER.cx, MIST_BARRIER.cz);
          const rx = (MIST_BARRIER.rx / WORLD_SIZE) * MAP_RES;
          const rz = (MIST_BARRIER.rz / WORLD_SIZE) * MAP_RES;
          ctx.save();
          ctx.fillStyle = 'rgba(245, 239, 228, 0.56)';
          ctx.strokeStyle = 'rgba(142, 25, 27, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.ellipse(mx, my, rx, rz, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Boat marker (bronze diamond)
        const [bx, by] = worldToMap(ms.boatX, ms.boatZ);
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = '#9c7a3c';
        ctx.strokeStyle = '#faf7f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -3.5);
        ctx.lineTo(3, 0);
        ctx.lineTo(0, 3.5);
        ctx.lineTo(-3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // NPC dots
        for (const pin of npcPins) {
          ctx.beginPath();
          ctx.arc(pin.mx, pin.my, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = pin.done ? '#235c47' : '#9c7a3c';
          ctx.fill();
          ctx.lineWidth = 0.9;
          ctx.strokeStyle = '#faf7f0';
          ctx.stroke();
        }

        // Player arrow (lacquer red)
        const [px, py] = worldToMap(ms.x, ms.z);
        const angle = Math.atan2(Math.cos(ms.facing), Math.sin(ms.facing));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = '#8e191b';
        ctx.strokeStyle = '#faf7f0';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(5.8, 0);
        ctx.lineTo(-3.6, -3.6);
        ctx.lineTo(-1.8, 0);
        ctx.lineTo(-3.6, 3.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [collapsed, baseMap, mapStateRef, npcPins, mistUnlocked]);

  return (
    <aside
      className={`harbor-minimap${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Bản đồ nhỏ Quần Đảo Bến Vạn Sắc"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="harbor-minimap-bar">
        <span className="harbor-minimap-title">Bản đồ</span>
        <button
          type="button"
          className="harbor-minimap-toggle"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          title={collapsed ? 'Mở bản đồ nhỏ' : 'Thu gọn bản đồ nhỏ'}
        >
          {collapsed ? '+' : '−'}
        </button>
      </div>
      {!collapsed && (
        <div className="harbor-minimap-frame">
          <span className="harbor-minimap-north" aria-hidden="true">B</span>
          <canvas ref={canvasRef} width={MAP_RES} height={MAP_RES} />
        </div>
      )}
    </aside>
  );
}

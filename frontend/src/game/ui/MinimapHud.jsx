import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { mistProgressText } from '../content/chapters';
import { getNpcAnchor } from '../content/npcAnchors';
import {
  BRIDGES,
  MIST_BARRIER,
  REGIONS,
  SEA_FLOOR,
  WATER_LEVEL,
  WORLD_HALF,
  WORLD_SIZE,
  terrainHeight,
} from '../world/terrain';

const MAP_RES = 160;
const POSITION_STEP = 0.1;
const HEADING_STEP = 0.02;
// T33 · chấm đồng đội: son Sơn Mài viền giấy dó, bán kính 4 px + chữ cái đầu.
const TEAMMATE_FILL = '#8E191B';
const TEAMMATE_RING = '#FAF7F0';
const TEAMMATE_RADIUS = 4;
const LABEL_OFFSETS = {
  lang: -19,
  'doi-truc': -5,
  'hai-dang': -15,
  'cho-noi': 16,
  'dao-suong-mu': 20,
};

function mapCoordinate(value) {
  return ((value + WORLD_HALF) / WORLD_SIZE) * MAP_RES;
}

function buildBaseMapCanvas(woodInk) {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_RES;
  canvas.height = MAP_RES;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(MAP_RES, MAP_RES);
  const data = img.data;
  const landMask = new Uint8Array(MAP_RES * MAP_RES);

  for (let py = 0; py < MAP_RES; py++) {
    const wz = ((py + 0.5) / MAP_RES) * WORLD_SIZE - WORLD_HALF;
    for (let px = 0; px < MAP_RES; px++) {
      const wx = ((px + 0.5) / MAP_RES) * WORLD_SIZE - WORLD_HALF;
      const h = terrainHeight(wx, wz);
      const idx = py * MAP_RES + px;
      const o = idx * 4;

      if (h > WATER_LEVEL) {
        landMask[idx] = 1;
        // Giấy dó tones darkening gently with elevation (Đồi Trúc 3 tiers)
        const elev = Math.min(1, Math.max(0, (h - 0.1) / 4.4));
        data[o] = Math.round(244 - elev * 34);
        data[o + 1] = Math.round(236 - elev * 32);
        data[o + 2] = Math.round(214 - elev * 38);
        data[o + 3] = 255;
      } else {
        // Soft ink-wash jade water
        const shallow = Math.min(1, Math.max(0, (h - SEA_FLOOR) / (WATER_LEVEL - SEA_FLOOR)));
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
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  // Bridges (Cầu Vòm Cao & cầu sàn gỗ)
  ctx.strokeStyle = woodInk;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (const bridge of BRIDGES) {
    ctx.beginPath();
    ctx.moveTo(mapCoordinate(bridge.x0), mapCoordinate(bridge.z0));
    ctx.lineTo(mapCoordinate(bridge.x1), mapCoordinate(bridge.z1));
    ctx.stroke();
  }

  return canvas;
}

export default function MinimapHud({ mapStateRef, npcs = [], progress, mistUnlocked = false, teammatesRef = null, goalPin = null }) {
  const [collapsed, setCollapsed] = useState(false);
  const mapId = useId();
  const canvasRef = useRef(null);
  const baseMapRef = useRef(null);
  const { printed, solved } = progress ?? {};

  const npcPins = useMemo(() => npcs.flatMap((npc) => {
    const anchor = getNpcAnchor(npc.anchorId, 'v2');
    if (!anchor) return [];
    return [{
      x: mapCoordinate(anchor.x),
      y: mapCoordinate(anchor.z),
      done: npc.chapterId ? Boolean(printed?.[npc.chapterId]) : Boolean(solved?.[npc.id]),
    }];
  }), [npcs, printed, solved]);

  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(canvas);
    const paper = styles.getPropertyValue('--vv-paper-light').trim();
    const lacquer = styles.getPropertyValue('--vv-lacquer').trim();
    const ink = styles.getPropertyValue('--vv-ink').trim();
    const bronze = styles.getPropertyValue('--vv-bronze').trim();
    const jade = styles.getPropertyValue('--vv-jade').trim();
    const labelFont = `600 9px ${styles.getPropertyValue('--vv-font-sans').trim()}`;
    baseMapRef.current ??= buildBaseMapCanvas(styles.getPropertyValue('--vv-ink-secondary').trim());
    const baseMap = baseMapRef.current;
    if (!baseMap) return;

    const backdrop = document.createElement('canvas');
    backdrop.width = MAP_RES;
    backdrop.height = MAP_RES;
    const atlas = backdrop.getContext('2d');
    if (!atlas) return;

    function drawBackdrop() {
      atlas.drawImage(baseMap, 0, 0);
      if (!mistUnlocked) {
        atlas.save();
        atlas.beginPath();
        atlas.ellipse(
          mapCoordinate(MIST_BARRIER.cx), mapCoordinate(MIST_BARRIER.cz),
          MIST_BARRIER.rx * MAP_RES / WORLD_SIZE, MIST_BARRIER.rz * MAP_RES / WORLD_SIZE,
          0, 0, Math.PI * 2,
        );
        atlas.globalAlpha = 0.6;
        atlas.fillStyle = paper;
        atlas.fill();
        atlas.strokeStyle = lacquer;
        atlas.lineWidth = 1.4;
        atlas.setLineDash([3, 3]);
        atlas.stroke();
        atlas.restore();
      }

      atlas.font = labelFont;
      atlas.textAlign = 'center';
      atlas.textBaseline = 'middle';
      atlas.lineJoin = 'round';
      atlas.lineWidth = 2;
      atlas.strokeStyle = paper;
      atlas.fillStyle = ink;
      for (const region of REGIONS) {
        const name = region.shortName;
        const margin = atlas.measureText(name).width / 2 + 3;
        const x = Math.max(margin, Math.min(MAP_RES - margin, mapCoordinate(region.center.x)));
        const y = mapCoordinate(region.center.z) + LABEL_OFFSETS[region.id];
        atlas.strokeText(name, x, y);
        atlas.fillText(name, x, y);
      }

      for (const pin of npcPins) {
        atlas.beginPath();
        atlas.arc(pin.x, pin.y, 2.7, 0, Math.PI * 2);
        atlas.fillStyle = pin.done ? jade : ink;
        atlas.fill();
        atlas.lineWidth = 1;
        atlas.stroke();
      }
    }

    let previous = null;
    let previousDots = null; // tham chiếu mảng teammateDots đã vẽ (GameRoute thay mảng mới tối đa 4 lần/giây)
    let rafId;
    let disposed = false;
    const dotFont = `700 7px ${styles.getPropertyValue('--vv-font-sans').trim()}`;
    drawBackdrop();
    if (document.fonts?.status === 'loading') {
      document.fonts.ready.then(() => {
        if (disposed) return;
        drawBackdrop();
        previous = null;
      });
    }

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const map = mapStateRef.current;
      const dots = teammatesRef?.current ?? null;
      if (previous && previous.aboard === map.aboard && dots === previousDots &&
        Math.abs(previous.x - map.x) < POSITION_STEP && Math.abs(previous.z - map.z) < POSITION_STEP &&
        Math.abs(previous.boatX - map.boatX) < POSITION_STEP && Math.abs(previous.boatZ - map.boatZ) < POSITION_STEP &&
        Math.abs(previous.facing - map.facing) < HEADING_STEP) return;

      previous = Object.assign(previous ?? {}, map);
      previousDots = dots;
      ctx.drawImage(backdrop, 0, 0);

      if (Number.isFinite(goalPin?.x) && Number.isFinite(goalPin?.z)) {
        const x = mapCoordinate(goalPin.x);
        const y = mapCoordinate(goalPin.z);
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x + 5, y);
        ctx.lineTo(x, y + 5);
        ctx.lineTo(x - 5, y);
        ctx.closePath();
        ctx.fillStyle = lacquer;
        ctx.strokeStyle = paper;
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
      }

      // T33 · đồng đội cùng phòng (vẽ dưới mũi tên của mình). Không có đội → mảng rỗng/null, không vẽ gì.
      if (dots && dots.length) {
        ctx.save();
        ctx.font = dotFont;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < dots.length; i += 1) {
          const d = dots[i];
          const px = mapCoordinate(d.x);
          const py = mapCoordinate(d.z);
          ctx.beginPath();
          ctx.arc(px, py, TEAMMATE_RADIUS, 0, Math.PI * 2);
          ctx.fillStyle = TEAMMATE_FILL;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = TEAMMATE_RING;
          ctx.stroke();
          ctx.fillStyle = TEAMMATE_RING;
          ctx.fillText(d.initial || '', px, py + 0.5);
        }
        ctx.restore();
      }

      // Keep the boat symbol visible around the player's arrow when they share a position.
      ctx.save();
      ctx.translate(mapCoordinate(map.boatX), mapCoordinate(map.boatZ));
      ctx.fillStyle = bronze;
      ctx.strokeStyle = paper;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (map.aboard) {
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      } else {
        ctx.moveTo(0, -4.2);
        ctx.lineTo(3.6, 0);
        ctx.lineTo(0, 4.2);
        ctx.lineTo(-3.6, 0);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(mapCoordinate(map.x), mapCoordinate(map.z));
      // World yaw 0 faces +Z (south). On the map +X goes right and +Z goes down.
      ctx.rotate(Math.PI / 2 - map.facing);
      ctx.fillStyle = lacquer;
      ctx.strokeStyle = paper;
      ctx.lineWidth = 1.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(5.8, 0);
      ctx.lineTo(-3.6, -3.6);
      ctx.lineTo(-1.8, 0);
      ctx.lineTo(-3.6, 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    draw();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [collapsed, mapStateRef, npcPins, mistUnlocked, teammatesRef, goalPin]);

  return (
    <aside
      className="harbor-minimap"
      aria-label="Bản đồ nhỏ Quần Đảo Bến Vạn Sắc"
    >
      <button
        type="button"
        className="harbor-minimap-toggle"
        title={mistUnlocked ? 'Đảo Sương Mù đã mở' : mistProgressText(progress)}
        onClick={() => setCollapsed((wasCollapsed) => !wasCollapsed)}
        aria-expanded={!collapsed}
        aria-controls={mapId}
      >
        Bản đồ <span aria-hidden="true">{collapsed ? '+' : '−'}</span>
      </button>
      <div className="harbor-minimap-frame" id={mapId} hidden={collapsed}>
        <canvas
          ref={canvasRef}
          data-goal-pin={goalPin?.id || goalPin?.event}
          width={MAP_RES}
          height={MAP_RES}
          role="img"
          aria-label={`${mistUnlocked
            ? 'Bản đồ năm đảo hướng Bắc, có vị trí nhân vật, thuyền nan và các trạm NPC.'
            : `Bản đồ năm đảo hướng Bắc, có vị trí nhân vật, thuyền nan và rào Sương Lãng Quên. ${mistProgressText(progress)}.`}${goalPin ? ` Ghim: ${goalPin.title}` : ''}`}
        />
        <div className="harbor-minimap-compass" aria-hidden="true">
          <span className="is-north">B</span>
          <span className="is-west">T</span>
          <span className="is-needle" />
          <span className="is-east">Đ</span>
          <span className="is-south">N</span>
        </div>
      </div>
    </aside>
  );
}

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { mistProgressText } from '../content/chapters';
import { getNpcAnchor } from '../content/npcAnchors';
import {
  MIST_BARRIER,
  REGIONS,
  WORLD_HALF,
  WORLD_SIZE,
  buildTerrainTextureCanvas,
  clampViewport,
  worldToScreen,
} from './mapViewport';

const MAP_RES = 200;
const POSITION_STEP = 0.08;
const HEADING_STEP = 0.02;
const TEAMMATE_FILL = '#8E191B';
const TEAMMATE_RING = '#FAF7F0';
const TEAMMATE_RADIUS = 4.5;
const LABEL_OFFSETS = {
  lang: -16,
  'doi-truc': -4,
  'hai-dang': -14,
  'cho-noi': 15,
  'dao-suong-mu': 18,
};
const MINI_ZOOM_LEVELS = [1.0, 1.65, 2.45];

export default function MinimapHud({
  mapStateRef,
  npcs = [],
  progress,
  mistUnlocked = false,
  teammatesRef = null,
  goalPin = null,
  region = 'Làng Bến',
  onExpand,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [zoomIdx, setZoomIdx] = useState(0);
  const mapId = useId();
  const canvasRef = useRef(null);
  const baseMapRef = useRef(null);
  const zoomRef = useRef(MINI_ZOOM_LEVELS[0]);
  zoomRef.current = MINI_ZOOM_LEVELS[zoomIdx];
  const { printed, solved } = progress ?? {};

  const npcPins = useMemo(() => npcs.flatMap((npc) => {
    const anchor = getNpcAnchor(npc.anchorId, 'v2');
    if (!anchor) return [];
    return [{
      x: anchor.x,
      z: anchor.z,
      done: npc.chapterId ? Boolean(printed?.[npc.chapterId]) : Boolean(solved?.[npc.id]),
    }];
  }), [npcs, printed, solved]);

  useEffect(() => {
    if (collapsed) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const styles = getComputedStyle(canvas);
    const paper = styles.getPropertyValue('--vv-paper-light').trim() || '#FAF7F0';
    const lacquer = styles.getPropertyValue('--vv-lacquer').trim() || '#8E191B';
    const ink = styles.getPropertyValue('--vv-ink').trim() || '#1C1513';
    const woodInk = styles.getPropertyValue('--vv-ink-secondary').trim() || '#52433D';
    const bronze = styles.getPropertyValue('--vv-bronze').trim() || '#9C7A3C';
    const jade = styles.getPropertyValue('--vv-jade').trim() || '#235C47';
    const sansFont = styles.getPropertyValue('--vv-font-sans').trim() || 'system-ui, sans-serif';
    const labelFont = `600 10px ${sansFont}`;
    const dotFont = `700 8px ${sansFont}`;

    baseMapRef.current ??= buildTerrainTextureCanvas(280, { paper, woodInk });
    const baseMap = baseMapRef.current;
    if (!baseMap) return undefined;

    let previous = null;
    let previousDots = null;
    let previousZoom = null;
    let rafId;
    let disposed = false;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const map = mapStateRef.current;
      const dots = teammatesRef?.current ?? null;
      const zoom = zoomRef.current;

      if (
        previous &&
        previousZoom === zoom &&
        previous.aboard === map.aboard &&
        dots === previousDots &&
        Math.abs(previous.x - map.x) < POSITION_STEP &&
        Math.abs(previous.z - map.z) < POSITION_STEP &&
        Math.abs(previous.boatX - map.boatX) < POSITION_STEP &&
        Math.abs(previous.boatZ - map.boatZ) < POSITION_STEP &&
        Math.abs(previous.facing - map.facing) < HEADING_STEP
      ) {
        return;
      }

      previous = Object.assign(previous ?? {}, map);
      previousDots = dots;
      previousZoom = zoom;

      // Dynamic camera: overview at 1x, smoothly follows player when zoomed in!
      const followBlend = zoom <= 1.05 ? 0 : 1;
      const view = clampViewport({
        cx: map.x * followBlend,
        cz: map.z * followBlend,
        zoom,
      });
      const ppm = (MAP_RES / WORLD_SIZE) * view.zoom;

      ctx.clearRect(0, 0, MAP_RES, MAP_RES);
      ctx.fillStyle = '#c4d5cf';
      ctx.fillRect(0, 0, MAP_RES, MAP_RES);

      const tl = worldToScreen(-WORLD_HALF, -WORLD_HALF, view, MAP_RES, MAP_RES);
      const mapPx = WORLD_SIZE * ppm;
      ctx.drawImage(baseMap, tl.x, tl.y, mapPx, mapPx);

      // Mist barrier when locked
      if (!mistUnlocked) {
        const mc = worldToScreen(MIST_BARRIER.cx, MIST_BARRIER.cz, view, MAP_RES, MAP_RES);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(mc.x, mc.y, MIST_BARRIER.rx * ppm, MIST_BARRIER.rz * ppm, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = paper;
        ctx.fill();
        ctx.strokeStyle = lacquer;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }

      // Region names
      ctx.save();
      ctx.font = labelFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = paper;
      ctx.fillStyle = ink;
      for (const r of REGIONS) {
        const pt = worldToScreen(r.center.x, r.center.z, view, MAP_RES, MAP_RES);
        const name = r.shortName;
        const margin = ctx.measureText(name).width / 2 + 4;
        const rx = zoom <= 1.05 ? Math.max(margin, Math.min(MAP_RES - margin, pt.x)) : pt.x;
        const ry = pt.y + (LABEL_OFFSETS[r.id] || 0) * Math.min(1.3, zoom * 0.85);
        if (rx < -30 || rx > MAP_RES + 30 || ry < -20 || ry > MAP_RES + 20) continue;
        ctx.strokeText(name, rx, ry);
        ctx.fillText(name, rx, ry);
      }
      ctx.restore();

      // NPC pins
      for (const pin of npcPins) {
        const pt = worldToScreen(pin.x, pin.z, view, MAP_RES, MAP_RES);
        if (pt.x < -8 || pt.x > MAP_RES + 8 || pt.y < -8 || pt.y > MAP_RES + 8) continue;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.1, 0, Math.PI * 2);
        ctx.fillStyle = pin.done ? jade : ink;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = paper;
        ctx.stroke();
      }

      // Goal pin & dashed route line
      if (Number.isFinite(goalPin?.x) && Number.isFinite(goalPin?.z)) {
        const pPt = worldToScreen(map.x, map.z, view, MAP_RES, MAP_RES);
        const gPt = worldToScreen(goalPin.x, goalPin.z, view, MAP_RES, MAP_RES);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pPt.x, pPt.y);
        ctx.lineTo(gPt.x, gPt.y);
        ctx.strokeStyle = lacquer;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();

        // Clamp pin gently to minimap edge if offscreen while zoomed in
        const gx = Math.max(8, Math.min(MAP_RES - 8, gPt.x));
        const gy = Math.max(8, Math.min(MAP_RES - 8, gPt.y));
        ctx.beginPath();
        ctx.moveTo(gx, gy - 5.8);
        ctx.lineTo(gx + 5.8, gy);
        ctx.lineTo(gx, gy + 5.8);
        ctx.lineTo(gx - 5.8, gy);
        ctx.closePath();
        ctx.fillStyle = lacquer;
        ctx.strokeStyle = paper;
        ctx.lineWidth = 1.7;
        ctx.fill();
        ctx.stroke();
      }

      // Online teammates
      if (dots && dots.length) {
        ctx.save();
        ctx.font = dotFont;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < dots.length; i += 1) {
          const d = dots[i];
          const dp = worldToScreen(d.x, d.z, view, MAP_RES, MAP_RES);
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, TEAMMATE_RADIUS, 0, Math.PI * 2);
          ctx.fillStyle = TEAMMATE_FILL;
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = TEAMMATE_RING;
          ctx.stroke();
          ctx.fillStyle = TEAMMATE_RING;
          ctx.fillText(d.initial || '', dp.x, dp.y + 0.5);
        }
        ctx.restore();
      }

      // Boat marker
      const bp = worldToScreen(map.boatX, map.boatZ, view, MAP_RES, MAP_RES);
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.fillStyle = bronze;
      ctx.strokeStyle = paper;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (map.aboard) {
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
      } else {
        ctx.moveTo(0, -4.8);
        ctx.lineTo(4.1, 0);
        ctx.lineTo(0, 4.8);
        ctx.lineTo(-4.1, 0);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Player heading arrow
      const pp = worldToScreen(map.x, map.z, view, MAP_RES, MAP_RES);
      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.rotate(Math.PI / 2 - map.facing);
      ctx.fillStyle = lacquer;
      ctx.strokeStyle = paper;
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(6.8, 0);
      ctx.lineTo(-4.4, -4.2);
      ctx.lineTo(-2.1, 0);
      ctx.lineTo(-4.4, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    if (document.fonts?.status === 'loading') {
      document.fonts.ready.then(() => {
        if (!disposed) previous = null;
      });
    }

    draw();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [collapsed, mapStateRef, npcPins, mistUnlocked, teammatesRef, goalPin, zoomIdx]);

  return (
    <aside
      className={`harbor-minimap${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Bản đồ Quần Đảo Bến Vạn Sắc"
    >
      <div className="harbor-minimap-bar">
        <button
          type="button"
          className="harbor-minimap-toggle"
          title={mistUnlocked ? `${region} · Đảo Sương Mù đã mở` : mistProgressText(progress)}
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-controls={mapId}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 4 3 7v13l6-3 6 3 6-3V4l-6 3-6-3Z" />
            <path d="M9 4v13M15 7v13" />
          </svg>
          <span>Bản đồ</span>
          <em aria-hidden="true">{collapsed ? '+' : '−'}</em>
        </button>

        {onExpand && (
          <button
            type="button"
            className="harbor-minimap-expand-btn"
            onClick={onExpand}
            title="Mở bản đồ tương tác toàn cảnh (Phím M)"
            aria-label="Mở bản đồ phóng to"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
            <kbd>M</kbd>
          </button>
        )}
      </div>

      <div className="harbor-minimap-frame" id={mapId} hidden={collapsed}>
        <canvas
          ref={canvasRef}
          data-goal-pin={goalPin?.id || goalPin?.event}
          width={MAP_RES}
          height={MAP_RES}
          role="img"
          onClick={onExpand}
          title="Bấm để mở bản đồ phóng to kiểu Google Maps (Phím M)"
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

        {/* Mini live zoom controls directly on the left minimap */}
        <div className="harbor-minimap-zoom" aria-label="Thu phóng bản đồ nhỏ">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoomIdx((i) => Math.min(MINI_ZOOM_LEVELS.length - 1, i + 1)); }}
            disabled={zoomIdx >= MINI_ZOOM_LEVELS.length - 1}
            aria-label="Phóng to bản đồ nhỏ"
            title="Phóng to"
          >
            +
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoomIdx((i) => Math.max(0, i - 1)); }}
            disabled={zoomIdx <= 0}
            aria-label="Thu nhỏ bản đồ nhỏ"
            title="Thu nhỏ"
          >
            −
          </button>
        </div>

        {onExpand && (
          <button
            type="button"
            className="harbor-minimap-hint"
            onClick={onExpand}
            aria-label="Phóng to bản đồ tương tác"
          >
            Mở rộng
          </button>
        )}
      </div>
    </aside>
  );
}

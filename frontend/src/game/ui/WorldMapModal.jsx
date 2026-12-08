import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mistProgressText } from '../content/chapters';
import {
  MAP_DEFAULT_ZOOM,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MIST_BARRIER,
  REGIONS,
  WORLD_HALF,
  WORLD_SIZE,
  buildMapPois,
  buildTerrainTextureCanvas,
  clampViewport,
  distanceMeters,
  mapDetailTier,
  panViewport,
  pixelsPerMeter,
  screenToWorld,
  worldToScreen,
  zoomViewportAt,
} from './mapViewport';

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'landmark', label: 'Công trình' },
  { id: 'npc', label: 'Nhân vật' },
  { id: 'treasure', label: 'Kho báu' },
];

const REGION_LABEL_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r.name]));

let cachedHighResTerrain = null;

function getTerrainCanvas(palette) {
  if (!cachedHighResTerrain) {
    cachedHighResTerrain = buildTerrainTextureCanvas(440, palette);
  }
  return cachedHighResTerrain;
}

function niceScaleMeters(ppm) {
  const candidates = [5, 10, 15, 20, 25, 30, 50];
  for (const m of candidates) {
    const px = m * ppm;
    if (px >= 56 && px <= 130) return { meters: m, px };
  }
  return { meters: 20, px: Math.max(40, Math.min(130, 20 * ppm)) };
}

export default function WorldMapModal({
  mapStateRef,
  npcs = [],
  progress,
  mistUnlocked = false,
  teammatesRef = null,
  goalPin = null,
  onPinGoal,
  onClearPin,
  onClose,
}) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const sizeRef = useRef({ width: 800, height: 520 });

  const initialPos = mapStateRef?.current || { x: 0, z: 0 };
  const viewRef = useRef(clampViewport({ cx: initialPos.x * 0.45, cz: initialPos.z * 0.45, zoom: MAP_DEFAULT_ZOOM }));
  const targetRef = useRef({ ...viewRef.current });
  const pointersRef = useRef(new Map());
  const dragRef = useRef({ moved: false, downX: 0, downY: 0, lastX: 0, lastY: 0, pinchDist: 0 });
  const hoveredPoiRef = useRef(null);

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [zoomDisplay, setZoomDisplay] = useState(MAP_DEFAULT_ZOOM);
  const [followPlayer, setFollowPlayer] = useState(false);

  const allPois = useMemo(
    () => buildMapPois({ npcs, progress, mistUnlocked }),
    [npcs, progress, mistUnlocked]
  );

  const visiblePois = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPois.filter((poi) => {
      if (filter !== 'all') {
        if (filter === 'landmark' && poi.category !== 'landmark' && poi.category !== 'activity') return false;
        if (filter !== 'landmark' && poi.category !== filter) return false;
      }
      if (q) {
        const regionName = (REGION_LABEL_BY_ID[poi.region] || '').toLowerCase();
        return (
          poi.name.toLowerCase().includes(q) ||
          poi.subtitle.toLowerCase().includes(q) ||
          regionName.includes(q)
        );
      }
      return true;
    });
  }, [allPois, filter, query]);

  const visiblePoisRef = useRef(visiblePois);
  visiblePoisRef.current = visiblePois;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const followRef = useRef(followPlayer);
  followRef.current = followPlayer;

  const flyTo = useCallback((cx, cz, zoom) => {
    setFollowPlayer(false);
    targetRef.current = clampViewport({
      cx,
      cz,
      zoom: zoom ?? targetRef.current.zoom,
    });
  }, []);

  const recenterPlayer = useCallback(() => {
    const pos = mapStateRef?.current;
    if (!pos) return;
    setFollowPlayer(true);
    targetRef.current = clampViewport({
      cx: pos.x,
      cz: pos.z,
      zoom: Math.max(targetRef.current.zoom, 1.9),
    });
  }, [mapStateRef]);

  const resetOverview = useCallback(() => {
    setFollowPlayer(false);
    targetRef.current = clampViewport({ cx: 0, cz: 0, zoom: 1.0 });
  }, []);

  const stepZoom = useCallback((factor) => {
    const { width, height } = sizeRef.current;
    targetRef.current = zoomViewportAt(targetRef.current, factor, width * 0.5, height * 0.5, width, height);
  }, []);

  // Resize observer to keep high-DPI canvas crisp on every viewport & iframe size
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(240, Math.round(rect.width));
      const height = Math.max(200, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', syncSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  // Wheel zoom anchored at mouse cursor
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      setFollowPlayer(false);
      const rect = canvas.getBoundingClientRect();
      const sx = event.clientX - rect.left;
      const sy = event.clientY - rect.top;
      const factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
      const next = zoomViewportAt(targetRef.current, factor, sx, sy, rect.width, rect.height);
      targetRef.current = next;
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  // Main 60fps interactive Google Maps-style Canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const styles = getComputedStyle(canvas);
    const paper = styles.getPropertyValue('--vv-paper-light').trim() || '#FAF7F0';
    const paperWarm = styles.getPropertyValue('--vv-paper').trim() || '#F5EFE4';
    const lacquer = styles.getPropertyValue('--vv-lacquer').trim() || '#8E191B';
    const ink = styles.getPropertyValue('--vv-ink').trim() || '#1C1513';
    const woodInk = styles.getPropertyValue('--vv-ink-secondary').trim() || '#52433D';
    const bronze = styles.getPropertyValue('--vv-bronze').trim() || '#9C7A3C';
    const jade = styles.getPropertyValue('--vv-jade').trim() || '#235C47';
    const sansFont = styles.getPropertyValue('--vv-font-sans').trim() || 'system-ui, sans-serif';
    const serifFont = styles.getPropertyValue('--vv-font-serif').trim() || 'Georgia, serif';

    const terrainTex = getTerrainCanvas({ paper, woodInk });
    let rafId;
    let lastZoomRounded = 0;

    const draw = (nowMs) => {
      rafId = requestAnimationFrame(draw);
      const { width, height } = sizeRef.current;
      const dpr = canvas.width / Math.max(1, width);
      const mapPos = mapStateRef?.current || { x: 0, z: 0, facing: 0, boatX: 0, boatZ: 0, aboard: false };

      if (followRef.current) {
        targetRef.current = clampViewport({
          cx: mapPos.x,
          cz: mapPos.z,
          zoom: targetRef.current.zoom,
        });
      }

      // Smooth inertial interpolation toward target viewport
      const v = viewRef.current;
      const t = targetRef.current;
      const lerp = pointersRef.current.size > 0 ? 0.45 : 0.18;
      v.cx += (t.cx - v.cx) * lerp;
      v.cz += (t.cz - v.cz) * lerp;
      v.zoom += (t.zoom - v.zoom) * lerp;

      const roundedZoom = Math.round(v.zoom * 10) / 10;
      if (roundedZoom !== lastZoomRounded) {
        lastZoomRounded = roundedZoom;
        setZoomDisplay(roundedZoom);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Ocean base background outside archipelago bounds
      ctx.fillStyle = '#c4d5cf';
      ctx.fillRect(0, 0, width, height);

      const ppm = pixelsPerMeter(width, height, v.zoom);
      const tier = mapDetailTier(v.zoom);

      // Draw archipelago heightfield texture aligned to world [-70, 70]
      if (terrainTex) {
        const tl = worldToScreen(-WORLD_HALF, -WORLD_HALF, v, width, height);
        const mapPx = WORLD_SIZE * ppm;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(terrainTex, tl.x, tl.y, mapPx, mapPx);

        // Subtle cartographic border around world bounds
        ctx.strokeStyle = 'rgba(156, 122, 60, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tl.x, tl.y, mapPx, mapPx);
      }

      // Mist barrier overlay when Đảo Sương Mù is still locked
      if (!mistUnlocked) {
        const mistCenter = worldToScreen(MIST_BARRIER.cx, MIST_BARRIER.cz, v, width, height);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(
          mistCenter.x,
          mistCenter.y,
          MIST_BARRIER.rx * ppm,
          MIST_BARRIER.rz * ppm,
          0,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(250, 247, 240, 0.56)';
        ctx.fill();
        ctx.strokeStyle = lacquer;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.restore();
      }

      // Region titles (scaled cleanly by zoom)
      ctx.save();
      const regionFontSize = tier === 'street' ? 14 : tier === 'district' ? 13 : 12;
      ctx.font = `700 ${regionFontSize}px ${serifFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const region of REGIONS) {
        const pt = worldToScreen(region.center.x, region.center.z, v, width, height);
        const labelY = pt.y - (region.id === 'cho-noi' ? -22 : 20) * Math.min(1.4, v.zoom * 0.72);
        const label = tier === 'overview' ? region.shortName : region.name;
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = 'rgba(250, 247, 240, 0.92)';
        ctx.strokeText(label, pt.x, labelY);
        ctx.fillStyle = region.id === 'dao-suong-mu' && !mistUnlocked ? lacquer : ink;
        ctx.fillText(label, pt.x, labelY);
      }
      ctx.restore();

      // Route guidance dashed line from player to active goalPin
      if (Number.isFinite(goalPin?.x) && Number.isFinite(goalPin?.z)) {
        const pPt = worldToScreen(mapPos.x, mapPos.z, v, width, height);
        const gPt = worldToScreen(goalPin.x, goalPin.z, v, width, height);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pPt.x, pPt.y);
        ctx.lineTo(gPt.x, gPt.y);
        ctx.strokeStyle = lacquer;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -(nowMs * 0.025) % 13;
        ctx.stroke();
        ctx.restore();
      }

      // Interactive POIs (Landmarks, NPCs, Treasures)
      const pois = visiblePoisRef.current;
      const activeSel = selectedRef.current;
      const hoveredId = hoveredPoiRef.current;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const poi of pois) {
        // Hide un-searched minor treasures at very wide overview zoom to stay clean like Google Maps
        if (poi.category === 'treasure' && tier === 'overview' && activeSel?.id !== poi.id && hoveredId !== poi.id) {
          continue;
        }
        const pt = worldToScreen(poi.x, poi.z, v, width, height);
        if (pt.x < -30 || pt.x > width + 30 || pt.y < -30 || pt.y > height + 30) continue;

        const isSel = activeSel?.id === poi.id;
        const isHov = hoveredId === poi.id;
        const radius = isSel ? 9 : isHov ? 7.5 : poi.category === 'landmark' ? 6.5 : 5.5;

        // Marker halo for selection
        if (isSel || isHov) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius + 5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(142, 25, 27, 0.16)';
          ctx.fill();
        }

        // Category-specific shapes & colors (Sơn Mài & Giấy Dó)
        ctx.beginPath();
        if (poi.category === 'landmark' || poi.category === 'activity') {
          const r = radius;
          ctx.roundRect(pt.x - r, pt.y - r, r * 2, r * 2, 3);
          ctx.fillStyle = poi.done ? jade : bronze;
        } else if (poi.category === 'treasure') {
          ctx.moveTo(pt.x, pt.y - radius);
          ctx.lineTo(pt.x + radius, pt.y);
          ctx.lineTo(pt.x, pt.y + radius);
          ctx.lineTo(pt.x - radius, pt.y);
          ctx.closePath();
          ctx.fillStyle = poi.done ? jade : '#b8862b';
        } else {
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = poi.done ? jade : ink;
        }
        ctx.fill();
        ctx.lineWidth = isSel ? 2.2 : 1.4;
        ctx.strokeStyle = paper;
        ctx.stroke();

        // Dynamic LOD labels
        const showLabel =
          isSel ||
          isHov ||
          (poi.category === 'landmark' && tier !== 'overview') ||
          (poi.category === 'npc' && tier === 'street') ||
          (poi.category === 'activity' && tier === 'street') ||
          (poi.category === 'treasure' && tier === 'street');

        if (showLabel) {
          ctx.font = `${isSel ? '700' : '600'} 11px ${sansFont}`;
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(250, 247, 240, 0.95)';
          ctx.strokeText(poi.name, pt.x, pt.y + radius + 4);
          ctx.fillStyle = isSel ? lacquer : ink;
          ctx.fillText(poi.name, pt.x, pt.y + radius + 4);
        }
      }
      ctx.restore();

      // Active Goal Pin (teardrop Google Maps-style pin in lacquer red)
      if (Number.isFinite(goalPin?.x) && Number.isFinite(goalPin?.z)) {
        const gp = worldToScreen(goalPin.x, goalPin.z, v, width, height);
        const pulse = 1 + 0.25 * Math.sin(nowMs * 0.006);
        ctx.save();
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, 11 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(142, 25, 27, 0.18)';
        ctx.fill();

        ctx.translate(gp.x, gp.y);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-8, -9, -9, -18, 0, -21);
        ctx.bezierCurveTo(9, -18, 8, -9, 0, 0);
        ctx.closePath();
        ctx.fillStyle = lacquer;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = paper;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, -13, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = paper;
        ctx.fill();
        ctx.restore();
      }

      // Teammates online
      const dots = teammatesRef?.current;
      if (dots && dots.length) {
        ctx.save();
        ctx.font = `700 9px ${sansFont}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const d of dots) {
          const dp = worldToScreen(d.x, d.z, v, width, height);
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = lacquer;
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = paper;
          ctx.stroke();
          ctx.fillStyle = paper;
          ctx.fillText(d.initial || '', dp.x, dp.y + 0.5);
        }
        ctx.restore();
      }

      // Boat marker
      const bp = worldToScreen(mapPos.boatX, mapPos.boatZ, v, width, height);
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.fillStyle = bronze;
      ctx.strokeStyle = paper;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (mapPos.aboard) {
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
      } else {
        ctx.moveTo(0, -6);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 6);
        ctx.lineTo(-5, 0);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Player marker + directional view cone
      const pp = worldToScreen(mapPos.x, mapPos.z, v, width, height);
      ctx.save();
      ctx.translate(pp.x, pp.y);
      const heading = Math.PI / 2 - (mapPos.facing || 0);
      ctx.rotate(heading);

      // Soft vision cone
      const cone = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      cone.addColorStop(0, 'rgba(142, 25, 27, 0.34)');
      cone.addColorStop(1, 'rgba(142, 25, 27, 0)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 28, -0.45, 0.45);
      ctx.closePath();
      ctx.fillStyle = cone;
      ctx.fill();

      // Crisp player arrow
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -5.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 5.5);
      ctx.closePath();
      ctx.fillStyle = lacquer;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = paper;
      ctx.stroke();
      ctx.restore();

      // Dynamic metric scale bar at bottom-left
      const scale = niceScaleMeters(ppm);
      const sx = 16;
      const sy = height - 18;
      ctx.save();
      ctx.fillStyle = 'rgba(250, 247, 240, 0.9)';
      ctx.strokeStyle = 'rgba(156, 122, 60, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(sx - 8, sy - 20, scale.px + 16, 28, 5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4);
      ctx.lineTo(sx, sy);
      ctx.lineTo(sx + scale.px, sy);
      ctx.lineTo(sx + scale.px, sy - 4);
      ctx.stroke();

      ctx.font = `600 10.5px ${sansFont}`;
      ctx.fillStyle = woodInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${scale.meters} m`, sx + scale.px * 0.5, sy - 5);
      ctx.restore();

      // Subtle paper vignette frame
      ctx.strokeStyle = paperWarm;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, width - 2, height - 2);

      ctx.restore();
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [mapStateRef, mistUnlocked, teammatesRef, goalPin]);

  const hitTestPoi = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    let best = null;
    let bestDist = 18;
    for (const poi of visiblePoisRef.current) {
      const pt = worldToScreen(poi.x, poi.z, viewRef.current, rect.width, rect.height);
      const d = Math.hypot(pt.x - sx, pt.y - sy);
      if (d < bestDist) {
        bestDist = d;
        best = poi;
      }
    }
    return best;
  }, []);

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const d = dragRef.current;
    if (pointersRef.current.size === 1) {
      d.moved = false;
      d.downX = event.clientX;
      d.downY = event.clientY;
      d.lastX = event.clientX;
      d.lastY = event.clientY;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      d.pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      d.lastX = (pts[0].x + pts[1].x) * 0.5;
      d.lastY = (pts[0].y + pts[1].y) * 0.5;
      d.moved = true;
    }
  };

  const handlePointerMove = (event) => {
    if (!pointersRef.current.has(event.pointerId)) {
      const hit = hitTestPoi(event.clientX, event.clientY);
      hoveredPoiRef.current = hit ? hit.id : null;
      event.currentTarget.style.cursor = hit ? 'pointer' : 'grab';
      return;
    }

    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const rect = event.currentTarget.getBoundingClientRect();
    const d = dragRef.current;

    if (pointersRef.current.size === 1) {
      const dx = event.clientX - d.lastX;
      const dy = event.clientY - d.lastY;
      if (Math.hypot(event.clientX - d.downX, event.clientY - d.downY) > 5) {
        d.moved = true;
        setFollowPlayer(false);
      }
      if (d.moved) {
        const next = panViewport(targetRef.current, dx, dy, rect.width, rect.height);
        targetRef.current = next;
        viewRef.current = { ...next };
      }
      d.lastX = event.clientX;
      d.lastY = event.clientY;
      event.currentTarget.style.cursor = 'grabbing';
    } else if (pointersRef.current.size === 2) {
      setFollowPlayer(false);
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;

      let next = panViewport(targetRef.current, midX - d.lastX, midY - d.lastY, rect.width, rect.height);
      if (d.pinchDist > 8 && dist > 8) {
        const factor = dist / d.pinchDist;
        next = zoomViewportAt(next, factor, midX - rect.left, midY - rect.top, rect.width, rect.height);
      }
      targetRef.current = next;
      viewRef.current = { ...next };
      d.pinchDist = dist;
      d.lastX = midX;
      d.lastY = midY;
    }
  };

  const handlePointerUp = (event) => {
    const wasSingle = pointersRef.current.size === 1;
    pointersRef.current.delete(event.pointerId);
    event.currentTarget.style.cursor = 'grab';
    if (wasSingle && !dragRef.current.moved) {
      const hit = hitTestPoi(event.clientX, event.clientY);
      if (hit) {
        setSelected(hit);
        flyTo(hit.x, hit.z, Math.max(targetRef.current.zoom, 1.9));
      } else {
        const rect = event.currentTarget.getBoundingClientRect();
        const worldPt = screenToWorld(
          event.clientX - rect.left,
          event.clientY - rect.top,
          viewRef.current,
          rect.width,
          rect.height
        );
        if (Math.abs(worldPt.x) <= WORLD_HALF && Math.abs(worldPt.z) <= WORLD_HALF) {
          setSelected({
            id: `custom:${Math.round(worldPt.x)}:${Math.round(worldPt.z)}`,
            x: worldPt.x,
            z: worldPt.z,
            region: null,
            name: 'Điểm đánh dấu tự chọn',
            subtitle: `Tọa độ (${Math.round(worldPt.x)}m, ${Math.round(worldPt.z)}m)`,
            category: 'custom',
          });
        }
      }
    }
  };

  const handleDoubleClick = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setFollowPlayer(false);
    targetRef.current = zoomViewportAt(
      targetRef.current,
      1.6,
      event.clientX - rect.left,
      event.clientY - rect.top,
      rect.width,
      rect.height
    );
  };

  const playerPos = mapStateRef?.current || { x: 0, z: 0 };
  const selectedDist = selected ? Math.round(distanceMeters(playerPos.x, playerPos.z, selected.x, selected.z)) : null;
  const isPinnedSelected = selected && goalPin && Math.hypot((goalPin.x ?? 0) - selected.x, (goalPin.z ?? 0) - selected.z) < 0.5;

  return (
    <div
      className="vv-modal-backdrop harbor-worldmap-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="harbor-worldmap-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="harbor-worldmap-shell">
        <header className="harbor-worldmap-header">
          <div className="harbor-worldmap-title">
            <h2 id="harbor-worldmap-title">Hải Đồ Quần Đảo Bến Vạn Sắc</h2>
            <span>{mistUnlocked ? '5 vùng đảo đã thông thương · Kéo để di chuyển, cuộn hoặc chụm ngón để thu phóng' : mistProgressText(progress)}</span>
          </div>
          <button type="button" className="harbor-emote-btn" onClick={onClose} aria-label="Đóng bản đồ">
            Đóng <kbd>M</kbd>
          </button>
        </header>

        <div className="harbor-worldmap-stage" ref={stageRef}>
          <canvas
            ref={canvasRef}
            className="harbor-worldmap-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onDoubleClick={handleDoubleClick}
            role="application"
            aria-label="Bản đồ tương tác Quần Đảo Bến Vạn Sắc, có thể kéo và phóng to thu nhỏ"
          />

          {/* Floating Google Maps-style Search & Filter Bar (Top-Left inside Map) */}
          <div className="harbor-worldmap-toolbar">
            <div className="harbor-worldmap-search">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm đảo, NPC, công trình, kho báu…"
                aria-label="Tìm địa điểm trên bản đồ"
              />
              {query && (
                <button type="button" className="harbor-worldmap-clear" onClick={() => setQuery('')} aria-label="Xóa tìm kiếm">
                  ×
                </button>
              )}
            </div>

            <div className="harbor-worldmap-chips" role="tablist" aria-label="Lọc địa điểm">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.id}
                  className={`harbor-map-chip${filter === item.id ? ' is-active' : ''}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="harbor-worldmap-regions" aria-label="Di chuyển nhanh đến đảo">
              {REGIONS.map((region) => (
                <button
                  key={region.id}
                  type="button"
                  className="harbor-map-region-pill"
                  onClick={() => {
                    flyTo(region.center.x, region.center.z, 1.95);
                    setSelected({
                      id: `region:${region.id}`,
                      x: region.center.x,
                      z: region.center.z,
                      region: region.id,
                      name: region.name,
                      subtitle: region.id === 'dao-suong-mu' && !mistUnlocked
                        ? mistProgressText(progress)
                        : 'Khu vực thuộc Quần Đảo Bến Vạn Sắc',
                      category: 'region',
                      locked: region.id === 'dao-suong-mu' && !mistUnlocked,
                    });
                  }}
                >
                  {region.shortName}
                </button>
              ))}
            </div>

            {query.trim() && (
              <ul className="harbor-worldmap-results" role="listbox" aria-label="Kết quả tìm kiếm">
                {visiblePois.slice(0, 6).map((poi) => (
                  <li key={poi.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(poi);
                        flyTo(poi.x, poi.z, 2.5);
                        setQuery('');
                      }}
                    >
                      <strong>{poi.name}</strong>
                      <small>{REGION_LABEL_BY_ID[poi.region] || ''} · {poi.subtitle}</small>
                    </button>
                  </li>
                ))}
                {visiblePois.length === 0 && <li className="is-empty">Không tìm thấy địa điểm khớp từ khóa.</li>}
              </ul>
            )}
          </div>

          {/* Floating Google Maps-style Zoom / GPS Controls (Bottom-Right inside Map) */}
          <div className="harbor-worldmap-controls" aria-label="Điều khiển bản đồ">
            <button
              type="button"
              className={`harbor-map-ctrl${followPlayer ? ' is-active' : ''}`}
              onClick={recenterPlayer}
              title="Về vị trí của tôi"
              aria-label="Về vị trí của tôi"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
              </svg>
            </button>
            <div className="harbor-map-zoom-stack">
              <button
                type="button"
                className="harbor-map-ctrl"
                onClick={() => stepZoom(1.35)}
                disabled={zoomDisplay >= MAP_MAX_ZOOM - 0.05}
                title="Phóng to"
                aria-label="Phóng to bản đồ"
              >
                +
              </button>
              <span className="harbor-map-zoom-readout" aria-live="polite">{zoomDisplay.toFixed(1)}×</span>
              <button
                type="button"
                className="harbor-map-ctrl"
                onClick={() => stepZoom(1 / 1.35)}
                disabled={zoomDisplay <= MAP_MIN_ZOOM + 0.05}
                title="Thu nhỏ"
                aria-label="Thu nhỏ bản đồ"
              >
                −
              </button>
            </div>
            <button
              type="button"
              className="harbor-map-ctrl"
              onClick={resetOverview}
              title="Xem toàn bộ 5 đảo"
              aria-label="Xem toàn bộ 5 đảo"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            </button>
          </div>

          {/* Google Maps-style Place Info Card */}
          {selected && (
            <aside className="harbor-worldmap-card" aria-live="polite">
              <div className="harbor-worldmap-card-head">
                <div>
                  <span className="harbor-worldmap-card-meta">
                    {selected.region ? REGION_LABEL_BY_ID[selected.region] : 'Quần Đảo Bến Vạn Sắc'}
                    {Number.isFinite(selectedDist) ? ` · Cách bạn ${selectedDist} m` : ''}
                  </span>
                  <h3>{selected.name}</h3>
                </div>
                <button type="button" className="harbor-worldmap-card-close" onClick={() => setSelected(null)} aria-label="Đóng thẻ địa điểm">
                  ×
                </button>
              </div>
              <p>{selected.subtitle}</p>
              <div className="harbor-worldmap-card-actions">
                {isPinnedSelected ? (
                  <button
                    type="button"
                    className="vv-btn-ghost"
                    onClick={() => onClearPin?.()}
                  >
                    Bỏ ghim dẫn đường
                  </button>
                ) : (
                  <button
                    type="button"
                    className="vv-btn-primary"
                    onClick={() => onPinGoal?.({ id: selected.id, title: selected.name, x: selected.x, z: selected.z })}
                  >
                    Ghim dẫn đường
                  </button>
                )}
                <button
                  type="button"
                  className="vv-btn-secondary"
                  onClick={() => flyTo(selected.x, selected.z, 2.7)}
                >
                  Phóng gần
                </button>
              </div>
            </aside>
          )}

          {/* Legend Strip */}
          <div className="harbor-worldmap-legend" aria-hidden="true">
            <span><i className="is-player" />Bạn</span>
            <span><i className="is-landmark" />Công trình</span>
            <span><i className="is-npc" />Nhân vật</span>
            <span><i className="is-treasure" />Kho báu</span>
            <span><i className="is-done" />Hoàn thành</span>
          </div>
        </div>
      </section>
    </div>
  );
}

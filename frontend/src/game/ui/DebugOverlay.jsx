import React, { useState } from 'react';

export const DRAW_CALL_BUDGET = 90;

// V1 safe walkable anchors mapped 1-1 to the 5 V2 archipelago region keys.
// T05 will swap these coordinates directly to the 5 V2 islands.
export const DEBUG_TELEPORT_SPOTS = [
  { id: 'lang', label: 'Làng Bến', x: 0, z: 1.8, facing: 0.45 },
  { id: 'doi-truc', label: 'Đồi Trúc', x: -1.5, z: -8.5, facing: 0 },
  { id: 'hai-dang', label: 'Hải Đăng', x: 18.5, z: -7.5, facing: -0.6 },
  { id: 'cho-noi', label: 'Chợ Nổi', x: 6.0, z: 8.2, facing: 0.5 },
  { id: 'dao-suong-mu', label: 'Đảo Sương Mù', x: -18.0, z: 9.5, facing: 0.8 },
];

export const DEBUG_TELEPORT_BY_ID = Object.fromEntries(
  DEBUG_TELEPORT_SPOTS.map((spot) => [spot.id, spot])
);

export function parseDebugQuery(search) {
  const params = new URLSearchParams(search || '');
  const rawDebug = params.get('debug');
  const debug = params.has('debug') && rawDebug !== '0' && rawDebug !== 'false';
  const rawTp = (params.get('tp') || '').trim().toLowerCase();
  const tp = debug && DEBUG_TELEPORT_BY_ID[rawTp] ? rawTp : null;
  return { debug, tp };
}

function formatTriangles(n) {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

const styles = {
  root: {
    position: 'absolute',
    top: 'max(14px, env(safe-area-inset-top))',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 40,
    maxWidth: 'min(540px, calc(100vw - 24px))',
    padding: '7px 10px',
    borderRadius: 'var(--vv-radius-sm, 6px)',
    background: 'rgba(250, 247, 240, 0.94)',
    color: 'var(--vv-ink, #1c1513)',
    border: '1px solid var(--vv-border-bronze, rgba(156, 122, 60, 0.34))',
    boxShadow: 'var(--vv-shadow-sm, 0 6px 20px rgba(28, 21, 19, 0.07))',
    backdropFilter: 'blur(8px)',
    fontFamily: "var(--vv-font-sans, 'Be Vietnam Pro', system-ui, sans-serif)",
    fontSize: '11.5px',
    lineHeight: 1.35,
    pointerEvents: 'auto',
    userSelect: 'none',
  },
  rootAlert: {
    borderColor: 'var(--vv-danger, #9e1b1e)',
    boxShadow: '0 6px 20px rgba(158, 27, 30, 0.18)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
  },
  titleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap',
  },
  badge: {
    padding: '1px 6px',
    borderRadius: 'var(--vv-radius-xs, 4px)',
    background: 'var(--vv-lacquer, #8e191b)',
    color: 'var(--vv-paper-light, #faf7f0)',
    fontWeight: 700,
    fontSize: '10px',
    letterSpacing: '0.06em',
  },
  region: {
    color: 'var(--vv-ink-secondary, #52433d)',
    fontWeight: 600,
    fontSize: '11px',
  },
  toggleBtn: {
    border: '1px solid var(--vv-border, rgba(28, 21, 19, 0.11))',
    background: 'var(--vv-paper, #f5efe4)',
    color: 'var(--vv-ink-secondary, #52433d)',
    borderRadius: 'var(--vv-radius-xs, 4px)',
    padding: '1px 6px',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    lineHeight: 1.4,
  },
  metrics: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px',
    marginTop: '6px',
    fontVariantNumeric: 'tabular-nums',
  },
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 7px',
    borderRadius: 'var(--vv-radius-xs, 4px)',
    background: 'var(--vv-paper, #f5efe4)',
    border: '1px solid var(--vv-border, rgba(28, 21, 19, 0.11))',
    color: 'var(--vv-ink, #1c1513)',
  },
  pillLabel: {
    color: 'var(--vv-ink-muted, #7d6d64)',
    fontWeight: 500,
  },
  pillValue: {
    fontWeight: 700,
  },
  pillOk: {
    background: 'var(--vv-jade-soft, #e9f2ee)',
    borderColor: 'rgba(35, 92, 71, 0.3)',
    color: 'var(--vv-jade, #235c47)',
  },
  pillDanger: {
    background: 'var(--vv-danger-soft, #f8eaea)',
    borderColor: 'var(--vv-danger, #9e1b1e)',
    color: 'var(--vv-danger, #9e1b1e)',
  },
  tpRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '5px',
    marginTop: '6px',
    paddingTop: '6px',
    borderTop: '1px solid var(--vv-border, rgba(28, 21, 19, 0.11))',
  },
  tpLabel: {
    fontSize: '10.5px',
    fontWeight: 600,
    color: 'var(--vv-ink-muted, #7d6d64)',
    marginRight: '2px',
  },
  tpBtn: {
    padding: '3px 8px',
    borderRadius: 'var(--vv-radius-xs, 4px)',
    border: '1px solid var(--vv-border-bronze, rgba(156, 122, 60, 0.34))',
    background: 'var(--vv-paper, #f5efe4)',
    color: 'var(--vv-ink, #1c1513)',
    fontFamily: "var(--vv-font-sans, 'Be Vietnam Pro', system-ui, sans-serif)",
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    lineHeight: 1.35,
  },
  tpBtnActive: {
    background: 'var(--vv-lacquer, #8e191b)',
    color: 'var(--vv-paper-light, #faf7f0)',
    borderColor: 'var(--vv-lacquer-deep, #681012)',
  },
};

export default function DebugOverlay({ stats, region, activeTp, onTeleport }) {
  const [collapsed, setCollapsed] = useState(false);

  const calls = stats?.calls ?? 0;
  const overBudget = calls >= DRAW_CALL_BUDGET;
  const fpsText = stats ? `${stats.fps} (TB ${stats.avgFps})` : '—';
  const posText = stats
    ? `${stats.x.toFixed(1)}, ${stats.y.toFixed(1)}, ${stats.z.toFixed(1)}`
    : '—';

  return (
    <aside
      aria-label="Bảng đo hiệu năng và dịch chuyển nhanh"
      data-debug-overlay="true"
      data-calls={calls}
      data-fps={stats?.fps ?? 0}
      data-over-budget={overBudget ? 'true' : 'false'}
      style={{ ...styles.root, ...(overBudget ? styles.rootAlert : null) }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div style={styles.header}>
        <div style={styles.titleGroup}>
          <span style={styles.badge}>DEBUG</span>
          <span style={styles.region}>{region}</span>
          {overBudget && (
            <span style={{ ...styles.pill, ...styles.pillDanger, padding: '1px 6px', fontSize: '10.5px', fontWeight: 700 }}>
              Vượt {DRAW_CALL_BUDGET} draw calls!
            </span>
          )}
        </div>
        <button
          type="button"
          style={styles.toggleBtn}
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          title={collapsed ? 'Mở rộng bảng debug' : 'Thu gọn bảng debug'}
        >
          {collapsed ? 'Mở' : 'Gọn'}
        </button>
      </div>

      {!collapsed && (
        <>
          <div style={styles.metrics}>
            <span style={styles.pill}>
              <span style={styles.pillLabel}>FPS</span>
              <span style={styles.pillValue}>{fpsText}</span>
            </span>
            <span
              style={{
                ...styles.pill,
                ...(stats ? (overBudget ? styles.pillDanger : styles.pillOk) : null),
              }}
            >
              <span style={{ ...styles.pillLabel, color: 'inherit', opacity: 0.82 }}>Calls</span>
              <span style={styles.pillValue}>
                {stats ? `${calls}/${DRAW_CALL_BUDGET}` : '—'}
              </span>
            </span>
            <span style={styles.pill}>
              <span style={styles.pillLabel}>Tris</span>
              <span style={styles.pillValue}>{formatTriangles(stats?.triangles)}</span>
            </span>
            <span style={styles.pill}>
              <span style={styles.pillLabel}>XYZ</span>
              <span style={styles.pillValue}>({posText})</span>
            </span>
          </div>

          <div style={styles.tpRow} role="group" aria-label="Dịch chuyển nhanh 5 vùng đảo">
            <span style={styles.tpLabel}>TP:</span>
            {DEBUG_TELEPORT_SPOTS.map((spot) => {
              const isActive = activeTp === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  data-tp={spot.id}
                  style={{ ...styles.tpBtn, ...(isActive ? styles.tpBtnActive : null) }}
                  onClick={() => onTeleport?.(spot.id)}
                  title={`Dịch chuyển tới ${spot.label} (?debug&tp=${spot.id})`}
                >
                  {spot.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
}

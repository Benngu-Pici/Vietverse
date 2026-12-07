import React from 'react';
import './loading.css';

export default function LoadingScreen({ loaded = 0, total = 0, compact = false }) {
  const ready = total > 0;
  return (
    <div className={`harbor-loading${compact ? ' harbor-loading--compact' : ''}`} role="status">
      <strong>{compact ? 'Đang mở…' : 'Đang mở Bến Vạn Sắc'}</strong>
      {!compact && (ready
        ? <progress value={loaded} max={total} aria-label="Tài nguyên đã tải" />
        : <progress aria-label="Chuẩn bị cảnh 3D" />)}
      {!compact && ready && <small>{loaded}/{total} tài nguyên</small>}
    </div>
  );
}

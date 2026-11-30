import React, { useEffect, useState } from 'react';
import './HeritageCurtain.css';

const SESSION_KEY = 'vv_curtain_seen_v1';

export default function HeritageCurtain({ forceTrigger = 0, onComplete }) {
  const [visible, setVisible] = useState(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return !sessionStorage.getItem(SESSION_KEY);
  });
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (forceTrigger > 0) {
      setOpening(false);
      setVisible(true);
    }
  }, [forceTrigger]);

  useEffect(() => {
    if (!visible) {
      onComplete?.();
      return;
    }

    sessionStorage.setItem(SESSION_KEY, '1');
    const openTimer = setTimeout(() => setOpening(true), 1050);
    const doneTimer = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, 1980);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(doneTimer);
    };
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div className={`vv-curtain ${opening ? 'is-opening' : ''}`} aria-hidden="true">
      <div className="vv-curtain-panel vv-curtain-panel--left" />
      <div className="vv-curtain-panel vv-curtain-panel--right" />

      <div className="vv-curtain-center">
        {/* Stylized Đông Sơn Bronze Drum Sun Star SVG */}
        <svg className="vv-curtain-drum" viewBox="0 0 200 200">
          <circle className="drum-stroke" cx="100" cy="100" r="86" strokeWidth="1.2" />
          <circle className="drum-stroke-delay" cx="100" cy="100" r="76" strokeWidth="0.9" strokeDasharray="4 4" />
          <circle className="drum-stroke" cx="100" cy="100" r="62" strokeWidth="1.1" />
          <circle className="drum-stroke-delay" cx="100" cy="100" r="30" strokeWidth="1.2" />
          {/* 12-ray Dong Son Sun */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = 100 + Math.cos(angle) * 32;
            const y1 = 100 + Math.sin(angle) * 32;
            const x2 = 100 + Math.cos(angle) * 58;
            const y2 = 100 + Math.sin(angle) * 58;
            const aL = ((i * 30 - 9) * Math.PI) / 180;
            const aR = ((i * 30 + 9) * Math.PI) / 180;
            const pL = `${(100 + Math.cos(aL) * 32).toFixed(1)},${(100 + Math.sin(aL) * 32).toFixed(1)}`;
            const pR = `${(100 + Math.cos(aR) * 32).toFixed(1)},${(100 + Math.sin(aR) * 32).toFixed(1)}`;
            return (
              <g key={i}>
                <polygon
                  className="drum-stroke-delay"
                  points={`${pL} ${x2.toFixed(1)},${y2.toFixed(1)} ${pR}`}
                  strokeWidth="1"
                />
                <line className="drum-stroke" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="0.6" />
              </g>
            );
          })}
          <circle className="drum-stroke" cx="100" cy="100" r="10" strokeWidth="1.3" />
        </svg>
        <div className="vv-curtain-brand">Vietverse</div>
        <div className="vv-curtain-sub">Di sản Việt Nam trong không gian số</div>
      </div>
    </div>
  );
}

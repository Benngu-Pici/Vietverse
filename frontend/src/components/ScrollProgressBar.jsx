import React, { useEffect, useState } from 'react';

export default function ScrollProgressBar() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (h <= 0) {
        setPct(0);
        return;
      }
      setPct(Math.min(100, Math.max(0, (window.scrollY / h) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (pct <= 0.5) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 'var(--nh, 68px)',
        left: 0,
        right: 0,
        height: 2,
        zIndex: 999,
        pointerEvents: 'none',
        background: 'rgba(28, 21, 19, 0.06)',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${pct}%`,
          background: 'linear-gradient(90deg, var(--vv-lacquer), var(--vv-bronze))',
          transition: 'width 80ms linear',
        }}
      />
    </div>
  );
}

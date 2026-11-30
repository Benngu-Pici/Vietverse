import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function LegacyModuleHost({ file, title }) {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'VV_NAVIGATE' && typeof data.to === 'string') {
        navigate(data.to);
      } else if (data.type === 'VV_TITLE' && typeof data.title === 'string') {
        document.title = data.title;
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [navigate]);

  const src = `/legacy/${file}${location.search || ''}${location.hash || ''}`;

  return (
    <iframe
      key={src}
      src={src}
      title={title || file}
      allow="camera *; microphone *; accelerometer *; gyroscope *; magnetometer *; xr-spatial-tracking *; fullscreen *; autoplay *"
      allowFullScreen
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        border: 'none',
        display: 'block',
        background: '#000',
      }}
    />
  );
}

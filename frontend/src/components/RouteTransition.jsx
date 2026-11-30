import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import './RouteTransition.css';

export default function RouteTransition({ children }) {
  const location = useLocation();
  const [barKey, setBarKey] = useState(0);

  useEffect(() => {
    setBarKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <>
      <div key={`bar-${barKey}`} className="vv-route-wipe" aria-hidden="true" />
      <div key={`page-${location.pathname}`} className="vv-route-enter">
        {children}
      </div>
    </>
  );
}

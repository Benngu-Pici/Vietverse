import React, { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import LegacyModuleHost from '../components/LegacyModuleHost';

const Adventure = lazy(() => import('../adventure/Adventure'));

export default function MinigamePage() {
  const { pathname } = useLocation();
  if (pathname.endsWith('/community')) return <LegacyModuleHost file="minigame.html" title="Vietverse | Map cộng đồng" />;
  return <Suspense fallback={<p>Đang mở địa đồ…</p>}><Adventure /></Suspense>;
}

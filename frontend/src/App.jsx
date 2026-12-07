import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import RouteTransition from './components/RouteTransition';
import LoadingScreen from './game/ui/LoadingScreen';

import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import LibraryPage from './pages/LibraryPage';
import ProfilePage from './pages/ProfilePage';
import ArPage from './pages/ArPage';
import ChatPage from './pages/ChatPage';
import NotFoundPage from './pages/NotFoundPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminArPage from './pages/admin/AdminArPage';
import AdminExplorePage from './pages/admin/AdminExplorePage';
import AdminLibraryPage from './pages/admin/AdminLibraryPage';

const GameRoute = React.lazy(() => import('./game/GameRoute'));

function PreserveQueryRedirect({ to }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteTransition>
        <Routes>
        {/* Clean React Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/ar" element={<ArPage />} />
        <Route path="/game3d" element={<React.Suspense fallback={<LoadingScreen />}><GameRoute /></React.Suspense>} />
        <Route path="/chat" element={<ChatPage />} />

        {/* Redirect old minigame paths directly to 3D Game */}
        <Route path="/minigame/*" element={<Navigate to="/game3d" replace />} />
        <Route path="/create" element={<Navigate to="/game3d" replace />} />
        <Route path="/play" element={<Navigate to="/game3d" replace />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/ar" element={<AdminArPage />} />
        <Route path="/admin/explore" element={<AdminExplorePage />} />
        <Route path="/admin/library" element={<AdminLibraryPage />} />

        {/* Legacy .html compatibility redirects (preserves ?query params) */}
        <Route path="/index.html" element={<PreserveQueryRedirect to="/" />} />
        <Route path="/explore.html" element={<PreserveQueryRedirect to="/explore" />} />
        <Route path="/library.html" element={<PreserveQueryRedirect to="/library" />} />
        <Route path="/profile.html" element={<PreserveQueryRedirect to="/profile" />} />
        <Route path="/ar.html" element={<PreserveQueryRedirect to="/ar" />} />
        <Route path="/minigame.html" element={<Navigate to="/game3d" replace />} />
        <Route path="/create.html" element={<Navigate to="/game3d" replace />} />
        <Route path="/play.html" element={<Navigate to="/game3d" replace />} />
        <Route path="/chat-tem.html" element={<PreserveQueryRedirect to="/chat" />} />
        <Route path="/admin.html" element={<PreserveQueryRedirect to="/admin" />} />
        <Route path="/admin-ar.html" element={<PreserveQueryRedirect to="/admin/ar" />} />
        <Route path="/admin-explore.html" element={<PreserveQueryRedirect to="/admin/explore" />} />
        <Route path="/admin-thuvien.html" element={<PreserveQueryRedirect to="/admin/library" />} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </RouteTransition>
    </BrowserRouter>
  );
}

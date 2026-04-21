// =============================================================
//  App.jsx — Routing principal + guards d'authentification
//  Chemin : frontend/src/App.jsx
// =============================================================

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage   from './pages/LoginPage';
import PlanningPage from './pages/PlanningPage';
import ProfilePage  from './pages/ProfilePage';

// Guard : redirige vers /login si non connecté
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
      </svg>
    </div>
  );
  return user ? children : <Navigate to="/" replace />;
};

// Guard : redirige vers /planning si déjà connecté
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/planning" replace /> : children;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={
        <PublicRoute><LoginPage /></PublicRoute>
      } />
      <Route path="/planning" element={
        <PrivateRoute><PlanningPage /></PrivateRoute>
      } />
      <Route path="/profil" element={
        <PrivateRoute><ProfilePage /></PrivateRoute>
      } />
      {/* Redirection par défaut */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

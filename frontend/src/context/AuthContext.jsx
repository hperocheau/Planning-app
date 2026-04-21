// =============================================================
//  AuthContext.jsx — Contexte global d'authentification
//  Chemin : frontend/src/context/AuthContext.jsx
// =============================================================

import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // Injecte le token JWT dans tous les appels axios
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Au démarrage, vérifie que le token stocké est encore valide
  useEffect(() => {
    const verifyToken = async () => {
      if (!token) { setLoading(false); return; }
      try {
        const { data } = await axios.get('/api/auth/me');
        setUser(data.user);
      } catch {
        // Token expiré ou invalide → déconnexion silencieuse
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    verifyToken();
  }, []);

  const login = async (email, motDePasse) => {
    const { data } = await axios.post('/api/auth/login', { email, motDePasse });
    localStorage.setItem('token', data.token);
    setToken(data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  // Helpers de rôle
  const isSuperAdmin = user?.profil === 'SUPER_ADMIN';
  const isAdmin      = ['ADMIN', 'SUPER_ADMIN'].includes(user?.profil);
  const isManager    = ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user?.profil);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isSuperAdmin, isAdmin, isManager }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook d'utilisation simplifié
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
};

export default AuthContext;

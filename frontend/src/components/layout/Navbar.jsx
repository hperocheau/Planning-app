// =============================================================
//  Navbar.jsx — Barre de navigation principale
//  Chemin : frontend/src/components/layout/Navbar.jsx
// =============================================================

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiGetTechnicians, apiGetRegions } from '../../api';
import PlanningFormModal from '../planning/PlanningFormModal';

export default function Navbar({ onTechnicianFilter, onRegionFilter }) {
  const { user, logout, isManager } = useAuth();
  const navigate = useNavigate();

  const [technicians,      setTechnicians]      = useState([]);
  const [regions,          setRegions]          = useState([]);
  const [selectedTech,     setSelectedTech]     = useState('');
  const [selectedRegion,   setSelectedRegion]   = useState('');
  const [showForm,         setShowForm]         = useState(false);

  useEffect(() => {
    apiGetTechnicians().then(r => setTechnicians(r.data.technicians));
    apiGetRegions().then(r => setRegions(r.data.regions));
  }, []);

  const handleTechChange = e => {
    setSelectedTech(e.target.value);
    onTechnicianFilter?.(e.target.value || null);
  };

  const handleRegionChange = e => {
    setSelectedRegion(e.target.value);
    onRegionFilter?.(e.target.value || null);
    // Réinitialise le filtre technicien quand on change de région
    setSelectedTech('');
    onTechnicianFilter?.(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      <nav className="bg-white border-b border-gray-200 shadow-sm px-4 py-2.5 flex items-center gap-3 flex-wrap">

        {/* Logo */}
        <div className="flex items-center gap-2 mr-4">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>
          <span className="font-semibold text-gray-800 hidden sm:block">Planning</span>
        </div>

        {/* Filtre Région */}
        <select
          value={selectedRegion}
          onChange={handleRegionChange}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2
                     focus:ring-indigo-500 focus:outline-none bg-white min-w-[150px]"
        >
          <option value="">Toutes les régions</option>
          {regions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>

        {/* Filtre Technicien */}
        <select
          value={selectedTech}
          onChange={handleTechChange}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2
                     focus:ring-indigo-500 focus:outline-none bg-white min-w-[180px]"
        >
          <option value="">Tous les techniciens</option>
          {technicians
            .filter(t => !selectedRegion || t.region === selectedRegion)
            .map(t => (
              <option key={t.id} value={t.id}>
                {t.prenom} {t.nom}
              </option>
            ))}
        </select>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Bouton Nouvelle demande (MANAGER+) */}
        {isManager && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium
                       px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
            </svg>
            Nouvelle demande
          </button>
        )}

        {/* Profil */}
        <button
          onClick={() => navigate('/profil')}
          className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-1.5
                     text-sm hover:bg-gray-50 transition"
        >
          <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center">
            <span className="text-indigo-700 font-semibold text-xs">
              {user?.prenom?.[0]}{user?.nom?.[0]}
            </span>
          </div>
          <span className="hidden sm:block text-gray-700">{user?.prenom} {user?.nom}</span>
        </button>

        {/* Déconnexion */}
        <button
          onClick={handleLogout}
          title="Se déconnecter"
          className="text-gray-400 hover:text-red-500 transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"/>
          </svg>
        </button>
      </nav>

      {/* Modal formulaire */}
      {showForm && (
        <PlanningFormModal
          onClose={() => setShowForm(false)}
          onSuccess={() => { setShowForm(false); window.location.reload(); }}
        />
      )}
    </>
  );
}

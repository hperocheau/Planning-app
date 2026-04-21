// =============================================================
//  ProfilePage.jsx — Page profil utilisateur
//  Chemin : frontend/src/pages/ProfilePage.jsx
// =============================================================

import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/layout/Navbar';

const ROLE_LABELS = {
  SUPER_ADMIN: { label: 'Super Administrateur', color: 'bg-purple-100 text-purple-700' },
  ADMIN:       { label: 'Administrateur',        color: 'bg-blue-100   text-blue-700'   },
  MANAGER:     { label: 'Manager',               color: 'bg-green-100  text-green-700'  },
  TECHNICIEN:  { label: 'Technicien',            color: 'bg-gray-100   text-gray-700'   },
};

export default function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role     = ROLE_LABELS[user?.profil] ?? ROLE_LABELS.TECHNICIEN;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="flex-1 p-6 max-w-2xl mx-auto w-full">

        {/* Bouton retour */}
        <button
          onClick={() => navigate('/planning')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Retour au planning
        </button>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">

          {/* Avatar + nom */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
              <span className="text-indigo-700 font-bold text-xl">
                {user?.prenom?.[0]}{user?.nom?.[0]}
              </span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {user?.prenom} {user?.nom}
              </h1>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mt-1 ${role.color}`}>
                {role.label}
              </span>
            </div>
          </div>

          {/* Infos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Adresse e-mail', value: user?.email },
              { label: 'Région',         value: user?.region },
              { label: 'Rôle',           value: role.label },
              { label: 'Membre depuis',  value: user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })
                : '—' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
                <p className="text-sm font-semibold text-gray-800">{value || '—'}</p>
              </div>
            ))}
          </div>

          {/* Placeholder statistiques */}
          <div className="mt-6 border-t border-gray-100 pt-6">
            <p className="text-sm font-semibold text-gray-500 mb-2">📊 Statistiques</p>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-sm text-indigo-700">
              Les statistiques seront disponibles dans une prochaine version
              (taux de disponibilité, clients les plus demandants, etc.)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

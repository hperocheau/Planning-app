// =============================================================
//  EventDetailModal.jsx — Détail d'une planification
//  Chemin : frontend/src/components/planning/EventDetailModal.jsx
// =============================================================

import { useAuth } from '../../context/AuthContext';
import { STATUT_META } from './PlanningGrid';

const pad = n => String(n).padStart(2, '0');

function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  const date = d.toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  return `${date} à ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const TYPE_LABEL = { MS: 'Maintenance Standard', PR: 'Prestation de Remplacement' };

export default function EventDetailModal({ event, onClose, onEdit, onDelete }) {
  const { isManager } = useAuth();
  const ep     = event?.extendedProps || {};
  const statut = ep.statut || 'PREVISIONNEL';
  const meta   = STATUT_META[statut] || STATUT_META.PREVISIONNEL;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${meta.chip}`}>
              {meta.label}
            </span>
            {ep.typePrestation && (
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                {TYPE_LABEL[ep.typePrestation] || ep.typePrestation}
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition ml-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Corps */}
        <div className="px-6 py-5 space-y-3">
          <Row label="Client"      value={ep.client?.nom} />
          <Row label="Adresse"     value={ep.client?.adresse} />
          <div className="border-t border-gray-100 pt-3 space-y-3">
            <Row label="Technicien" value={`${ep.utilisateur?.prenom || ''} ${ep.utilisateur?.nom || ''}`} />
            <Row label="Région"     value={ep.utilisateur?.region} />
          </div>
          <div className="border-t border-gray-100 pt-3 space-y-3">
            <Row label="Début" value={formatDateTime(event.start)} capitalize />
            <Row label="Fin"   value={formatDateTime(event.end)}   capitalize />
          </div>
          {ep.description && (
            <div className="border-t border-gray-100 pt-3">
              <Row label="Description" value={ep.description} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300
                       rounded-lg hover:bg-gray-50 transition">
            Fermer
          </button>
          {isManager && (
            <div className="flex gap-2">
              {onDelete && (
                <button onClick={onDelete}
                  className="px-4 py-2 text-sm font-medium text-red-600 border border-red-200
                             hover:bg-red-50 rounded-lg transition">
                  Supprimer
                </button>
              )}
              {onEdit && (
                <button onClick={onEdit}
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600
                             hover:bg-indigo-700 rounded-lg transition">
                  Modifier
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, capitalize }) {
  return (
    <div className="flex gap-3">
      <span className="text-xs font-medium text-gray-400 w-24 shrink-0 mt-0.5">{label}</span>
      <span className={`text-sm text-gray-800 ${capitalize ? 'capitalize' : ''}`}>{value || '—'}</span>
    </div>
  );
}

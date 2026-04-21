// =============================================================
//  PlanningFormModal.jsx — Formulaire de planification
//  Chemin : frontend/src/components/planning/PlanningFormModal.jsx
//  Utilisé par : Navbar ("Nouvelle demande") + clic sur le planning
// =============================================================

import { useState, useEffect } from 'react';
import { apiGetTechnicians, apiGetClients, apiCreatePlanning, apiUpdatePlanning } from '../../api';

const toDatetimeLocal = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function PlanningFormModal({
  onClose,
  onSuccess,
  prefillData = null,   // { utilisateurId, dateHeureDebut, dateHeureFin }
  editData    = null,   // Planification existante à modifier
}) {
  const isEdit = !!editData;

  const [form, setForm] = useState({
    utilisateurId:  prefillData?.utilisateurId  || editData?.utilisateur?.id || '',
    clientId:       editData?.client?.id        || '',
    dateHeureDebut: toDatetimeLocal(prefillData?.dateHeureDebut || editData?.dateHeureDebut || ''),
    dateHeureFin:   toDatetimeLocal(prefillData?.dateHeureFin   || editData?.dateHeureFin   || ''),
    typePrestation: editData?.typePrestation     || 'MS',
    description:    editData?.description       || '',
  });

  const [technicians, setTechnicians] = useState([]);
  const [clients,     setClients]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');

  useEffect(() => {
    apiGetTechnicians().then(r => setTechnicians(r.data.technicians));
    apiGetClients().then(r => setClients(r.data.clients));
  }, []);

  const handleChange = e =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        dateHeureDebut: new Date(form.dateHeureDebut).toISOString(),
        dateHeureFin:   new Date(form.dateHeureFin).toISOString(),
      };

      if (isEdit) {
        await apiUpdatePlanning(editData.id, payload);
      } else {
        await apiCreatePlanning(payload);
      }

      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    /* Overlay */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEdit ? 'Modifier la planification' : 'Nouvelle demande de planification'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

          {/* Technicien */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Technicien *</label>
            <select
              name="utilisateurId"
              value={form.utilisateurId}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                         focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="">Sélectionner un technicien</option>
              {technicians.map(t => (
                <option key={t.id} value={t.id}>
                  {t.prenom} {t.nom} — {t.region}
                </option>
              ))}
            </select>
          </div>

          {/* Client */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
            <select
              name="clientId"
              value={form.clientId}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                         focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="">Sélectionner un client</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.nom}</option>
              ))}
            </select>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Début *</label>
              <input
                type="datetime-local"
                name="dateHeureDebut"
                value={form.dateHeureDebut}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                           focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fin *</label>
              <input
                type="datetime-local"
                name="dateHeureFin"
                value={form.dateHeureFin}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                           focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Type de prestation */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type de prestation *</label>
            <div className="flex gap-3">
              {['MS', 'PR'].map(type => (
                <label key={type} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="typePrestation"
                    value={type}
                    checked={form.typePrestation === type}
                    onChange={handleChange}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold
                    ${type === 'MS'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-cyan-100 text-cyan-700'
                    }`}>
                    {type === 'MS' ? 'MS — Maintenance Standard' : 'PR — Prestation de Remplacement'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Détails de l'intervention…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                         focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>

          {/* Erreur */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300
                         rounded-lg hover:bg-gray-50 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600
                         hover:bg-indigo-700 disabled:bg-indigo-400 rounded-lg transition
                         flex items-center gap-2"
            >
              {loading && (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              )}
              {isEdit ? 'Enregistrer' : 'Créer la planification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

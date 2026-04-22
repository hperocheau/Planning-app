// =============================================================
//  PlanningFormModal.jsx — Formulaire de planification
//  Chemin : frontend/src/components/planning/PlanningFormModal.jsx
// =============================================================

import { useState, useEffect } from 'react';
import { apiGetTechnicians, apiGetClients, apiCreatePlanning, apiUpdatePlanning } from '../../api';
import { STATUT_META } from './PlanningGrid';

const pad = n => String(n).padStart(2, '0');
const MINUTES = ['00', '15', '30', '45'];
const HOURS   = Array.from({ length: 14 }, (_, i) => pad(i + 7));

function parseISO(isoStr) {
  if (!isoStr) return { date: '', hour: '08', minute: '00' };
  const d = new Date(isoStr);
  const min = d.getMinutes();
  const roundedMin = MINUTES.reduce((prev, curr) =>
    Math.abs(parseInt(curr) - min) < Math.abs(parseInt(prev) - min) ? curr : prev
  );
  return {
    date:   `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    hour:   pad(d.getHours()) !== '00' ? pad(d.getHours()) : '08',
    minute: roundedMin,
  };
}

const PRESETS = [
  { label: 'Toute la journée', sh: '08', sm: '00', eh: '18', em: '00' },
  { label: '🌅 Matin',         sh: '08', sm: '00', eh: '12', em: '00' },
  { label: '🌇 Après-midi',    sh: '13', sm: '00', eh: '18', em: '00' },
];

export default function PlanningFormModal({ onClose, onSuccess, prefillData = null, editData = null }) {
  const isEdit = !!editData;

  const [form, setForm] = useState(() => {
    const startSrc = editData?.dateHeureDebut || prefillData?.dateHeureDebut || '';
    const endSrc   = editData?.dateHeureFin   || prefillData?.dateHeureFin   || '';
    const sp = parseISO(startSrc);
    const ep = parseISO(endSrc);
    return {
      utilisateurId:  prefillData?.utilisateurId || editData?.utilisateur?.id || '',
      clientId:       editData?.client?.id        || '',
      startDate:      sp.date,
      startHour:      sp.hour,
      startMinute:    sp.minute,
      endDate:        ep.date || sp.date,
      endHour:        ep.hour,
      endMinute:      ep.minute,
      typePrestation: editData?.typePrestation || 'MS',
      statut:         editData?.statut         || 'PREVISIONNEL',
      description:    editData?.description    || '',
    };
  });

  const [technicians, setTechnicians] = useState([]);
  const [clients,     setClients]     = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');

  useEffect(() => {
    apiGetTechnicians().then(r => setTechnicians(r.data.technicians));
    apiGetClients().then(r => setClients(r.data.clients));
  }, []);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const applyPreset = (preset) => setForm(f => ({
    ...f, startHour: preset.sh, startMinute: preset.sm,
    endHour: preset.eh, endMinute: preset.em,
    endDate: f.endDate || f.startDate,
  }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    const { startDate, startHour, startMinute, endDate, endHour, endMinute } = form;
    if (!startDate || !endDate) { setError('Veuillez renseigner les dates de début et de fin.'); return; }
    const dateHeureDebut = new Date(`${startDate}T${startHour}:${startMinute}:00`).toISOString();
    const dateHeureFin   = new Date(`${endDate}T${endHour}:${endMinute}:00`).toISOString();
    if (new Date(dateHeureDebut) >= new Date(dateHeureFin)) {
      setError('La date/heure de début doit être antérieure à la fin.'); return;
    }
    setLoading(true);
    try {
      const payload = {
        utilisateurId: form.utilisateurId, clientId: form.clientId,
        typePrestation: form.typePrestation, statut: form.statut,
        description: form.description || null, dateHeureDebut, dateHeureFin,
      };
      if (isEdit) await apiUpdatePlanning(editData.id, payload);
      else        await apiCreatePlanning(payload);
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-base font-semibold text-gray-900">
            {isEdit ? 'Modifier la planification' : 'Nouvelle demande de planification'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">

          {/* Technicien */}
          <div>
            <Label>Technicien *</Label>
            <select value={form.utilisateurId} onChange={e => set('utilisateurId', e.target.value)}
              required className={selCls}>
              <option value="">Sélectionner un technicien</option>
              {technicians.map(t => (
                <option key={t.id} value={t.id}>{t.prenom} {t.nom} — {t.region}</option>
              ))}
            </select>
          </div>

          {/* Client */}
          <div>
            <Label>Client *</Label>
            <select value={form.clientId} onChange={e => set('clientId', e.target.value)}
              required className={selCls}>
              <option value="">Sélectionner un client</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </div>

          {/* Statut */}
          <div>
            <Label>Statut *</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.entries(STATUT_META).map(([key, { label, chip, dot }]) => (
                <label key={key}
                  className={`flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl
                    border-2 transition text-xs font-medium
                    ${form.statut === key
                      ? `${chip} border-current`
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                  <input type="radio" name="statut" value={key}
                    checked={form.statut === key} onChange={() => set('statut', key)}
                    className="sr-only"/>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`}/>
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Créneaux prédéfinis */}
          <div>
            <Label>Créneau prédéfini</Label>
            <div className="flex gap-2 flex-wrap">
              {PRESETS.map(p => (
                <button key={p.label} type="button" onClick={() => applyPreset(p)}
                  className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg
                             hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700
                             transition text-gray-600">
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Début */}
          <div>
            <Label>Début *</Label>
            <div className="flex gap-2 items-center">
              <input type="date" value={form.startDate}
                onChange={e => set('startDate', e.target.value)} required
                className={`${inpCls} flex-1`}/>
              <TimeSelect hour={form.startHour} minute={form.startMinute}
                onHourChange={v => set('startHour', v)} onMinuteChange={v => set('startMinute', v)}/>
            </div>
          </div>

          {/* Fin */}
          <div>
            <Label>Fin *</Label>
            <div className="flex gap-2 items-center">
              <input type="date" value={form.endDate} min={form.startDate}
                onChange={e => set('endDate', e.target.value)} required
                className={`${inpCls} flex-1`}/>
              <TimeSelect hour={form.endHour} minute={form.endMinute}
                onHourChange={v => set('endHour', v)} onMinuteChange={v => set('endMinute', v)}/>
            </div>
          </div>

          {/* Type de prestation */}
          <div>
            <Label>Type de prestation *</Label>
            <div className="flex gap-3">
              {['MS', 'PR'].map(type => (
                <label key={type}
                  className={`flex items-center gap-2 cursor-pointer px-4 py-2.5 rounded-xl
                    border-2 transition flex-1 justify-center text-sm font-medium
                    ${form.typePrestation === type
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                  <input type="radio" name="typePrestation" value={type}
                    checked={form.typePrestation === type} onChange={() => set('typePrestation', type)}
                    className="sr-only"/>
                  <span className="font-bold">{type}</span>
                  <span className="text-xs">{type === 'MS' ? 'Maintenance Standard' : 'Prestation Remplacement'}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <Label>Description</Label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={3} placeholder="Détails de l'intervention…"
              className={`${inpCls} resize-none`}/>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
              Annuler
            </button>
            <button type="submit" disabled={loading}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600
                         hover:bg-indigo-700 disabled:bg-indigo-400 rounded-lg transition flex items-center gap-2">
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

function TimeSelect({ hour, minute, onHourChange, onMinuteChange }) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      <select value={hour} onChange={e => onHourChange(e.target.value)} className={`${selCls} w-20`}>
        {HOURS.map(h => <option key={h} value={h}>{h}h</option>)}
      </select>
      <span className="text-gray-400 font-bold">:</span>
      <select value={minute} onChange={e => onMinuteChange(e.target.value)} className={`${selCls} w-20`}>
        {MINUTES.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>
  );
}

const Label  = ({ children }) => <label className="block text-sm font-medium text-gray-700 mb-1.5">{children}</label>;
const inpCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none';
const selCls = 'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white';

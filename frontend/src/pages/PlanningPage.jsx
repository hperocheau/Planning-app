// =============================================================
//  PlanningPage.jsx — Page principale du planning
//  Chemin : frontend/src/pages/PlanningPage.jsx
//
//  Layout : h-screen flex flex-col → la grille remplit le reste
//  de la fenêtre sans espace mort en bas.
// =============================================================

import { useState, useEffect, useCallback, useRef } from 'react';
import Navbar            from '../components/layout/Navbar';
import PlanningGrid      from '../components/planning/PlanningGrid';
import PlanningFormModal from '../components/planning/PlanningFormModal';
import EventDetailModal  from '../components/planning/EventDetailModal';
import { apiGetPlannings, apiGetTechnicians, apiDeletePlanning } from '../api';
import { useAuth } from '../context/AuthContext';

export default function PlanningPage() {
  const { isManager } = useAuth();

  const [events,      setEvents]      = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [filters,     setFilters]     = useState({ utilisateurId: null, region: null });
  const [loading,     setLoading]     = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [formModal,   setFormModal]   = useState(null);
  const [editModal,   setEditModal]   = useState(null);

  const dateRangeRef = useRef(null);
  const filtersRef   = useRef(filters);
  useEffect(() => { filtersRef.current = filters; }, [filters]);

  // ── Techniciens ─────────────────────────────────────────────
  useEffect(() => {
    apiGetTechnicians(filters.region ? { regionFilter: filters.region } : {})
      .then(r => setTechnicians(r.data.technicians))
      .catch(console.error);
  }, [filters.region]);

  // ── Fetch événements ────────────────────────────────────────
  const fetchEvents = useCallback(async (range) => {
    if (!range) return;
    setLoading(true);
    try {
      const f = filtersRef.current;
      const { data } = await apiGetPlannings({
        start: range.start, end: range.end,
        ...(f.utilisateurId && { utilisateurId: f.utilisateurId }),
      });
      setEvents(data.events ?? []);
    } catch (err) {
      console.error('Erreur chargement planning', err);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (dateRangeRef.current) fetchEvents(dateRangeRef.current);
  }, [filters, fetchEvents]);

  const refresh = useCallback(() => {
    if (dateRangeRef.current) fetchEvents(dateRangeRef.current);
  }, [fetchEvents]);

  const handleDateRangeChange = useCallback((range) => {
    dateRangeRef.current = range;
    fetchEvents(range);
  }, [fetchEvents]);

  const handleEventClick = useCallback((ev) => setDetailModal(ev), []);

  const handleCellClick = useCallback((techId, date) => {
    if (!isManager) return;
    const debut = new Date(date); debut.setHours(8,  0, 0, 0);
    const fin   = new Date(date); fin.setHours(18, 0, 0, 0);
    setFormModal({ prefillData: { utilisateurId: techId, dateHeureDebut: debut.toISOString(), dateHeureFin: fin.toISOString() } });
  }, [isManager]);

  const handleDelete = async (eventId) => {
    try {
      await apiDeletePlanning(eventId);
      setDetailModal(null);
      refresh();
    } catch (e) { console.error(e); }
  };

  const handleEdit = (ev) => {
    setDetailModal(null);
    setEditModal({
      id:             ev.id,
      dateHeureDebut: ev.start,
      dateHeureFin:   ev.end,
      typePrestation: ev.extendedProps?.typePrestation,
      statut:         ev.extendedProps?.statut,
      description:    ev.extendedProps?.description,
      client:         ev.extendedProps?.client,
      utilisateur:    ev.extendedProps?.utilisateur,
    });
  };

  const filteredTechs = technicians.filter(t =>
    !filters.utilisateurId || t.id === filters.utilisateurId
  );

  return (
    // h-screen + flex flex-col : la page occupe exactement la hauteur de la fenêtre
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">

      <Navbar
        onTechnicianFilter={id     => setFilters(f => ({ ...f, utilisateurId: id }))}
        onRegionFilter    ={region => setFilters(f => ({ ...f, region }))}
        onNewRequest={() => setFormModal({ prefillData: null })}
        loading={loading}
      />

      {/* Zone principale : prend tout l'espace restant */}
      <div className="flex-1 min-h-0 flex flex-col p-3 md:p-4 gap-3 overflow-hidden">

        {/* En-tête discret */}
        <div className="flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-gray-900">Planning des techniciens</h1>
            {loading && (
              <svg className="animate-spin w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            )}
          </div>
          {!isManager && (
            <span className="text-xs text-gray-400 italic">
              💡 Cliquez sur une planification pour voir les détails
            </span>
          )}
        </div>

        {/* Grille — flex-1 pour remplir l'espace restant */}
        <PlanningGrid
          events={events}
          technicians={filteredTechs}
          onDateRangeChange={handleDateRangeChange}
          onEventClick={handleEventClick}
          onCellClick={handleCellClick}
        />
      </div>

      {detailModal && (
        <EventDetailModal
          event={detailModal}
          onClose={() => setDetailModal(null)}
          onEdit={isManager   ? () => handleEdit(detailModal)      : undefined}
          onDelete={isManager ? () => handleDelete(detailModal.id) : undefined}
        />
      )}
      {formModal && isManager && (
        <PlanningFormModal
          prefillData={formModal.prefillData}
          onClose={() => setFormModal(null)}
          onSuccess={() => { setFormModal(null); refresh(); }}
        />
      )}
      {editModal && isManager && (
        <PlanningFormModal
          editData={editModal}
          onClose={() => setEditModal(null)}
          onSuccess={() => { setEditModal(null); refresh(); }}
        />
      )}
    </div>
  );
}

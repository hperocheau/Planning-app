// =============================================================
//  PlanningPage.jsx — Page principale du planning
//  Chemin : frontend/src/pages/PlanningPage.jsx
// =============================================================

import { useState, useEffect, useRef, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin  from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import frLocale from '@fullcalendar/core/locales/fr';

import Navbar from '../components/layout/Navbar';
import PlanningFormModal from '../components/planning/PlanningFormModal';
import { apiGetPlannings, apiGetTechnicians } from '../api';
import { useAuth } from '../context/AuthContext';

// Badge coloré selon le type de prestation
const COLORS = { MS: '#4F46E5', PR: '#0891B2' };

export default function PlanningPage() {
  const { isManager } = useAuth();
  const calendarRef   = useRef(null);

  const [events,       setEvents]       = useState([]);
  const [technicians,  setTechnicians]  = useState([]);
  const [view,         setView]         = useState('timeGridWeek'); // 7j ou mois
  const [filters,      setFilters]      = useState({ utilisateurId: null, region: null });
  const [modalData,    setModalData]    = useState(null);  // null = fermé
  const [editData,     setEditData]     = useState(null);

  // Charger les techniciens pour la légende
  useEffect(() => {
    apiGetTechnicians(filters.region ? { regionFilter: filters.region } : {})
      .then(r => setTechnicians(r.data.technicians));
  }, [filters.region]);

  // Charger les événements
  const loadEvents = useCallback(async (info) => {
    try {
      const params = {
        start: info.startStr,
        end:   info.endStr,
        ...(filters.utilisateurId && { utilisateurId: filters.utilisateurId }),
      };
      const { data } = await apiGetPlannings(params);
      setEvents(data.events);
    } catch (err) {
      console.error('Erreur chargement planning', err);
    }
  }, [filters]);

  // Changer la vue (7j / mois)
  const handleViewChange = (newView) => {
    setView(newView);
    calendarRef.current?.getApi().changeView(newView);
  };

  // Clic sur une case vide → formulaire prérempli avec le technicien
  const handleDateClick = (info) => {
    if (!isManager) return;
    setModalData({
      dateHeureDebut: info.dateStr,
      dateHeureFin:   new Date(new Date(info.dateStr).getTime() + 2 * 3600000).toISOString(),
    });
  };

  // Clic sur un événement existant → modifier
  const handleEventClick = (info) => {
    if (!isManager) return;
    setEditData(info.event.extendedProps);
  };

  const handleModalSuccess = () => {
    setModalData(null);
    setEditData(null);
    calendarRef.current?.getApi().refetchEvents();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Barre de navigation */}
      <Navbar
        onTechnicianFilter={id     => setFilters(f => ({ ...f, utilisateurId: id }))}
        onRegionFilter    ={region => setFilters(f => ({ ...f, region }))}
      />

      {/* Contenu principal */}
      <div className="flex-1 p-4 md:p-6">

        {/* Barre d'outils du planning */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h1 className="text-xl font-bold text-gray-900">Planning des techniciens</h1>

          <div className="flex items-center gap-2">
            {/* Toggle 7j / Mois */}
            <div className="flex bg-white border border-gray-200 rounded-lg p-1 gap-1">
              <button
                onClick={() => handleViewChange('timeGridWeek')}
                className={`px-3 py-1.5 rounded text-sm font-medium transition
                  ${view === 'timeGridWeek'
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'}`}
              >
                7 jours
              </button>
              <button
                onClick={() => handleViewChange('dayGridMonth')}
                className={`px-3 py-1.5 rounded text-sm font-medium transition
                  ${view === 'dayGridMonth'
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Mois
              </button>
            </div>
          </div>
        </div>

        {/* Légende des techniciens */}
        {technicians.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {technicians
              .filter(t => !filters.utilisateurId || t.id === filters.utilisateurId)
              .map((t, i) => (
                <span key={t.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white border border-gray-200 text-gray-700"
                >
                  <span className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: ['#4F46E5','#0891B2','#059669','#D97706','#DC2626','#7C3AED'][i % 6] }}
                  />
                  {t.prenom} {t.nom}
                  <span className="text-gray-400">· {t.region}</span>
                </span>
              ))}
          </div>
        )}

        {/* Légende types */}
        <div className="flex gap-4 mb-4">
          {Object.entries(COLORS).map(([type, color]) => (
            <span key={type} className="flex items-center gap-1.5 text-xs text-gray-600">
              <span className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
              {type === 'MS' ? 'Maintenance Standard' : 'Prestation de Remplacement'}
            </span>
          ))}
        </div>

        {/* Calendrier */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <FullCalendar
            ref={calendarRef}
            plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
            initialView={view}
            locale={frLocale}
            headerToolbar={{
              left:   'prev,next today',
              center: 'title',
              right:  '',
            }}
            events={(info, successCallback, failureCallback) => {
              loadEvents(info)
                .then(() => successCallback(events))
                .catch(failureCallback);
            }}
            eventSources={[{
              events: async (info, successCallback) => {
                try {
                  const params = {
                    start: info.startStr,
                    end:   info.endStr,
                    ...(filters.utilisateurId && { utilisateurId: filters.utilisateurId }),
                  };
                  const { data } = await apiGetPlannings(params);
                  successCallback(data.events);
                } catch { successCallback([]); }
              },
            }]}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            editable={false}
            selectable={isManager}
            height="auto"
            slotMinTime="07:00:00"
            slotMaxTime="20:00:00"
            allDaySlot={false}
            nowIndicator={true}
            businessHours={{ daysOfWeek: [1,2,3,4,5], startTime: '08:00', endTime: '18:00' }}
            eventContent={({ event }) => (
              <div className="px-1 py-0.5 overflow-hidden">
                <div className="font-semibold text-xs truncate">{event.title}</div>
                <div className="text-xs opacity-80 truncate">
                  {event.extendedProps?.utilisateur?.prenom} {event.extendedProps?.utilisateur?.nom}
                </div>
              </div>
            )}
          />
        </div>
      </div>

      {/* Modal Nouvelle demande (clic sur date vide) */}
      {modalData && isManager && (
        <PlanningFormModal
          prefillData={modalData}
          onClose={() => setModalData(null)}
          onSuccess={handleModalSuccess}
        />
      )}

      {/* Modal Modification (clic sur événement) */}
      {editData && isManager && (
        <PlanningFormModal
          editData={editData}
          onClose={() => setEditData(null)}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
}

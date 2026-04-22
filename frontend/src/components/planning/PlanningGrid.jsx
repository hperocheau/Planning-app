// =============================================================
//  PlanningGrid.jsx — Grille planning responsive plein écran
//  Chemin : frontend/src/components/planning/PlanningGrid.jsx
// =============================================================

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// ─── Helpers ─────────────────────────────────────────────────────
const pad = n => String(n).padStart(2, '0');

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}
function addDays(date, n) {
  const d = new Date(date); d.setDate(d.getDate() + n); return d;
}
function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function formatTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function isToday(date) {
  return toDateKey(date) === toDateKey(new Date());
}
function eventOnDay(ev, date) {
  const s = new Date(date); s.setHours(0, 0, 0, 0);
  const e = new Date(date); e.setHours(23, 59, 59, 999);
  return new Date(ev.start) <= e && new Date(ev.end) >= s;
}

// ─── Statuts ─────────────────────────────────────────────────────
export const STATUT_META = {
  PREVISIONNEL:  { label: 'Prévisionnel',   chip: 'bg-indigo-50  border-indigo-300  text-indigo-800',  dot: 'bg-indigo-500',  badge: 'bg-indigo-500'  },
  VALIDE:        { label: 'Validé',          chip: 'bg-green-50   border-green-300   text-green-800',   dot: 'bg-green-500',   badge: 'bg-green-500'   },
  ANNULE:        { label: 'Annulé',          chip: 'bg-red-50     border-red-300     text-red-800',     dot: 'bg-red-500',     badge: 'bg-red-500'     },
  FORMATION:     { label: 'Formation',       chip: 'bg-amber-50   border-amber-300   text-amber-800',   dot: 'bg-amber-500',   badge: 'bg-amber-500'   },
  CONGES:        { label: 'Congés',          chip: 'bg-purple-50  border-purple-300  text-purple-800',  dot: 'bg-purple-500',  badge: 'bg-purple-500'  },
  ARRET_MALADIE: { label: 'Arrêt maladie',  chip: 'bg-slate-50   border-slate-300   text-slate-700',   dot: 'bg-slate-400',   badge: 'bg-slate-400'   },
};

// ─── Composant principal ──────────────────────────────────────────
export default function PlanningGrid({
  events = [], technicians = [],
  onDateRangeChange, onEventClick, onCellClick,
}) {
  const [viewMode,    setViewMode]    = useState('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tooltip,     setTooltip]     = useState(null);
  const tooltipTimeout                = useRef(null);

  // ── Plage de dates ───────────────────────────────────────────
  const dateRange = useMemo(() => {
    if (viewMode === 'week') {
      const monday = getMonday(currentDate);
      return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    }
    const y = currentDate.getFullYear(), m = currentDate.getMonth();
    const days = new Date(y, m + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) => new Date(y, m, i + 1));
  }, [viewMode, currentDate]);

  useEffect(() => {
    onDateRangeChange?.({
      start: dateRange[0].toISOString(),
      end:   addDays(dateRange[dateRange.length - 1], 1).toISOString(),
    });
  }, [dateRange]); // eslint-disable-line

  // ── Index techId → dateKey → events[] ───────────────────────
  const eventMap = useMemo(() => {
    const map = {};
    dateRange.forEach(date => {
      const dk = toDateKey(date);
      events.forEach(ev => {
        if (!eventOnDay(ev, date)) return;
        const techId = ev.resourceId || ev.extendedProps?.utilisateur?.id;
        if (!techId) return;
        if (!map[techId])     map[techId] = {};
        if (!map[techId][dk]) map[techId][dk] = [];
        if (!map[techId][dk].find(e => e.id === ev.id)) map[techId][dk].push(ev);
      });
    });
    return map;
  }, [events, dateRange]);

  // ── Navigation ───────────────────────────────────────────────
  const navigate = useCallback((dir) => {
    setCurrentDate(d => {
      const nd = new Date(d);
      if (viewMode === 'week') nd.setDate(nd.getDate() + dir * 7);
      else nd.setMonth(nd.getMonth() + dir);
      return nd;
    });
  }, [viewMode]);

  const title = useMemo(() => {
    if (viewMode === 'week') {
      const s = dateRange[0], e = dateRange[6];
      if (s.getMonth() === e.getMonth())
        return `${s.getDate()} – ${e.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} ${e.getFullYear()}`;
      return `${s.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} ${e.getFullYear()}`;
    }
    return currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }, [dateRange, viewMode, currentDate]);

  // Tooltip avec délai pour éviter le clignotement
  const handleMouseEnter = (e, ev) => {
    clearTimeout(tooltipTimeout.current);
    const r = e.currentTarget.getBoundingClientRect();
    tooltipTimeout.current = setTimeout(() => {
      setTooltip({ ev, x: r.left + r.width / 2, y: r.top });
    }, 200);
  };
  const handleMouseLeave = () => {
    clearTimeout(tooltipTimeout.current);
    setTooltip(null);
  };

  const isMonth  = viewMode === 'month';
  const techColW = 168; // px, colonne technicien (fixe)

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

      {/* ── Toolbar ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100
                      gap-3 flex-wrap shrink-0 bg-white z-10">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
            </svg>
          </button>
          <button onClick={() => setCurrentDate(new Date())}
            className="px-2.5 py-1 text-xs font-medium border border-gray-300 rounded-lg
                       hover:bg-gray-50 transition text-gray-600">
            Aujourd'hui
          </button>
          <button onClick={() => navigate(1)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
            </svg>
          </button>
          <span className="text-sm font-semibold text-gray-900 capitalize ml-2">{title}</span>
        </div>

        {/* Légende statuts */}
        <div className="hidden lg:flex items-center gap-3 flex-wrap">
          {Object.entries(STATUT_META).map(([key, { label, dot }]) => (
            <span key={key} className="flex items-center gap-1.5 text-xs text-gray-600 whitespace-nowrap">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`}/>
              {label}
            </span>
          ))}
        </div>

        <div className="flex bg-gray-100 rounded-lg p-1 gap-1 shrink-0">
          {[{ k: 'week', l: '7 jours' }, { k: 'month', l: 'Mois' }].map(({ k, l }) => (
            <button key={k} onClick={() => setViewMode(k)}
              className={`px-3 py-1 rounded text-xs font-medium transition
                ${viewMode === k ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* ── Grille scrollable ────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-h-0">
        <table className="border-collapse h-full"
          style={{ width: '100%', tableLayout: isMonth ? 'fixed' : 'auto' }}>

          {/* Colgroup pour contrôler les largeurs */}
          <colgroup>
            <col style={{ width: techColW, minWidth: techColW }}/>
            {dateRange.map((_, i) => (
              <col key={i} style={isMonth
                ? { minWidth: 44 }
                : { minWidth: 120 }
              }/>
            ))}
          </colgroup>

          {/* En-tête */}
          <thead>
            <tr className="bg-gray-50">
              <th className="sticky left-0 z-20 bg-gray-50 border-b border-r border-gray-200
                             px-3 py-2 text-left text-xs font-semibold text-gray-500">
                Technicien
              </th>
              {dateRange.map(date => {
                const today = isToday(date);
                const dn    = date.toLocaleDateString('fr-FR', { weekday: isMonth ? 'narrow' : 'short' });
                return (
                  <th key={toDateKey(date)}
                    className={`border-b border-r border-gray-200 py-2 text-center select-none
                      ${today ? 'bg-indigo-50' : 'bg-gray-50'}`}>
                    <div className={`text-[10px] font-medium uppercase tracking-wide
                      ${today ? 'text-indigo-500' : 'text-gray-400'}`}>{dn}</div>
                    <div className="mt-0.5 flex items-center justify-center">
                      {today ? (
                        <span className="w-5 h-5 bg-indigo-600 text-white rounded-full
                                         flex items-center justify-center text-xs font-bold">
                          {date.getDate()}
                        </span>
                      ) : (
                        <span className={`font-bold text-gray-800 ${isMonth ? 'text-xs' : 'text-sm'}`}>
                          {date.getDate()}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Corps */}
          <tbody>
            {technicians.length === 0 ? (
              <tr>
                <td colSpan={dateRange.length + 1}
                  className="text-center py-16 text-sm text-gray-400">
                  Aucun technicien à afficher.
                </td>
              </tr>
            ) : technicians.map((tech, idx) => {
              const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60';
              return (
                <tr key={tech.id} className="group">
                  {/* Colonne technicien (sticky) */}
                  <td className={`sticky left-0 z-10 border-b border-r border-gray-200
                                  px-2 py-2 align-middle ${rowBg}`}
                      style={{ width: techColW, minWidth: techColW }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-indigo-100 rounded-full flex items-center
                                      justify-center shrink-0">
                        <span className="text-indigo-700 font-semibold text-xs">
                          {tech.prenom?.[0]}{tech.nom?.[0]}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-gray-800 truncate leading-tight">
                          {tech.prenom} {tech.nom}
                        </div>
                        <div className="text-[10px] text-gray-400 truncate">{tech.region}</div>
                      </div>
                    </div>
                  </td>

                  {/* Cases jours */}
                  {dateRange.map(date => {
                    const dk     = toDateKey(date);
                    const today  = isToday(date);
                    const dayEvs = eventMap[tech.id]?.[dk] || [];

                    return (
                      <td key={dk}
                        onClick={() => onCellClick?.(tech.id, date)}
                        className={`border-b border-r border-gray-200 p-1 align-top
                          cursor-pointer hover:bg-indigo-50/40 transition-colors
                          ${today ? 'bg-indigo-50/20' : rowBg}`}>
                        <div className="space-y-0.5 min-h-[2rem]">
                          {dayEvs.map(ev => (
                            <EventChip key={ev.id} ev={ev} isMonth={isMonth}
                              onClick={e => { e.stopPropagation(); onEventClick?.(ev); }}
                              onMouseEnter={e => handleMouseEnter(e, ev)}
                              onMouseLeave={handleMouseLeave}
                            />
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Légende mobile (sous la grille) ─────────────────── */}
      <div className="lg:hidden flex flex-wrap gap-3 px-4 py-2.5 border-t border-gray-100 shrink-0">
        {Object.entries(STATUT_META).map(([key, { label, dot }]) => (
          <span key={key} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className={`w-2 h-2 rounded-full ${dot}`}/>{label}
          </span>
        ))}
      </div>

      {/* ── Tooltip portal ──────────────────────────────────── */}
      {tooltip && createPortal(
        <Tooltip ev={tooltip.ev} x={tooltip.x} y={tooltip.y}/>,
        document.body
      )}
    </div>
  );
}

// ─── Chip ─────────────────────────────────────────────────────────
function EventChip({ ev, isMonth, onClick, onMouseEnter, onMouseLeave }) {
  const statut = ev.extendedProps?.statut || 'PREVISIONNEL';
  const meta   = STATUT_META[statut] || STATUT_META.PREVISIONNEL;
  const client = ev.extendedProps?.client?.nom || '';
  const type   = ev.extendedProps?.typePrestation || '';

  if (isMonth) {
    return (
      <div onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}
        className={`flex items-center gap-1 px-1 py-0.5 rounded border text-[10px] font-medium
          cursor-pointer hover:opacity-75 transition truncate ${meta.chip}`}>
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`}/>
        <span className="truncate">{type}{client ? ` · ${client}` : ''}</span>
      </div>
    );
  }

  return (
    <div onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}
      className={`px-1.5 py-1 rounded border text-xs cursor-pointer hover:opacity-80
        transition leading-tight ${meta.chip}`}>
      <div className="font-semibold text-[11px]">
        {formatTime(ev.start)} – {formatTime(ev.end)}
      </div>
      {client && <div className="truncate text-[11px] opacity-80 mt-0.5">{client}</div>}
      <div className="flex items-center gap-1 mt-0.5">
        <span className={`px-1 py-px rounded text-[9px] font-bold text-white ${meta.badge}`}>
          {meta.label}
        </span>
        <span className="text-[9px] opacity-60">{type}</span>
      </div>
    </div>
  );
}

// ─── Tooltip ──────────────────────────────────────────────────────
function Tooltip({ ev, x, y }) {
  const ep     = ev.extendedProps || {};
  const statut = ep.statut || 'PREVISIONNEL';
  const meta   = STATUT_META[statut] || STATUT_META.PREVISIONNEL;
  const date   = new Date(ev.start).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <div style={{
      position: 'fixed', left: x, top: y - 10,
      transform: 'translate(-50%, -100%)',
      zIndex: 9999, pointerEvents: 'none',
    }}
      className="bg-gray-900 text-white text-xs rounded-xl px-3.5 py-3 shadow-2xl
                 min-w-[190px] max-w-[250px]">
      {/* Flèche */}
      <div style={{
        position: 'absolute', bottom: -5, left: '50%',
        transform: 'translateX(-50%)',
        width: 10, height: 6, background: '#111827',
        clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
      }}/>

      <div className="space-y-2">
        {/* Statut + type */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${meta.badge}`}>
            {meta.label}
          </span>
          {ep.typePrestation && (
            <span className="text-[10px] text-gray-400 font-medium">
              {ep.typePrestation === 'MS' ? 'Maintenance Standard' : 'Prestation Remplacement'}
            </span>
          )}
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-wide text-gray-400">Client</p>
          <p className="font-medium">{ep.client?.nom || '—'}</p>
          {ep.client?.adresse && <p className="text-[10px] text-gray-400 mt-0.5">{ep.client.adresse}</p>}
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-wide text-gray-400">Technicien</p>
          <p className="font-medium">{ep.utilisateur?.prenom} {ep.utilisateur?.nom}</p>
          <p className="text-[10px] text-gray-400">{ep.utilisateur?.region}</p>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-wide text-gray-400">Horaire</p>
          <p className="capitalize text-[11px]">{date}</p>
          <p className="font-medium">{formatTime(ev.start)} → {formatTime(ev.end)}</p>
        </div>

        {ep.description && (
          <div>
            <p className="text-[10px] uppercase tracking-wide text-gray-400">Description</p>
            <p className="opacity-90 text-[11px] line-clamp-3">{ep.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}

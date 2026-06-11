// Hauptseite: Sidebar + Kopfzeile (Navigation, Ansichtsumschalter)
// + Monats-/Wochenansicht + Modals für Termine und Teilen.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api';
import Sidebar from '../components/Sidebar';
import MonthView from '../components/MonthView';
import WeekView from '../components/WeekView';
import EventModal from '../components/EventModal';
import ShareModal from '../components/ShareModal';
import { MONTHS, startOfWeek, addDays } from '../utils/date';

export default function CalendarPage() {
  const location = useLocation();

  const [calendars, setCalendars] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [events, setEvents] = useState([]);
  const [view, setView] = useState('month'); // 'month' | 'week'
  const [currentDate, setCurrentDate] = useState(new Date());

  // Modal-Zustand: { event } zum Bearbeiten, { defaultStart } zum Anlegen
  const [modal, setModal] = useState(null);
  const [showShare, setShowShare] = useState(false);

  const selectedCalendar = calendars.find((c) => c.id === selectedId) ?? null;
  const canWrite = ['admin', 'write'].includes(selectedCalendar?.role);

  /* ---------- Daten laden ---------- */

  const loadCalendars = useCallback(async () => {
    const data = await api('/calendars');
    setCalendars(data.calendars);
    return data.calendars;
  }, []);

  // Initial: Kalender laden; ggf. den per Invite beigetretenen vorauswählen.
  useEffect(() => {
    loadCalendars().then((cals) => {
      const preferred = location.state?.selectCalendarId;
      if (preferred && cals.some((c) => c.id === preferred)) {
        setSelectedId(preferred);
      } else if (cals.length > 0) {
        setSelectedId((prev) => prev ?? cals[0].id);
      }
    });
  }, [loadCalendars, location.state]);

  // Sichtbarer Zeitraum (mit Puffer, damit das Monatsraster komplett gefüllt ist)
  const range = useMemo(() => {
    if (view === 'month') {
      const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const gridStart = startOfWeek(first);
      return { from: gridStart, to: addDays(gridStart, 42) };
    }
    const weekStart = startOfWeek(currentDate);
    return { from: weekStart, to: addDays(weekStart, 7) };
  }, [view, currentDate]);

  const loadEvents = useCallback(async () => {
    if (!selectedId) {
      setEvents([]);
      return;
    }
    const params = new URLSearchParams({
      from: range.from.toISOString(),
      to: range.to.toISOString(),
    });
    const data = await api(`/calendars/${selectedId}/events?${params}`);
    setEvents(data.events);
  }, [selectedId, range]);

  useEffect(() => {
    loadEvents().catch(console.error);
  }, [loadEvents]);

  /* ---------- Aktionen ---------- */

  async function handleCreateCalendar(name) {
    const data = await api('/calendars', { method: 'POST', body: { name } });
    await loadCalendars();
    setSelectedId(data.calendar.id);
  }

  async function handleSaveEvent(payload) {
    if (modal.event) {
      await api(`/calendars/${selectedId}/events/${modal.event.id}`, {
        method: 'PATCH',
        body: payload,
      });
    } else {
      await api(`/calendars/${selectedId}/events`, { method: 'POST', body: payload });
    }
    setModal(null);
    await loadEvents();
  }

  async function handleDeleteEvent() {
    await api(`/calendars/${selectedId}/events/${modal.event.id}`, { method: 'DELETE' });
    setModal(null);
    await loadEvents();
  }

  /** Navigation: einen Monat bzw. eine Woche vor/zurück */
  function navigate(direction) {
    setCurrentDate((d) => {
      if (view === 'month') {
        return new Date(d.getFullYear(), d.getMonth() + direction, 1);
      }
      return addDays(d, direction * 7);
    });
  }

  /* ---------- Kopfzeilen-Titel ---------- */
  const headerTitle =
    view === 'month'
      ? `${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`
      : (() => {
          const ws = startOfWeek(currentDate);
          const we = addDays(ws, 6);
          return `${ws.getDate()}. ${MONTHS[ws.getMonth()].slice(0, 3)} – ${we.getDate()}. ${MONTHS[we.getMonth()].slice(0, 3)} ${we.getFullYear()}`;
        })();

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar
        calendars={calendars}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onCreate={handleCreateCalendar}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Kopfzeile */}
        <header className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
          <h2 className="min-w-0 truncate text-lg font-bold text-gray-800">
            {selectedCalendar?.name ?? 'Kein Kalender ausgewählt'}
          </h2>

          <div className="ml-auto flex items-center gap-2">
            {/* Zeitraum-Navigation */}
            <button
              onClick={() => navigate(-1)}
              className="rounded-lg px-2 py-1.5 text-gray-500 hover:bg-gray-100"
              aria-label="Zurück"
            >
              ‹
            </button>
            <span className="w-44 text-center text-sm font-medium text-gray-700">
              {headerTitle}
            </span>
            <button
              onClick={() => navigate(1)}
              className="rounded-lg px-2 py-1.5 text-gray-500 hover:bg-gray-100"
              aria-label="Vor"
            >
              ›
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
            >
              Heute
            </button>

            {/* Ansichtsumschalter */}
            <div className="flex overflow-hidden rounded-lg border border-gray-300 text-sm">
              <button
                onClick={() => setView('month')}
                className={`px-3 py-1.5 ${view === 'month' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >
                Monat
              </button>
              <button
                onClick={() => setView('week')}
                className={`px-3 py-1.5 ${view === 'week' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >
                Woche
              </button>
            </div>

            {selectedCalendar && (
              <button
                onClick={() => setShowShare(true)}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Teilen
              </button>
            )}
          </div>
        </header>

        {/* Kalenderfläche */}
        <div className="min-h-0 flex-1">
          {!selectedCalendar ? (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
              Lege links einen Kalender an, um zu starten.
            </div>
          ) : view === 'month' ? (
            <MonthView
              currentDate={currentDate}
              events={events}
              canWrite={canWrite}
              onDayClick={(day) => {
                const start = new Date(day);
                start.setHours(9, 0, 0, 0); // sinnvoller Standard
                setModal({ defaultStart: start });
              }}
              onEventClick={(event) => setModal({ event })}
            />
          ) : (
            <WeekView
              currentDate={currentDate}
              events={events}
              canWrite={canWrite}
              onSlotClick={(slot) => setModal({ defaultStart: slot })}
              onEventClick={(event) => setModal({ event })}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      {modal && (
        <EventModal
          event={modal.event}
          defaultStart={modal.defaultStart ?? new Date()}
          canWrite={canWrite}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => setModal(null)}
        />
      )}
      {showShare && selectedCalendar && (
        <ShareModal calendar={selectedCalendar} onClose={() => setShowShare(false)} />
      )}
    </div>
  );
}

// Monatsansicht: 6x7-Raster im Stil von TimeTree.
// Termine werden als farbige Chips in den Tageszellen angezeigt.
import {
  WEEKDAYS,
  getMonthGrid,
  isToday,
  isSameDay,
  eventTouchesDay,
  formatTime,
} from '../utils/date';

const MAX_VISIBLE_EVENTS = 3; // mehr Termine werden als "+n weitere" zusammengefasst

export default function MonthView({ currentDate, events, onDayClick, onEventClick, canWrite }) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const days = getMonthGrid(year, month);

  return (
    <div className="flex h-full flex-col">
      {/* Wochentags-Kopfzeile */}
      <div className="grid grid-cols-7 border-b border-gray-200 bg-white">
        {WEEKDAYS.map((wd, i) => (
          <div
            key={wd}
            className={`py-2 text-center text-xs font-semibold uppercase tracking-wide ${
              i >= 5 ? 'text-rose-400' : 'text-gray-500'
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Tagesraster */}
      <div className="grid flex-1 grid-cols-7 grid-rows-6">
        {days.map((day) => {
          const inMonth = day.getMonth() === month;
          const dayEvents = events
            .filter((e) => eventTouchesDay(e, day))
            .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
          const hidden = dayEvents.length - MAX_VISIBLE_EVENTS;

          return (
            <div
              key={day.toISOString()}
              onClick={() => canWrite && onDayClick(day)}
              className={`flex min-h-0 flex-col gap-0.5 overflow-hidden border-b border-r border-gray-100 p-1 transition-colors ${
                inMonth ? 'bg-white' : 'bg-gray-50 text-gray-400'
              } ${canWrite ? 'cursor-pointer hover:bg-blue-50/60' : ''}`}
            >
              {/* Tageszahl, heutiger Tag hervorgehoben */}
              <span
                className={`mb-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  isToday(day)
                    ? 'bg-blue-600 text-white'
                    : inMonth
                      ? 'text-gray-700'
                      : 'text-gray-400'
                }`}
              >
                {day.getDate()}
              </span>

              {/* Termin-Chips */}
              {dayEvents.slice(0, MAX_VISIBLE_EVENTS).map((event) => {
                const startsToday = isSameDay(new Date(event.start_time), day);
                return (
                  <button
                    key={event.id}
                    onClick={(e) => {
                      e.stopPropagation(); // Klick soll nicht zusätzlich den Tag öffnen
                      onEventClick(event);
                    }}
                    className="truncate rounded px-1.5 py-0.5 text-left text-xs font-medium text-white hover:opacity-80"
                    style={{ backgroundColor: event.color }}
                    title={event.title}
                  >
                    {startsToday && (
                      <span className="mr-1 opacity-80">{formatTime(event.start_time)}</span>
                    )}
                    {event.title}
                  </button>
                );
              })}

              {hidden > 0 && (
                <span className="px-1.5 text-xs text-gray-500">+{hidden} weitere</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Wochenansicht: 7 Spalten mit Stundenraster (0–24 Uhr).
// Termine werden anhand ihrer Uhrzeit absolut positioniert.
import {
  WEEKDAYS,
  startOfWeek,
  addDays,
  startOfDay,
  isToday,
  eventTouchesDay,
  formatTime,
} from '../utils/date';

const HOUR_HEIGHT = 48; // Pixel pro Stunde

/** Berechnet top/height (in px) eines Events innerhalb eines Tages. */
function eventPosition(event, day) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  // Auf die Tagesgrenzen zuschneiden (für mehrtägige Termine)
  const start = Math.max(new Date(event.start_time), dayStart);
  const end = Math.min(new Date(event.end_time), dayEnd);
  const top = ((start - dayStart) / 3_600_000) * HOUR_HEIGHT;
  const height = Math.max(((end - start) / 3_600_000) * HOUR_HEIGHT, 20);
  return { top, height };
}

export default function WeekView({ currentDate, events, onSlotClick, onEventClick, canWrite }) {
  const weekStart = startOfWeek(currentDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Kopfzeile mit Datum pro Spalte */}
      <div className="grid grid-cols-[3.5rem_repeat(7,1fr)] border-b border-gray-200 bg-white">
        <div />
        {days.map((day, i) => (
          <div key={i} className="border-l border-gray-100 py-2 text-center">
            <div className={`text-xs ${i >= 5 ? 'text-rose-400' : 'text-gray-500'}`}>
              {WEEKDAYS[i]}
            </div>
            <div
              className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${
                isToday(day) ? 'bg-blue-600 text-white' : 'text-gray-700'
              }`}
            >
              {day.getDate()}
            </div>
          </div>
        ))}
      </div>

      {/* Scrollbares Stundenraster */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-[3.5rem_repeat(7,1fr)]">
          {/* Zeitachse links */}
          <div>
            {hours.map((h) => (
              <div
                key={h}
                style={{ height: HOUR_HEIGHT }}
                className="pr-2 text-right text-xs text-gray-400"
              >
                {String(h).padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Tagesspalten */}
          {days.map((day, i) => (
            <div key={i} className="relative border-l border-gray-100">
              {/* Stundenlinien; Klick legt einen Termin zu dieser Stunde an */}
              {hours.map((h) => (
                <div
                  key={h}
                  style={{ height: HOUR_HEIGHT }}
                  onClick={() => {
                    if (!canWrite) return;
                    const slot = new Date(day);
                    slot.setHours(h, 0, 0, 0);
                    onSlotClick(slot);
                  }}
                  className={`border-b border-gray-100 ${
                    canWrite ? 'cursor-pointer hover:bg-blue-50/60' : ''
                  }`}
                />
              ))}

              {/* Termine dieses Tages */}
              {events.filter((e) => eventTouchesDay(e, day)).map((event) => {
                const { top, height } = eventPosition(event, day);
                return (
                  <button
                    key={event.id}
                    onClick={() => onEventClick(event)}
                    style={{ top, height, backgroundColor: event.color }}
                    className="absolute inset-x-0.5 overflow-hidden rounded px-1.5 py-0.5 text-left text-xs font-medium text-white shadow-sm hover:opacity-80"
                    title={event.title}
                  >
                    <div className="truncate">{event.title}</div>
                    <div className="truncate opacity-80">
                      {formatTime(event.start_time)} – {formatTime(event.end_time)}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Datums-Hilfsfunktionen (Wochenstart: Montag, wie in Deutschland üblich).

export const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export const MONTHS = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Montag der Woche, in der `date` liegt */
export function startOfWeek(date) {
  const d = startOfDay(date);
  const day = (d.getDay() + 6) % 7; // Mo=0 … So=6
  return addDays(d, -day);
}

export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(date) {
  return isSameDay(date, new Date());
}

/**
 * Liefert ein 6x7-Raster (42 Tage) für die Monatsansicht,
 * beginnend mit dem Montag vor dem Monatsersten.
 */
export function getMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  let cursor = startOfWeek(first);
  const days = [];
  for (let i = 0; i < 42; i++) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

/** "14:30" */
export function formatTime(date) {
  return new Date(date).toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "2026-06-11" – für <input type="date"> */
export function toDateInputValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "14:30" – für <input type="time"> */
export function toTimeInputValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Prüft, ob ein Event (mit start_time/end_time) den Tag `day` berührt */
export function eventTouchesDay(event, day) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  return new Date(event.start_time) < dayEnd && new Date(event.end_time) > dayStart;
}

// Modal zum Erstellen und Bearbeiten von Terminen.
import { useState } from 'react';
import { toDateInputValue, toTimeInputValue } from '../utils/date';

// TimeTree-ähnliche Farbpalette
export const EVENT_COLORS = [
  '#3b82f6', '#ef4444', '#f59e0b', '#10b981',
  '#8b5cf6', '#ec4899', '#06b6d4', '#64748b',
];

export default function EventModal({ event, defaultStart, canWrite, onSave, onDelete, onClose }) {
  const isNew = !event;
  const start = event ? new Date(event.start_time) : defaultStart;
  const end = event
    ? new Date(event.end_time)
    : new Date(defaultStart.getTime() + 60 * 60 * 1000); // Standard: 1 Stunde

  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [date, setDate] = useState(toDateInputValue(start));
  const [startTime, setStartTime] = useState(toTimeInputValue(start));
  const [endTime, setEndTime] = useState(toTimeInputValue(end));
  const [color, setColor] = useState(event?.color ?? EVENT_COLORS[0]);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const startDt = new Date(`${date}T${startTime}`);
    const endDt = new Date(`${date}T${endTime}`);
    if (endDt <= startDt) {
      setError('Die Endzeit muss nach der Startzeit liegen.');
      return;
    }
    try {
      await onSave({
        title,
        description,
        start_time: startDt.toISOString(),
        end_time: endDt.toISOString(),
        color,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    // Halbtransparenter Hintergrund; Klick darauf schließt das Modal
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-bold text-gray-800">
          {isNew ? 'Neuer Termin' : canWrite ? 'Termin bearbeiten' : 'Termin'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titel"
            required
            disabled={!canWrite}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Beschreibung (optional)"
            rows={3}
            disabled={!canWrite}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
          />

          <div className="flex gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              disabled={!canWrite}
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              disabled={!canWrite}
              className="w-26 rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
              disabled={!canWrite}
              className="w-26 rounded-lg border border-gray-300 px-2 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-50"
            />
          </div>

          {/* Farbauswahl */}
          {canWrite && (
            <div className="flex gap-2">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-gray-700 ring-offset-2' : ''
                  }`}
                  aria-label={`Farbe ${c}`}
                />
              ))}
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-between pt-2">
            {!isNew && canWrite ? (
              <button
                type="button"
                onClick={onDelete}
                className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Löschen
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
              >
                Schließen
              </button>
              {canWrite && (
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Speichern
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

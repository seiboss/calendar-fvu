// Seitenleiste: Kalenderliste zum Umschalten + Formular für neue Kalender.
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = { admin: 'Admin', write: 'Schreibrecht', read: 'Leserecht' };

export default function Sidebar({ calendars, selectedId, onSelect, onCreate }) {
  const { user, logout } = useAuth();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  async function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreate(newName.trim());
    setNewName('');
    setCreating(false);
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
      <div className="border-b border-gray-200 p-4">
        <h1 className="text-lg font-bold text-gray-800">🗓️ calendar-fvu</h1>
        <p className="truncate text-sm text-gray-500">{user?.name}</p>
      </div>

      {/* Kalenderliste */}
      <nav className="flex-1 overflow-y-auto p-2">
        <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
          Meine Kalender
        </p>
        {calendars.map((cal) => (
          <button
            key={cal.id}
            onClick={() => onSelect(cal.id)}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
              cal.id === selectedId
                ? 'bg-blue-50 font-semibold text-blue-700'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: cal.color }}
            />
            <span className="flex-1 truncate">{cal.name}</span>
            <span className="text-xs text-gray-400">{ROLE_LABELS[cal.role]}</span>
          </button>
        ))}

        {/* Neuen Kalender anlegen */}
        {creating ? (
          <form onSubmit={handleCreate} className="mt-2 px-2">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Kalendername"
              className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
            />
            <div className="mt-1.5 flex gap-1.5">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-blue-600 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Anlegen
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 rounded-lg bg-gray-100 py-1 text-xs text-gray-600 hover:bg-gray-200"
              >
                Abbrechen
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setCreating(true)}
            className="mt-2 w-full rounded-lg px-3 py-2 text-left text-sm text-blue-600 hover:bg-blue-50"
          >
            + Neuer Kalender
          </button>
        )}
      </nav>

      <div className="border-t border-gray-200 p-3">
        <button
          onClick={logout}
          className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-500 hover:bg-gray-100"
        >
          Abmelden
        </button>
      </div>
    </aside>
  );
}

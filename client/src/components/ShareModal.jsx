// Modal für das Einladungs-System: Mitglieder anzeigen und
// Einladungslinks mit Schreib- oder Leserechten generieren.
import { useEffect, useState } from 'react';
import { api } from '../api';

const ROLE_LABELS = { admin: 'Admin', write: 'Schreibrecht', read: 'Leserecht' };

export default function ShareModal({ calendar, onClose }) {
  const [members, setMembers] = useState([]);
  const [inviteRole, setInviteRole] = useState('write');
  const [inviteUrl, setInviteUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = calendar.role === 'admin';

  useEffect(() => {
    api(`/calendars/${calendar.id}/members`)
      .then((data) => setMembers(data.members))
      .catch((err) => setError(err.message));
  }, [calendar.id]);

  /** Erstellt serverseitig ein Token und baut daraus die Invite-URL. */
  async function generateLink() {
    setError('');
    setCopied(false);
    try {
      const data = await api(`/calendars/${calendar.id}/invites`, {
        method: 'POST',
        body: { role: inviteRole },
      });
      setInviteUrl(`${window.location.origin}/invite/${data.invite.token}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-bold text-gray-800">
          „{calendar.name}" teilen
        </h2>

        {/* Einladungslink generieren (nur für Admins) */}
        {isAdmin && (
          <div className="mb-5 rounded-xl bg-gray-50 p-4">
            <p className="mb-2 text-sm font-medium text-gray-700">Einladungslink erstellen</p>
            <div className="flex gap-2">
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="write">Schreibrecht</option>
                <option value="read">Leserecht</option>
              </select>
              <button
                onClick={generateLink}
                className="flex-1 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Link generieren
              </button>
            </div>

            {inviteUrl && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  readOnly
                  value={inviteUrl}
                  onFocus={(e) => e.target.select()}
                  className="flex-1 truncate rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-600"
                />
                <button
                  onClick={copyLink}
                  className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-300"
                >
                  {copied ? '✓ Kopiert' : 'Kopieren'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Mitgliederliste */}
        <p className="mb-2 text-sm font-medium text-gray-700">
          Mitglieder ({members.length})
        </p>
        <ul className="max-h-48 space-y-1 overflow-y-auto">
          {members.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-gray-50"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-800">{m.name}</p>
                <p className="truncate text-xs text-gray-400">{m.email}</p>
              </div>
              <span className="ml-2 shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {ROLE_LABELS[m.role]}
              </span>
            </li>
          ))}
        </ul>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

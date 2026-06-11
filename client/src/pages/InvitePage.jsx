// Beitrittsseite für Einladungslinks (/invite/:token).
// Zeigt eine Vorschau des Kalenders und tritt nach Bestätigung bei.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

const ROLE_LABELS = { write: 'Schreibrechten', read: 'Leserechten' };

export default function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  // Vorschau laden (Kalendername, Rolle, Einladender)
  useEffect(() => {
    api(`/invites/${token}`)
      .then((data) => setInvite(data.invite))
      .catch((err) => setError(err.message));
  }, [token]);

  async function handleJoin() {
    setJoining(true);
    setError('');
    try {
      const data = await api(`/invites/${token}/join`, { method: 'POST' });
      // Nach dem Beitritt direkt den Kalender öffnen
      navigate('/', { state: { selectCalendarId: data.calendar_id } });
    } catch (err) {
      setError(err.message);
      setJoining(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-lg">
        {error && !invite ? (
          <>
            <p className="mb-4 text-4xl">😕</p>
            <p className="text-sm text-gray-600">{error}</p>
            <button
              onClick={() => navigate('/')}
              className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Zur Übersicht
            </button>
          </>
        ) : !invite ? (
          <p className="text-sm text-gray-500">Einladung wird geladen…</p>
        ) : (
          <>
            <p className="mb-4 text-4xl">📨</p>
            <h1 className="mb-2 text-xl font-bold text-gray-800">Einladung</h1>
            <p className="text-sm text-gray-600">
              <strong>{invite.invited_by}</strong> lädt dich ein, dem Kalender{' '}
              <strong>„{invite.calendar_name}"</strong> mit{' '}
              <strong>{ROLE_LABELS[invite.role]}</strong> beizutreten.
            </p>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button
              onClick={handleJoin}
              disabled={joining}
              className="mt-6 w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {joining ? 'Trete bei…' : 'Beitreten'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

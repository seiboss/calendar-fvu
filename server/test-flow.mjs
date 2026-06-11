// End-to-End-Smoke-Test gegen die laufende API (http://localhost:4000).
// Spielt den kompletten Flow durch: Registrierung → Kalender → Termin →
// Einladungslink → Beitritt → Berechtigungsprüfung.
const BASE = 'http://localhost:4000/api';
let failures = 0;

async function call(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json();
  return { status: res.status, data };
}

function check(name, ok, detail = '') {
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` – ${detail}` : ''}`);
  if (!ok) failures++;
}

const suffix = Date.now(); // eindeutige E-Mails pro Testlauf

// 1) Zwei Nutzer registrieren
const anna = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Anna Admin', email: `anna${suffix}@test.de`, password: 'passwort123' },
});
check('Registrierung Anna', anna.status === 201);

const ben = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Ben Besucher', email: `ben${suffix}@test.de`, password: 'passwort123' },
});
check('Registrierung Ben', ben.status === 201);

const annaToken = anna.data.token;
const benToken = ben.data.token;

// 2) Doppelte Registrierung muss abgelehnt werden
const dup = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Anna 2', email: `anna${suffix}@test.de`, password: 'passwort123' },
});
check('Doppelte E-Mail wird abgelehnt (409)', dup.status === 409);

// 3) Login
const login = await call('/auth/login', {
  method: 'POST',
  body: { email: `anna${suffix}@test.de`, password: 'passwort123' },
});
check('Login Anna', login.status === 200 && !!login.data.token);

const badLogin = await call('/auth/login', {
  method: 'POST',
  body: { email: `anna${suffix}@test.de`, password: 'falsch123' },
});
check('Falsches Passwort wird abgelehnt (401)', badLogin.status === 401);

// 4) Anna legt einen Kalender an → wird automatisch Admin
const cal = await call('/calendars', {
  method: 'POST',
  token: annaToken,
  body: { name: 'Vereinsheim', color: '#10b981' },
});
check('Kalender anlegen', cal.status === 201 && cal.data.calendar.role === 'admin');
const calId = cal.data.calendar.id;

// 5) Anna legt einen Termin an
const event = await call(`/calendars/${calId}/events`, {
  method: 'POST',
  token: annaToken,
  body: {
    title: 'Platzpflege',
    description: 'Rasen mähen',
    start_time: '2026-06-15T09:00:00.000Z',
    end_time: '2026-06-15T11:00:00.000Z',
    color: '#ef4444',
  },
});
check('Termin anlegen', event.status === 201);
const eventId = event.data.event.id;

// 6) Ungültiger Termin (Ende vor Start) wird abgelehnt
const badEvent = await call(`/calendars/${calId}/events`, {
  method: 'POST',
  token: annaToken,
  body: {
    title: 'Kaputt',
    start_time: '2026-06-15T11:00:00.000Z',
    end_time: '2026-06-15T09:00:00.000Z',
  },
});
check('Endzeit vor Startzeit wird abgelehnt (400)', badEvent.status === 400);

// 7) Ben sieht den fremden Kalender nicht
const benCals = await call('/calendars', { token: benToken });
check('Ben sieht fremden Kalender nicht', benCals.data.calendars.length === 0);

const benEvents = await call(`/calendars/${calId}/events`, { token: benToken });
check('Ben bekommt 404 für fremden Kalender', benEvents.status === 404);

// 8) Anna generiert einen Einladungslink mit Leserechten
const invite = await call(`/calendars/${calId}/invites`, {
  method: 'POST',
  token: annaToken,
  body: { role: 'read' },
});
check('Einladungslink generieren', invite.status === 201 && !!invite.data.invite.token);
const inviteToken = invite.data.invite.token;
console.log(`   → Link: http://localhost:5173/invite/${inviteToken}`);

// 9) Ben darf selbst keinen Link erstellen (kein Mitglied / kein Admin)
const benInvite = await call(`/calendars/${calId}/invites`, {
  method: 'POST',
  token: benToken,
  body: { role: 'write' },
});
check('Nicht-Admin darf keinen Link erstellen', benInvite.status === 404 || benInvite.status === 403);

// 10) Ben sieht die Einladungs-Vorschau und tritt bei
const preview = await call(`/invites/${inviteToken}`, { token: benToken });
check(
  'Einladungs-Vorschau',
  preview.status === 200 && preview.data.invite.calendar_name === 'Vereinsheim'
);

const join = await call(`/invites/${inviteToken}/join`, { method: 'POST', token: benToken });
check('Beitritt per Link', join.status === 200 && join.data.calendar_id === calId);

// 11) Ben ist jetzt Mitglied mit Leserechten und sieht Termine
const benCals2 = await call('/calendars', { token: benToken });
const joined = benCals2.data.calendars.find((c) => c.id === calId);
check('Ben ist Mitglied mit Rolle "read"', joined?.role === 'read');

const benEvents2 = await call(`/calendars/${calId}/events`, { token: benToken });
check(
  'Ben sieht Termine (Leserecht)',
  benEvents2.status === 200 && benEvents2.data.events.length === 1
);

// 12) Aber: Ben darf mit Leserechten keine Termine anlegen oder löschen
const benWrite = await call(`/calendars/${calId}/events`, {
  method: 'POST',
  token: benToken,
  body: {
    title: 'Hack',
    start_time: '2026-06-16T09:00:00.000Z',
    end_time: '2026-06-16T10:00:00.000Z',
  },
});
check('Leserecht: Termin anlegen verboten (403)', benWrite.status === 403);

const benDelete = await call(`/calendars/${calId}/events/${eventId}`, {
  method: 'DELETE',
  token: benToken,
});
check('Leserecht: Termin löschen verboten (403)', benDelete.status === 403);

// 13) Erneuter Beitritt ändert die Rolle nicht (kein Downgrade/Upgrade)
const invite2 = await call(`/calendars/${calId}/invites`, {
  method: 'POST',
  token: annaToken,
  body: { role: 'write' },
});
await call(`/invites/${invite2.data.invite.token}/join`, { method: 'POST', token: benToken });
const benCals3 = await call('/calendars', { token: benToken });
check(
  'Erneuter Beitritt behält bestehende Rolle',
  benCals3.data.calendars.find((c) => c.id === calId)?.role === 'read'
);

// 14) Anna befördert Ben zu Schreibrechten → jetzt darf er Termine anlegen
const promote = await call(`/calendars/${calId}/members/${ben.data.user.id}`, {
  method: 'PATCH',
  token: annaToken,
  body: { role: 'write' },
});
check('Admin ändert Rolle auf "write"', promote.status === 200);

const benWrite2 = await call(`/calendars/${calId}/events`, {
  method: 'POST',
  token: benToken,
  body: {
    title: 'Bens Termin',
    start_time: '2026-06-17T18:00:00.000Z',
    end_time: '2026-06-17T20:00:00.000Z',
  },
});
check('Schreibrecht: Termin anlegen erlaubt', benWrite2.status === 201);

// 15) Zeitraumfilter der Monatsansicht
const range = await call(
  `/calendars/${calId}/events?from=2026-06-01T00:00:00.000Z&to=2026-07-01T00:00:00.000Z`,
  { token: annaToken }
);
check('Zeitraumfilter liefert beide Termine', range.data.events.length === 2);

// 16) Ungültiges Invite-Token
const badInvite = await call('/invites/gibtsnicht123', { token: benToken });
check('Ungültiger Einladungslink (404)', badInvite.status === 404);

console.log(
  failures === 0
    ? '\n🎉 Alle Tests bestanden.'
    : `\n💥 ${failures} Test(s) fehlgeschlagen.`
);
process.exit(failures === 0 ? 0 : 1);

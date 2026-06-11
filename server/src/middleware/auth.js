// Authentifizierungs- und Autorisierungs-Middleware.
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret';

/** Erstellt ein signiertes JWT für einen Nutzer. */
export function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  });
}

/**
 * Prüft den "Authorization: Bearer <token>"-Header.
 * Bei Erfolg steht der Nutzer unter `req.user` zur Verfügung.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Nicht angemeldet.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Ungültiges oder abgelaufenes Token.' });
  }
}

/**
 * Factory: prüft, ob der angemeldete Nutzer im Kalender (req.params.calendarId)
 * eine der erlaubten Rollen besitzt. Speichert die Rolle unter `req.memberRole`.
 *
 * Beispiel: router.post('/', requireCalendarRole('admin', 'write'), handler)
 */
export function requireCalendarRole(...allowedRoles) {
  return async (req, res, next) => {
    const calendarId = req.params.calendarId ?? req.params.id;

    const { rows } = await query(
      'SELECT role FROM calendar_members WHERE calendar_id = $1 AND user_id = $2',
      [calendarId, req.user.id]
    );

    if (rows.length === 0) {
      // Nicht-Mitglieder erfahren nicht, ob der Kalender existiert.
      return res.status(404).json({ error: 'Kalender nicht gefunden.' });
    }

    if (!allowedRoles.includes(rows[0].role)) {
      return res.status(403).json({ error: 'Keine ausreichende Berechtigung.' });
    }

    req.memberRole = rows[0].role;
    next();
  };
}

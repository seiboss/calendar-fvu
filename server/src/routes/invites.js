// Einladungs-System:
//  1. Ein Admin generiert einen Link mit fester Rolle ('write' oder 'read').
//  2. Ein registrierter Nutzer ruft den Link auf und tritt dem Kalender bei.
import { Router } from 'express';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { requireAuth, requireCalendarRole } from '../middleware/auth.js';

const router = Router();

// Hinweis: requireAuth wird hier pro Route angewendet (nicht via router.use),
// da dieser Router auf /api gemountet ist und sonst auch fremde
// /api-Routen wie /api/health blockieren wuerde.

/** Erzeugt ein URL-sicheres Zufallstoken, z. B. "fK3xT9aBc12LmQ8w" */
function generateToken() {
  return crypto.randomBytes(12).toString('base64url');
}

/**
 * POST /api/calendars/:calendarId/invites
 * Body: { role: 'write' | 'read', expires_in_days?: number }
 * Nur Kalender-Admins dürfen Einladungslinks erstellen.
 */
router.post(
  '/calendars/:calendarId/invites',
  requireAuth,
  requireCalendarRole('admin'),
  async (req, res, next) => {
    try {
      const { role = 'write', expires_in_days } = req.body ?? {};

      if (!['write', 'read'].includes(role)) {
        return res.status(400).json({ error: "Rolle muss 'write' oder 'read' sein." });
      }

      // Optionales Ablaufdatum
      const expiresAt = expires_in_days
        ? new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000)
        : null;

      const token = generateToken();

      const { rows } = await query(
        `INSERT INTO invites (token, calendar_id, role, created_by, expires_at)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING token, role, expires_at`,
        [token, req.params.calendarId, role, req.user.id, expiresAt]
      );

      // Das Frontend baut daraus die vollständige URL: <origin>/invite/<token>
      res.status(201).json({ invite: rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

/** GET /api/calendars/:calendarId/invites – aktive Links auflisten (nur Admin) */
router.get(
  '/calendars/:calendarId/invites',
  requireAuth,
  requireCalendarRole('admin'),
  async (req, res, next) => {
    try {
      const { rows } = await query(
        `SELECT token, role, expires_at, created_at FROM invites
          WHERE calendar_id = $1 AND (expires_at IS NULL OR expires_at > now())
          ORDER BY created_at DESC`,
        [req.params.calendarId]
      );
      res.json({ invites: rows });
    } catch (err) {
      next(err);
    }
  }
);

/** DELETE /api/calendars/:calendarId/invites/:token – Link widerrufen (nur Admin) */
router.delete(
  '/calendars/:calendarId/invites/:token',
  requireAuth,
  requireCalendarRole('admin'),
  async (req, res, next) => {
    try {
      await query('DELETE FROM invites WHERE token = $1 AND calendar_id = $2', [
        req.params.token,
        req.params.calendarId,
      ]);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/invites/:token
 * Vorschau für die Beitrittsseite: Kalendername + Rolle, ohne beizutreten.
 */
router.get('/invites/:token', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT i.role, i.expires_at, c.id AS calendar_id, c.name AS calendar_name,
              u.name AS invited_by
         FROM invites i
         JOIN calendars c ON c.id = i.calendar_id
         JOIN users u ON u.id = i.created_by
        WHERE i.token = $1`,
      [req.params.token]
    );

    if (rows.length === 0 || (rows[0].expires_at && new Date(rows[0].expires_at) < new Date())) {
      return res.status(404).json({ error: 'Dieser Einladungslink ist ungültig oder abgelaufen.' });
    }

    res.json({ invite: rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/invites/:token/join
 * Der angemeldete Nutzer tritt dem Kalender mit der im Link hinterlegten Rolle bei.
 * Bereits vorhandene Mitgliedschaften bleiben unverändert (kein Rollen-Downgrade).
 */
router.post('/invites/:token/join', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT calendar_id, role, expires_at FROM invites WHERE token = $1`,
      [req.params.token]
    );

    if (rows.length === 0 || (rows[0].expires_at && new Date(rows[0].expires_at) < new Date())) {
      return res.status(404).json({ error: 'Dieser Einladungslink ist ungültig oder abgelaufen.' });
    }

    const { calendar_id, role } = rows[0];

    // ON CONFLICT: Wer schon Mitglied ist, behält seine bestehende Rolle.
    await query(
      `INSERT INTO calendar_members (calendar_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (calendar_id, user_id) DO NOTHING`,
      [calendar_id, req.user.id, role]
    );

    res.json({ calendar_id });
  } catch (err) {
    next(err);
  }
});

export default router;

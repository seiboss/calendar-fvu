// CRUD für Kalender und Mitgliederverwaltung.
import { Router } from 'express';
import { query, pool } from '../db.js';
import { requireAuth, requireCalendarRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

/** GET /api/calendars – alle Kalender, in denen der Nutzer Mitglied ist */
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.color, c.created_by, cm.role,
              (SELECT count(*)::int FROM calendar_members m WHERE m.calendar_id = c.id) AS member_count
         FROM calendars c
         JOIN calendar_members cm ON cm.calendar_id = c.id
        WHERE cm.user_id = $1
        ORDER BY c.created_at`,
      [req.user.id]
    );
    res.json({ calendars: rows });
  } catch (err) {
    next(err);
  }
});

/** POST /api/calendars – neuen Kalender anlegen (Ersteller wird Admin) */
router.post('/', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, color } = req.body ?? {};
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Ein Kalendername ist erforderlich.' });
    }

    // Kalender + Admin-Mitgliedschaft atomar anlegen
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO calendars (name, color, created_by)
       VALUES ($1, $2, $3) RETURNING id, name, color, created_by`,
      [name.trim(), color ?? '#3b82f6', req.user.id]
    );
    await client.query(
      `INSERT INTO calendar_members (calendar_id, user_id, role)
       VALUES ($1, $2, 'admin')`,
      [rows[0].id, req.user.id]
    );
    await client.query('COMMIT');

    res.status(201).json({ calendar: { ...rows[0], role: 'admin', member_count: 1 } });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/** PATCH /api/calendars/:calendarId – Name/Farbe ändern (nur Admin) */
router.patch('/:calendarId', requireCalendarRole('admin'), async (req, res, next) => {
  try {
    const { name, color } = req.body ?? {};
    const { rows } = await query(
      `UPDATE calendars
          SET name = COALESCE($1, name), color = COALESCE($2, color)
        WHERE id = $3
        RETURNING id, name, color, created_by`,
      [name?.trim() || null, color ?? null, req.params.calendarId]
    );
    res.json({ calendar: rows[0] });
  } catch (err) {
    next(err);
  }
});

/** DELETE /api/calendars/:calendarId – Kalender löschen (nur Admin) */
router.delete('/:calendarId', requireCalendarRole('admin'), async (req, res, next) => {
  try {
    await query('DELETE FROM calendars WHERE id = $1', [req.params.calendarId]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

/** GET /api/calendars/:calendarId/members – Mitgliederliste */
router.get(
  '/:calendarId/members',
  requireCalendarRole('admin', 'write', 'read'),
  async (req, res, next) => {
    try {
      const { rows } = await query(
        `SELECT u.id, u.name, u.email, cm.role, cm.joined_at
           FROM calendar_members cm
           JOIN users u ON u.id = cm.user_id
          WHERE cm.calendar_id = $1
          ORDER BY cm.joined_at`,
        [req.params.calendarId]
      );
      res.json({ members: rows });
    } catch (err) {
      next(err);
    }
  }
);

/** PATCH /api/calendars/:calendarId/members/:userId – Rolle ändern (nur Admin) */
router.patch(
  '/:calendarId/members/:userId',
  requireCalendarRole('admin'),
  async (req, res, next) => {
    try {
      const { role } = req.body ?? {};
      if (!['admin', 'write', 'read'].includes(role)) {
        return res.status(400).json({ error: 'Ungültige Rolle.' });
      }
      const { rowCount } = await query(
        `UPDATE calendar_members SET role = $1
          WHERE calendar_id = $2 AND user_id = $3`,
        [role, req.params.calendarId, req.params.userId]
      );
      if (rowCount === 0) return res.status(404).json({ error: 'Mitglied nicht gefunden.' });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

/** DELETE /api/calendars/:calendarId/members/:userId – Mitglied entfernen
 *  (Admins entfernen beliebige Mitglieder; jeder darf sich selbst entfernen) */
router.delete(
  '/:calendarId/members/:userId',
  requireCalendarRole('admin', 'write', 'read'),
  async (req, res, next) => {
    try {
      const targetId = Number(req.params.userId);
      const isSelf = targetId === req.user.id;
      if (!isSelf && req.memberRole !== 'admin') {
        return res.status(403).json({ error: 'Keine ausreichende Berechtigung.' });
      }
      await query(
        'DELETE FROM calendar_members WHERE calendar_id = $1 AND user_id = $2',
        [req.params.calendarId, targetId]
      );
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  }
);

export default router;

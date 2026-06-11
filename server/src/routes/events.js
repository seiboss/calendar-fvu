// Termin-Endpunkte, gemountet unter /api/calendars/:calendarId/events
// (mergeParams, damit :calendarId hier verfügbar ist).
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth, requireCalendarRole } from '../middleware/auth.js';

const router = Router({ mergeParams: true });
router.use(requireAuth);

/**
 * GET /api/calendars/:calendarId/events?from=ISO&to=ISO
 * Liefert alle Termine, die den Zeitraum [from, to) überlappen.
 */
router.get('/', requireCalendarRole('admin', 'write', 'read'), async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const params = [req.params.calendarId];
    let where = 'calendar_id = $1';

    // Überlappungslogik: Termin beginnt vor `to` und endet nach `from`.
    if (from) {
      params.push(from);
      where += ` AND end_time > $${params.length}`;
    }
    if (to) {
      params.push(to);
      where += ` AND start_time < $${params.length}`;
    }

    const { rows } = await query(
      `SELECT id, calendar_id, title, description, start_time, end_time, color, created_by
         FROM events
        WHERE ${where}
        ORDER BY start_time`,
      params
    );
    res.json({ events: rows });
  } catch (err) {
    next(err);
  }
});

/** POST /api/calendars/:calendarId/events – Termin anlegen (admin/write) */
router.post('/', requireCalendarRole('admin', 'write'), async (req, res, next) => {
  try {
    const { title, description, start_time, end_time, color } = req.body ?? {};

    if (!title?.trim() || !start_time || !end_time) {
      return res.status(400).json({ error: 'Titel, Start- und Endzeit sind erforderlich.' });
    }
    if (new Date(end_time) <= new Date(start_time)) {
      return res.status(400).json({ error: 'Die Endzeit muss nach der Startzeit liegen.' });
    }

    const { rows } = await query(
      `INSERT INTO events (calendar_id, title, description, start_time, end_time, color, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, calendar_id, title, description, start_time, end_time, color, created_by`,
      [
        req.params.calendarId,
        title.trim(),
        description ?? null,
        start_time,
        end_time,
        color ?? '#3b82f6',
        req.user.id,
      ]
    );
    res.status(201).json({ event: rows[0] });
  } catch (err) {
    next(err);
  }
});

/** PATCH /api/calendars/:calendarId/events/:eventId – Termin ändern (admin/write) */
router.patch('/:eventId', requireCalendarRole('admin', 'write'), async (req, res, next) => {
  try {
    const { title, description, start_time, end_time, color } = req.body ?? {};

    const { rows } = await query(
      `UPDATE events
          SET title       = COALESCE($1, title),
              description = COALESCE($2, description),
              start_time  = COALESCE($3, start_time),
              end_time    = COALESCE($4, end_time),
              color       = COALESCE($5, color)
        WHERE id = $6 AND calendar_id = $7
        RETURNING id, calendar_id, title, description, start_time, end_time, color, created_by`,
      [
        title?.trim() || null,
        description ?? null,
        start_time ?? null,
        end_time ?? null,
        color ?? null,
        req.params.eventId,
        req.params.calendarId,
      ]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'Termin nicht gefunden.' });
    res.json({ event: rows[0] });
  } catch (err) {
    next(err);
  }
});

/** DELETE /api/calendars/:calendarId/events/:eventId – Termin löschen (admin/write) */
router.delete('/:eventId', requireCalendarRole('admin', 'write'), async (req, res, next) => {
  try {
    const { rowCount } = await query(
      'DELETE FROM events WHERE id = $1 AND calendar_id = $2',
      [req.params.eventId, req.params.calendarId]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Termin nicht gefunden.' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;

// Einstiegspunkt des Express-Servers.
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import calendarRoutes from './routes/calendars.js';
import eventRoutes from './routes/events.js';
import inviteRoutes from './routes/invites.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Routen-Mounting
app.use('/api/auth', authRoutes);
app.use('/api/calendars', calendarRoutes);
app.use('/api/calendars/:calendarId/events', eventRoutes);
app.use('/api', inviteRoutes); // /api/calendars/:id/invites + /api/invites/:token

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Zentraler Fehler-Handler – fängt alle via next(err) gemeldeten Fehler.
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Interner Serverfehler.' });
});

const port = process.env.PORT ?? 4000;
app.listen(port, () => {
  console.log(`🗓️  calendar-fvu API läuft auf http://localhost:${port}`);
});

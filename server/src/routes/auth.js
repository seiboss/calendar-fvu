// Registrierung, Login und Abruf des eigenen Profils.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

/** POST /api/auth/register – neues Konto anlegen */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name?.trim() || !email?.trim() || !password || password.length < 8) {
      return res.status(400).json({
        error: 'Name, E-Mail und ein Passwort mit mindestens 8 Zeichen sind erforderlich.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, lower($2), $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, name, email`,
      [name.trim(), email.trim(), passwordHash]
    );

    if (rows.length === 0) {
      return res.status(409).json({ error: 'Diese E-Mail-Adresse ist bereits registriert.' });
    }

    const user = rows[0];
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
});

/** POST /api/auth/login – Anmeldung mit E-Mail und Passwort */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    const { rows } = await query(
      'SELECT id, name, email, password_hash FROM users WHERE email = lower($1)',
      [email ?? '']
    );

    // Immer dieselbe Fehlermeldung, damit keine Konten erraten werden können.
    const invalid = () =>
      res.status(401).json({ error: 'E-Mail oder Passwort ist falsch.' });

    if (rows.length === 0) return invalid();

    const ok = await bcrypt.compare(password ?? '', rows[0].password_hash);
    if (!ok) return invalid();

    const user = { id: rows[0].id, name: rows[0].name, email: rows[0].email };
    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
});

/** GET /api/auth/me – Profil des angemeldeten Nutzers */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;

// Zentraler PostgreSQL-Verbindungspool.
// Alle Routen importieren `pool` von hier, damit Verbindungen geteilt werden.
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ??
    'postgres://postgres:postgres@localhost:5432/calendar_fvu',
});

// Kleine Hilfsfunktion, damit Queries kürzer geschrieben werden können.
export const query = (text, params) => pool.query(text, params);

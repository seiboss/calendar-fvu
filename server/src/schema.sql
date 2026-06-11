-- =============================================================
-- Datenbankschema für calendar-fvu (PostgreSQL)
-- =============================================================

-- Nutzerkonten
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          TEXT        NOT NULL,
    email         TEXT        NOT NULL UNIQUE,
    password_hash TEXT        NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Kalender (ein Nutzer kann beliebig viele besitzen)
CREATE TABLE IF NOT EXISTS calendars (
    id         SERIAL PRIMARY KEY,
    name       TEXT        NOT NULL,
    color      TEXT        NOT NULL DEFAULT '#3b82f6', -- Standardfarbe für Termine
    created_by INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mitgliedschaften: verbindet Nutzer und Kalender mit einer Rolle.
-- 'admin'  = volle Rechte inkl. Mitglieder-/Kalenderverwaltung
-- 'write'  = Termine erstellen/ändern/löschen
-- 'read'   = nur ansehen
CREATE TABLE IF NOT EXISTS calendar_members (
    calendar_id INTEGER NOT NULL REFERENCES calendars (id) ON DELETE CASCADE,
    user_id     INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role        TEXT    NOT NULL CHECK (role IN ('admin', 'write', 'read')),
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (calendar_id, user_id)
);

-- Einladungslinks: ein zufälliges Token pro Link.
-- Die Rolle bestimmt, welche Rechte ein beitretender Nutzer erhält.
CREATE TABLE IF NOT EXISTS invites (
    token       TEXT PRIMARY KEY,                 -- z. B. "abc123xyz…" (URL-sicher)
    calendar_id INTEGER NOT NULL REFERENCES calendars (id) ON DELETE CASCADE,
    role        TEXT    NOT NULL CHECK (role IN ('write', 'read')),
    created_by  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ,                      -- NULL = unbegrenzt gültig
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Termine
CREATE TABLE IF NOT EXISTS events (
    id          SERIAL PRIMARY KEY,
    calendar_id INTEGER     NOT NULL REFERENCES calendars (id) ON DELETE CASCADE,
    title       TEXT        NOT NULL,
    description TEXT,
    start_time  TIMESTAMPTZ NOT NULL,
    end_time    TIMESTAMPTZ NOT NULL,
    color       TEXT        NOT NULL DEFAULT '#3b82f6',
    created_by  INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (end_time > start_time)
);

-- Häufigste Abfrage: alle Termine eines Kalenders in einem Zeitraum
CREATE INDEX IF NOT EXISTS idx_events_calendar_time
    ON events (calendar_id, start_time);

CREATE INDEX IF NOT EXISTS idx_members_user
    ON calendar_members (user_id);

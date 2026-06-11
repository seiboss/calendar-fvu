# 🗓️ calendar-fvu

Gemeinsamer Kalender (inspiriert von TimeTree): mehrere Kalender pro Nutzer,
Rollen & Berechtigungen, Einladungslinks, Monats- und Wochenansicht.

## Tech-Stack

| Schicht   | Technologie                          |
| --------- | ------------------------------------ |
| Frontend  | React 18 + Vite + Tailwind CSS v4    |
| Backend   | Node.js + Express                    |
| Datenbank | PostgreSQL                           |
| Auth      | JWT (jsonwebtoken) + bcryptjs        |

## Ordnerstruktur

```
calendar-fvu/
├── server/                     # Express-Backend
│   ├── .env.example            # Vorlage für Umgebungsvariablen
│   └── src/
│       ├── index.js            # Server-Einstiegspunkt
│       ├── db.js               # PostgreSQL-Verbindungspool
│       ├── schema.sql          # Datenbankschema
│       ├── scripts/initDb.js   # Schema einspielen (npm run db:init)
│       ├── middleware/auth.js  # JWT-Prüfung + Rollen-Checks
│       └── routes/
│           ├── auth.js         # Registrierung / Login / Profil
│           ├── calendars.js    # Kalender-CRUD + Mitgliederverwaltung
│           ├── events.js       # Termin-CRUD
│           └── invites.js      # Einladungslinks erstellen & beitreten
└── client/                     # React-Frontend
    └── src/
        ├── api.js              # Fetch-Wrapper mit JWT
        ├── App.jsx             # Routing (inkl. /invite/:token)
        ├── context/AuthContext.jsx
        ├── utils/date.js       # Datums-Helfer (Wochenstart Montag)
        ├── pages/              # Login, Register, CalendarPage, InvitePage
        └── components/         # Sidebar, MonthView, WeekView, EventModal, ShareModal
```

## Setup

### 1. Datenbank anlegen

```sh
createdb calendar_fvu
# oder in psql:  CREATE DATABASE calendar_fvu;
```

### 2. Backend

```sh
cd server
copy .env.example .env      # DATABASE_URL und JWT_SECRET anpassen!
npm install
npm run db:init             # Schema einspielen
npm run dev                 # läuft auf http://localhost:4000
```

### 3. Frontend

```sh
cd client
npm install
npm run dev                 # läuft auf http://localhost:5173 (Proxy → :4000)
```

## API-Überblick

| Methode | Pfad                                      | Rolle        | Beschreibung                  |
| ------- | ----------------------------------------- | ------------ | ----------------------------- |
| POST    | `/api/auth/register`                      | –            | Konto anlegen                 |
| POST    | `/api/auth/login`                         | –            | Anmelden (liefert JWT)        |
| GET     | `/api/calendars`                          | Mitglied     | Eigene Kalender               |
| POST    | `/api/calendars`                          | –            | Kalender anlegen (→ Admin)    |
| GET     | `/api/calendars/:id/events?from&to`       | read+        | Termine im Zeitraum           |
| POST    | `/api/calendars/:id/events`               | write/admin  | Termin anlegen                |
| PATCH   | `/api/calendars/:id/events/:eventId`      | write/admin  | Termin ändern                 |
| DELETE  | `/api/calendars/:id/events/:eventId`      | write/admin  | Termin löschen                |
| POST    | `/api/calendars/:id/invites`              | admin        | Einladungslink generieren     |
| GET     | `/api/invites/:token`                     | angemeldet   | Einladungs-Vorschau           |
| POST    | `/api/invites/:token/join`                | angemeldet   | Kalender per Link beitreten   |

## Einladungs-Flow

1. Admin klickt **Teilen → Link generieren** (Rolle: Schreib- oder Leserecht).
2. Link hat die Form `http://localhost:5173/invite/<token>`.
3. Ruft ein registrierter Nutzer den Link auf, sieht er eine Vorschau und
   tritt per Klick mit der im Link hinterlegten Rolle bei.
   Nicht angemeldete Nutzer werden erst zum Login/Registrieren geleitet und
   landen danach automatisch wieder auf der Einladungsseite.

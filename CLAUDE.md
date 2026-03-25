# CLAUDE.md — AI-Powered Event Booking System

## General Rules

- When asked to do something specific, do EXACTLY that — do not over-scope or over-engineer.
- Before fixing bugs, diagnose the root cause first. Show evidence from the code. Do NOT implement until the diagnosis is confirmed.
- Only modify files explicitly related to the task. Ask before touching anything else.
- Keep solutions simple — prefer CSS over template overrides, prefer editing over creating new files.

## Environment Constraints

- **No sudo access** — do not suggest commands requiring root (service restarts, package installs via apt). Propose alternatives.
- **System Node.js is v12** — too old for this project. Always use nvm:
  ```bash
  export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh" && nvm use 24
  ```
  Prefix ALL npm/npx/node commands with the above.
- **Python 3.10** — packages installed globally via pip3 (no virtualenv).
- **No git repo initialized yet** — `git init` needed before any git operations.

## Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | React 19, Vite 8, Tailwind CSS, Axios  |
| Backend   | Python 3.10, FastAPI 0.109, SQLAlchemy 2.0 |
| Database  | SQLite (dev), PostgreSQL (prod)         |
| Auth      | JWT (python-jose, bcrypt)               |
| AI        | OpenAI / Anthropic Claude (planned)     |

## Project Structure

```
eventManage/
├── frontend/          # React SPA (port 5173)
│   └── src/
│       ├── components/common/   # ProtectedRoute, etc.
│       ├── components/layout/   # Header, Footer, Layout
│       ├── context/             # AuthContext
│       ├── pages/               # Home, Login, EventList, EventDetail, Dashboard
│       ├── pages/admin/         # AdminDashboard, AdminEvents, AdminUsers, AdminBookings
│       └── services/api.js      # Axios API layer
├── backend/           # FastAPI API (port 8000)
│   ├── app/
│   │   ├── routers/   # auth, events, bookings, payments, admin
│   │   ├── models/    # user, event, seat, booking, payment (SQLAlchemy)
│   │   ├── schemas/   # Pydantic request/response schemas
│   │   ├── services/  # Business logic
│   │   └── dependencies/auth.py  # JWT auth dependency
│   └── eventmanage.db  # SQLite database file
├── docs/              # Markdown documentation (SRS, API, Architecture, etc.)
└── .env               # Environment config
```

## Starting Servers

Backend:
```bash
cd /var/www/html/eventManage/backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Frontend (requires nvm):
```bash
export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh" && nvm use 24
cd /var/www/html/eventManage/frontend && npm run dev
```

## Test Accounts

| Email                    | Password   | Role        |
|--------------------------|------------|-------------|
| admin@eventmanage.com    | Admin123!  | super_admin |
| user@eventmanage.com     | User123!   | user        |

## Key URLs

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs (Swagger): http://localhost:8000/docs
- Admin Dashboard: http://localhost:5173/admin (requires admin login)

## API Conventions

- Base URL: `/api/v1`
- Auth: `Authorization: Bearer <token>` header
- Response format: `{ "status": "success|error", "data": {...}, "message": "..." }`
- Frontend proxy: Vite proxies `/api` requests to backend at localhost:8000

## Known Issues / Gotchas

- Servers crash between idle periods — check if running before making requests.
- Frontend build requires Node 24 via nvm (system node v12 will fail with syntax errors).
- Backend has no virtualenv — all Python packages are global.
- SQLite DB file is at `backend/eventmanage.db` — no migrations setup yet.
- No test infrastructure yet — needs Vitest (frontend) and pytest (backend).
- No git repository initialized.

## Debugging Guidelines

- When backend returns empty or errors, first check if the server is running: `curl -s http://localhost:8000/`
- When frontend won't load, check node version and if dev server is running: `curl -s http://localhost:5173/`
- For auth issues, test the API directly first: `curl -s -X POST http://localhost:8000/api/v1/auth/login -H "Content-Type: application/json" -d '{"email":"user@eventmanage.com","password":"User123!"}'`
- Check browser console for CORS or 401 errors before changing code.

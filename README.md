# Warehouse Management System: UI

React + TypeScript single-page app for a 5×5 warehouse (A1 transfer point + 24 storage locations).
It talks to a separate Django REST Framework API.

- **UI repository:** this one
- **API repository:** `<PASTE API REPO URL>` (its README covers API setup)
- **Hosted UI:** `<PASTE UI URL>` · **Hosted API:** `<PASTE API URL>` · **Login page:** `<PASTE UI URL>/login`
- Documents: [DESIGN.md](DESIGN.md) · [AI_USAGE.md](AI_USAGE.md)

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Recharts, lucide-react, Playwright (Chromium).
Django 6.1, DRF, Simple JWT, SQLite locally / PostgreSQL hosted.

## Runtimes

Node.js **20 or newer** (developed on 22). API: Python **3.12 or newer**.

## Run locally (Windows PowerShell)

Start the API first (see the API README), then:

```powershell
npm install
npm start          # http://127.0.0.1:5173
```

`HOST` and `PORT` are honoured. The API address is read, in this order, from `VITE_API_BASE_URL`,
`REACT_APP_API_BASE_URL`, `API_BASE_URL`, default `http://127.0.0.1:8000`. It is fixed when the dev server
starts or the app is built. `npm run build` makes a production build in `dist/` (single-page app: serve it with a
fallback to `index.html`; `public/_redirects` does that on Netlify/Render static sites).

## Demo accounts

Usernames: `demo_admin`, `demo_auditor`, `demo_technician`. Passwords are never stored in the repo: the API's
`seed_demo` command reads them from `EVAL_ADMIN_PASSWORD`, `EVAL_AUDITOR_PASSWORD`, `EVAL_TECHNICIAN_PASSWORD`
(optionally `EVAL_*_USERNAME`). Use the same values when running the tests.

## Tests

The UI and API must already be running (Playwright does not start servers).

```powershell
npx playwright install chromium     # first time only
$env:EVAL_ADMIN_PASSWORD="..."; $env:EVAL_AUDITOR_PASSWORD="..."; $env:EVAL_TECHNICIAN_PASSWORD="..."
$env:UI_BASE_URL="http://127.0.0.1:5173"; $env:API_BASE_URL="http://127.0.0.1:8000"
npm test
```

`BASE_URL` is accepted instead of `UI_BASE_URL`. The full JSON report goes to `PLAYWRIGHT_JSON_OUTPUT_FILE`
(default `test-results/results.json`). Exit code is non-zero on failure.

33 tests, one worker (they share one warehouse). They cover login/invalid login/session, technician load
(success, client validation, duplicate pallet, location taken mid-dialog), unload (confirm, cancel, already removed),
cross-session update within 5 s, auditor read-only (UI and API), role boundaries, admin and auditor dashboard,
admin user management (create, role, reset password, remove/restore, protected admins, locked-out live session),
shuttle for all roles, and a phone-sized layout. Tests create their own pallets/users with unique names and remove
the pallets afterwards; test users remain as deactivated or auditor accounts.

**Recorded result** (Chromium 1243 via Playwright 1.63.0, fresh SQLite database after `migrate` + `seed_demo`,
Linux sandbox): **33 passed, 0 failed, 0 skipped, 0 flaky**, 2.0 minutes. Backend: `python manage.py test`,
40 passed. I have not run the suite on Windows or against the hosted deployment.

## Known limitations

- Tokens are kept in `localStorage` (simple, but readable by any script that runs in the page). No login throttling.
- The map is polled every 3 seconds, not pushed (WebSocket/SSE would be the next step).
- Historical occupancy before today is generated sample data in the demo; see DESIGN.md.
- Admin accounts cannot be created or modified through the UI/API (seed/`createsuperuser` only).
- Free hosting sleeps when idle; the first request after a pause can take up to about a minute.
- No unit tests for the React components; confidence comes from the end-to-end suite.

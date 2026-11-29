# AI usage

**Tool:** Claude (Anthropic), used as a coding assistant in a chat session with a code sandbox. No other AI tools.

**What it did:** I supplied my Django scaffold (custom `User` with roles, DRF, Simple JWT, CORS) and the assessment
brief. The assistant inspected the scaffold, then wrote the API (models, services, serializers, permissions, seed
command, migrations, backend tests), the React/TypeScript UI, the Playwright tests and these documents. I kept the
existing `User` model and project name; settings were rewritten to read environment variables.

**How the output was checked** (things the assistant ran in its sandbox):
- `manage.py check`, `makemigrations --check`, `migrate`, `seed_demo` twice (idempotent), `manage.py test`: 40 passed.
- Real servers + `curl`: health, login, role-denied dashboard (403), invalid load (field errors).
- `tsc -b` and `vite build` clean; Playwright suite against a fresh database: 33 passed.
- Screenshots of desktop/mobile map and dashboard were reviewed. That found a real bug (grid cells overlapped on a
  375px screen, a lowercase "map" nav label, chart captured mid-animation), which were fixed.
- Process problems along the way were environment issues (background servers stopped between commands; a first test
  run failed only because the UI server was down), not application failures.

**Not verified:** Windows PowerShell commands were not executed on Windows. Hosting/deployment was not done by the
assistant. No hosted checks, no real-browser testing beyond Chromium, no concurrency test with truly parallel
requests (the lost-race path is tested by simulating the database error, and the unique constraint is tested directly).

**Remaining uncertainty / my job:** I must read and be able to explain the code, re-run the tests myself, and update
this file if I change anything. Statements here describe the sandbox runs above, not anything I have not run.

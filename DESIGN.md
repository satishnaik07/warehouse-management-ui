# Design notes

## Interpretation

A small control application for one 5×5 floor. A1 is a transient transfer point, never storage. The other 24
locations hold at most one pallet each. Operations are instantaneous (no shuttle simulation).

## Architecture

```
React SPA  --JWT over HTTPS-->  Django REST API  -->  SQLite (local) / PostgreSQL (hosted)
```

API apps: `accounts` (users, roles, JWT), `warehouse` (locations, pallets, movements, stock operations),
`dashboard` (occupancy history, summary), `shuttle`. Views stay thin; stock rules live in
`warehouse/services.py`. UI: `pages/` (screens), `components/` (grid, dialogs, shared UI), `services/` (HTTP + API
calls), `hooks/` (polling), `context/` (auth).

## Data

- `Location(code, column, row, is_transfer_point)`: 25 rows created by a data migration (idempotent).
- `Pallet(pallet_number UNIQUE, barcode UNIQUE, product_name, quantity>=1, location ONE-TO-ONE, loaded_at, loaded_by)`.
  A pallet row exists **only while stored**. The one-to-one link means the database itself guarantees one pallet
  per location.
- `Movement`: append-only load/unload log with copied pallet details, so history survives unloading.
- `Shuttle(identifier UNIQUE, status, battery_percent 0..100 check)`.
- `OccupancySnapshot(date UNIQUE, occupied, capacity, source sample|recorded)`.

## Workflows and rules

**Load** (technician/admin): validate input (required, quantity integer ≥ 1, pallet number/barcode format and
uniqueness, case-insensitive) then, in one transaction, lock the location row, reject A1 (400), unknown location (400),
occupied (409), create pallet + movement. If the database rejects the insert because a concurrent request won
(`IntegrityError`) the transaction rolls back and the API returns 409. On SQLite row locks are a no-op; the unique
constraints still prevent a double placement.

**Unload**: returns the pallet to A1 and deletes the pallet from stock; no separate A1 clear step. 409 if the
location is empty. The UI sends the pallet number it showed; if a different pallet is there now, the API returns 409
instead of unloading something the user did not see. A pallet number can be reused after unload because uniqueness
applies to pallets in stock.

**Errors** share one shape: `{code, detail, errors?}`. 400 validation, 401 unauthenticated, 403 wrong role, 404
unknown user/route, 409 state conflict.

## Roles (enforced by DRF permission classes, mirrored in the UI)

| | Map, pallet details, shuttle | Load/Unload | Dashboard | Users |
|---|---|---|---|---|
| Admin | yes | yes | yes | yes |
| Auditor | yes | no | yes | no |
| Technician | yes | yes | no | no |

"Remove access" deactivates the account (history keeps its author). Simple JWT rejects tokens of inactive users, so
removal takes effect on the next request, including already-open sessions (tested). Roles are read from the database
on each request, so a role change is immediate. Admins can create only auditors and technicians through the API, and
admin accounts cannot be edited, demoted or removed there, so the system cannot be locked out. An admin may change
their own password.

## Map updates

The map polls `GET /api/warehouse/map/` every 3 seconds while the tab is visible and refetches when it becomes
visible again; operations refetch immediately. A slow older response never overwrites a newer one. If a poll fails the
last known state stays on screen with a warning. Occupied/free/transfer are conveyed by colour **and** icon and text.

## Dashboard history: what the chart means

Each bar is the number of occupied and free storage locations at the **end of a UTC day**. Today's bar is computed live
from the pallet table. Earlier days are stored snapshots. In this demo, `seed_demo` generates those earlier six days
deterministically from the date (values 5 to 11 occupied); they are **sample data**, labelled in the UI and API
(`source: "sample"`), and have no relation to real movements. `record_occupancy_snapshot` stores a real snapshot for
the current day and should be scheduled shortly before midnight UTC; it was not scheduled on free hosting. A day with
no snapshot is returned as `missing`, never invented.

## Trade-offs and deferred work

- JWT in `localStorage` over httpOnly cookies: simpler for a separate-origin SPA; weaker against XSS.
- Polling over WebSockets: meets the 5 s requirement with far less moving parts.
- Hand-built UI components over a component library: small surface I can explain; native `<dialog>` for focus handling.
- Deferred: login throttling, scheduled snapshots, pagination of pallets/movements, component tests, audit log of
  user-management actions, multiple shuttles.

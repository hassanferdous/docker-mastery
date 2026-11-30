# Progress

Last updated: 2026-11-29

## Status

| Assignment    | Status | Notes |
| ------------- | ------ | ----- |
| assignment-01 | Done (with open issues) | Healthcheck broken, see [issues](./issues.md#assignment-01) |
| assignment-02 | Not in repo | No folder; status unknown |
| practice-01   | Done | Hardened 2026-11-29: prod-only backend deps, `.env.example`, frontend healthcheck, nginx upgrade headers, README |
| assignment-03 | Done (with open issues) | Dockerfiles + compose complete (`7489a26`); issues 4 and 6 fixed and verified running 2026-11-25. See [issues](./issues.md#assignment-03) |

## Log

- `7489a26`: assignment-03 Dockerfiles (api, multi-stage web), `compose.yml`, nginx proxy
- `940c1c4`: restructured repo into per-assignment folders; added assignment-01
- 2026-11-24: READMEs rewritten (root index + per-assignment); added `docs/issues.md` and `docs/progress.md`
- `c9becd9`, `e8c67c4` (2026-11-25): assignment-03 api healthcheck + health-gated web `depends_on`, `restart` on web (issue 4); api/web port unified on `8000` (issue 6); `api/index.js` reformatted (tabs, single quotes, no semicolons); tracked `web/.env.example`
- 2026-11-25: assignment-03 tested by user with `docker compose up --build`: working end to end
- 2026-11-26: assignment-03 api request logging via `morgan("dev")`, skipping `/health` (uncommitted)
- 2026-11-29: practice-01 hardening: backend `npm ci --omit=dev`; `backend/.env.example`; frontend `/healthz` + compose healthcheck, nginx waits on healthy frontend+backend, frontend no longer waits on backend; nginx HTTP/1.1 + conditional `Upgrade`/`Connection`; `practice-01/README.md`; untracked `backend/dist`. Verified with `up --build`, curl smoke tests, persistence round-trip, WebSocket header passthrough (uncommitted)
- 2026-11-30: practice-01 pg wiring: `pg` was installed in `practice-01/` root instead of `backend/` (image had no `pg`); moved to `backend/package.json`. `DATABASE_URL` moved from compose interpolation (env_file vars aren't interpolated, URL was blank) to `backend/.env(.example)`. `app.route('/api')` moved after route defs (Hono copies routes at mount time, all `/api/*` 404d). Health returns 503 on db error. `notes` table created on boot (`CREATE TABLE IF NOT EXISTS`, exits if db unreachable); `POST /notes` validates trimmed `text` (400 if missing/blank). Verified GET/POST/400 in-container
- 2026-11-30: practice-01 README: Postgres/`pg` integration, `DATABASE_URL`, nginx healthcheck (`curl -f /healthz` via proxy), Notes API section, API-based persistence check. Full stack `up --build --wait`: all 4 healthy; POST 201/400, GET 200; note survived `down`/`up`. Then fixed: invalid/`null` JSON body → 400 `Invalid JSON body`, non-string `text` → 400; verified via nginx

## Next

- Fix assignment-01 healthcheck (issue 1)
- Decide on assignment-02 (add or renumber)

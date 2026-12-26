# Progress

Last updated: 2026-12-26

This file is the progress tracker. The curriculum is in [`ROADMAP.md`](../ROADMAP.md); its §4 progress tables are a snapshot from when it was added and aren't kept up to date. Statuses use the roadmap's definitions (§4 "Status definitions"). Lesson status and assignment status are tracked separately.

## Repo folder → roadmap lesson

| Folder                                                       | Roadmap item                                   |
| ------------------------------------------------------------ | ---------------------------------------------- |
| [`tasks/01`](../tasks/01/)                                   | Assignment 01 (L01 networking fundamentals). Was `assignments/assignment-01` |
| (none)                                                       | Assignment 02 (L02 internals): not in repo     |
| [`tasks/02`](../tasks/02/)                                   | Assignment 03 (L03 Compose networking). Was `assignments/assignment-03` |
| [`tasks/03`](../tasks/03/)                                   | Assignment 04 (L04 troubleshooting), write-ups. Was `assignments/assignment-04` |
| [`tasks/04`](../tasks/04/)                                   | Assignment 05 (L05 storage and volumes). Was `assignments/assignment-05` |
| [`tasks/task-multi-stage-build`](../tasks/task-multi-stage-build/) | L06 hands-on (not Assignment 06). Was `practice/multi-stage-build`, originally `practice-01/` |
| Assignments 06–07                                            | Not in repo                                    |
| [`practical/assignment-01`](../practical/assignment-01/)     | Standalone practical: production-ready stack (brief in `REQUIREMENTS.md`). Not a roadmap assignment number |
| `practical/assignment-02`                                    | Empty placeholder                              |

## Lessons and assignments

| #  | Lesson                              | Lesson status | Assignment status                         | Notes |
| -- | ----------------------------------- | ------------- | ----------------------------------------- | ----- |
| 01 | Docker Networking Fundamentals      | Completed     | Completed (with open issues). Review not confirmed | Healthcheck broken, see [issues](./issues.md#assignment-01) |
| 02 | Docker Networking Internals         | Completed     | Not confirmed                             | No folder in repo |
| 03 | Docker Compose Networking           | Completed     | Completed (with open issues). Remediation not confirmed | Issues 4 and 6 fixed; 1, 2, 3, 5 open, see [issues](./issues.md#assignment-03) |
| 04 | Networking Troubleshooting          | Completed     | Completed in repo; submission not confirmed | Challenges 01–05 written; challenge-05 has root cause, fix, verification. ROADMAP snapshot said final challenge unfinished |
| 05 | Docker Storage and Volumes          | Completed     | Assigned; not reported complete           | Scaffold in repo: runnable compose/api, TODO routes, challenge write-up templates |
| 06 | Dockerfile Instructions and Optimization | Completed | Not confirmed                            | Hands-on in `tasks/task-multi-stage-build`; Assignment 06 not in repo |
| 07 | Docker Compose Configuration Options | Completed    | Assigned; not reported complete           | Not in repo |
| 08 | Docker Ignore and Build Context     | Not started   | Not started                               | Next lesson |
| 09 | Docker CLI and Container Lifecycle  | Not started   | Not started                               | |
| 10 | Resource Management and Logging     | Not started   | Not started                               | |
| 11 | Docker Security Fundamentals        | Not started   | Not started                               | |
| 12 | GitHub Actions Foundations          | Not started   | Not started                               | |
| 13 | Advanced GitHub Actions             | Not started   | Not started                               | |
| 14 | Buildx and GHCR                     | Not started   | Not started                               | |
| 15 | Secure CI/CD Pipelines              | Not started   | Not started                               | |
| 16 | Automated Deployment                | Not started   | Not started                               | |
| 17 | Production Deployment Strategies    | Not started   | Not started                               | |
| 18 | Advanced Integration and Operations | Not started   | Not started                               | |
| 19 | Capstone                            | Not started   | Not started                               | |

Counters: 19 lessons, 7 completed, 12 remaining. Assignments passed: none confirmed. Capstone: not started.

## Practice work

| Folder                         | Status      | Notes |
| ------------------------------ | ----------- | ----- |
| `practical/assignment-01`      | Completed (not yet reviewed) | Next.js + Express (TS) + Postgres 17 + Redis 7 behind nginx. Hardened compose (logging, limits, read-only, caps, no-new-privileges), all §8 ops + scenarios A–E run, README + `docs/evidence/` written 2026-12-26 |
| `tasks/task-multi-stage-build` | Done        | Hardened 2026-11-29: prod-only backend deps, `.env.example`, frontend healthcheck, nginx upgrade headers, README. pg wiring + notes API 2026-11-30 |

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
- `fb10a01` (2026-11-30): assignments moved under `assignments/`; `practice-01/` renamed `practice/multi-stage-build/`; added `ROADMAP.md`
- 2026-11-30: docs aligned to the roadmap: this file restructured per lesson; root README, `CLAUDE.md`, issues and the multi-stage-build README updated for the new paths
- `38b88d9` (2026-12-23): `assignments/` + `practice/` reorganised into `tasks/` (01–04, `task-multi-stage-build`); added `practical/assignment-01` (production-ready stack). Entries above use the old names
- `792b739`: practical/assignment-01 healthchecks, backend `cap_drop: ALL`
- 2026-12-26: root README, `CLAUDE.md`, this file, issues and per-folder READMEs updated for the `tasks/` / `practical/` layout
- 2026-12-26: checked for volumes orphaned by the rename (`assignment-01_postgres_data`, `multi-stage-build_db_data`, `practice-01_db_data`): none exist, nothing removed. Folder-derived project names kept (no `name:` pins)
- 2026-12-26: practical/assignment-01 hardened to `REQUIREMENTS.md`: shared `x-base`/`x-logging` anchors (json-file 10m×3, `unless-stopped`, `no-new-privileges`), CPU/mem/PID limits, `read_only` + tmpfs on all 5 services, `cap_drop: ALL` everywhere (nginx adds back CHOWN/SETUID/SETGID/NET_BIND_SERVICE), postgres/redis run as `user:` (no caps), Redis cache-only (`--save "" --appendonly no`, maxmemory 100mb LRU, tmpfs `/data`), `pg_isready`, `${VAR:?}` for required env, web no longer waits on backend, local `.gitignore`. Ran ops + scenarios A–E, output in `docs/evidence/`; README written. Scenario D changed the `page.tsx` heading (uncommitted)

## Next

- Lesson 08: Docker Ignore and Build Context
- Confirm/submit Assignment 04; complete and submit Assignment 07
- Fix `tasks/01` healthcheck (issue 1); `tasks/02` remediation (issues 1, 2, 3, 5)
- Submit `practical/assignment-01` for review; optional: wire the Next.js page to `/api/notes` (README limitation 2)
- Decide on Assignment 02 (network diagram + write-up per ROADMAP L02)
- 2026-11-30: assignment-05 scaffold: `compose.yml` (api bind mount + `/app/node_modules` anon volume, `postgres:17` named volume, host 8005), `compose.prod.yml` (project `assignment-05-prod`, read-only root fs, tmpfs `/tmp`, host 8006), api with `/health` only and TODO routes, `challenges/challenge-01..06` templates, `backups/` gitignored. Verified both stacks healthy, `/health` 200, prod `/app` read-only and `/tmp` writable; torn down without `-v` (uncommitted)

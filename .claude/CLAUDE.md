# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo shape

Docker / Compose / CI-CD learning repo following `ROADMAP.md` (19 lessons + capstone). Each folder under `tasks/` and `practical/` is fully self-contained (own `compose.yml`, own `package.json`s, own README); there is no root package or shared code. `tasks/01`, `tasks/02`, `tasks/task-multi-stage-build` and `practical/assignment-01` all publish host port `3000`, so only one can run at a time. `tasks/03` is write-ups only. `tasks/04` publishes `8005` (dev) / `8006` (`compose.prod.yml`). Roadmap Assignment 02 and Assignments 06–07 are not in the repo. `practical/assignment-02` is an empty placeholder.

Folder → roadmap: `tasks/01`, `02`, `03`, `04` = roadmap Assignments 01, 03, 04, 05 (folder numbers do **not** match assignment numbers); `tasks/task-multi-stage-build` (formerly `practice-01/`, then `practice/multi-stage-build/`) = Lesson 06 hands-on, not Assignment 06. `practical/assignment-NN/` holds standalone practical projects with their own brief (`REQUIREMENTS.md`), separate from the roadmap numbering. Renamed from `assignments/` + `practice/` in `38b88d9` (2026-12-23); log entries and captured command output from before then use the old names.

`docs/progress.md` is the live progress tracker (lesson and assignment status kept separate, roadmap status words, plus a log). `ROADMAP.md` is the curriculum; don't edit its §4 tables, they're a frozen snapshot. `docs/issues.md` lists known bugs per project. Update progress/issues by hand when fixing an issue or finishing work. Don't mark an assignment `Passed` unless the user says it was reviewed.

## Commands

Run from inside a project folder (e.g. `tasks/02`):

```sh
docker compose up --build        # build + start
docker compose logs -f <service>
docker compose down              # add -v to drop named volumes (tasks/01, task-multi-stage-build db, practical/assignment-01)
```

`tasks/02` outside Docker (needs local Postgres + Redis; copy `.env.example` → `api/.env`, `web/.env.local`):

- `api/`: `npm run dev` (node `--watch`, loads `.env`), `npm start`
- `web/`: `npm run dev`, `npm run build`, `npm run lint`

There are no tests in the repo.

## Architecture

**tasks/01**: nginx (`frontend`, host 3000) → Express `backend:8000` → `postgres:15`. nginx keeps the `/api` prefix; Express mounts its router at `/api`. Its compose healthcheck is known broken (see `docs/issues.md`).

**tasks/02**: nginx (host 3000) routes `/` → `web:3000` (Next.js) and `/api/*` → `api:8000/*` with the prefix **stripped** (trailing `/` on `proxy_pass`), so Express routes have no `/api` prefix.

- The browser never calls the API directly. The Next.js page (server component) and `app/actions.js` (server action) fetch `API_URL` server-side, container-to-container (`http://api:8000`), bypassing nginx.
- `API_URL` is read at request time (`lib/api.js` + `await connection()` in `page.js`) so one built image works with any API URL. Keep it un-prefixed (no `NEXT_PUBLIC_`) and don't move reads to module/build time.
- Two networks: `frontend-network` (nginx, web, api) and `app-network` (`internal: true`: api, db, redis). db/redis are reachable only from the api.
- The api exits on boot if `DATABASE_URL`/`REDIS_URL` are unset or unreachable; it creates the `notes` table on startup (no migrations).
- Postgres data is bind-mounted at `tasks/02/postgres_data/` (gitignored). Delete it to reset the db. Never commit it.
- `web/Dockerfile` relies on `output: 'standalone'` in `next.config.mjs`; the runner stage runs `node server.js`, not `next start`.
- compose bind-mounts `./api:/app` into the api container, so it runs host source rather than the image's copy.

**tasks/task-multi-stage-build**: nginx (host 3000) routes `/api/*` → `backend:8000` with the path **unchanged** (Hono mounts at `/api`), everything else → `frontend:3000` (Next 16 standalone, TypeScript). Postgres sits on `backend_net` only; the backend uses it via `pg` (`DATABASE_URL`), creates the `notes` table on boot and exits if the db is unreachable. nginx `depends_on` both upstreams being healthy. The frontend healthcheck hits `app/healthz/route.ts`, which is outside `/api` so nginx doesn't steal it. `backend/.env` (from `.env.example`) feeds both backend and postgres. Its Compose project/volume prefix is now `task-multi-stage-build`. See its README.

**practical/assignment-01**: Compose project `assignment_01`. nginx (host 3000) → `web:3000` (Next.js, TS, `src/app`, `/healthz`) and `backend:8000` (Express, TypeScript, `/health`). Backend uses `postgres:17` (named volume `pg_data`) and `redis:7-alpine` on the `internal: true` `backend` network; nginx/web/backend share `client`. All services share `x-base`/`x-logging` anchors (restart, json-file rotation, `no-new-privileges`), have CPU/mem/PID limits, `read_only` + tmpfs and `cap_drop: ALL` (nginx adds back 4); postgres/redis run via `user:`. Redis is cache-only (no RDB/AOF, tmpfs `/data`). Env is interpolated from the folder's `.env` (template `.env.example`, required vars use `${VAR:?}`). Brief: `REQUIREMENTS.md`; README cites captured output in `docs/evidence/`. Rebuild one service at a time (`up -d --build web`): on the containerd store every build gets a new image ID, so a blanket `--build` recreates all app containers.

## Next.js version warning (from `tasks/02/web/AGENTS.md`)

Next 16 / React 19 with breaking changes versus training data (e.g. `refresh()` from `next/cache`, `connection()` from `next/server`). Read the relevant guide in `node_modules/next/dist/docs/` of the app you're editing (`tasks/02/web`, `practical/assignment-01/web`) before writing Next.js code, and heed deprecation notices. `next dev` re-adds that block to `AGENTS.md`; commit it rather than removing it.

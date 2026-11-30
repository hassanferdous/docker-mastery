# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo shape

Docker / Compose / CI-CD learning repo following `ROADMAP.md` (19 lessons + capstone). Each folder under `assignments/` and `practice/` is fully self-contained (own `compose.yml`, own `package.json`s, own README); there is no root package or shared code. `assignments/assignment-01`, `assignments/assignment-03` and `practice/multi-stage-build` all publish host port `3000`, so only one can run at a time. `assignments/assignment-04` is write-ups only. `assignments/assignment-05` publishes `8005` (dev) / `8006` (`compose.prod.yml`). Assignment 02 and Assignments 06–07 are not in the repo.

Folder → roadmap: assignment-01/03/04/05 = Assignments 01/03/04/05; `practice/multi-stage-build` (formerly `practice-01/`) = Lesson 06 hands-on, not Assignment 06. New assignments go in `assignments/assignment-NN/`.

`docs/progress.md` is the live progress tracker (lesson and assignment status kept separate, roadmap status words, plus a log). `ROADMAP.md` is the curriculum; don't edit its §4 tables, they're a frozen snapshot. `docs/issues.md` lists known bugs per project. Update progress/issues by hand when fixing an issue or finishing work. Don't mark an assignment `Passed` unless the user says it was reviewed.

## Commands

Run from inside a project folder (e.g. `assignments/assignment-03`):

```sh
docker compose up --build        # build + start
docker compose logs -f <service>
docker compose down              # add -v to drop named volumes (assignment-01, multi-stage-build db)
```

`assignments/assignment-03` outside Docker (needs local Postgres + Redis; copy `.env.example` → `api/.env`, `web/.env.local`):

- `api/`: `npm run dev` (node `--watch`, loads `.env`), `npm start`
- `web/`: `npm run dev`, `npm run build`, `npm run lint`

There are no tests in the repo.

## Architecture

**assignments/assignment-01**: nginx (`frontend`, host 3000) → Express `backend:8000` → `postgres:15`. nginx keeps the `/api` prefix; Express mounts its router at `/api`. Its compose healthcheck is known broken (see `docs/issues.md`).

**assignments/assignment-03**: nginx (host 3000) routes `/` → `web:3000` (Next.js) and `/api/*` → `api:8000/*` with the prefix **stripped** (trailing `/` on `proxy_pass`), so Express routes have no `/api` prefix.

- The browser never calls the API directly. The Next.js page (server component) and `app/actions.js` (server action) fetch `API_URL` server-side, container-to-container (`http://api:8000`), bypassing nginx.
- `API_URL` is read at request time (`lib/api.js` + `await connection()` in `page.js`) so one built image works with any API URL. Keep it un-prefixed (no `NEXT_PUBLIC_`) and don't move reads to module/build time.
- Two networks: `frontend-network` (nginx, web, api) and `app-network` (`internal: true`: api, db, redis). db/redis are reachable only from the api.
- The api exits on boot if `DATABASE_URL`/`REDIS_URL` are unset or unreachable; it creates the `notes` table on startup (no migrations).
- Postgres data is bind-mounted at `assignments/assignment-03/postgres_data/` (gitignored). Delete it to reset the db. Never commit it.
- `web/Dockerfile` relies on `output: 'standalone'` in `next.config.mjs`; the runner stage runs `node server.js`, not `next start`.
- compose bind-mounts `./api:/app` into the api container, so it runs host source rather than the image's copy.

**practice/multi-stage-build**: nginx (host 3000) routes `/api/*` → `backend:8000` with the path **unchanged** (Hono mounts at `/api`), everything else → `frontend:3000` (Next 16 standalone, TypeScript). Postgres sits on `backend_net` only; the backend uses it via `pg` (`DATABASE_URL`), creates the `notes` table on boot and exits if the db is unreachable. nginx `depends_on` both upstreams being healthy. The frontend healthcheck hits `app/healthz/route.ts`, which is outside `/api` so nginx doesn't steal it. `backend/.env` (from `.env.example`) feeds both backend and postgres. Its Compose project/volume prefix is `multi-stage-build` (old data is in the orphaned `practice-01_db_data`). See its README.

## Next.js version warning (from `assignments/assignment-03/web/AGENTS.md`)

Next 16 / React 19 with breaking changes versus training data (e.g. `refresh()` from `next/cache`, `connection()` from `next/server`). Read the relevant guide in `assignments/assignment-03/web/node_modules/next/dist/docs/` before writing Next.js code, and heed deprecation notices. `next dev` re-adds that block to `AGENTS.md`; commit it rather than removing it.

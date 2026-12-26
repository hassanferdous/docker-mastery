# Known Issues

Found by reading the config files on 2026-11-24. assignment-03 run and verified 2026-11-25; assignment-01 not run. Fixed items are struck through with the date. Paths are relative to each project folder. Folders were renamed in `38b88d9` (2026-12-23): `assignments/assignment-01` → `tasks/01`, `assignment-03` → `tasks/02`, `practice/multi-stage-build` → `tasks/task-multi-stage-build`.

## tasks/01

Formerly `assignments/assignment-01`.

1. **Backend healthcheck always fails.** `compose.yml` runs `curl -f http://localhost:3000/health`, but:
   - the server listens on `8000`, not `3000`
   - the route is `/api/health`, not `/health`
   - `node:22-alpine` doesn't include `curl`

   Fix: `wget -qO- http://localhost:8000/api/health || exit 1` (busybox `wget` is in alpine).
2. **nginx `/` serves nothing.** It points at `/usr/share/nginx/html`, and nothing is mounted there, so you get the default nginx page. Either mount a static site or drop the block.
3. **Postgres credentials hardcoded** in `compose.yml` (`user` / `password`). Fine for a lab; move them to `.env` otherwise.

## tasks/02

Formerly `assignments/assignment-03`.

1. **api bind-mounts source** (`./api:/app` + anonymous `/app/node_modules`). This is a dev pattern: the container runs host code, not the built image. Remove it for a production-like setup.
2. **Unpinned / non-LTS images.** `nginx:latest` floats; `node:26-alpine` (api) and `node:lts-alpine` (web) differ. Pin both, e.g. the same Node LTS major and `nginx:1.x`.
3. **`npm install` instead of `npm ci`** in both Dockerfiles, so builds aren't locked to `package-lock.json`.
4. ~~**web/nginx `depends_on` isn't health-gated.**~~ Fixed 2026-11-25: api healthcheck (`curl -f http://localhost:8000/health`, curl added to `api/Dockerfile`); web uses `condition: service_healthy`; nginx depends on web only.
5. **Postgres credentials hardcoded** in `compose.yml` (`postgres` / `postgres`).
6. ~~**Port drift.**~~ Fixed 2026-11-25: api code default, `api/.env.example`, `web/lib/api.js` default and `web/.env.example` all use `8000`.

## tasks/task-multi-stage-build

1. ~~**Old Postgres volumes orphaned by the renames.**~~ Closed 2026-12-26: `multi-stage-build_db_data` and `practice-01_db_data` no longer exist on the host. The stack uses `task-multi-stage-build_db_data`; old data is not kept.

## practical/assignment-01

Found while documenting on 2026-12-26. Each item is also listed in that folder's README §14.

1. **Frontend doesn't call the API.** `web/src/app/page.tsx` is still the create-next-app starter. `/api/*` routing is proven with curl only.
2. **`web` exits 143 on `docker compose stop`.** The Next.js standalone server doesn't trap SIGTERM. Stops immediately, no SIGKILL timeout.
3. **`web/` has both `package-lock.json` and `pnpm-lock.yaml`.** The Dockerfile uses npm; the pnpm lockfile is unused.
4. **Nginx master runs as root** with 4 capabilities (official image). Fix: `nginxinc/nginx-unprivileged`.

## Rename side effects (all projects)

1. **Compose project names changed with the folders** (none of these set `name:`; kept that way on purpose, 2026-12-26). `tasks/01` is now project `01`, so its volume is `01_postgres_data`. The old `assignment-01_postgres_data` no longer exists on the host, so there's nothing to clean up. `tasks/02` is project `02` (its Postgres data is a bind mount, so nothing is lost). Container/network names in the `tasks/03` write-ups (`assignment-03-*`) and `tasks/04` challenge outputs reflect the old names. `tasks/04` sets `name: assignment-05` / `assignment-05-prod`, so it is unaffected.

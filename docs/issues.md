# Known Issues

Found by reading the config files on 2026-11-24. assignment-03 run and verified 2026-11-25; assignment-01 not run. Fixed items are struck through with the date. Paths are relative to `assignments/` or `practice/` (moved there in `fb10a01`).

## assignment-01

1. **Backend healthcheck always fails.** `compose.yml` runs `curl -f http://localhost:3000/health`, but:
   - the server listens on `8000`, not `3000`
   - the route is `/api/health`, not `/health`
   - `node:22-alpine` doesn't include `curl`

   Fix: `wget -qO- http://localhost:8000/api/health || exit 1` (busybox `wget` is in alpine).
2. **nginx `/` serves nothing.** It points at `/usr/share/nginx/html`, and nothing is mounted there, so you get the default nginx page. Either mount a static site or drop the block.
3. **Postgres credentials hardcoded** in `compose.yml` (`user` / `password`). Fine for a lab; move them to `.env` otherwise.

## assignment-03

1. **api bind-mounts source** (`./api:/app` + anonymous `/app/node_modules`). This is a dev pattern: the container runs host code, not the built image. Remove it for a production-like setup.
2. **Unpinned / non-LTS images.** `nginx:latest` floats; `node:26-alpine` (api) and `node:lts-alpine` (web) differ. Pin both, e.g. the same Node LTS major and `nginx:1.x`.
3. **`npm install` instead of `npm ci`** in both Dockerfiles, so builds aren't locked to `package-lock.json`.
4. ~~**web/nginx `depends_on` isn't health-gated.**~~ Fixed 2026-11-25: api healthcheck (`curl -f http://localhost:8000/health`, curl added to `api/Dockerfile`); web uses `condition: service_healthy`; nginx depends on web only.
5. **Postgres credentials hardcoded** in `compose.yml` (`postgres` / `postgres`).
6. ~~**Port drift.**~~ Fixed 2026-11-25: api code default, `api/.env.example`, `web/lib/api.js` default and `web/.env.example` all use `8000`.

## practice/multi-stage-build

1. **Old Postgres volume orphaned by the rename.** The Compose project name follows the folder, so after `practice-01/` → `multi-stage-build/` the stack uses `multi-stage-build_db_data`. Pre-rename data is still in `practice-01_db_data`. Remove it with `docker volume rm practice-01_db_data` when it's no longer needed (or set `name: practice-01` in `compose.yml` to keep using it).

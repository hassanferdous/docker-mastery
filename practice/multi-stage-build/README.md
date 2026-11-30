# practice/multi-stage-build

Lesson 06 hands-on (multi-stage builds). Formerly `practice-01/`.

Next.js frontend and Hono backend behind an nginx reverse proxy, with Postgres. Everything runs through Docker Compose.

```
host :3000 ─► nginx ─┬─ /api/*  ─► backend:8000  (Hono, path forwarded unchanged)
                     └─ /*      ─► frontend:3000 (Next.js standalone)
                    backend ─► postgres:5432 (backend_net only)
```

| Service    | Image / build                     | Networks                      | Healthcheck                    |
| ---------- | --------------------------------- | ----------------------------- | ------------------------------ |
| `nginx`    | `nginx:stable`                    | `frontend_net`                | `curl -f /healthz` (via proxy) |
| `frontend` | `./frontend` (Next 16, `runner`)  | `frontend_net`                | `GET /healthz`                 |
| `backend`  | `./backend` (`production` target) | `frontend_net`, `backend_net` | `GET /api/health`              |
| `postgres` | `postgres:17`                     | `backend_net`                 | `pg_isready`                   |

Startup order: `postgres` (healthy) → `backend`, while `frontend` starts in parallel. `nginx` starts only once **both** `frontend` and `backend` are healthy.

The nginx healthcheck requests `http://127.0.0.1/healthz` from inside the nginx container. nginx proxies that to the frontend, so `nginx` reports healthy only when it is serving and can reach `frontend`. `restart: unless-stopped` restarts nginx if it crashes. Docker does not restart a container just because it is unhealthy.

The backend connects to Postgres through `pg` (`Pool`, `DATABASE_URL`). On boot it runs `CREATE TABLE IF NOT EXISTS notes` (there are no migrations) and exits if `DATABASE_URL` is unset or the database is unreachable. `/api/health` runs a query, so the backend is healthy only while Postgres responds.

## Prerequisites

- Docker Engine with Compose v2.24+ (needed for `env_file` `required: false`)
- Host port `3000` free. assignment-01 and assignment-03 also use it, so stop them first.

## Fresh clone setup

`.env` files are gitignored. Create the backend one from the template:

```sh
cd practice/multi-stage-build
cp backend/.env.example backend/.env   # then set a real POSTGRES_PASSWORD
```

| Variable            | Used by  | Notes                                                       |
| ------------------- | -------- | ----------------------------------------------------------- |
| `PORT`              | backend  | Keep `8000`. nginx and the backend healthcheck hardcode it. |
| `POSTGRES_DB`       | postgres | Applied on first start only (empty volume)                  |
| `POSTGRES_USER`     | postgres | Same                                                        |
| `POSTGRES_PASSWORD` | postgres | Same                                                        |
| `DATABASE_URL`      | backend  | `postgresql://USER:PASSWORD@postgres:5432/DB`. Must match the `POSTGRES_*` values above |

`backend/.env` is loaded into both `backend` and `postgres`. `DATABASE_URL` is written out in full because compose does not interpolate `${VAR}` from `env_file`. Variables there only reach the container, not `compose.yml`. The frontend needs no variables. `frontend/.env` is optional and loaded only if it exists.

> Changing `POSTGRES_*` after the first start has no effect, because the existing volume keeps the old credentials. Run `docker compose down -v` to re-initialise (this **deletes data**).

## Start

```sh
docker compose up --build -d     # build images, start detached
docker compose ps                # wait until all services show (healthy)/Up
docker compose logs -f backend   # follow one service's logs
```

Or block until every healthcheck passes:

```sh
docker compose up --build -d --wait
```

The app is served at http://localhost:3000.

## Testing

There is no automated test suite. Run these smoke checks once the stack is up:

```sh
docker compose ps --format '{{.Service}} {{.Status}}'
# all four: "(healthy)"

curl -i http://localhost:3000/             # 200, Next.js HTML
curl    http://localhost:3000/api          # well come to the backend
curl    http://localhost:3000/api/health   # {"status":"OK","postgresql":"OK","message":"The server is healthy"}
curl    http://localhost:3000/healthz      # {"status":"ok","uptime":...}
```

Check that dev dependencies are absent from the backend runtime image:

```sh
docker compose exec backend ls node_modules   # @hono, hono, pg and its deps; no tsx/typescript/@types
```

## Notes API

Requests go through nginx at `http://localhost:3000/api`. The `notes` table is `id SERIAL`, `text TEXT NOT NULL`, `created_at TIMESTAMPTZ DEFAULT now()`.

| Method | Path         | Body (JSON)          | Success                             | Errors                                     |
| ------ | ------------ | -------------------- | ----------------------------------- | ------------------------------------------ |
| `POST` | `/api/notes` | `{"text": "string"}` | `201 {"note":{id,text,created_at}}` | `400` invalid JSON, or `text` missing/blank/not a string; `500` db error |
| `GET`  | `/api/notes` | none                 | `200 {"notes":[...]}`, newest first | `500` if the query fails                   |

`text` is trimmed before it is stored. Send `Content-Type: application/json`.

```sh
curl -i -X POST http://localhost:3000/api/notes \
  -H 'Content-Type: application/json' -d '{"text":"first note"}'
# 201 {"note":{"id":1,"text":"first note","created_at":"..."}}

curl -i -X POST http://localhost:3000/api/notes \
  -H 'Content-Type: application/json' -d '{"text":"   "}'
# 400 {"error":"Note text is required"}

curl -i -X POST http://localhost:3000/api/notes \
  -H 'Content-Type: application/json' -d 'not json'
# 400 {"error":"Invalid JSON body"}

curl -i http://localhost:3000/api/notes
# 200 {"notes":[{"id":1,"text":"first note","created_at":"..."}]}
```

Check the nginx config:

```sh
docker compose exec nginx nginx -t
```

nginx sets `proxy_http_version 1.1` and forwards `Upgrade`/`Connection` only when the client sends `Upgrade`. WebSocket handshakes pass through to either upstream, and plain requests get `Connection: close` upstream.

## Database persistence

Postgres data lives in the named volume `multi-stage-build_db_data` (Compose prefixes volumes with the project name, which defaults to the folder name), mounted at `/var/lib/postgresql/data`. It survives `down`/`up` and image rebuilds.

Data written before the folder was renamed from `practice-01/` is in the old volume `practice-01_db_data`, which this project no longer uses. Remove it with `docker volume rm practice-01_db_data` once you no longer need it.

To check persistence end to end through the API:

```sh
# 1. write a note
curl -X POST http://localhost:3000/api/notes \
  -H 'Content-Type: application/json' -d '{"text":"survives restart"}'

# 2. remove containers (keeps the volume), start again
docker compose down
docker compose up -d --wait

# 3. the note is still there
curl http://localhost:3000/api/notes

# 4. tidy up (optional)
docker compose exec postgres sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "TRUNCATE notes RESTART IDENTITY;"'
```

Open a shell into the database:

```sh
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

## Cleanup

| Command                              | Containers | Networks | `db_data` volume |        Images        |
| ------------------------------------ | :--------: | :------: | :--------------: | :------------------: |
| `docker compose stop`                |  stopped   |   kept   |       kept       |         kept         |
| `docker compose down`                |  removed   | removed  |       kept       |         kept         |
| `docker compose down -v`             |  removed   | removed  |   **deleted**    |         kept         |
| `docker compose down -v --rmi local` |  removed   | removed  |   **deleted**    | built images removed |

Reclaim build cache (affects all projects on the machine):

```sh
docker builder prune
```

## Local development (outside Docker)

- `backend/`: `npm ci && npm run dev` (tsx watch, listens on `PORT` or 8000)
- `frontend/`: `npm ci && npm run dev` (http://localhost:3000; `/api` is not proxied in this mode)

### Why I choose Honojs over Expressjs?

Honojs is a lightweight, fast, and easy-to-use web framework for building APIs and web applications. It is also a great choice for building serverless applications and for deploying to edge platforms. In this assignment, Honojs is used to build the backend API for the application. It is a good choice for this assignment because it is a lightweight, fast, and easy-to-use web framework for building APIs and web applications.

# practice-01

Next.js frontend and Hono backend behind an nginx reverse proxy, with Postgres. Everything runs through Docker Compose.

```
host :3000 ─► nginx ─┬─ /api/*  ─► backend:8000  (Hono, path forwarded unchanged)
                     └─ /*      ─► frontend:3000 (Next.js standalone)
                    backend ─► postgres:5432 (backend_net only)
```

| Service    | Image / build                     | Networks                      | Healthcheck                    |
| ---------- | --------------------------------- | ----------------------------- | ------------------------------ |
| `nginx`    | `nginx:stable`                    | `frontend_net`                | none (waits on both upstreams) |
| `frontend` | `./frontend` (Next 16, `runner`)  | `frontend_net`                | `GET /healthz`                 |
| `backend`  | `./backend` (`production` target) | `frontend_net`, `backend_net` | `GET /api/health`              |
| `postgres` | `postgres:17`                     | `backend_net`                 | `pg_isready`                   |

Startup order: `postgres` (healthy) → `backend`, while `frontend` starts in parallel. `nginx` starts only once **both** `frontend` and `backend` are healthy.

> The backend does not connect to Postgres yet. The database runs and persists data, but no endpoint reads or writes it.

## Prerequisites

- Docker Engine with Compose v2.24+ (needed for `env_file` `required: false`)
- Host port `3000` free. assignment-01 and assignment-03 also use it, so stop them first.

## Fresh clone setup

`.env` files are gitignored. Create the backend one from the template:

```sh
cd practice-01
cp backend/.env.example backend/.env   # then set a real POSTGRES_PASSWORD
```

| Variable            | Used by  | Notes                                                       |
| ------------------- | -------- | ----------------------------------------------------------- |
| `PORT`              | backend  | Keep `8000`. nginx and the backend healthcheck hardcode it. |
| `POSTGRES_DB`       | postgres | Applied on first start only (empty volume)                  |
| `POSTGRES_USER`     | postgres | Same                                                        |
| `POSTGRES_PASSWORD` | postgres | Same                                                        |

`backend/.env` is loaded into both `backend` and `postgres`. The frontend needs no variables. `frontend/.env` is optional and loaded only if it exists.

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
# backend/frontend/postgres: "(healthy)", nginx: "Up"

curl -i http://localhost:3000/             # 200, Next.js HTML
curl    http://localhost:3000/api          # well come to the backend
curl    http://localhost:3000/api/health   # {"message":"OK. The server is healthy"}
curl    http://localhost:3000/healthz      # {"status":"ok","uptime":...}
```

Check that dev dependencies are absent from the backend runtime image:

```sh
docker compose exec backend ls node_modules   # only @hono and hono
```

Check the nginx config:

```sh
docker compose exec nginx nginx -t
```

nginx sets `proxy_http_version 1.1` and forwards `Upgrade`/`Connection` only when the client sends `Upgrade`. WebSocket handshakes pass through to either upstream, and plain requests get `Connection: close` upstream.

## Database persistence

Postgres data lives in the named volume `practice-01_db_data`, mounted at `/var/lib/postgresql/data`. It survives `down`/`up` and image rebuilds.

To check persistence:

```sh
# 1. write a row
docker compose exec postgres sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE TABLE persist_check (note text); INSERT INTO persist_check VALUES ('"'"'survives restart'"'"');"'

# 2. remove containers (keeps the volume), start again
docker compose down
docker compose up -d --wait

# 3. the row is still there
docker compose exec postgres sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT * FROM persist_check;"'

# 4. tidy up
docker compose exec postgres sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP TABLE persist_check;"'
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

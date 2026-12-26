# Assignment 01: Production-Ready Application Stack

This folder containerizes a business-management web app (Next.js frontend, Express API, PostgreSQL, Redis) behind an Nginx reverse proxy, for deployment on a single Linux VPS with Docker Compose.

The brief is in [`REQUIREMENTS.md`](./REQUIREMENTS.md). Every claim in this README is backed by real command output captured on 2026-12-26 in [`docs/evidence/`](./docs/evidence/), and the relevant excerpts are quoted below.

> **Test environment:** Docker Engine 28.3.2 and Compose v2.38.2 (Docker Desktop, macOS, containerd image store). The VPS target is any Linux host with Docker Engine ≥ 25 and the Compose v2 plugin.

---

## Contents

1. [Architecture overview](#1-architecture-overview)
2. [Service responsibilities](#2-service-responsibilities)
3. [Network architecture](#3-network-architecture)
4. [Persistent storage strategy](#4-persistent-storage-strategy)
5. [Dockerfile optimization decisions](#5-dockerfile-optimization-decisions)
6. [Security measures](#6-security-measures)
7. [Healthcheck configuration](#7-healthcheck-configuration)
8. [Resource limits](#8-resource-limits)
9. [Logging configuration](#9-logging-configuration)
10. [Starting and stopping](#10-starting-and-stopping)
11. [Rebuilding services](#11-rebuilding-services)
12. [Inspecting logs, health, resources and networks](#12-inspecting-logs-health-resources-and-networks)
13. [Failure-scenario test results](#13-failure-scenario-test-results)
14. [Known limitations and trade-offs](#14-known-limitations-and-trade-offs)
15. [Bonus: before a real production VPS](#15-bonus-three-improvements-before-a-real-production-vps)

---

## 1. Architecture overview

```text
                         Internet / host
                               |
                         host :3000 (-> :80)
                               |
                  +------------v------------+
                  |          nginx          |   only published service
                  +----+---------------+----+
        network: client|               |
            (bridge)   |  /            | /api/*  (prefix stripped)
                  +----v----+     +----v------+
                  |   web   |     |  backend  |  Express API, on BOTH networks
                  | Next.js |     |  :8000    |
                  |  :3000  |     +--+-----+--+
                  +---------+        |     |
                           network:  |     |  backend (bridge, internal: true)
                                +----v-+ +-v-----+
                                |postgr| | redis |
                                |es    | | :6379 |
                                |:5432 | +-------+
                                +--+---+
                                   |
                            volume: pg_data
```

| Requirement (§2)             | How it is met                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Single public entry point    | Only `nginx` has `ports:`. Everything else uses `expose:` only (see [evidence](./docs/evidence/05-security.txt))                                    |
| Internal service-to-service  | Docker DNS service names (`backend`, `web`, `postgres`, `redis`). No IP addresses anywhere in the config                                              |
| Persistent database storage  | Named volume `pg_data`                                                                                                                              |
| Health-aware startup         | Every service has a healthcheck. `depends_on: condition: service_healthy` enforces the order postgres/redis → backend, then backend + web → nginx |
| Resource protection          | CPU, memory and PID limits on every service                                                                                                          |
| Secure container config      | Non-root users, `cap_drop: ALL`, `no-new-privileges`, read-only root filesystems, internal data network                                         |

### Repository layout

```text
assignment-01/
├── backend/                 # Express API (TypeScript). The brief calls this "api/"
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json, package-lock.json, tsconfig.json
│   └── src/                 # app.ts, cache.ts, config.ts, db.ts, index.ts
├── web/                     # Next.js 16 frontend (TypeScript, App Router, standalone output)
│   ├── Dockerfile
│   ├── .dockerignore
│   └── src/app/             # page.tsx, layout.tsx, healthz/route.ts
├── nginx/
│   └── nginx.conf
├── docs/evidence/           # captured command output for every claim in this README
├── compose.yml
├── .env.example             # template; the real .env is gitignored
├── .gitignore
├── REQUIREMENTS.md
└── README.md
```

The backend folder is named `backend/` rather than `api/`. The brief allows adjusting the structure, and the Compose service, the Nginx upstream and the folder all share the one name.

---

## 2. Service responsibilities

| Service    | Image                         | Role                                                                                                                                                                                                                                                                          |
| ---------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nginx`    | `nginx:1.30` (official)       | Reverse proxy and the only public entry point. Sends `/api/*` to `backend:8000` with the `/api` prefix stripped, redirects `/api` to `/api/` (308), and sends everything else to `web:3000`. Serves its own `/health`. Sets `X-Forwarded-*` headers and keeps keepalive connections to upstreams |
| `web`      | built from `web/Dockerfile`   | Next.js 16 frontend in production mode (`next build` with `output: "standalone"`, run with `node server.js`). Exposes `/healthz` for its healthcheck                                                                                                                          |
| `backend`  | built from `backend/Dockerfile` | Express 5 API, compiled TypeScript running in production mode. Connects to `postgres` and `redis` by service name. Routes: `GET /health`, `GET /notes` (cached in Redis, `X-Cache: HIT/MISS`), `POST /notes`. Creates its table on boot and shuts down gracefully on SIGTERM |
| `postgres` | `postgres:17` (official)      | Primary database. Configured from the environment (`POSTGRES_USER/PASSWORD/DB`), with data in the `pg_data` named volume                                                                                                                                                     |
| `redis`    | `redis:7-alpine` (official)   | Cache for `GET /notes` (TTL `CACHE_TTL_SECONDS`, invalidated on write). Ephemeral by design, see §4                                                                                                                                                                          |

### Request routing (Nginx)

| Public URL                          | Goes to                   | Note                                                     |
| ----------------------------------- | ------------------------- | -------------------------------------------------------- |
| `http://<host>:3000/`               | `web:3000/`               | Next.js pages                                            |
| `http://<host>:3000/api/notes`      | `backend:8000/notes`      | `proxy_pass http://backend/;` replaces the `/api/` prefix |
| `http://<host>:3000/api/health`     | `backend:8000/health`     | Deep health: checks Postgres and Redis                   |
| `http://<host>:3000/api`            | 308 to `/api/`            | Handles the path without a trailing slash correctly      |
| `http://<host>:3000/health`         | answered by Nginx itself  | Used by the Nginx container's healthcheck                |

Upstreams are declared with `server backend:8000 resolve;` plus `resolver 127.0.0.11 valid=10s`. Nginx therefore re-resolves service names through Docker's embedded DNS, and a recreated container with a new IP is picked up without restarting Nginx. Scenario D below shows this: `web` was recreated while Nginx kept running and kept routing.

Evidence ([01-startup-and-routing.txt](./docs/evidence/01-startup-and-routing.txt)):

```text
$ curl -s -o /dev/null -w 'GET / -> %{http_code}\n' http://localhost:3000/
GET / -> 200
$ curl -s http://localhost:3000/api/health
{"status":"ok","postgres":"up","redis":"up","uptime":66}
$ curl -s -i http://localhost:3000/api | head -1
HTTP/1.1 308 Permanent Redirect
$ curl -s -XPOST http://localhost:3000/api/notes -H 'content-type: application/json' -d '{"content":"routing test"}'
{"id":3,"content":"routing test","created_at":"2026-12-26T04:41:49.522Z"}
$ curl -s -D - -o /dev/null http://localhost:3000/api/notes | grep -iE '^HTTP|x-cache'
HTTP/1.1 200 OK
X-Cache: MISS
$ curl -s -D - -o /dev/null http://localhost:3000/api/notes | grep -iE '^HTTP|x-cache'
HTTP/1.1 200 OK
X-Cache: HIT
```

So the API is reached through Nginx, it writes to PostgreSQL, the first read comes from PostgreSQL (`MISS`), and the second read comes from Redis (`HIT`).

---

## 3. Network architecture

Two user-defined bridge networks:

| Network (Compose name / Docker name)    | `internal` | Members                       | Purpose                                                                                     |
| --------------------------------------- | ---------- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| `client` / `assignment_01_client`       | no         | nginx, web, backend           | Edge traffic. Nginx reaches both upstreams                                                  |
| `backend` / `assignment_01_backend`     | **yes**    | backend, postgres, redis      | Data tier. No route to the outside world, and nothing on it can be published to the host     |

- `backend` is the only service on both networks, so it is the only path to the data tier.
- PostgreSQL and Redis are **not** on `client`, so Nginx and web cannot resolve or reach them.
- `internal: true` adds a second barrier: the data tier has no egress at all, so a compromised database container cannot call out.

Evidence ([scenario-e-network-isolation.txt](./docs/evidence/scenario-e-network-isolation.txt)):

```text
assignment_01_client (internal=false):
  assignment_01-web-1 172.18.0.2/16
  assignment_01-backend-1 172.18.0.3/16
  assignment_01-nginx-1 172.18.0.4/16
assignment_01_backend (internal=true):
  assignment_01-postgres-1 172.21.0.2/16
  assignment_01-redis-1 172.21.0.3/16
  assignment_01-backend-1 172.21.0.4/16
```

The full isolation test is in [Scenario E](#scenario-e-network-isolation).

---

## 4. Persistent storage strategy

| Service    | Storage                               | Survives `up --force-recreate`? | Survives `down`? | Survives `down -v`? |
| ---------- | ------------------------------------- | ------------------------------- | ---------------- | ------------------- |
| `postgres` | named volume `pg_data` → `/var/lib/postgresql/data` | yes             | yes              | **no** (deletes data) |
| `redis`    | `tmpfs` at `/data` (in memory)        | no (by design)                  | no               | no                  |
| `web`, `backend`, `nginx` | stateless; `tmpfs` for scratch dirs only | n/a           | n/a              | n/a                 |

**PostgreSQL:** a named volume rather than a bind mount. Docker manages its ownership (uid 999) and location, it can't be committed to Git by accident, and it is independent of the container's lifecycle. Scenario B proves that data survives recreating the container.

**Redis: no persistence, on purpose.** The app uses Redis only as a read-through cache in front of PostgreSQL. PostgreSQL is the source of truth, and a cold cache costs one `MISS` per key. Persisting it would add disk I/O, an extra volume to back up, and a way to serve stale data after a restore, with no benefit. So Redis runs with:

```yaml
command: [redis-server, --save, "", --appendonly, "no", --maxmemory, 100mb, --maxmemory-policy, allkeys-lru]
tmpfs: [/data:uid=999,gid=1000,mode=0750]
```

- `--save ""` and `--appendonly no` turn off RDB and AOF.
- `--maxmemory 100mb` with `allkeys-lru` makes Redis evict old keys when full instead of failing writes, and keeps it under its 128 MB container limit.
- The `tmpfs` at `/data` replaces the image's `VOLUME /data`, which would otherwise create an anonymous volume on every recreate.

*If Redis later holds sessions or job queues*, switch to `--appendonly yes --appendfsync everysec` with a named volume.

---

## 5. Dockerfile optimization decisions

### Base image: `node:26-alpine` (both images)

- **Official image** with timely security patches.
- **Alpine (musl)** is much smaller than the Debian-based `node:26` and has far fewer OS packages, so less attack surface and fewer CVEs. Neither app uses native addons that need glibc: `pg`, `redis` and Next.js are pure JS or ship musl builds.
- It already includes a non-root `node` user (uid 1000), so no `useradd` layer is needed.
- The version is pinned with `ARG NODE_VERSION=26-alpine` so it can be bumped in one place.
- Rejected alternatives: `distroless/nodejs` (smaller, but no shell, which makes Scenario C style debugging and the `node -e fetch` healthcheck harder) and `node:*-slim` (glibc, larger).

### Backend (`backend/Dockerfile`): 4 stages

| Stage       | Purpose                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------- |
| `deps`      | `npm ci` with **all** dependencies (TypeScript and `@types` are needed to compile)          |
| `build`     | `tsc` compiles `src/` into `dist/`                                                          |
| `prod-deps` | separate `npm ci --omit=dev`, giving production `node_modules` only                         |
| `runner`    | copies only `dist/`, production `node_modules` and `package.json`, then `USER node`, then `CMD ["node","dist/index.js"]` |

### Frontend (`web/Dockerfile`): 3 stages

| Stage          | Purpose                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `dependencies` | lockfile-driven install (npm / yarn / pnpm detected from the lockfile)                                     |
| `builder`      | `next build` with `output: "standalone"`, which traces and copies only the files the server needs          |
| `runner`       | copies `.next/standalone`, `.next/static` and `public`, then `USER node`, then `CMD ["node","server.js"]`  |

### Optimizations, and where they show up

- **Manifest-first layer order.** `COPY package.json package-lock.json` and the install run *before* `COPY src`, so a source edit reuses the cached dependency layer. In [Scenario D](#scenario-d-frontend-rebuild) every `dependencies` step was `CACHED`.
- **BuildKit cache mounts** (`RUN --mount=type=cache,target=/root/.npm`) keep the npm download cache across builds without putting it in a layer.
- **`npm ci`** for reproducible, lockfile-exact installs. `--no-audit --no-fund` cuts network calls during the build.
- **No dev dependencies at runtime.** The backend runner gets `node_modules` from `prod-deps`. The web runner gets the standalone trace, which has no `node_modules` for build tools. Verified:
  ```text
  $ docker compose exec -T backend ls /app
  dist  node_modules  package.json
  $ docker compose exec -T backend sh -c 'ls /app/node_modules | grep -E "^(typescript|tsx|@types)$" || echo no dev deps in runtime image'
  no dev deps in runtime image
  ```
- **Small app layers on a shared base.** From `docker history` ([06-images.txt](./docs/evidence/06-images.txt)), the backend adds about 23 MB (production `node_modules`) plus 33 kB of compiled JS, and the web image adds about 57 MB (standalone server) plus 0.8 MB of static assets. The rest of each image is the shared `node:26-alpine` base, which is stored once on the host.
- **`.dockerignore`** in both apps keeps `node_modules`, build output, `.git`, docs, editor/OS files and **every `.env*` file** out of the build context. This matters most for Next.js: `next build` loads any `.env` it finds and can bake it into `.next/standalone`.
- **Exec-form `CMD`** (`["node", "..."]`), so Node gets signals directly. Compose adds `init: true` (tini as PID 1) to reap zombie processes and forward SIGTERM.
- **No secrets in layers.** There are no `ARG`/`ENV` credentials, and all connection strings are injected at run time by Compose. Verified with `docker history --no-trunc ... | grep -iE 'password|secret|DATABASE_URL'`, which found nothing ([05-security.txt](./docs/evidence/05-security.txt)).
- **Runtime-only config.** `NODE_ENV=production` and `PORT` are set in the runner stage. Nothing environment-specific is compiled in, so one image works in any environment.

---

## 6. Security measures

Common settings come from a shared YAML anchor (`x-base`), so a new service gets them by default:

```yaml
x-base: &base
  restart: unless-stopped
  logging: *logging
  security_opt:
    - no-new-privileges:true
```

| Control (§7)                            | nginx                            | web           | backend       | postgres            | redis           |
| --------------------------------------- | -------------------------------- | ------------- | ------------- | ------------------- | --------------- |
| Non-root process                        | master root, workers `nginx` (101) ⚠ | `node` 1000 | `node` 1000 | `postgres` 999      | `redis` 999     |
| `privileged`                            | false                            | false         | false         | false               | false           |
| Docker socket mounted                   | no                               | no            | no            | no                  | no              |
| `cap_drop: ALL`                         | ✔ + 4 added back ⚠               | ✔             | ✔             | ✔                   | ✔               |
| `no-new-privileges`                     | ✔                                | ✔             | ✔             | ✔                   | ✔               |
| Read-only root filesystem               | ✔                                | ✔             | ✔             | ✔                   | ✔               |
| Writable paths (`tmpfs` unless noted)   | `/var/cache/nginx`, `/run`, `/tmp` | `/app/.next/cache`, `/tmp` | `/tmp` | `/var/run/postgresql`, `/tmp`, volume `pg_data` | `/data` |
| Host port published                     | 3000 → 80                        | none          | none          | none                | none            |

Verified from the running containers ([05-security.txt](./docs/evidence/05-security.txt)):

```text
/assignment_01-backend-1  user=node     readonly=true privileged=false capdrop=[ALL] capadd=[] secopt=[no-new-privileges:true]
/assignment_01-nginx-1    user=         readonly=true privileged=false capdrop=[ALL] capadd=[CAP_CHOWN CAP_NET_BIND_SERVICE CAP_SETGID CAP_SETUID] secopt=[no-new-privileges:true]
/assignment_01-postgres-1 user=postgres readonly=true privileged=false capdrop=[ALL] capadd=[] secopt=[no-new-privileges:true]
/assignment_01-redis-1    user=redis    readonly=true privileged=false capdrop=[ALL] capadd=[] secopt=[no-new-privileges:true]
/assignment_01-web-1      user=node     readonly=true privileged=false capdrop=[ALL] capadd=[] secopt=[no-new-privileges:true]

$ docker compose exec -T backend sh -c 'touch /app/x'
touch: /app/x: Read-only file system
$ curl -s -m 3 http://localhost:8000/health || echo 'host:8000 -> not reachable (backend not published)'
host:8000 -> not reachable (backend not published)
$ nc -z -w 2 localhost 5432 && echo open || echo 'host:5432 -> closed'
host:5432 -> closed
```

**PostgreSQL and Redis with zero capabilities.** Both official images normally start as root, `chown` their data directory, then drop to their service user with `gosu`/`su-exec`, which needs `CHOWN`, `SETUID`, `SETGID` and so on. Setting `user: postgres` / `user: redis` in Compose skips that step entirely. The volume and tmpfs directories are already owned by uid 999, so neither container needs any capability.

**Credentials.** Real values live only in `./.env`, which is gitignored both in this folder and at the repo root (`git check-ignore -v .env` → `practical/assignment-01/.gitignore:2:.env`). Only `.env.example`, which holds placeholders, is committed. Compose uses `${VAR:?message}` for required variables, so a missing value stops `docker compose up` with a clear error instead of starting a misconfigured container.

### Settings that could not be fully applied (§7 asks for these to be documented)

1. **The Nginx master process runs as root and keeps 4 capabilities** (`CHOWN`, `SETUID`, `SETGID`, `NET_BIND_SERVICE`). The official `nginx` image starts its master as root, `chown`s its temp directories and drops workers to the `nginx` user, so those capabilities are the minimum it needs. Workers, which handle the traffic, run as uid 101 (`/proc/*/status` shows Uid 0 for the master and 101 for the workers). *Fix for production:* switch to `nginxinc/nginx-unprivileged` (listens on 8080 as uid 101, needs no capabilities).
2. **Secrets are environment variables, not Docker secrets.** They never enter Git or images, but anyone with access to the Docker daemon can read them with `docker inspect`. See Bonus #2.
3. **Postgres writable paths.** A read-only root works, but Postgres still needs a writable socket directory (`/var/run/postgresql`, tmpfs) and the data volume. `shm_size: 128m` gives it enough shared memory for parallel queries.
4. **No user-namespace remapping or custom seccomp/AppArmor profiles.** Docker's default seccomp profile applies. Enabling `userns-remap` is a host daemon setting, outside the scope of a Compose file.

---

## 7. Healthcheck configuration

| Service    | Command                                                         | What "healthy" means                                     | interval / timeout / retries / start_period |
| ---------- | --------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------- |
| `postgres` | `pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"`              | server accepts connections to the app database           | 10s / 5s / 5 / 20s                           |
| `redis`    | `redis-cli ping`                                                | replies `PONG`                                           | 10s / 3s / 3 / 5s                            |
| `backend`  | `node -e "fetch('http://127.0.0.1:8000/health')…"`              | HTTP 200, meaning **Postgres and Redis both reachable** (503 otherwise) | 15s / 5s / 3 / 20s              |
| `web`      | `node -e "fetch('http://127.0.0.1:3000/healthz')…"`             | Next.js server responds (deliberately does not call the API) | 15s / 5s / 3 / 20s                      |
| `nginx`    | `curl -fsS http://127.0.0.1/health`                             | Nginx is serving                                         | 15s / 5s / 3 / 10s                           |

Design notes:

- **Startup ordering** uses `depends_on: condition: service_healthy`: postgres and redis, then backend, then nginx (which also waits for web). The backend also retries Postgres up to 10 times with backoff, so a manual `docker compose up backend` against a slow database still works.
- **Node images have no curl/wget.** The app healthchecks use Node's built-in `fetch`, so no extra package is installed just for probing.
- **The web healthcheck is shallow on purpose.** If it checked the API, an API outage would mark the frontend unhealthy as well and hide where the fault is.
- **The backend healthcheck is deep on purpose.** `/health` reports which dependency is down:
  ```text
  {"status":"degraded","postgres":"down","redis":"up","uptime":73} HTTP 503
  ```
- **Tolerance:** backend goes `unhealthy` only after 3 failed checks in a row (about 45 s). Scenario B2 shows the effect: a 35 s Postgres outage gave 503 responses but did not flip the container to unhealthy. This avoids flapping on short blips.

Evidence ([02-health.txt](./docs/evidence/02-health.txt)):

```text
/assignment_01-backend-1  healthy  failing_streak=0
/assignment_01-nginx-1  healthy  failing_streak=0
/assignment_01-postgres-1  healthy  failing_streak=0
/assignment_01-redis-1  healthy  failing_streak=0
/assignment_01-web-1  healthy  failing_streak=0
```

---

## 8. Resource limits

Set under `deploy.resources.limits`, which Compose v2 applies without Swarm:

| Service    | CPUs | Memory | PIDs | Reasoning                                                                                  |
| ---------- | ---- | ------ | ---- | ------------------------------------------------------------------------------------------ |
| `nginx`    | 0.5  | 128M   | 100  | proxy only, small footprint                                                                |
| `web`      | 1.0  | 512M   | 200  | SSR and image optimization are the heaviest app workloads                                  |
| `backend`  | 1.0  | 256M   | 200  | small JSON API, pool of 10 DB connections                                                  |
| `postgres` | 1.0  | 512M   | 200  | headroom for shared_buffers, work_mem and the shared memory segment                        |
| `redis`    | 0.5  | 128M   | 100  | `--maxmemory 100mb` sits below the limit, so Redis evicts keys instead of being OOM-killed |

The total of 4 CPUs and about 1.5 GB fits a 2 vCPU / 2–4 GB VPS, since CPU limits are caps, not reservations. The PID limits stop a fork bomb or a thread leak from exhausting the host.

Evidence ([04-resources.txt](./docs/evidence/04-resources.txt)), idle usage measured against the limits:

```text
NAME                       CPU %     MEM USAGE / LIMIT   PIDS
assignment_01-backend-1    0.00%     47.87MiB / 256MiB   12
assignment_01-nginx-1      0.00%     9.453MiB / 128MiB   11
assignment_01-postgres-1   0.03%     20.49MiB / 512MiB   7
assignment_01-redis-1      0.78%     9.77MiB / 128MiB    6
assignment_01-web-1        0.00%     49.89MiB / 512MiB   12
```

These are idle numbers. Size the limits for real traffic after load testing; see Limitations.

---

## 9. Logging configuration

All services share one anchor:

```yaml
x-logging: &logging
  driver: json-file
  options:
    max-size: "10m"   # rotate at 10 MB
    max-file: "3"     # keep 3 files, so at most 30 MB per container
    tag: "{{.Name}}"
```

- All five services log to stdout/stderr (no log files inside containers, which also suits the read-only root filesystems), so `docker compose logs` works for every service.
- Worst case on disk is 5 containers × 30 MB = 150 MB, so logs can't fill the VPS disk.
- The backend logs with tagged prefixes (`[boot]`, `[db]`, `[redis]`, `[shutdown]`, `[http]`) that are easy to grep. Nginx writes access logs and skips its own `/health` probes (`access_log off`).

Evidence ([03-logs.txt](./docs/evidence/03-logs.txt)):

```text
/assignment_01-backend-1 json-file {"max-file":"3","max-size":"10m","tag":"{{.Name}}"}
...same for nginx, postgres, redis, web
```

---

## 10. Starting and stopping

### First run

```sh
cd practical/assignment-01
cp .env.example .env          # then set a strong POSTGRES_PASSWORD
                              # and put the same value in DATABASE_URL
docker compose up -d --build
docker compose ps             # wait until all five show (healthy)
open http://localhost:3000    # frontend
curl http://localhost:3000/api/health
```

> Host port 3000 is used because other projects in this repo share the convention and it avoids needing root on a dev machine. On the VPS, change `"3000:80"` to `"80:80"` (and add `"443:443"` with TLS, see Bonus #1). Nothing else changes.

### Day-to-day commands

| Task (§8)                                | Command                                                    |
| ---------------------------------------- | ---------------------------------------------------------- |
| 1. Start everything                      | `docker compose up -d`                                     |
| 2. Stop gracefully (keep containers)     | `docker compose stop`                                      |
| 2. Stop and remove containers/networks   | `docker compose down` (**data is kept** in `pg_data`)      |
| Wipe everything including the database   | `docker compose down -v` ⚠ destructive                     |
| 3. Restart one service                   | `docker compose restart backend`                           |
| 9. Recreate a container, keep its data   | `docker compose up -d --force-recreate --no-deps postgres` |

**Graceful stop.** Compose stops in reverse dependency order (nginx, then web/backend, then postgres/redis) and sends SIGTERM. The backend stops accepting connections, finishes in-flight requests, closes the PG pool and the Redis client, and exits 0. Postgres writes a shutdown checkpoint (`stop_grace_period: 30s` gives it time). From [07-stop-start-rebuild.txt](./docs/evidence/07-stop-start-rebuild.txt):

```text
backend-1  | [shutdown] SIGTERM received
backend-1  | [shutdown] done
postgres-1 | LOG:  checkpoint starting: shutdown immediate
postgres-1 | LOG:  database system is shut down

SERVICE    STATUS
backend    Exited (0)
nginx      Exited (0)
postgres   Exited (0)
redis      Exited (0)
web        Exited (143)    # terminated by SIGTERM, not killed; see Limitations
```

---

## 11. Rebuilding services

```sh
# Rebuild and redeploy ONLY the service whose code changed
docker compose up -d --build web          # or: backend

# Build without deploying (e.g. on CI)
docker compose build web

# Force a clean build if the cache is suspect
docker compose build --no-cache web
```

**Always name the service.** Compose recreates a container when its image ID changes. On the containerd image store, every build produces a new image ID even when every layer is cached, because the build attestation records a timestamp. A blanket rebuild therefore recreates every application container even though nothing changed ([07-stop-start-rebuild.txt](./docs/evidence/07-stop-start-rebuild.txt)):

```text
$ docker compose up -d --build        # no source changes
 Container assignment_01-postgres-1  Running
 Container assignment_01-redis-1  Running
 Container assignment_01-web-1  Recreate      <- needless
 Container assignment_01-backend-1  Recreate  <- needless
 Container assignment_01-nginx-1  Running
```

The targeted form is shown in [Scenario D](#scenario-d-frontend-rebuild).

---

## 12. Inspecting logs, health, resources and networks

```sh
# Logs
docker compose logs -f backend                 # follow one service
docker compose logs --since 10m --tail 100     # all services, recent
docker compose logs backend | grep -E '\[boot\]|fatal'

# Health
docker compose ps                              # STATUS shows (healthy)/(unhealthy)/(health: starting)
docker inspect -f '{{.State.Health.Status}}' assignment_01-backend-1
docker inspect -f '{{json .State.Health.Log}}' assignment_01-backend-1   # last 5 probe results incl. output
curl -s localhost:3000/api/health              # which dependency is down

# Resources
docker stats $(docker compose ps -q)           # live CPU / mem / PIDs vs limits
docker stats --no-stream $(docker compose ps -q)

# Networks
docker network inspect assignment_01_backend   # who is attached
docker compose exec nginx curl -s http://backend:8000/health
docker compose exec nginx getent hosts postgres   # should print nothing (isolated)

# State and config of a container that won't start
docker inspect -f 'status={{.State.Status}} exit={{.State.ExitCode}} restarts={{.RestartCount}} oom={{.State.OOMKilled}}' assignment_01-backend-1
docker compose config                          # the fully interpolated config Compose will apply
```

### Troubleshooting runbook (§8 item 10)

1. `docker compose ps -a`: is the service *restarting* (crash loop), *exited*, *unhealthy*, or stuck in *health: starting*?
2. `docker inspect … ExitCode / RestartCount / OOMKilled`: exit 1 means an app error, 137 with `OOMKilled=true` means the memory limit is too low, and a rising `RestartCount` means a crash loop.
3. `docker compose logs --tail 50 <svc>`: the first error line is usually the root cause. Later lines are often just consequences.
4. `docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' <ctr>` and `docker compose config`: compare the config the container *actually* received with what you expected.
5. Check dependencies: `docker compose ps postgres redis`, plus DNS and TCP checks from inside the network.
6. Fix the cause, then `docker compose up -d --no-deps <svc>`. Don't restart things at random; restarts don't fix configuration errors. [Scenario C](#scenario-c-backend-startup-failure) walks through this procedure end to end.

---

## 13. Failure-scenario test results

All five scenarios were run on 2026-12-26 against the stack defined in this folder. The full output of each is in `docs/evidence/scenario-*.txt`.

### Scenario A: backend restart

**Test:** probe `/` and `/api/health` through Nginx once a second while running `docker compose restart backend`.
**Result: PASS** ([scenario-a-backend-restart.txt](./docs/evidence/scenario-a-backend-restart.txt))

```text
$ docker compose restart backend
 Container assignment_01-backend-1  Restarting
 Container assignment_01-backend-1  Started

probe (1 s interval, 12 samples):  web=200 api=200   x12

backend-1  | [shutdown] SIGTERM received
backend-1  | [shutdown] done
backend-1  | [boot] postgres ready
backend-1  | [redis] ready
backend-1  | [boot] redis ready
backend-1  | [boot] api listening on :8000
```

- The backend restarted gracefully (SIGTERM, drain, exit 0) and was back in under a second, so no probe sampled downtime. A slower restart would give 502 responses from Nginx for its duration.
- nginx, web, postgres and redis kept their uptimes and stayed healthy.
- The backend reconnected to PostgreSQL and Redis on boot (log above), and `/api/notes` returned the existing rows.

### Scenario B: PostgreSQL container recreation

**Test:** write a row, force-recreate the Postgres container, then compare the container ID, the row count and the API output.
**Result: PASS** ([scenario-b-postgres-recreate.txt](./docs/evidence/scenario-b-postgres-recreate.txt))

```text
Before:  container 46c790d31491   SELECT count(*), max(id) FROM notes  ->  4|4
$ docker compose up -d --force-recreate --no-deps postgres
After:   container 439ac9eeaa70   SELECT count(*), max(id) FROM notes  ->  4|4

postgres-1 | PostgreSQL Database directory appears to contain a database; Skipping initialization
postgres-1 | LOG:  database system is ready to accept connections
backend-1  | [db] idle client error: terminating connection due to administrator command
$ curl -s localhost:3000/api/notes
[{"id":4,"content":"written before postgres recreation",...
```

- **Data survived:** a new container (new ID), the same `pg_data` volume, and the same 4 rows. `Skipping initialization` confirms the entrypoint found the existing cluster.
- **Reconnection:** the `pg.Pool` logged the dropped idle connection (and didn't crash, thanks to its `error` handler), then opened fresh connections on the next query. With the restart under a second, all 30 health probes returned 200.
- **B2, a longer outage** (stop Postgres, wait 35 s, remove and recreate it), to watch the reconnect explicitly:
  ```text
  $ docker compose stop postgres
  $ curl localhost:3000/api/health
  {"status":"degraded","postgres":"down","redis":"up","uptime":73} HTTP 503
  $ docker compose rm -f postgres && docker compose up -d --no-deps postgres
  postgres Up 12 seconds (healthy)
  $ curl localhost:3000/api/health
  {"status":"ok","postgres":"up","redis":"up","uptime":121} HTTP 200
  ```
  The backend was never restarted (uptime kept counting from 73 to 121 s). It recovered on its own once Postgres was healthy.

### Scenario C: backend startup failure

**Fault injected:** a typo in the database host (`@postgres:` changed to `@postgress:`), passed as a shell override of `DATABASE_URL` so the real `.env` was never edited:

```sh
DATABASE_URL='postgres://<user>:<password>@postgress:5432/<db>' docker compose up -d --no-deps backend
```

**Investigation** ([scenario-c-backend-startup-failure.txt](./docs/evidence/scenario-c-backend-startup-failure.txt)):

| Step | Command | Observation |
| --- | --- | --- |
| Symptom | `curl localhost:3000/api/health` | `502 Bad Gateway` from Nginx, so Nginx is fine and the upstream is down |
| Status | `docker compose ps backend` | `Up 14 seconds (health: starting)`, never becomes healthy |
| State | `docker inspect -f '… exit … restarts …'` | `status=running exit=0 restarts=1`: it already crashed once and the restart policy brought it back, so this is a **crash loop**, not a hang |
| Logs | `docker compose logs --tail 14 backend` | `[boot] postgres not ready (getaddrinfo ENOTFOUND postgress), retry 1/10…` up to `[boot] fatal: getaddrinfo ENOTFOUND postgress` |
| Config | `docker inspect … Config.Env \| grep DATABASE_URL` | `DATABASE_URL=postgres://app_user:<redacted>@postgress:5432/app_db`, with the host misspelled |
| DNS | `docker run --rm --network assignment_01_backend busybox nslookup postgress 127.0.0.11` | `** server can't find postgress` (the correct name `postgres` resolves to `172.21.0.2`) |

**Root cause:** `DATABASE_URL` pointed at the host `postgress`. That is not a Compose service, so Docker DNS returned no answer (`ENOTFOUND`). The backend retried 10 times with backoff (about 35 s), exited 1 as designed, and `restart: unless-stopped` restarted it, which repeated the loop. Postgres itself was healthy the whole time.

**Resolution:** remove the bad override so Compose reads `DATABASE_URL` from `.env` again, and recreate only the backend:

```text
$ docker compose up -d --no-deps backend
backend   Up 25 seconds (healthy)       restarts=0 health=healthy
backend-1  | [boot] postgres ready
backend-1  | [boot] api listening on :8000
{"status":"ok","postgres":"up","redis":"up","uptime":25} HTTP 200
```

**Why the failure was easy to find:** the backend validates required env vars at boot (`config.ts` exits with `missing required env var X`), logs every retry with the underlying error, and exits instead of hanging. Compose's `${VAR:?}` catches empty values even earlier. Restarting the container would not have helped, because the configuration was wrong.

### Scenario D: frontend rebuild

**Change:** in `web/src/app/page.tsx`, the heading "To get started, edit the page.tsx file." became "Business management app, served by Next.js behind nginx."
**Command:** `docker compose up -d --build --no-deps web`
**Result: PASS** ([scenario-d-frontend-rebuild.txt](./docs/evidence/scenario-d-frontend-rebuild.txt))

```text
                Before          After
web image       0f85181d3e99 -> e4d3e0c997b4   (rebuilt)
backend image   2ecf21d8be23 -> 2ecf21d8be23   (untouched)

container IDs after:  web 22b90abeb160 -> 55611c98a354 (recreated)
                      backend 3b6a1cc27eec, postgres 1ec2bf2ce06a,
                      nginx d3ebff646a82, redis 7eb64155a3c2  (unchanged)

$ curl -s localhost:3000/ | grep -o 'Business management app, served by Next.js behind nginx.'
Business management app, served by Next.js behind nginx.
$ curl -s localhost:3000/api/health
{"status":"ok","postgres":"up","redis":"up","uptime":80} HTTP 200
```

- Only the web image was rebuilt and only the web container was recreated.
- Layer caching: the build output shows cached and rebuilt steps side by side. The dependency install's cache key is only the copied `package*.json`/lockfiles, which didn't change, so `npm ci` was reused and the build took seconds. Section 3 of the evidence file lists every step by name, all `CACHED` on a no-change rebuild.
- Nginx was **not** restarted and routed to the new web container straight away, because the `resolve` directive picked up the new IP through Docker DNS.

### Scenario E: network isolation

**Method:** use `exec` in each container to test DNS resolution and TCP connections by service name, then retry by raw IP so DNS isolation alone can't make the test pass.
**Result: PASS** ([scenario-e-network-isolation.txt](./docs/evidence/scenario-e-network-isolation.txt))

| From → To              | Command                                                  | Expected | Result                                        |
| ---------------------- | -------------------------------------------------------- | -------- | --------------------------------------------- |
| nginx → backend        | `exec nginx curl http://backend:8000/health`             | reach    | ✔ `{"status":"ok",…}`                         |
| nginx → web            | `exec nginx curl http://web:3000/healthz`                | reach    | ✔ `200`                                       |
| backend → postgres     | `exec backend node -e '<net.connect>' postgres 5432`     | reach    | ✔ `OPEN postgres:5432`                        |
| backend → redis        | `exec backend node -e '<net.connect>' redis 6379`        | reach    | ✔ `OPEN redis:6379`                           |
| nginx → postgres (DNS) | `exec nginx getent hosts postgres`                       | blocked  | ✔ not resolvable                              |
| nginx → redis (DNS)    | `exec nginx getent hosts redis`                          | blocked  | ✔ not resolvable                              |
| nginx → postgres (IP)  | `exec nginx curl --connect-timeout 3 telnet://172.21.0.2:5432` | blocked | ✔ `exit=28` (timeout, no route)       |
| nginx → redis (IP)     | `exec nginx curl --connect-timeout 3 telnet://172.21.0.3:6379` | blocked | ✔ `exit=28` (timeout, no route)       |
| web → postgres         | `exec web node -e '<net.connect>' postgres 5432`         | blocked  | ✔ `FAIL ENOTFOUND`                            |
| data tier → internet   | `exec redis wget http://example.com`                     | blocked  | ✔ `bad address` (the internal network has no egress) |
| host → 8000/5432/6379  | `curl localhost:8000`, `nc -z localhost 5432/6379`       | blocked  | ✔ not reachable / closed                      |

---

## 14. Known limitations and trade-offs

| # | Limitation | Why / impact | Mitigation |
| - | ---------- | ------------ | ---------- |
| 1 | **HTTP only, on host port 3000.** No TLS and no 443 | Keeps the local setup simple. Not acceptable on a public VPS | Bonus #1 |
| 2 | **The frontend page doesn't call the API yet.** The UI is still the starter page, and `/api/*` is exercised with curl | Routing, caching and DB access are proven end to end through Nginx (§2), but not from a rendered page | Add a server component or client fetch to `/api/notes`. The proxy path is already in place |
| 3 | **Nginx master runs as root with 4 capabilities** | Required by the official image's startup (§6) | `nginxinc/nginx-unprivileged` |
| 4 | **Secrets are plain env vars** | Readable with `docker inspect` by anyone with Docker access | Bonus #2 |
| 5 | **The app connects to Postgres as its owner/superuser** (`POSTGRES_USER`) | Simple, but over-privileged | Create a least-privilege role for the app |
| 6 | **Schema created at boot** (`CREATE TABLE IF NOT EXISTS`), no migration tool | Fine for one table, but doesn't scale to schema changes | A migration tool (node-pg-migrate, Prisma, Flyway) run as a one-off Compose job |
| 7 | **The web container exits 143 on stop** | Next.js's standalone server doesn't trap SIGTERM, so it dies on the signal (immediately, not via SIGKILL after the timeout). There are no long-lived requests, so there's no practical impact | Handle SIGTERM in a custom server, or accept it |
| 8 | **Unhealthy containers are not restarted automatically** | Plain Docker only restarts on *exit*. `healthy/unhealthy` drives `depends_on` and monitoring, not recovery | The backend exits on fatal boot errors, so the restart policy covers that. Add an autoheal sidecar or orchestrator if needed |
| 9 | **Redis data is lost on restart** | Intentional (cache only, §4) | Switch to AOF and a volume if Redis ever stores state |
| 10 | **Resource limits come from idle measurements** | They may be too tight or too loose under real traffic | Load test (k6), then adjust. Watch for `OOMKilled=true` |
| 11 | **Single host, single replica of each service** | No high availability. A host failure takes everything down | Acceptable for a small SaaS on one VPS. Backups (Bonus #3) are the safety net |
| 12 | **Base images pinned by tag, not digest** (`postgres:17`, `nginx:1.30`, `node:26-alpine`) | A rebuild may pull a newer patch release | Pin `@sha256:` digests and update them with Renovate/Dependabot |
| 13 | **`postgres:17` (Debian, 691 MB locally) rather than `-alpine` (430 MB)** | Larger, but uses glibc collations. musl sorts text differently, which matters if data files are ever moved to or from a standard glibc Postgres (physical backups, replication) | Acceptable. The image is pulled once per host |
| 14 | **`web/` has both `package-lock.json` and `pnpm-lock.yaml`** | The Dockerfile picks npm (checked first). The pnpm lockfile is unused and can drift | Delete one |

---

## 15. Bonus: three improvements before a real production VPS

1. **TLS and a hardened edge.** Publish `80` and `443`, terminate TLS in Nginx with Let's Encrypt certificates (certbot sidecar or `acme.sh`, with auto-renew), redirect HTTP to HTTPS, and add HSTS, `X-Content-Type-Options`, `Referrer-Policy` and a CSP. Rate-limit `/api/` (`limit_req_zone`) and cap `client_max_body_size`. Firewall the VPS (ufw: allow only 22, 80, 443) and allow SSH by key only.

2. **Real secret management and least-privilege database access.** Move credentials to Compose `secrets:` files with mode 0400 and outside the repo. The Postgres image reads `POSTGRES_PASSWORD_FILE`, and the backend should read `/run/secrets/db_password` instead of an env var, so the values no longer show up in `docker inspect`. Give the app its own Postgres role with only the `SELECT/INSERT/UPDATE/DELETE` grants it needs, and keep the superuser for migrations.

3. **Backups, monitoring and alerting.** Run a nightly `pg_dump` (or WAL archiving with pgBackRest) to off-host object storage with retention, and **test restores** on a schedule. Add metrics (node-exporter, cAdvisor and the postgres/redis exporters into Prometheus and Grafana, or a hosted agent), send logs to a central store (Loki, or a `fluentd`/`gelf` driver), and alert on container `unhealthy`, `OOMKilled`, disk over 80 % and 5xx rate. Also run an external uptime check on `https://<domain>/api/health`, plus image scanning (Trivy) and digest pinning in CI.

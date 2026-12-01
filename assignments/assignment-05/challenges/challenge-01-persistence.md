# Challenge 1 — Persistent PostgreSQL storage

**Rubric weight:** 20%

## Requirements

- [ ] Named volume used
- [ ] Mounted at the Postgres data directory (`/var/lib/postgresql/data` for `postgres:17`)
- [ ] Table created
- [ ] Several records inserted
- [ ] Postgres container removed and recreated
- [ ] Records verified after recreate

## Steps

```sh
docker compose up -d --build

# Insert records (via the API once the TODO routes exist, or psql)
curl -X POST localhost:8005/notes -H 'Content-Type: application/json' -d '{"text":"first"}'
docker compose exec postgres psql -U app -d appdb -c "SELECT * FROM notes;"

# Remove and recreate only the database container
docker compose rm -sf postgres
docker compose up -d postgres
docker compose exec postgres psql -U app -d appdb -c "SELECT * FROM notes;"
```

## Evidence

### Records before removal

```sh
docker compose exec postgres psql -U app -d appdb -c "Select * from notes";
 id |  text  |         created_at
----+--------+----------------------------
  1 | text-1 | 2026-12-01 09:12:27.447452
  2 | text-2 | 2026-12-01 09:12:36.202593
  3 | text-2 | 2026-12-01 09:12:55.083472
  4 | text-3 | 2026-12-01 09:12:55.083472
  5 | text-4 | 2026-12-01 09:12:55.083472
(5 rows)

```

### Container removed

```sh
docker ps
CONTAINER ID   IMAGE               COMMAND                  CREATED         STATUS                     PORTS                                         NAMES
1d5baaecbc5e   assignment-05-api   "docker-entrypoint.s…"   8 minutes ago   Up 8 minutes (unhealthy)   0.0.0.0:8005->8000/tcp, [::]:8005->8000/tcp   assignment-05-api-1
```

### Records after recreate

```sh
docker compose exec postgres psql -U app -d appdb -c "Select * from notes";
 id |  text  |         created_at
----+--------+----------------------------
  1 | text-1 | 2026-12-01 09:12:27.447452
  2 | text-2 | 2026-12-01 09:12:36.202593
  3 | text-2 | 2026-12-01 09:12:55.083472
  4 | text-3 | 2026-12-01 09:12:55.083472
  5 | text-4 | 2026-12-01 09:12:55.083472
(5 rows)

```

## Explanation

Since there is a named volume mounted to the postgres container's data directory, the data is stored in the volume and survives the container recreation.

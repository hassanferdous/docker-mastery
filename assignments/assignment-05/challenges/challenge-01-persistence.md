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
# paste output
```

### Container removed

```sh
# paste `docker compose ps -a` output showing postgres gone
```

### Records after recreate

```sh
# paste output
```

## Explanation

<!-- Why did the records survive? Which layer did the data live in? -->

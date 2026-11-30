# Challenge 5 — Persistence failure simulation

**Rubric weight:** 15%

Standalone `docker run` containers, separate from the Compose stack.

## Run 1 — No volume

```sh
docker run -d --name a05-novol -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb postgres:17
# wait for it: docker logs -f a05-novol  (until "ready to accept connections")
docker exec a05-novol psql -U postgres -d appdb \
  -c "CREATE TABLE users (id SERIAL PRIMARY KEY, name VARCHAR(100)); INSERT INTO users (name) VALUES ('alice'), ('bob');"
docker exec a05-novol psql -U postgres -d appdb -c "SELECT * FROM users;"

docker rm -f a05-novol
docker run -d --name a05-novol -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb postgres:17
docker exec a05-novol psql -U postgres -d appdb -c "SELECT * FROM users;"
```

> `postgres:17` declares `VOLUME /var/lib/postgresql/data`, so "no volume" still creates an **anonymous** volume. Check `docker volume ls` before and after. `docker rm -f` leaves it orphaned, and the recreated container gets a new one.

### Evidence

```sh
# paste output
```

## Run 2 — Named volume

```sh
docker run -d --name a05-vol -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb \
  -v a05_pg_data:/var/lib/postgresql/data postgres:17
# insert the same records, then
docker rm -f a05-vol
docker run -d --name a05-vol -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb \
  -v a05_pg_data:/var/lib/postgresql/data postgres:17
docker exec a05-vol psql -U postgres -d appdb -c "SELECT * FROM users;"
```

### Evidence

```sh
# paste output
```

## Comparison

| | No volume | Named volume |
| --- | --- | --- |
| Records after recreate | | |
| Where the data lived | | |
| Volumes left behind (`docker volume ls`) | | |

## Explanation

<!-- Why does the behavior differ? -->

## Cleanup

```sh
docker rm -f a05-novol a05-vol
docker volume ls        # review first
docker volume rm a05_pg_data   # plus any orphaned anonymous volumes you identified
```

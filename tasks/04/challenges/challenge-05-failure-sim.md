# Challenge 5 — Persistence failure simulation

**Rubric weight:** 15%

Standalone `docker run` containers, separate from the Compose stack.

## Run 1 — No volume

```sh
docker run -d --name postgres_failor -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb postgres:17
# wait for it: docker logs -f postgres_failor  (until "ready to accept connections")
docker exec postgres_failor psql -U postgres -d appdb \
  -c "CREATE TABLE users (id SERIAL PRIMARY KEY, name VARCHAR(100)); INSERT INTO users (name) VALUES ('alice'), ('bob');"
docker exec postgres_failor psql -U postgres -d appdb -c "SELECT * FROM users;"

docker rm -f postgres_failor
docker run -d --name postgres_failor -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb postgres:17
docker exec postgres_failor psql -U postgres -d appdb -c "SELECT * FROM users;"
```

> `postgres:17` declares `VOLUME /var/lib/postgresql/data`, so "no volume" still creates an **anonymous** volume. Check `docker volume ls` before and after. `docker rm -f` leaves it orphaned, and the recreated container gets a new one.

### Evidence

```sh
docker exec postgres-failor psql -U postgres -d app -c "SELECT * FROM users"
 id | name
----+-------
  1 | alice
  2 | bob
(2 rows)

# After removing and recreating container
docker exec postgres-failor psql -U postgres -d app -c "SELECT * FROM users"
ERROR:  relation "users" does not exist
LINE 1: SELECT * FROM users

```

## Run 2 — Named volume

```sh
docker run -d --name postgres_vol_failor -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb \
  -v pg_data:/var/lib/postgresql/data postgres:17
# insert the same records, then
docker rm -f postgres_vol_failor
docker run -d --name postgres_vol_failor -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=appdb \
  -v pg_data:/var/lib/postgresql/data postgres:17
docker exec postgres_vol_failor psql -U postgres -d appdb -c "SELECT * FROM users;"
```

### Evidence

```sh
docker exec postgres_vol_failor psql -U postgres -d app -c "SELECT * FROM users"
 id | name
----+-------
  1 | alice
  2 | bob
(2 rows)

```

## Comparison

|                                          | No volume | Named volume |
| ---------------------------------------- | --------- | ------------ |
| Records after recreate                   | no        | yes          |
| Where the data lived                     | ephemeral | pg_data      |
| Volumes left behind (`docker volume ls`) | yes       | no           |

## Explanation

Named volume creates a persistent storage on the host machine, separate from the container's lifecycle. When the container is removed, the named volume persists, and when a new container is created with the same named volume, the data is still available.

## Cleanup

```sh
docker rm -f postgres_vol_failor pg_data
docker volume ls        # review first
docker volume rm pg_data   # plus any orphaned anonymous volumes you identified
```

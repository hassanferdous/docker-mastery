# Challenge 3 — Volume inspection

**Rubric weight:** 15%

## Commands

```sh
docker volume ls
docker volume inspect assignment-05_postgres_data
docker inspect assignment-05-postgres-1 --format '{{json .Mounts}}'
docker system df -v
```

## Evidence

### `docker volume ls`

```sh
# paste output
```

### `docker volume inspect`

```sh
# paste output
```

### `docker inspect` (mounts)

```sh
# paste output
```

### `docker system df -v` (volumes section)

```sh
# paste output
```

## Findings

| Item | Value |
| --- | --- |
| Volume name | |
| Mount destination | |
| Container using the volume | |
| Driver / mountpoint | |
| Anonymous volumes present (and which container) | |
| Behavior after container removal | |
| Behavior after `docker compose down` | |
| Behavior after `docker compose down -v` (don't run unless you mean it) | |

# tasks/04: Docker storage and persistence

Roadmap Assignment 05. Formerly `assignments/assignment-05/`. The Compose project names below are pinned with `name:`, so they still say `assignment-05`.

Lesson 05 (Docker Storage and Volumes). Express + Postgres stack used to demonstrate named volumes, bind mounts, tmpfs, inspection, and backup/restore.

## Stack

| Service | Image | Storage |
| --- | --- | --- |
| `api` | built from `./api` (`node:26-alpine`) | dev: bind mount `./api:/app` + anonymous volume `/app/node_modules`. prod: none, read-only root fs, tmpfs `/tmp` |
| `postgres` | `postgres:17` | named volume `postgres_data` at `/var/lib/postgresql/data` |

`postgres` is pinned to 17 on purpose: from 18 the official image's data directory moved to `/var/lib/postgresql`, so the mount path above would be wrong.

| File | Project name | Host port | Volume |
| --- | --- | --- | --- |
| `compose.yml` (dev) | `assignment-05` | `8005` | `assignment-05_postgres_data` |
| `compose.prod.yml` (Challenge 6) | `assignment-05-prod` | `8006` | `assignment-05-prod_postgres_data` |

Ports avoid `3000`, so this runs alongside the other projects.

## Setup

```sh
cp .env.example .env    # optional, compose has the same defaults
docker compose up -d --build
curl localhost:8005/health
```

```sh
docker compose down     # keeps the volume
docker compose down -v  # DELETES the database volume
```

`backups/` is gitignored except `.gitkeep`. Dumps and archives stay local.

## API

| Method | Path | Status |
| --- | --- | --- |
| `GET` | `/health` | Done |
| `GET` | `/notes` | TODO (Challenge 1) |
| `POST` | `/notes` | TODO (Challenge 1) |
| `GET` | `/version` | TODO (Challenge 2) |

## Challenges

| # | Challenge | Weight | Write-up | Status |
| --- | --- | --- | --- | --- |
| 1 | Persistent PostgreSQL storage | 20% | [challenge-01](./challenges/challenge-01-persistence.md) | Not started |
| 2 | Bind mount development workflow | 15% | [challenge-02](./challenges/challenge-02-bind-mount.md) | Not started |
| 3 | Volume inspection | 15% | [challenge-03](./challenges/challenge-03-inspection.md) | Not started |
| 4 | Backup and restore | 25% | [challenge-04](./challenges/challenge-04-backup-restore.md) | Not started |
| 5 | Persistence failure simulation | 15% | [challenge-05](./challenges/challenge-05-failure-sim.md) | Not started |
| 6 | Production storage review | (docs 10%) | [challenge-06](./challenges/challenge-06-prod-review.md) | Not started |

## Storage decisions

<!-- Short explanation (deliverable). Cover: why a named volume for Postgres, why a bind mount
     only in dev, why the node_modules volume, where tmpfs fits, read-only mounts, backup strategy. -->

## Deliverables checklist

- [ ] Compose configuration (dev + prod)
- [ ] Dockerfile and API implementation
- [ ] Persistence evidence (Challenges 1, 5)
- [ ] Volume inspection outputs (Challenge 3)
- [ ] Backup and restore evidence (Challenge 4)
- [ ] Storage decisions explanation (above)

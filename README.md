# Docker Mastery

Project-based Docker, Compose and CI/CD learning, following [`ROADMAP.md`](./ROADMAP.md) (19 lessons, from networking to a production capstone). Progress is tracked in [`docs/progress.md`](./docs/progress.md).

Each folder below is self-contained: its own `compose.yml`, `package.json`s and README.

## Tasks (roadmap lessons)

| Folder                                                    | Roadmap      | Stack                                                    | Entry point                |
| --------------------------------------------------------- | ------------ | -------------------------------------------------------- | -------------------------- |
| [tasks/01](./tasks/01/)                                   | L01          | Express + PostgreSQL 15, nginx reverse proxy             | http://localhost:3000/api/ |
| [tasks/02](./tasks/02/)                                   | L03          | Next.js + Express + PostgreSQL 17 + Redis 7, nginx       | http://localhost:3000      |
| [tasks/03](./tasks/03/)                                   | L04          | Troubleshooting write-ups against `tasks/02` (no app)    | n/a                        |
| [tasks/04](./tasks/04/)                                   | L05          | Express + PostgreSQL 17, volumes / bind mounts / backups | http://localhost:8005 (dev), :8006 (`compose.prod.yml`) |
| [tasks/task-multi-stage-build](./tasks/task-multi-stage-build/) | L06 practice | Next.js + Hono + PostgreSQL 17, nginx              | http://localhost:3000      |

## Practical assignments

| Folder                                              | Stack                                                          | Entry point           |
| --------------------------------------------------- | -------------------------------------------------------------- | --------------------- |
| [practical/assignment-01](./practical/assignment-01/) | Production-ready stack: Next.js + Express (TS) + PostgreSQL 17 + Redis 7, nginx. Brief in [`REQUIREMENTS.md`](./practical/assignment-01/REQUIREMENTS.md) | http://localhost:3000 |
| practical/assignment-02                             | Not started                                                    | n/a                   |

## Prerequisites

- Docker Engine / Docker Desktop with Compose v2 (`docker compose`); v2.24+ for `task-multi-stage-build`
- Node.js only if running services outside Docker

## Running a project

```sh
cd tasks/01                      # or any folder above
docker compose up --build        # start
docker compose down              # stop
docker compose down -v           # stop + drop named volumes (deletes db data)
```

`tasks/01`, `tasks/02`, `tasks/task-multi-stage-build` and `practical/assignment-01` all bind host port `3000`, so only one of them can run at a time. Check each folder's README for required `.env` files.

## Repo layout

```
ROADMAP.md                   # curriculum (lessons, assignments, capstone)
tasks/
  01/                        # API + db + nginx
  02/                        # multi-service app (web, api, db, redis, nginx)
  03/                        # networking troubleshooting challenges (write-ups)
  04/                        # storage and persistence (volumes, backups)
  task-multi-stage-build/    # multi-stage Dockerfiles, healthchecks, notes API
practical/
  assignment-01/             # production-ready app stack
  assignment-02/             # empty
docs/
  progress.md                # lesson/assignment status + log
  issues.md                  # known issues per project
```

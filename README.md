# Docker Mastery

Project-based Docker, Compose and CI/CD learning, following [`ROADMAP.md`](./ROADMAP.md) (19 lessons, from networking to a production capstone). Progress is tracked in [`docs/progress.md`](./docs/progress.md).

Each folder below is self-contained: its own `compose.yml`, `package.json`s and README.

| Folder                                                      | Roadmap   | Stack                                                    | Entry point                |
| ----------------------------------------------------------- | --------- | -------------------------------------------------------- | -------------------------- |
| [assignment-01](./assignments/assignment-01/)               | L01       | Express + PostgreSQL 15, nginx reverse proxy             | http://localhost:3000/api/ |
| [assignment-03](./assignments/assignment-03/)               | L03       | Next.js + Express + PostgreSQL 17 + Redis 7, nginx       | http://localhost:3000      |
| [assignment-04](./assignments/assignment-04/)               | L04       | Troubleshooting write-ups against assignment-03 (no app) | n/a                        |
| [multi-stage-build](./practice/multi-stage-build/)          | L06 practice | Next.js + Hono + PostgreSQL 17, nginx                 | http://localhost:3000      |

Assignment 02 and Assignments 05–07 aren't in the repo; see [progress](./docs/progress.md).

## Prerequisites

- Docker Engine / Docker Desktop with Compose v2 (`docker compose`); v2.24+ for `multi-stage-build`
- Node.js only if running services outside Docker

## Running a project

```sh
cd assignments/assignment-0X     # or practice/multi-stage-build
docker compose up --build        # start
docker compose down              # stop
docker compose down -v           # stop + drop named volumes (deletes db data)
```

Only one project can run at a time: they all bind host port `3000`. Check each folder's README for required `.env` files.

## Repo layout

```
ROADMAP.md                 # curriculum (lessons, assignments, capstone)
assignments/
  assignment-01/           # API + db + nginx
  assignment-03/           # multi-service app (web, api, db, redis, nginx)
  assignment-04/           # networking troubleshooting challenges (write-ups)
practice/
  multi-stage-build/       # multi-stage Dockerfiles, healthchecks, notes API
docs/
  progress.md              # lesson/assignment status + log
  issues.md                # known issues per project
```

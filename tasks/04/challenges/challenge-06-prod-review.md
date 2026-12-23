# Challenge 6 — Production storage review

**Rubric weight:** part of Documentation (10%)

Review [`../compose.prod.yml`](../compose.prod.yml) against [`../compose.yml`](../compose.yml).

```sh
docker compose -f compose.prod.yml config
docker compose -f compose.prod.yml up -d --build
docker compose -f compose.prod.yml ps
docker inspect assignment-05-prod-api-1 --format '{{range .Mounts}}{{println .Type .Source .Destination}}{{end}}'
docker compose -f compose.prod.yml exec api touch /app/x   # should fail: read-only root fs
docker compose -f compose.prod.yml exec api touch /tmp/x   # should work: tmpfs
docker compose -f compose.prod.yml down
```

## Evidence

```sh
# paste output
```

## Review

| Question                                  | Answer                                                                                                                                                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which services need persistent storage?   | PostgreSQL                                                                                                                                                                                    |
| Which services should use bind mounts?    | The api service needs bind mounts in dev environement because it allows use to make changes in the source code and see the changes reflected immediately without having to rebuild the image. |
| Which services can use temporary storage? | None. However, for dev environment, api service can use temporary file system, as the development data does not needs to be persisted.                                                        |
| Which files should be mounted read-only?  | Postgres data dir, log files.                                                                                                                                                                 |
| How will database backups be generated?   | we can use the pg_dump command to generate backups of the database                                                                                                                            |
| How will backups be restored?             | use the psql command to restore the database from the backup file.                                                                                                                            |

## Dev vs prod differences

| Concern         | `compose.yml` (dev) | `compose.prod.yml` (prod) |
| --------------- | ------------------- | ------------------------- | --- |
| API source      | volume mount        | copy image                |     |
| `node_modules`  | volume mount        | copy image                |     |
| Root filesystem | read-write          | read-only                 |     |
| Temp files      | bind mounts         | tmpfs                     |     |
| DB data         | volume mount        | volume mount              |     |
| Restart policy  | unless-stopped      | unless-stopped            |     |

## Gaps still open for real production

<!-- e.g. secrets in plain env vars, no scheduled backups, no resource limits, upgrade strategy -->

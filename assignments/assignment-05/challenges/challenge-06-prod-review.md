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

| Question | Answer |
| --- | --- |
| Which services need persistent storage? | |
| Which services should use bind mounts? | |
| Which services can use temporary storage? | |
| Which files should be mounted read-only? | |
| How will database backups be generated? | |
| How will backups be restored? | |

## Dev vs prod differences

| Concern | `compose.yml` (dev) | `compose.prod.yml` (prod) |
| --- | --- | --- |
| API source | | |
| `node_modules` | | |
| Root filesystem | | |
| Temp files | | |
| DB data | | |
| Restart policy | | |

## Gaps still open for real production

<!-- e.g. secrets in plain env vars, no scheduled backups, no resource limits, upgrade strategy -->

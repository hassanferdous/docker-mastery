# Challenge 2 — Bind mount development workflow

**Rubric weight:** 15%

## Requirements

- [ ] Local `./api` mounted into the container at `/app`
- [ ] Source change on the host visible in the running container without rebuild
- [ ] Separate mount for `/app/node_modules`
- [ ] Explanation of why that mount stops dependencies being hidden

## Steps

```sh
# Mounts on the api container
docker inspect assignment-05-api-1 --format '{{range .Mounts}}{{println .Type .Source .Destination}}{{end}}'

# Before the change
curl localhost:8005/version

# Edit api/index.js on the host, save, then
docker compose logs --tail=20 api   # node --watch restart
curl localhost:8005/version

# Optional: prove the failure mode by removing the `- /app/node_modules` line,
# `docker compose up -d --force-recreate api`, and capturing the logs. Restore it after.
```

## Evidence

### Mount list

```sh
# paste output
```

### Response before / after the edit

```sh
# paste output
```

### (Optional) Failure without the node_modules volume

```sh
# paste the "Cannot find module" error
```

## Explanation

<!-- What does the bind mount hide? Why does the anonymous volume at /app/node_modules win over it?
     Why is this a dev-only pattern? -->

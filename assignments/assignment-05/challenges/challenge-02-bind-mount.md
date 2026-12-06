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
docker inspect assignment-05-api-1 --format '{{json .Mounts}}'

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
docker inspect assignment-05-api-1 --format '{{json .Mounts}}'
[
     {
          "Type":"bind",
          "Source":"/Users/user/Desktop/docker-mastery/assignments/assignment-05/api","Destination":"/app","Mode":"rw","RW":true,"Propagation":"rprivate"
     },
     {
          "Type":"volume","Name":"d10e6548f3a1e1559674de68c8ca74be689595b1aa8b54d3b30cee96155313b9","Source":"/var/lib/docker/volumes/d10e6548f3a1e1559674de68c8ca74be689595b1aa8b54d3b30cee96155313b9/_data","Destination":"/app/node_modules",
          "Driver":"local",
          "Mode":"z",
          "RW":true,
          "Propagation":""
     }
]
```

### Response before edit

```bash
curl -i http://localhost:8005/version
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 19
ETag: W/"13-mhub0MY7LCOQRiyLOAkHtszeFHI"
Date: Tue, 01 Dec 2026 09:45:34 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"version":"1.0.0"}%
```

### Response after edit

```bash
curl -i http://localhost:8005/version
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 19
ETag: W/"13-mhub0MY7LCOQRiyLOAkHtszeFHI"
Date: Tue, 01 Dec 2026 09:45:34 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"version":"1.0.1"}%
```

```sh
docker compose logs --tail=10 api
api-1  | Restarting 'index.js'
api-1  | API listening on port 8000
api-1  | Change detected in '/app/index.js'
api-1  | Restarting 'index.js'
api-1  | API listening on port 8000
api-1  |
api-1  | > assignment-05@1.0.0 dev
api-1  | > nodemon index.js
api-1  |
api-1  | sh: nodemon: not found
```

## Explanation

We have used bind mount to mount the local ./api directory into the container at /app. This allows us to make changes to the code on the host and see them reflected in the running container without rebuilding the image. But the other bind mount for /app/node_modules prevent the dependencies from being installed in the container, which causes the container to crash when we try to run nodemon and it prevents the container node_moduels from being hidden by the host node_modules.

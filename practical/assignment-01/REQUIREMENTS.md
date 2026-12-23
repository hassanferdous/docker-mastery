# Assignment 01 — Production-Ready Application Stack

## 1. Business Scenario

A small SaaS company has developed a web-based business management application.

The application currently runs locally on developers' machines. The company wants to deploy it on a single Linux VPS.

The application consists of:

- A Next.js frontend.
- An Express.js backend API.
- PostgreSQL as the primary database.
- Redis for caching and temporary data.
- Nginx as the reverse proxy.

The development team has asked you to containerize the entire application and prepare it for a production-like environment.

Your responsibility is to design and implement the Docker infrastructure.

You are not simply writing Dockerfiles. You are designing a deployment architecture that should be maintainable, secure, and reliable.

## 2. Application Architecture

Your target architecture should look like this:

```text
                    Internet
                       |
                       |
                  Port 80/443
                       |
                       v
                     Nginx
                       |
                 Frontend Network
                    /       \
                   /         \
                  v           v
              Next.js      Express API
                              |
                         Backend Network
                          /          \
                         v            v
                    PostgreSQL      Redis
```

The architecture should provide:

- A single public entry point.
- Internal service-to-service communication.
- Persistent database storage.
- Health-aware service startup.
- Resource protection.
- Secure container configurations.

## 3. Functional Requirements

### Frontend

- Must run in production mode.
- Must be containerized using a production-ready Dockerfile.
- Must communicate with the backend through the reverse proxy.
- Must not require a publicly published container port.

### Backend

- Must run as a production application.
- Must connect to PostgreSQL using the Compose service name.
- Must connect to Redis using the Compose service name.
- Must expose a health endpoint, such as `/health`.
- Must not publish its port directly to the host.
- Must run as a non-root user where supported.

### PostgreSQL

- Use an official PostgreSQL image.
- Use a named volume for persistent data.
- Use environment-based database configuration.
- Include a healthcheck.
- Must not publish its port to the host.

### Redis

- Use an official Redis image.
- Must have a suitable persistence strategy for the application's requirements.
- Must include a healthcheck.
- Must not publish its port to the host.

### Nginx

- Must be the only publicly accessible application service.
- Must route frontend requests to Next.js.
- Must route API requests to Express.
- Must support correct handling of the `/api` path.
- Must use Docker service names instead of hardcoded container IP addresses.

## 4. Docker Networking Requirements

Create at least two separate bridge networks.

### Frontend Network

Must contain:

- Nginx
- Next.js
- Express API

### Backend Network

Must contain:

- Express API
- PostgreSQL
- Redis

Requirements:

- PostgreSQL must not be connected to the frontend network.
- Redis must not be connected to the frontend network.
- Express must communicate with both networks.
- Nginx must not communicate directly with PostgreSQL or Redis.
- Use Docker DNS service discovery.

You may introduce additional networks if your architecture requires them.

## 5. Dockerfile Requirements

Create optimized production Dockerfiles for the frontend and backend.

Requirements:

- Use multi-stage builds where appropriate.
- Optimize dependency installation and build caching.
- Use an appropriate `.dockerignore`.
- Avoid copying unnecessary files into images.
- Avoid including development dependencies in runtime images where practical.
- Run application processes as non-root users.
- Use exec-form `CMD` or `ENTRYPOINT` appropriately.
- Avoid embedding secrets into image layers.

You must explain why you selected your base images and how your Dockerfiles are optimized.

## 6. Docker Compose Requirements

Create a root-level `compose.yml`.

Requirements:

- Define all application services.
- Use service dependencies appropriately.
- Implement healthchecks.
- Use `depends_on` with health conditions where appropriate.
- Configure named volumes.
- Configure environment variables.
- Use an appropriate restart policy.
- Configure logging and log rotation.
- Configure CPU and memory limits.
- Avoid unnecessary port publishing.
- Use meaningful service and network names.

Do not use `container_name` unless you can justify why it is needed.

Your Compose configuration should be maintainable and easy to extend.

## 7. Security Requirements

Apply reasonable production security controls.

Requirements:

- Run application containers as non-root users where supported.
- Avoid privileged containers.
- Do not mount the Docker socket.
- Drop unnecessary Linux capabilities.
- Enable `no-new-privileges` where supported.
- Make application root filesystems read-only where practical.
- Provide writable storage only where necessary.
- Keep credentials out of Git and Docker images.
- Restrict unnecessary host port publishing.

Document any security setting you cannot apply and explain why.

## 8. Operational Requirements

Your infrastructure must support the following operations:

1. Start the entire application.
2. Stop the application gracefully.
3. Restart individual services.
4. Rebuild only the changed application image.
5. Inspect container health.
6. View service logs.
7. Inspect container resource consumption.
8. Verify network connectivity.
9. Recreate containers without losing database data.
10.   Troubleshoot a service that fails to start.

You should be able to perform these operations using Docker CLI and Docker Compose.

## 9. Failure Scenarios

Your deployment must be tested against these situations.

### Scenario A — Backend restart

Restart the backend container.

Expected behavior:

- The backend should restart.
- Other services should remain operational.
- The backend should reconnect to PostgreSQL and Redis.

### Scenario B — PostgreSQL container recreation

Recreate the PostgreSQL container.

Expected behavior:

- Existing database data must remain available.
- The application should reconnect after PostgreSQL becomes healthy.

### Scenario C — Backend startup failure

Temporarily introduce a configuration error that prevents the backend from starting.

Expected behavior:

- You should identify the failure using logs and inspection commands.
- You should not rely on randomly restarting containers.
- You should document the root cause and resolution.

### Scenario D — Frontend rebuild

Modify the frontend source code and rebuild its image.

Expected behavior:

- The frontend image should be rebuilt.
- Unchanged services should not needlessly rebuild.
- The deployment should continue functioning.

### Scenario E — Network isolation

Verify that:

- Nginx can reach the API.
- API can reach PostgreSQL.
- API can reach Redis.
- Nginx cannot directly access PostgreSQL or Redis through the configured Docker networks.

Document how you verified these behaviors.

## 10. Deliverable Structure

Organize your repository similar to this:

```text
assignment-01/
│
├── api/
│   ├── Dockerfile
│   ├── .dockerignore
│   └── source-code/
│
├── web/
│   ├── Dockerfile
│   ├── .dockerignore
│   └── source-code/
│
├── nginx/
│   └── nginx.conf
│
├── compose.yml
├── .env.example
├── .gitignore
│
└── README.md
```

You can adjust this structure if your application requires a different organization.

Never commit real `.env` files, passwords, tokens, or private credentials.

## 11. Documentation Requirements

Your README must include:

1. Architecture overview.
2. Service responsibilities.
3. Network architecture.
4. Persistent storage strategy.
5. Dockerfile optimization decisions.
6. Security measures.
7. Healthcheck configuration.
8. Resource limits.
9. Logging configuration.
10.   How to start and stop the application.
11.   How to rebuild services.
12.   How to inspect logs and container health.
13.   Failure-scenario test results.
14.   Known limitations and trade-offs.

Include relevant command outputs or screenshots as evidence.

## 12. Acceptance Criteria

Your assignment will be considered successful when:

- All services start successfully.
- The frontend is accessible through Nginx.
- API routing works correctly.
- API can communicate with PostgreSQL and Redis.
- Database data survives container recreation.
- Healthchecks correctly report service status.
- Internal services are not unnecessarily exposed to the host.
- The application containers use appropriate non-root identities.
- Images are reasonably optimized.
- Resource and logging policies are configured.
- Failure scenarios have been tested and documented.
- The README explains your architecture and decisions.

## 13. Engineering Challenge

Do not aim for the shortest Compose file or the smallest Dockerfile.

Aim for an architecture that another developer or DevOps engineer can understand, troubleshoot, and maintain.

When something fails, investigate the root cause instead of immediately changing random configurations.

**Bonus:** Identify three additional improvements you would make before deploying this application to a real production VPS.

# Docker Mastery: Complete Docker & CI/CD Roadmap

> **Purpose:** A practical, project-based roadmap for becoming confident
> with Docker, Docker Compose, container networking, image optimization,
> security, GitHub Actions, and production deployment.
>
> **Primary project:** Build and deploy a production-style application
> using Next.js, Express, Payload CMS, PostgreSQL, Redis, and Nginx.
>
> **Study target:** 1--2 hours per day. Follow one lesson at a time. Do
> the hands-on work and assignments rather than only reading the notes.

------------------------------------------------------------------------

## 1. Learning outcomes

By the end of this roadmap, you should be able to:

-   Explain how Docker images, containers, networks, and storage work.
-   Design network layouts for multi-container applications.
-   Write maintainable Dockerfiles and Compose configurations.
-   Debug container startup, application, networking, storage, and
    resource problems systematically.
-   Build smaller, safer, reproducible production images.
-   Use Docker CLI confidently for inspection, troubleshooting, and
    lifecycle management.
-   Create GitHub Actions workflows for testing, building, publishing,
    and deploying applications.
-   Publish versioned images to GitHub Container Registry (GHCR).
-   Secure CI/CD workflows and manage deployment secrets.
-   Deploy and operate a multi-service application on an Ubuntu VPS.
-   Diagnose and recover from common production failures.

## 2. How to follow the roadmap

Use this cycle for every lesson:

1.  **Understand:** Read the concepts and draw the architecture in your
    own words.
2.  **Reproduce:** Run the examples yourself; do not just copy them.
3.  **Experiment:** Change one thing at a time and observe what happens.
4.  **Break it:** Intentionally introduce a small failure.
5.  **Debug:** Use logs, inspect, exec, network, and volume commands to
    find the cause.
6.  **Document:** Write down the symptom, evidence, root cause, fix, and
    prevention.
7.  **Submit:** Complete the assignment and record its status below.

### Recommended study session

  Time         Activity
  ------------ ----------------------------------------------------
  10--15 min   Review the previous lesson and recall key commands
  20--30 min   Learn the new concepts
  30--45 min   Hands-on implementation
  10--15 min   Debugging exercise and notes
  5 min        Update the progress report

Do not try to memorize every Docker command. Learn what question each
command answers. For example:

-   `docker compose ps` --- Are the services running?
-   `docker compose logs api` --- What is the API reporting?
-   `docker compose exec api sh` --- Can I inspect the running
    container?
-   `docker network inspect <network>` --- Which containers are
    connected?
-   `docker volume inspect <volume>` --- Where and how is persistent
    data stored?

------------------------------------------------------------------------

# 3. Complete lesson roadmap

## Phase 1 --- Docker networking

### Lesson 01 --- Docker Networking Fundamentals

**Topics** - Why containers need networks - Container-to-container
communication - Bridge, host, none, overlay, macvlan, and ipvlan network
drivers - Default bridge vs user-defined bridge - Container IP addresses
and Docker DNS - Port publishing and host-to-container traffic -
`EXPOSE`, Compose `expose`, and `ports` - Network segmentation and least
exposure

**Hands-on** - Create a user-defined bridge network. - Run two
containers and communicate by container name. - Publish a web server
port to the host. - Compare the default bridge with a user-defined
bridge.

**Assignment 01** - Build a small multi-container setup. - Put related
services on a user-defined network. - Demonstrate service-name DNS
resolution. - Publish only the service that needs host access. -
Document the difference between `EXPOSE`, `expose`, and `ports`.

**Completion evidence** - Compose or Docker commands - Successful
connectivity tests - Short explanation of the network design

### Lesson 02 --- Docker Networking Internals

**Topics** - Linux network namespaces - Virtual Ethernet (veth) pairs -
Linux bridges - MAC addresses and ARP - IP addresses, subnet masks, and
CIDR - Routing tables and default gateways - Docker embedded DNS - NAT,
SNAT, DNAT, and masquerading - Connection tracking - How published ports
reach containers - Docker Desktop networking on macOS

**Hands-on** - Inspect container network settings. - Compare host and
container network interfaces. - Inspect routes and DNS configuration
inside containers. - Trace the path from host to published container
port.

**Assignment 02** - Create a network topology diagram. - Capture
`docker network inspect` and container network information. - Explain
the packet path for host-to-container and container-to-container
traffic. - Identify which parts are managed by Docker and which depend
on the Linux networking stack.

**Completion evidence** - Network diagram - Command output - Explanation
of DNS, routing, and port publishing

### Lesson 03 --- Docker Compose Networking and Multi-Container Architecture

**Topics** - Compose project networks - Default network creation -
Service-name DNS and aliases - Explicit network definitions - Frontend,
backend, and database network segmentation - `internal` and `external`
networks - `network_mode` - `depends_on` and startup order - Health
checks and readiness - Reverse-proxy communication - Browser-side vs
server-side service URLs

**Hands-on** - Create a Compose project with frontend, API, database,
and cache. - Create separate frontend and backend networks. - Connect
the reverse proxy to the frontend and API networks. - Verify which
services can communicate.

**Assignment 03** - Containerize a multi-service application. - Use
explicit networks to isolate the database. - Use service names rather
than container IP addresses. - Add health checks where appropriate. -
Configure Nginx to route browser requests to the frontend and API. -
Document why a browser cannot resolve Docker service names.

**Completion evidence** - `compose.yaml` and Nginx configuration -
Network diagram - Connectivity tests from the relevant containers

### Lesson 04 --- Networking Troubleshooting and Debugging

**Topics** - A repeatable network debugging workflow - DNS resolution
failures - Connection refused vs connection timeout - Wrong port and
wrong hostname - Network membership and aliases - Nginx 502 and 504
errors - Testing with `curl`, `wget`, `nc`, and DNS tools - Temporary
diagnostic containers such as `netshoot` - Docker Desktop networking
considerations

**Hands-on** - Diagnose a wrong service hostname. - Diagnose a service
attached to the wrong network. - Diagnose an application listening on
`127.0.0.1` instead of `0.0.0.0`. - Diagnose a reverse-proxy upstream
error.

**Assignment 04** - Complete a set of intentionally broken networking
scenarios. - For each issue, record: symptom, commands used, evidence,
root cause, fix, and prevention. - Include at least one Nginx upstream
failure and one DNS/network-membership failure.

**Completion evidence** - Troubleshooting log - Before/after
configuration - Explanation of how evidence led to the fix

------------------------------------------------------------------------

## Phase 2 --- Storage, Dockerfiles, Compose, and operations

### Lesson 05 --- Docker Storage and Volumes

**Topics** - Image layers and container writable layers - Container
filesystem lifecycle - Named volumes - Anonymous volumes - Bind mounts -
`tmpfs` mounts - Volume lifecycle and persistence - PostgreSQL data
persistence - Development bind mounts vs production volumes - Backup and
restore - Permissions and ownership - Volume inspection and safe cleanup

**Hands-on** - Persist database data with a named volume. - Recreate a
container and verify data remains. - Use a bind mount for source code in
development. - Use an anonymous volume to protect container dependencies
from a source bind mount. - Back up and restore a volume.

**Assignment 05** - Add persistent storage to PostgreSQL. - Prove data
survives container recreation. - Create a backup and restore it into a
separate test volume. - Document the difference between a backup and a
persistent volume.

**Completion evidence** - Compose volume configuration - Backup and
restore commands - Verification query or application evidence

### Lesson 06 --- Dockerfile Instructions and Optimization

**Topics** - Dockerfile syntax and instruction order - `FROM`,
`WORKDIR`, `COPY`, `ADD`, `RUN` - `CMD` vs `ENTRYPOINT` - `ENV`, `ARG`,
`EXPOSE`, `USER` - `SHELL`, `STOPSIGNAL`, `HEALTHCHECK` - Build stages
and multi-stage builds - BuildKit cache mounts - Dependency caching and
layer ordering - Production vs development dependencies - Non-root
runtime containers - Image size and attack surface - Build targets and
build arguments

**Hands-on** - Build a Node.js image. - Reorder instructions to improve
cache reuse. - Create a multi-stage build. - Run the application as a
non-root user. - Compare image sizes and inspect image layers.

**Assignment 06** - Optimize a Dockerfile for a Node.js application. -
Use a dependency stage and a runtime stage; add a build stage when the
app has a meaningful build/test/package step. - Do not add a meaningless
build command just to have three stages. For a CommonJS Express app with
no compilation step, copying source into the runtime image is valid. -
Exclude development dependencies from the production runtime where
appropriate. - Demonstrate cache behavior and explain the purpose of
each stage.

**Completion evidence** - Dockerfile - Build output and image-size
comparison - Explanation of stage boundaries and cache strategy

### Lesson 07 --- Docker Compose Configuration Options

**Topics** - Compose file structure - `build`, `image`, `pull_policy` -
`command` vs `entrypoint` - `ports` vs `expose` - `environment`,
`env_file`, and interpolation - Project `.env` vs container environment
variables - `depends_on` conditions - Health checks and restart
policies - Networks, aliases, and volumes - Resource limits and
reservations - Profiles - Configs and secrets - Multiple Compose files
and overrides - `docker compose config`

**Hands-on** - Configure a multi-service Compose application. - Use
environment interpolation safely. - Add health checks and dependency
conditions. - Create a development override. - Use profiles for optional
services.

**Assignment 07** - Refactor the multi-service application Compose
configuration. - Separate common configuration from development-specific
settings. - Add health checks and appropriate dependency conditions. -
Use profiles for optional tools. - Validate the resolved configuration
with `docker compose config`. - Ensure real credentials are not
committed.

**Completion evidence** - Base and override Compose files - Sanitized
configuration output - Explanation of environment-variable behavior and
dependency readiness

### Lesson 08 --- Docker Ignore and Build Context

**Topics** - What a Docker build context is - How `docker build` sends
context to the builder - `.dockerignore` syntax and patterns - Excluding
`node_modules`, `.git`, logs, secrets, local builds, and temporary
files - Dockerfile-specific ignore files - `COPY` source paths and
context boundaries - Build context size and performance - Build secrets
vs copying secret files - Common `.dockerignore` mistakes

**Hands-on** - Inspect a project with a deliberately oversized build
context. - Add `.dockerignore`. - Rebuild and compare context transfer
output. - Verify required files are still available to the build. -
Confirm `.env` and local secrets are not copied into the image.

**Assignment 08** - Add suitable `.dockerignore` files for the frontend
and API. - Exclude local dependencies, Git history, logs, test output,
environment files, and unnecessary documentation where appropriate. -
Verify the application still builds. - Explain why `.dockerignore` is
not a substitute for secret management.

**Completion evidence** - `.dockerignore` files - Build output before
and after - Short explanation of included and excluded paths

### Lesson 09 --- Docker CLI and Container Lifecycle

**Topics** - Image and container lifecycle - `run`, `create`, `start`,
`stop`, `restart`, `kill`, `rm` - Detached and interactive modes -
`exec` vs `attach` - Exit codes and container states - Naming and
filtering containers - Inspecting processes and filesystem -
`docker cp` - `docker commit` and why it is usually not a deployment
workflow - Compose lifecycle commands - Safe cleanup practices

**Hands-on** - Run a container in foreground and detached modes. - Stop
and restart it. - Inspect its state and exit code. - Copy a file in and
out. - Compare `exec` and `attach`.

**Assignment 09** - Complete a lifecycle command challenge without using
a GUI. - For each command, explain the state transition it causes. -
Recover a stopped container and collect its logs before removing it. -
Write a safe cleanup sequence that preserves database volumes.

**Completion evidence** - Command transcript - State-transition notes -
Safe cleanup checklist

### Lesson 10 --- Docker Resource Management and Logging

**Topics** - Container stdout and stderr - `docker logs` and Compose
logs - Logging drivers and log rotation - `docker stats` and
`docker top` - CPU and memory limits - Memory reservations and OOM
kills - Container exit codes - Disk usage and image/volume cleanup -
Health status vs process status - Application logs vs Docker daemon
logs - Basic observability practices

**Hands-on** - Follow and filter logs. - Inspect CPU and memory usage. -
Apply resource limits. - Trigger and identify a controlled failure. -
Inspect Docker disk usage.

**Assignment 10** - Configure sensible logging and resource settings for
the application. - Simulate a memory or startup problem in a safe test
environment. - Diagnose it using logs, stats, inspect, and exit codes. -
Document the difference between an unhealthy container and a stopped
container.

**Completion evidence** - Compose configuration - Diagnostic command
output - Incident-style root-cause report

### Lesson 11 --- Docker Security Fundamentals

**Topics** - Container isolation and its limits - Non-root users - Linux
capabilities - Read-only root filesystem - Dropping capabilities -
`no-new-privileges` - Secrets and environment variables - Image
provenance and trusted base images - Image scanning and dependency
vulnerabilities - Pinning image versions and digest considerations -
Avoiding privileged containers - Docker socket security - Network
segmentation - Least privilege

**Hands-on** - Run an application as a non-root user. - Drop unnecessary
capabilities. - Test a read-only root filesystem. - Review image layers
for accidentally copied secrets. - Scan an image with an available
scanner.

**Assignment 11** - Perform a security hardening pass on the
application. - Remove unnecessary privileges. - Run application services
as non-root where supported. - Avoid exposing database ports publicly. -
Document remaining risks and accepted exceptions.

**Completion evidence** - Hardened Compose/Dockerfile configuration -
Scan or inspection output - Security review checklist

------------------------------------------------------------------------

## Phase 3 --- GitHub Actions and automated image delivery

### Lesson 12 --- GitHub Actions Foundations

**Topics** - CI and CD concepts - Workflow YAML structure - Events and
triggers - Jobs and steps - Runners and execution environments - Actions
and reusable steps - `run` vs `uses` - Checkout and setup actions -
Environment variables and contexts - Job outputs and artifacts -
Workflow permissions - Branch and path filters

**Hands-on** - Create a workflow triggered by push and pull request. -
Install dependencies. - Run linting and tests. - Cache package-manager
dependencies. - Upload a test artifact.

**Assignment 12** - Create a CI workflow for the frontend and API. - Run
checks on pull requests and pushes to the main branch. - Use path
filters if the repository structure makes them useful. - Make failed
checks visible and block merging through repository branch protection
settings.

**Completion evidence** - Workflow YAML - Successful and intentionally
failed workflow runs - Explanation of trigger, runner, job, and step

### Lesson 13 --- Advanced GitHub Actions

**Topics** - Job dependencies with `needs` - Matrix builds - Conditional
execution - Expressions and contexts - Outputs and artifacts - Caching
strategies - Reusable workflows - Composite actions - Concurrency
controls - Environments and approvals - Workflow permissions - Debugging
failed workflows

**Hands-on** - Split CI into independent frontend and API jobs. - Add a
dependent integration job. - Use a matrix for supported Node versions
where appropriate. - Create a reusable workflow or composite action. -
Prevent redundant concurrent deployments.

**Assignment 13** - Refactor the CI workflow into maintainable jobs. -
Use `needs` for dependencies. - Add caching and artifact handling. - Use
least-privilege workflow permissions. - Document why each job runs and
when it is skipped.

**Completion evidence** - Workflow files - Run screenshots or links -
Short workflow architecture diagram

### Lesson 14 --- Docker Image Automation: Buildx and GHCR

**Topics** - Docker Buildx - BuildKit - Multi-platform images - Image
tags and versioning - Git SHA tags - GitHub Container Registry (GHCR) -
Authentication with `GITHUB_TOKEN` - Build and push actions - Build
cache export/import - Metadata and labels - Image digest - Pulling and
running published images

**Hands-on** - Build an image in GitHub Actions. - Authenticate to
GHCR. - Push an image tagged with commit SHA and a release-friendly
tag. - Pull the image locally and run it. - Inspect its metadata and
digest.

**Assignment 14** - Automate builds for the frontend and API. - Publish
images to GHCR. - Use immutable commit-SHA tags in addition to useful
release tags. - Configure build caching. - Verify that a clean
environment can pull and run the published images.

**Completion evidence** - Build/publish workflow - GHCR package links -
Image tags and digest - Successful pull-and-run verification

### Lesson 15 --- Secure CI/CD Pipelines

**Topics** - GitHub Actions secrets and variables - `GITHUB_TOKEN`
permissions - OIDC concepts and short-lived credentials - Environment
protection rules - Pull-request trust boundaries - Forked pull request
security - Avoiding secret exposure in logs - Dependency and action
pinning - Supply-chain security basics - Image scanning and policy
gates - SBOM concepts and image provenance - Separation of build and
deployment permissions

**Hands-on** - Reduce workflow permissions. - Move deployment
credentials into protected environments. - Add an image vulnerability
scan. - Review third-party action usage. - Ensure untrusted pull-request
code cannot access deployment secrets.

**Assignment 15** - Harden the image publishing pipeline. - Add a
security scan and define how severe findings are handled. - Protect
production secrets behind an environment. - Document the trust boundary
for pull requests and deployment jobs.

**Completion evidence** - Hardened workflow - Security scan output -
Secret and permission review

------------------------------------------------------------------------

## Phase 4 --- Deployment and production operations

### Lesson 16 --- Automated Deployment

**Topics** - Deployment architecture - Ubuntu VPS preparation - SSH
authentication - Deploy keys and credentials - GHCR authentication on
the server - Environment files on the server - Pulling versioned
images - Compose-based deployment - Health checks and post-deployment
verification - Rollback basics - SSH hardening and firewall basics

**Hands-on** - Prepare an Ubuntu VPS. - Install Docker Engine and the
Compose plugin. - Create a deployment directory and protected
environment file. - Pull images from GHCR. - Deploy using Compose. -
Verify health and public access.

**Assignment 16** - Create a deployment workflow for a staging
environment. - Deploy a known image version to the VPS. - Verify service
health after deployment. - Keep production credentials out of the
repository and workflow logs.

**Completion evidence** - Deployment workflow - Sanitized server Compose
configuration - Health-check and smoke-test output

### Lesson 17 --- Production Deployment Strategies

**Topics** - Rolling deployment concepts - Blue-green deployment -
Canary deployment - Reverse-proxy traffic switching - Zero-downtime
deployment constraints - Database migration safety - Backups before
risky changes - Rollback and recovery - Persistent data during image
replacement - Maintenance windows and incident communication

**Hands-on** - Run two application versions behind a reverse proxy. -
Switch traffic between versions. - Simulate a failed deployment and roll
back. - Test a database migration strategy in a disposable environment.

**Assignment 17** - Design and demonstrate a safe release strategy. -
Include a rollback plan. - Explain how database migrations and
persistent volumes affect rollback. - State clearly which parts of the
demonstration are not truly zero-downtime.

**Completion evidence** - Deployment diagram - Release and rollback
procedure - Test results

### Lesson 18 --- Advanced Integration and Operations

**Topics** - Integrating frontend, API, CMS, database, cache, and
reverse proxy - Service dependencies and readiness - Internal-only
services - TLS termination and HTTPS - Domain and DNS configuration -
Reverse-proxy headers and trusted proxy behavior - Application health
and smoke tests - Backup and restore operations - Resource monitoring
and log collection - Operational runbooks - Incident diagnosis -
Updating images and dependencies safely

**Hands-on** - Integrate all capstone services. - Route public traffic
through Nginx. - Keep PostgreSQL and Redis private. - Add health checks
and smoke tests. - Test backup and restore. - Simulate a service failure
and recover.

**Assignment 18** - Produce a staging-ready integrated deployment. -
Verify public and internal network boundaries. - Test persistence,
health checks, logs, and recovery. - Write an operations runbook for
common failures.

**Completion evidence** - Full Compose and Nginx configuration -
Architecture diagram - Runbook - Backup/restore and failure-test results

------------------------------------------------------------------------

## Phase 5 --- Capstone

### Lesson 19 --- Capstone: Production-Style Docker CI/CD Platform

**Target architecture**

``` text
                         Internet
                            |
                         HTTPS
                            |
                     [ Ubuntu VPS ]
                            |
                         [ Nginx ]
                            |
             +--------------+--------------+
             |                             |
        [ Next.js ]                    [ Express API ]
                                           |
                                      [ Payload CMS ]
                                           |
                             +-------------+-------------+
                             |                           |
                        [ PostgreSQL ]                [ Redis ]

        Private service networks keep data services away
        from direct public access.

        GitHub Repository
              |
        GitHub Actions
              |
       Test / Build / Scan
              |
          Buildx
              |
             GHCR
              |
       Deploy to VPS
              |
       Health / Smoke Test
```

**Required services** - Next.js frontend - Express API - Payload CMS -
PostgreSQL - Redis - Nginx reverse proxy

**Required engineering outcomes** - Multi-stage, production-appropriate
Dockerfiles - `.dockerignore` for each relevant build context - Non-root
application containers where supported - Explicit, segmented Compose
networks - Persistent storage for stateful services - Health checks and
sensible startup dependencies - Nginx routing and HTTPS -
Environment-specific configuration - No committed production secrets -
CI checks for pull requests - Automated image builds and GHCR
publishing - Image scanning and least-privilege workflows - Staging
deployment and production approval - Post-deployment health checks -
Documented rollback and backup/restore procedures

**Capstone acceptance checklist** - \[ \] All services build from a
clean checkout. - \[ \] The application runs with the documented Compose
command. - \[ \] Only Nginx exposes public application ports. - \[ \]
PostgreSQL and Redis are not publicly exposed. - \[ \] Persistent data
survives container recreation. - \[ \] Health checks reflect actual
service readiness. - \[ \] CI runs on pull requests. - \[ \] Images are
published to GHCR with traceable tags. - \[ \] Production secrets are
stored outside the repository. - \[ \] Deployment can be repeated from
the workflow. - \[ \] A failed deployment can be rolled back. - \[ \]
Backup and restore have been tested. - \[ \] The repository contains
architecture, setup, deployment, and troubleshooting documentation.

**Final deliverables** 1. Public or private Git repository with complete
source and configuration. 2. Architecture and network diagrams. 3.
Dockerfiles and Compose configuration. 4. GitHub Actions workflows. 5.
GHCR image packages. 6. Deployment and rollback documentation. 7.
Troubleshooting runbook. 8. Capstone demonstration and retrospective.

------------------------------------------------------------------------

# 4. Progress report

> **Live tracker:** [`docs/progress.md`](docs/progress.md). The tables
> below are the snapshot from when this roadmap was added.

Update this section whenever you finish a lesson, assignment, or
remediation. Keep lesson completion separate from assignment completion:
understanding the lesson does not automatically mean the practical
assignment is finished.

## Current progress snapshot

**Last updated:** 2026-11-30

  ------------------------------------------------------------------------------
  Lesson         Topic             Lesson status  Assignment     Notes
                                                  status         
  -------------- ----------------- -------------- -------------- ---------------
  01             Docker Networking Completed      Earlier        Core networking
                 Fundamentals                     assignment     concepts
                                                  reviewed;      covered
                                                  verify final   
                                                  status         

  02             Docker Networking Completed      Earlier        Namespaces,
                 Internals                        assignment     veth, bridges,
                                                  status not     routing, NAT
                                                  confirmed      

  03             Docker Compose    Completed      Reviewed;      Multi-service
                 Networking                       remediation    architecture
                                                  status not     and network
                                                  confirmed      segmentation

  04             Networking        Completed      Nearly         Finish the
                 Troubleshooting                  completed;     final challenge
                                                  final          and submit for
                                                  challenge was  review
                                                  still          
                                                  unfinished at  
                                                  last update    

  05             Docker Storage    Completed      Not confirmed  Storage and
                 and Volumes                                     persistence
                                                                 concepts
                                                                 covered

  06             Dockerfile        Completed      Not confirmed  Multi-stage
                 Instructions and                                build practice;
                 Optimization                                    Express demo
                                                                 has no build
                                                                 script

  07             Docker Compose    Completed      Assigned; not  Compose
                 Configuration                    yet reported   options, health
                 Options                          complete       checks,
                                                                 profiles,
                                                                 overrides

  08             Docker Ignore and Not started    Not started    Next lesson
                 Build Context                                   

  09             Docker CLI and    Not started    Not started    
                 Container                                       
                 Lifecycle                                       

  10             Resource          Not started    Not started    
                 Management and                                  
                 Logging                                         

  11             Docker Security   Not started    Not started    
                 Fundamentals                                    

  12             GitHub Actions    Not started    Not started    
                 Foundations                                     

  13             Advanced GitHub   Not started    Not started    
                 Actions                                         

  14             Buildx and GHCR   Not started    Not started    

  15             Secure CI/CD      Not started    Not started    
                 Pipelines                                       

  16             Automated         Not started    Not started    
                 Deployment                                      

  17             Production        Not started    Not started    
                 Deployment                                      
                 Strategies                                      

  18             Advanced          Not started    Not started    
                 Integration and                                 
                 Operations                                      

  19             Capstone          Not started    Not started    
  ------------------------------------------------------------------------------

### Status definitions

Use these consistently:

-   `Not started` --- Lesson or assignment has not begun.
-   `In progress` --- Currently studying or implementing.
-   `Needs revision` --- Completed once, but important gaps remain.
-   `Completed` --- Lesson concepts and practical work are complete.
-   `Submitted for review` --- Assignment has been shared for review.
-   `Passed` --- Assignment reviewed and accepted.
-   `Blocked` --- Progress depends on an unresolved issue.

### Progress counters

Update these numbers when changing the table.

  Metric                                       Current value
  ------------------------- --------------------------------
  Total lessons                                           19
  Lessons completed                                        7
  Lessons remaining                                       12
  Assignments passed                     Update after review
  Assignments in progress     At least 1 previously reported
  Capstone                                       Not started

> The lesson count tracks lessons delivered/studied, not mastery.
> Assignment completion and review are tracked separately. Historical
> assignment statuses should be confirmed before marking them passed.

## Detailed assignment tracker

  -----------------------------------------------------------------------
  Assignment        Related lesson    Status            Review notes /
                                                        next action
  ----------------- ----------------- ----------------- -----------------
  Assignment 01     Lesson 01         Needs             Check final
                                      confirmation      repository state

  Assignment 02     Lesson 02         Needs             Check final
                                      confirmation      repository state

  Assignment 03     Lesson 03         Reviewed          Review
                                                        remediation and
                                                        latest pushed
                                                        code if needed

  Assignment 04     Lesson 04         In progress at    Finish final
                                      last update       challenge, then
                                                        submit

  Assignment 05     Lesson 05         Not confirmed     Submit when
                                                        completed

  Assignment 06     Lesson 06         Not confirmed     Submit when
                                                        completed

  Assignment 07     Lesson 07         Assigned          Complete and
                                                        submit

  Assignment 08     Lesson 08         Not started       

  Assignment 09     Lesson 09         Not started       

  Assignment 10     Lesson 10         Not started       

  Assignment 11     Lesson 11         Not started       

  Assignment 12     Lesson 12         Not started       

  Assignment 13     Lesson 13         Not started       

  Assignment 14     Lesson 14         Not started       

  Assignment 15     Lesson 15         Not started       

  Assignment 16     Lesson 16         Not started       

  Assignment 17     Lesson 17         Not started       

  Assignment 18     Lesson 18         Not started       

  Capstone          Lesson 19         Not started       
  -----------------------------------------------------------------------

## Progress log

Add one entry each time you make meaningful progress.

  ----------------------------------------------------------------------------
  Date           Lesson /       What I          Problems        Next action
                 assignment     completed       encountered     
  -------------- -------------- --------------- --------------- --------------
  2026-11-30     Lessons 01--07 Lessons covered Continue        Start Lesson
                                through Compose strengthening   08
                                configuration   hands-on        
                                options         debugging and   
                                                command         
                                                confidence      

  YYYY-MM-DD                                                    
  ----------------------------------------------------------------------------

## Personal debugging practice tracker

Debugging confidence improves through repetition. Track practice
separately from lesson completion.

  -----------------------------------------------------------------------
  Skill                   Practice target         Status
  ----------------------- ----------------------- -----------------------
  Container lifecycle     Run, stop, start,       In progress
                          restart, inspect,       
                          remove safely           

  Logs                    Read, follow, filter,   In progress
                          and interpret container 
                          logs                    

  Exec and inspection     Enter containers and    In progress
                          inspect                 
                          processes/environment   

  Networking              Diagnose DNS, refused   In progress
                          connections, timeouts,  
                          and network membership  

  Storage                 Inspect mounts, verify  Not confirmed
                          persistence, back up    
                          and restore volumes     

  Compose                 Read resolved config,   In progress
                          service status,         
                          dependencies, and       
                          health                  

  Build troubleshooting   Diagnose context,       In progress
                          cache, COPY paths, and  
                          failed build stages     

  CI troubleshooting      Read workflow logs and  Not started
                          isolate failed          
                          jobs/steps              
  -----------------------------------------------------------------------

### Debugging incident template

Use this template for every intentional failure or real issue:

``` text
## Incident: <short title>

Date:
Environment:
Service:

### Symptom
What did I observe?

### Expected behavior
What should have happened?

### Investigation
Commands executed:
1.
2.
3.

Evidence collected:
- Logs:
- Inspect output:
- Network/storage/config checks:

### Root cause
What was actually wrong?

### Fix
What did I change?

### Verification
How did I prove the fix worked?

### Prevention
What will I do to avoid this issue next time?
```

------------------------------------------------------------------------

# 5. Essential command reference

Keep this section as a quick reference. Check `docker <command> --help`
or `docker compose <command> --help` when you need more options.

## Containers and Compose

``` bash
docker ps
docker ps -a
docker compose ps
docker compose up -d
docker compose down
docker compose stop
docker compose start
docker compose restart
docker compose exec api sh
docker compose top
```

## Logs and inspection

``` bash
docker logs <container>
docker logs -f <container>
docker logs --tail 100 <container>
docker logs -t <container>

docker compose logs
docker compose logs api
docker compose logs -f api
docker compose logs --tail=100 api

docker inspect <container>
docker stats
docker top <container>
```

## Images and builds

``` bash
docker images
docker image inspect <image>
docker compose build
docker compose build --no-cache api
docker compose config
docker history <image>
docker system df
```

## Networks

``` bash
docker network ls
docker network inspect <network>
docker network create <network>
docker network connect <network> <container>
docker network disconnect <network> <container>
```

## Volumes

``` bash
docker volume ls
docker volume inspect <volume>
docker volume create <volume>
docker volume prune
```

**Destructive-command warning:** `docker compose down -v`,
`docker volume rm`, and `docker system prune -a --volumes` can delete
persistent data. Inspect what will be removed and ensure you have a
verified backup before using them.

------------------------------------------------------------------------

# 6. Repository organization suggestion

You can keep the roadmap and progress report at the repository root:

``` text
docker-mastery/
├── README.md
├── ROADMAP.md
├── assignments/
│   ├── assignment-01/
│   ├── assignment-02/
│   └── ...
├── practice/
│   ├── confidence-lab/
│   └── troubleshooting-labs/
├── docs/
│   ├── lessons/
│   │   ├── lesson-01.md
│   │   ├── lesson-02.md
│   │   └── ...
│   ├── progress.md
│   ├── issues.md
│   └── architecture/
└── capstone/
```

If you prefer a single source of truth, keep this entire document as
`ROADMAP.md` and update the progress tables here. If you prefer a
shorter roadmap at the root, move the progress report into
`docs/progress.md` and link to it from `ROADMAP.md`.

------------------------------------------------------------------------

# 7. Rules for completing the roadmap

1.  Do not mark an assignment as passed until it has been reviewed or
    you have verified it against its acceptance criteria.
2.  Commit each assignment in its own folder or clearly named branch.
3.  Include a README with setup instructions and verification commands
    for each substantial assignment.
4.  Never commit real `.env` files, credentials, private keys, or
    production secrets.
5.  Prefer reproducible commands and pinned image versions for project
    work.
6.  Keep a record of errors and fixes. Debugging notes are part of the
    learning outcome.
7.  When an assignment is reviewed, apply the feedback and record the
    remediation.
8.  Revisit difficult topics through short practice sessions rather than
    restarting the entire course.
9.  Test destructive storage operations only with disposable data or
    verified backups.
10. Treat the capstone as an operational system: build, deploy, observe,
    back up, recover, and document it.

**Next step:** Continue with **Lesson 08 --- Docker Ignore and Build
Context**. Finish the pending Lesson 04 challenge and Assignment 07 when
practical, and update the progress report as those items are submitted
and reviewed.

---
title: "Docker for Next.js Developers: A Small Image You Can Explain"
subtitle: "Images, layers, multi-stage builds and Compose, introduced through one Dockerfile and the mistakes it avoids."
description: "Learn Docker by containerising a Next.js app: layers and caching, a multi-stage Dockerfile with standalone output, Compose with PostgreSQL, and safe secrets."
publishedAt: 2026-12-24
category: Backend & Infrastructure
tags: [Docker, Next.js, Node.js, PostgreSQL, Deployment]
cover: containers
---

Plenty of projects have a Dockerfile that somebody copied from a gist and nobody wants to touch. It works, the image is over a gigabyte, and each build reinstalls every dependency.

A good one is about thirty lines. This is a learning guide that builds it a step at a time, so that each line has a reason you can repeat.

## Four words to know

- An **image** is a packaged file system plus a start command. It doesn't change.
- A **container** is a running copy of an image. Delete it and its changes are gone.
- A **layer** is the result of one build instruction. Docker reuses it if nothing it depends on has changed.
- A **volume** is storage that outlives containers. Databases need one.

Most Dockerfile advice comes down to layers: put what rarely changes first.

## Why the obvious version is slow

```dockerfile title="Works, but don't keep it"
FROM node:24
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
CMD ["npm", "start"]
```

`COPY . .` comes before the install. Change one line of CSS and that layer is different, so every layer after it is rebuilt, including the full install. The final image also contains your source, your development dependencies and the build cache.

## Let Next.js produce a small server

One setting tells Next.js to trace which files the server needs and copy only those:

```ts title="next.config.ts"
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
};

export default nextConfig;
```

The build now writes `.next/standalone`, containing a `server.js` and a reduced `node_modules`. Static files and `public` aren't included, so they are copied separately below.

## The Dockerfile

```dockerfile title="Dockerfile"
FROM node:24-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable pnpm
WORKDIR /app

# 1. Dependencies: reruns only when the lockfile changes
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# 2. Build
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# 3. Run: starts again from a clean base
FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=build /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

This is a **multi-stage build**. Each `FROM` starts a new stage, and only the last one becomes your image. Compilers, source files and development packages stay behind.

Some lines that are easy to overlook:

- `HOSTNAME=0.0.0.0` makes the server listen on all interfaces. Listening on localhost *inside* the container would make it unreachable from outside.
- `USER node` avoids running as root. If the app is compromised, the attacker has fewer privileges.
- `CMD ["node", "server.js"]` starts Node directly, so it receives the stop signal and can finish open requests. Starting through a package manager can get in the way of that.
- `--mount=type=cache` keeps the pnpm store between builds without adding it to the image.

If your project has a `pnpm-workspace.yaml` or `.npmrc`, copy it in the `deps` stage as well.

## Ignore files before they get in

`COPY . .` takes everything, including `.env`. A `.dockerignore` file prevents that:

```text title=".dockerignore"
node_modules
.next
.git
.env*
Dockerfile
compose.yaml
```

It also stops your local `node_modules`, possibly built for Windows or macOS, from overwriting the Linux one.

## Build and run

```bash
docker build -t my-app .
docker run --rm -p 3000:3000 --env-file .env.production my-app
```

`-p 3000:3000` maps a port on your machine to one in the container. `--rm` deletes the container when it stops.

## Build-time and run-time variables

This is the part that causes the most confusion.

| Variable | Read | Provide it |
| --- | --- | --- |
| `NEXT_PUBLIC_*` | During `next build`, then fixed in the JavaScript | As a build argument |
| Everything else | When the server runs | When starting the container |

So one image can't serve staging and production with different `NEXT_PUBLIC_API_URL` values. Rebuild it, or read the value on the server and pass it down.

Pages prerendered at build time also use the values that were present during the build.

Never pass secrets with `ARG` or `ENV`. They stay in the image's history, where `docker history` can show them. If the build itself needs a secret, use a secret mount:

```dockerfile
RUN --mount=type=secret,id=npm_token,env=NPM_TOKEN pnpm install --frozen-lockfile
```

## Add a database with Compose

Compose describes several containers in one file:

```yaml title="compose.yaml"
services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://app:dev-only@db:5432/app
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: dev-only
      POSTGRES_DB: app
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  db-data:
```

The database host is `db`, the name of the service. Inside a container, `localhost` means that container, which is why a connection string that works on your machine fails here.

`depends_on` alone only waits for the database to *start*. The health check waits until it accepts connections.

Be careful with `docker compose down -v`. The `-v` removes volumes, and your data with them.

## Do you need it for development?

Often not for the app itself. Running `next dev` directly gives faster file watching, particularly on macOS and Windows. A common middle ground is to run only the services in containers:

```bash
docker compose up -d db
pnpm dev
```

Add `ports: ["127.0.0.1:5432:5432"]` to the `db` service for this. The address keeps the database reachable from your machine only.

## When something goes wrong

```bash
docker compose logs -f web      # what is it saying?
docker compose exec web sh      # look around inside
docker image ls my-app          # how big is it?
docker history my-app           # which layer made it big?
```

Those four answer most questions.

## What to remember

Copy the lockfile before the source, build in one stage and run in another, keep secrets out of the image, and don't run as root. The rest is detail you can look up when you need it.

## Related reading

- [Next.js with FastAPI: one contract between two languages](/blog/nextjs-fastapi-type-safe-full-stack)
- [Building scalable applications with Next.js](/blog/building-scalable-nextjs-applications)

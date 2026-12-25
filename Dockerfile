# syntax=docker/dockerfile:1

# The production image: the standalone Next.js server, without development tools.
# No secret is needed to build it. The secrets are given to the
# running container instead.

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# --- Dependencies, exactly as locked. Rebuilt only when these three files change ---
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g "$(node -p "require('./package.json').packageManager.split('+')[0]")"
RUN --mount=type=cache,id=portfolio-web-pnpm,target=/pnpm-store pnpm install --frozen-lockfile --store-dir=/pnpm-store

# --- Production build ---
FROM base AS build
# Next.js writes these into the pages, so they are needed here, and changing one
# needs a new image. All of them are public.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_GOATCOUNTER_URL
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_GOATCOUNTER_URL=$NEXT_PUBLIC_GOATCOUNTER_URL \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY \
    BUILD_STANDALONE=true
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN node --run build

# --- The website ---
FROM base AS app
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build /app/public ./public
# Owned by the user below, because Next.js stores refreshed pages in .next.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -q -O /dev/null "http://127.0.0.1:$PORT/robots.txt" || exit 1
CMD ["node", "server.js"]

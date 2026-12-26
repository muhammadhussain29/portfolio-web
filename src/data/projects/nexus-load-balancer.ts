import type { Project } from "@/types";

/**
 * Source: the Nexus repository's README, ARCHITECTURE.md, FINAL_TEST_RESULTS.md and
 * code (github.com/muhammadhussain29/Load-Balancer). Every figure is copied from its recorded test
 * runs. The screenshots and video come from a separate local Docker stack with sample
 * data and throwaway credentials.
 */
export const nexusLoadBalancer: Project = {
  slug: "nexus-load-balancer",
  featured: 1,
  name: "Nexus",
  title: "Layer 7 Load Balancer, Shop API & Control Dashboard",
  category: "Backend & Infrastructure",
  group: "Full-Stack",
  status: "Complete",
  statusNote: "Local Docker stack",
  tagline:
    "An HTTP load balancer written from scratch in Node.js, running in front of three API replicas, with a Next.js dashboard to watch and control traffic live.",
  description:
    "A Layer 7 load balancer built without proxy libraries: eight balancing algorithms, health checks, circuit breakers, safe retries, routing rules and shared rate limits. Behind it are three replicas of a TypeScript shop API, and a dashboard with accounts and roles controls it all.",
  role: "Sole contributor to the repository: the load balancer, the shop API, the control dashboard, the Docker stack and the test suites.",
  highlights: [
    "Eight load-balancing algorithms that can be switched while traffic is flowing",
    "Health checks, circuit breakers and retries capped by a retry budget, so failover doesn't become a retry storm",
    "Token-bucket rate limits, response caching and cluster events shared between replicas through Redis",
    "Management API on its own port, with admin and viewer roles and an audit log in PostgreSQL",
  ],
  stack: ["Node.js", "Next.js", "TypeScript", "Express.js", "PostgreSQL", "Prisma", "Redis", "Docker"],
  tags: ["Load Balancing", "Failover", "Real-time", "RBAC"],
  technologies: [
    "Node.js",
    "Express.js",
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "PostgreSQL",
    "Prisma",
    "Redis",
    "BullMQ",
    "GraphQL",
    "Docker",
  ],
  links: [
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/Load-Balancer",
      kind: "source",
    },
  ],
  linkNote:
    "No hosted demo: the stack runs locally in Docker. The screenshots and video show that local stack with sample data, and the traffic in them was generated for the capture.",
  visual: "load-balancer",
  caseStudy: {
    overview:
      "Nexus is a load balancer that works at the HTTP level, written in plain Node.js on top of node:http. It sits in front of three replicas of a TypeScript e-commerce API and decides, request by request, which one should answer. Operators use a Next.js dashboard to see live traffic, change the routing, run load tests and break a backend on purpose to watch the system recover.",
    problem:
      "Running several copies of an API raises questions that a single server never does. Which copy takes the next request? What happens when one starts failing halfway through the day? Which failures are safe to retry? How do rate limits and settings stay the same on every copy? Nexus answers each of these in code that can be read, tested and watched while it runs.",
    objectives: [
      "Proxy HTTP, WebSocket and Server-Sent Events traffic without a proxy library.",
      "Keep serving requests while a backend is failing, draining or coming back.",
      "Let an operator change servers, rules and algorithms at runtime, with every change recorded.",
      "Keep the management side separate from public traffic and behind sign-in.",
    ],
    solution:
      "The system has three parts, started together by Docker Compose. The load balancer listens on a public port for traffic and on a second, local-only port for management. The shop API runs as three containers from one image, sharing PostgreSQL and Redis. The dashboard is a Next.js application whose server keeps the session in an HttpOnly cookie, so the browser never holds a token. A second load-balancer replica can be added with one Compose profile; it shares configuration, rate limits and events with the first.",
    features: [
      "Round robin, random, least connections, their weighted versions, IP hash and consistent hashing, switchable at runtime.",
      "Routing by path, header or host with priorities, backend groups, canary weights and signed sticky-session cookies.",
      "Active health checks that record the reason for each failure and store every change of state.",
      "Per-backend circuit breakers, retries with jittered backoff and a retry budget.",
      "Zero-downtime draining and graceful shutdown that lets requests in progress finish.",
      "A built-in load tester that reports throughput and p50, p95 and p99 latency.",
      "Failure simulation for one backend at a time: added latency, a failure rate, or a complete outage.",
      "A shop API with JWT sign-in, transactional orders, signed payment webhooks, background report jobs, GraphQL and OpenAPI docs.",
    ],
    techGroups: [
      { label: "Load balancer", items: ["Node.js (node:http)", "Express 5 (management API)", "ioredis", "pg"] },
      { label: "Shop API", items: ["TypeScript", "Express 5", "Prisma 7", "Zod", "BullMQ", "GraphQL", "ws", "pino"] },
      { label: "Dashboard", items: ["Next.js 16", "React 19", "Tailwind CSS 4", "Recharts"] },
      { label: "Data", items: ["PostgreSQL 17", "Redis 7"] },
      { label: "Delivery", items: ["Docker", "Docker Compose", "Multi-stage images", "Health checks"] },
      { label: "Testing", items: ["Vitest", "Testing Library", "Supertest"] },
    ],
    architecture: [
      "Two listeners in the load balancer: public traffic on one port, and the management API on another that is bound to localhost.",
      "PostgreSQL holds servers, rules, accounts, the audit log and request history. It's loaded before the balancer accepts traffic.",
      "Redis carries rate-limit buckets, the response cache, cluster events and job queues.",
      "Circuit breakers stay local to each balancer on purpose, because each one judges backends by the traffic it sees.",
      "Server-Sent Events push live data to the dashboard, which falls back to polling when the stream can't connect.",
      "Compose starts services in order using health checks: databases, migrations, backends, load balancer, dashboard.",
    ],
    implementation: [
      "Request bodies are streamed to the backend while up to 1 MB is kept, so a failed request can be replayed on another server.",
      "Refused connections are retried for any method. Other failures are retried only for idempotent requests, on a different server, and never once a response has started.",
      "Rate limiting is one atomic Lua script that uses the Redis clock, so every replica draws from the same bucket. If Redis is down, each instance falls back to its own memory.",
      "Each admin change is written in one transaction with its audit entry before the response is sent. If the write fails, the change in memory is undone.",
      "Backend addresses are checked when they're registered and again on every new connection, which blocks DNS rebinding.",
      "Orders reserve stock with a conditional update inside a transaction, so concurrent buyers can't oversell a product.",
    ],
    contributions: [
      "Wrote the proxy, the algorithms, the rule engine and the resilience layer.",
      "Built the shop API, including its realtime streams, webhooks, jobs and GraphQL endpoint.",
      "Built the dashboard: sign-in, live overview, health, routing, traffic control, load testing, analytics and audit pages.",
      "Containerised everything with multi-stage images that run as a non-root user.",
    ],
    challenges: [
      "Avoiding retry storms. With two retries per request, a full outage could triple the traffic. The retry budget limits retries to 20% of recent requests, plus a small floor.",
      "Open event streams were able to use up a backend's pooled connections, so they now have a separate pool.",
      "Two tests failed now and then. The causes were a rounding error in the backoff calculation and health events saved out of order. Both were fixed at the source.",
      "Keeping replicas in agreement when a Redis message is lost, solved by re-reading the stored configuration every 30 seconds.",
    ],
    achievements: [
      "212 automated tests recorded as passing: 103 for the load balancer, 21 end-to-end, 71 for the API and 17 for the dashboard, plus a 15-check smoke test of the Docker stack.",
      "A recorded load test of 10,000 requests at 50 concurrent finished with no failures, spread 3,348 / 3,325 / 3,327 across the three backends. It ran on a development laptop, so it shows even distribution, not production capacity.",
      "With one backend returning 503 for 30% of its requests, all 2,000 requests in the test run still succeeded.",
    ],
    scope: {
      implemented: [
        "The load balancer, shop API, dashboard and Docker stack, all tested on a local machine.",
        "HTTP/1.1, WebSocket and Server-Sent Events proxying.",
      ],
      notImplemented: [
        "Hosting: it hasn't been deployed or run under production traffic.",
        "TLS and HTTP/2, which are expected to be handled in front of it.",
        "Prometheus metrics, tracing and a CI pipeline.",
      ],
    },
    gallery: [
      {
        src: "/projects/nexus-load-balancer/screenshots/overview.webp",
        alt: "Nexus dashboard overview with request totals, cache hit rate, average latency and three healthy backends",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/health-failover.webp",
        alt: "Health page with server-2 unhealthy after a simulated outage, showing ECONNRESET as the failure reason and the stored transitions",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/overview-backend-down.webp",
        alt: "Overview while one backend is down: two of three nodes are active and new requests go to server-1 and server-3",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/load-test-results.webp",
        alt: "Completed load test of 1,000 requests with latency percentiles and an even split between three backends",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/routing-rules.webp",
        alt: "Routing rules table with header, path, canary and host rules, their target groups and sticky-session cookies",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/traffic-control.webp",
        alt: "Traffic control page with the Redis-backed rate limiter, cache hit rate and a live WebSocket price ticker",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/analytics.webp",
        alt: "Analytics charts comparing workload and latency per backend, with latency and throughput over time",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/nexus-load-balancer/screenshots/audit-log.webp",
        alt: "Activity page listing administrative requests with the account, address, replica and result of each",
        width: 1440,
        height: 900,
      },
    ],
    video: {
      src: "/projects/nexus-load-balancer/videos/failover-demo.mp4",
      poster: "/projects/nexus-load-balancer/videos/failover-poster.webp",
      description:
        "Walkthrough of Nexus running locally with sample data: a load test of 1,000 requests, then one backend taken down on purpose, the health page marking it unhealthy, and its recovery.",
      width: 1280,
      height: 720,
    },
  },
};

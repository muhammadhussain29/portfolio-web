---
title: "Load Balancing Algorithms, Explained with Small Code"
subtitle: "Round robin, weights, least connections and consistent hashing: what each one assumes, and what happens when the assumption is wrong."
description: "How load balancing algorithms work: round robin, smooth weighting, least connections and consistent hashing, with short TypeScript code and when to use each."
publishedAt: 2026-12-25
category: Backend & Infrastructure
tags: [Load Balancing, Node.js, TypeScript, Architecture, Performance]
cover: balancing
---

You run three copies of an API. A request arrives. Which copy should answer it?

Every load balancing algorithm is an answer to that question, and every one of them makes an assumption about your traffic. Once you see the assumption, picking an algorithm is easy. The names stop mattering much.

I built several of these for [Nexus](/projects/nexus-load-balancer), a load balancer written from scratch in Node.js. The versions below are shortened to show the idea.

## First, decide who is allowed to play

Before any algorithm runs, the balancer has to remove the servers that shouldn't get traffic: the unhealthy ones, the ones being shut down, and the ones that keep failing.

```ts title="eligible.ts"
interface Server {
  id: string;
  weight: number;
  healthy: boolean;
  draining: boolean;
  active: number; // requests in progress
}

export const eligible = (servers: Server[]) =>
  servers.filter((server) => server.healthy && !server.draining);
```

This step matters more than the algorithm. A perfect choice between three servers is worthless if one of them is down.

## Round robin: assume everything is equal

Take turns.

```ts title="round-robin.ts"
let next = 0;

export function roundRobin(servers: Server[]): Server | undefined {
  if (servers.length === 0) return undefined;
  const server = servers[next % servers.length];
  next = (next + 1) % servers.length;
  return server;
}
```

It assumes that all servers are the same size and all requests cost about the same. For a group of identical containers serving short API calls, that is close enough to true, and round robin is a very good default.

It goes wrong when requests differ a lot. If every third request happens to be a slow report, one server can end up with all the reports.

## Weights: assume you know the sizes

If one machine has twice the capacity, give it weight 2. The simple way is to list it twice, but then a weight of 5 sends five requests in a row to the same server. That is a small burst, repeated forever.

*Smooth* weighted round robin, known from nginx, spreads them out:

```ts title="smooth-weighted.ts"
const current = new Map<string, number>();

export function smoothWeighted(servers: Server[]): Server | undefined {
  let best: Server | undefined;
  let total = 0;

  for (const server of servers) {
    total += server.weight;
    const value = (current.get(server.id) ?? 0) + server.weight;
    current.set(server.id, value);
    if (!best || value > (current.get(best.id) ?? 0)) best = server;
  }

  if (best) current.set(best.id, (current.get(best.id) ?? 0) - total);
  return best;
}
```

Each server gains its weight every round. The one with the highest value wins and pays back the total. With weights 5, 1 and 1 for servers A, B and C, the order is:

```text
A A B A C A A
```

A still gets five out of seven, but never five in a row.

## Least connections: assume that busy means slow

Instead of counting turns, look at what is happening now. Send the request to the server with the fewest requests in progress.

```ts title="least-connections.ts"
export function leastConnections(servers: Server[]): Server | undefined {
  return servers.reduce<Server | undefined>(
    (best, server) => (!best || server.active < best.active ? server : best),
    undefined,
  );
}
```

A slow server collects open requests, so it automatically receives fewer new ones. That makes this a good choice when request times vary, or when connections stay open for a long time, like WebSockets.

There are two things to watch:

- **Ties.** With little traffic everything is at zero, and the code above always picks the first server. Break ties with round robin.
- **Fast failures.** A broken server that returns errors instantly always looks idle, so it attracts traffic. You need health checks and a [circuit breaker](/blog/circuit-breakers-retries-retry-budgets) as well.

## Hashing: assume the same client should come back

Sometimes you want one client to reach the same server each time, for example because that server has the client's data in memory. Hash something stable, such as the IP address, and use the result to pick a server.

```ts title="Simple, with a catch"
const server = servers[hash(clientIp) % servers.length];
```

The catch appears when the number of servers changes. Going from three servers to four changes the result for about 75% of all clients. If those servers hold a cache, most of it becomes useless at the moment you add capacity.

**Consistent hashing** fixes that. Place the servers on a ring of numbers, hash the client onto the same ring, and walk forward to the next server. Adding a fourth server only takes over some sections, so about a quarter of the clients move.

```ts title="hash-ring.ts"
interface Point {
  hash: number;
  server: Server;
}

export function buildRing(servers: Server[], hash: (key: string) => number, points = 100): Point[] {
  return servers
    .flatMap((server) =>
      Array.from({ length: points * server.weight }, (_, i) => ({
        hash: hash(`${server.id}#${i}`),
        server,
      })),
    )
    .sort((a, b) => a.hash - b.hash);
}

export function pick(ring: Point[], key: number): Server | undefined {
  // A real version uses binary search here.
  return (ring.find((point) => point.hash >= key) ?? ring[0])?.server;
}
```

Each server appears on the ring many times. With only one point each, the sections would be very uneven.

All hashing shares one weakness. Clients behind the same office network can share one IP address, so they all land on one server. In a load test from a single machine you'll see 100% of the traffic on one backend, which looks like a bug and isn't.

## Which one to use

| Situation | Start with |
| --- | --- |
| Identical servers, short similar requests | Round robin |
| Servers of different sizes | Smooth weighted round robin |
| Request times vary a lot, or long connections | Least connections |
| The same client should reach the same server | Consistent hashing |

If you are unsure, use round robin and measure. Look at the slowest 5% of requests per server, not at the average. If one server stands out, you know which assumption was wrong.

## You may not need stickiness

People often reach for hashing because a user's session is stored in one server's memory. It works until that server restarts and all of its users are signed out.

Moving the session into a database or Redis is usually better. Any server can then answer any request, and you're free to use the simplest algorithm.

## What to remember

An algorithm only chooses between healthy servers, so invest in health checks first. Round robin is a sensible default. Least connections handles uneven work, and consistent hashing is for keeping clients and servers together while the group changes size.

## Related reading

- [Circuit breakers, retries and retry budgets](/blog/circuit-breakers-retries-retry-budgets)
- [Docker for Next.js developers](/blog/docker-for-nextjs-developers)

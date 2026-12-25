---
title: "Rate Limiting with Redis and the Token Bucket"
subtitle: "Why a simple counter lets through twice what you intended, and how a few lines of Lua fix it for every server at once."
description: "Build a rate limiter with Redis: fixed windows and their flaw, the token bucket as an atomic Lua script, useful 429 headers, and what to do when Redis is down."
publishedAt: 2026-12-25
category: Backend & Infrastructure
tags: [Redis, Rate Limiting, Node.js, Security, REST APIs]
cover: rate-limit
---

A login form without a rate limit is an invitation to guess passwords. An API without one can be taken down by a customer's broken loop.

The first version is four lines. It has two bugs that only show up in production, and fixing them is a good way to learn how Redis is meant to be used.

## The four-line version

```ts title="Fixed window: works, mostly"
const key = `rate:${ip}:${Math.floor(Date.now() / 60_000)}`;
const count = await redis.incr(key);
if (count === 1) await redis.expire(key, 60);
if (count > 100) return tooManyRequests();
```

One counter per client per minute. `INCR` is atomic, so two servers can't both read 99 and write 100. For many uses this is enough.

**Bug one: the edge of the window.** A client sends 100 requests at 12:00:59 and 100 more at 12:01:00. Both minutes are within the limit, but you've just accepted 200 requests in a second.

**Bug two: the gap.** If the process stops between `INCR` and `EXPIRE`, the key never expires. In this version the name changes each minute, so you only leak memory. If you use a fixed name, that client is blocked for good.

## The token bucket

Picture a bucket that holds 20 tokens. Each request takes one. New tokens drip in at 5 per second until the bucket is full. If it's empty, the request is refused.

Two numbers describe the whole policy:

- **Capacity** is the burst you allow. A page that loads 15 things at once is fine.
- **Refill rate** is the steady speed over time.

There's no window, so there's no edge to exploit. You also don't need a timer that drips. Store the number of tokens and the time you last looked, and work out the refill when the next request arrives:

```text
tokens now = min(capacity, tokens then + seconds passed × refill rate)
```

## Why this needs a script

The steps are: read, calculate, write. If two servers do that at the same time, both read "1 token left" and both let their request through.

Redis runs a Lua script as one unit. Nothing else can run in the middle, so the race disappears:

```lua title="token-bucket.lua"
local capacity = tonumber(ARGV[1])
local rate = tonumber(ARGV[2])              -- tokens per millisecond

local time = redis.call('TIME')             -- the Redis clock, not ours
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)

local bucket = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(bucket[1]) or capacity
local ts = tonumber(bucket[2]) or now

tokens = math.min(capacity, tokens + math.max(0, now - ts) * rate)

local allowed = 0
local retry = 0
if tokens >= 1 then
  tokens = tokens - 1
  allowed = 1
else
  retry = math.ceil((1 - tokens) / rate)    -- milliseconds until one token exists
end

redis.call('HSET', KEYS[1], 'tokens', tostring(tokens), 'ts', tostring(now))
redis.call('PEXPIRE', KEYS[1], math.ceil(capacity / rate) + 1000)

return { allowed, tostring(tokens), retry }
```

Three choices here are deliberate:

- **`TIME` comes from Redis.** Servers' clocks differ by a little. With one clock, every server agrees on how much has dripped in.
- **Tokens are returned as text.** Redis turns Lua numbers into integers, so 0.7 would arrive as 0.
- **The key expires** after the time a bucket needs to fill up. A full bucket and a missing one mean the same thing, so nothing is lost.

This is close to the script in my [Nexus load balancer](/projects/nexus-load-balancer), where several balancer instances share one bucket per client.

## Call it from Node.js

```ts title="rate-limit.ts"
import { readFileSync } from "node:fs";
import { Redis } from "ioredis";

const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  commandTimeout: 150,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});
redis.on("error", (error) => console.error("redis:", error.message));

const script = readFileSync(new URL("./token-bucket.lua", import.meta.url), "utf8");

export interface Limit {
  capacity: number;
  perSecond: number;
}

export async function take(key: string, { capacity, perSecond }: Limit) {
  const [allowed, tokens, retryMs] = (await redis.eval(
    script,
    1,
    `rate:${key}`,
    capacity,
    perSecond / 1000,
  )) as [number, string, number];

  return {
    allowed: allowed === 1,
    remaining: Math.floor(Number(tokens)),
    retryAfter: Math.ceil(retryMs / 1000),
  };
}
```

## Tell the client what happened

A refused request should say so in a way that programs understand:

```ts title="middleware.ts"
app.use("/api", async (req, res, next) => {
  const result = await take(req.ip ?? "unknown", { capacity: 20, perSecond: 5 });
  res.setHeader("RateLimit-Limit", 20);
  res.setHeader("RateLimit-Remaining", result.remaining);

  if (result.allowed) return next();
  res.setHeader("Retry-After", result.retryAfter);
  res.status(429).json({ error: "Too many requests", retryAfter: result.retryAfter });
});
```

`429` and `Retry-After` are standard, and good HTTP clients respect them. The `RateLimit-*` names are widely used, though the draft standard behind them has changed over time, so document what yours mean.

## Who is "the client"?

This is where limiters fail most often.

Behind a proxy, `req.ip` is the proxy's address. Every visitor then shares one bucket, and the first busy minute blocks them all. You need the forwarded address, but only when *your own* proxy sets it. Anyone can send an `X-Forwarded-For` header, so trusting it blindly lets an attacker pick a new identity for every request. In Express, that is the `trust proxy` setting.

For login, use two limits: one per address, and one per account. The first stops one machine from trying many accounts. The second slows down many machines that all try the same account.

## When Redis is down

Decide this before it happens:

- **Fail open** (allow everything) keeps the site up but unprotected.
- **Fail closed** (refuse everything) turns a Redis outage into your outage.
- **Fall back to memory** gives each server its own bucket. The limit gets less exact, but there still is one.

The third is usually best for general traffic. The short `commandTimeout` above is part of the plan. Without it, a slow Redis makes every request slow.

## What to remember

A fixed window is fine for rough limits. For anything public, use a token bucket in a script, take the time from Redis, identify clients carefully, and choose what happens when the limiter itself is unavailable.

## Related reading

- [Caching with Redis: cache-aside and invalidation](/blog/redis-cache-aside-invalidation)
- [Building secure authentication workflows](/blog/secure-authentication-workflows)

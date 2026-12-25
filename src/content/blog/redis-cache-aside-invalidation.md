---
title: "Caching with Redis: Cache-Aside and the Invalidation Problem"
subtitle: "Reading from a cache is the easy half. This is about the other half: knowing when the cached answer has stopped being true."
description: "Cache-aside with Redis in Node.js: building good keys, choosing a TTL, invalidating a whole group with a version number, and surviving stampedes and outages."
publishedAt: 2026-12-25
category: Backend & Infrastructure
tags: [Redis, Caching, Performance, Node.js, PostgreSQL]
cover: cache
---

Your product list takes 120 milliseconds to build and is requested thousands of times an hour. It changes twice a day. Storing the result for a minute is an obvious win.

Then an editor fixes a price, reloads the page, and sees the old one. That support ticket is what this article is about.

## The pattern

Cache-aside means that your application does the work: look in the cache, and if nothing is there, ask the database and store the answer.

```ts title="cache.ts"
export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  const hit = await redis.get(key);
  if (hit !== null) return JSON.parse(hit) as T;

  const value = await load();
  await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  return value;
}
```

```ts
const products = await cached("products:page=1", 60, () => db.product.findMany({ take: 20 }));
```

Remember that JSON changes some values. A `Date` comes back as a string, and `undefined` fields disappear. TypeScript won't warn you, because `as T` tells it to trust you.

## Keys: the same question, the same key

These two requests ask for the same thing:

```text
/api/products?category=books&page=2
/api/products?page=2&category=books
```

If you use the URL as it is, you store the answer twice and halve your hit rate. Sort the parameters first:

```ts title="cache-key.ts"
export function cacheKey(prefix: string, requestUrl: string): string {
  const url = new URL(requestUrl, "http://internal");
  url.searchParams.sort();
  return `${prefix}:${url.pathname}?${url.searchParams}`;
}
```

The key must also contain **everything that changes the answer**: the language, the API version, the user's role. Leaving one out is not a performance bug. It's how one customer gets to see another customer's data.

A simple rule keeps you safe: only cache public responses in a shared cache, until you have a good reason not to.

## Expiry is a promise

The time to live (TTL) says how old an answer may be. That's a question for the product, not a technical one:

| Data | How old may it be? |
| --- | --- |
| List of countries | A day |
| Product catalogue | A minute |
| Stock level at checkout | Never cached |

If one minute of staleness is fine, you're finished. A TTL without any invalidation is the simplest design, and it's often enough.

## Invalidation: deleting what you can't list

When a product changes, which keys are wrong? Its own page, but also every list, filter and search result that contains it. There could be hundreds, and you don't have their names.

Searching Redis for matching keys doesn't work well. `KEYS` blocks the server while it runs, and `SCAN` may miss keys that are being added.

A neat solution is to never delete anything. Put a **version number** in every key:

```ts title="versioned-cache.ts"
const versionKey = (group: string) => `${group}:version`;

export async function cachedInGroup<T>(
  group: string,
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const version = (await redis.get(versionKey(group))) ?? "0";
  return cached(`${group}:v${version}:${key}`, ttlSeconds, load);
}

export const invalidate = (group: string) => redis.incr(versionKey(group));
```

After `invalidate("catalog")`, every reader builds keys with the new number. The old entries are never read again and expire on their own. It takes one command, whether there are ten entries or ten thousand.

The price is one extra read per request, and throwing away the whole group when one item changes. For data that is read far more often than it's written, that's a good trade. [Nexus](/projects/nexus-load-balancer) uses this for its shop catalogue.

## Invalidate after the write is final

```ts
await db.product.update({ where: { id }, data: { priceCents } });
await invalidate("catalog");
```

The order matters. If you invalidate first, another request can read the old row and store it under the *new* version before your update lands.

Inside a transaction, wait until it has committed. Until then, other connections still see the old data.

A tiny race remains: a request that read the old row just before the update can store it just after. That is why you keep the TTL even with invalidation. It limits how long any mistake can live.

## The stampede

A popular entry expires. In the next 100 milliseconds, 300 requests all find nothing, and all 300 run the same slow query.

Within one process, let them share a single promise:

```ts title="single-flight.ts"
const running = new Map<string, Promise<unknown>>();

export function singleFlight<T>(key: string, work: () => Promise<T>): Promise<T> {
  const existing = running.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = work().finally(() => running.delete(key));
  running.set(key, promise);
  return promise;
}
```

With four servers, the worst case is now four queries instead of 300. That's normally good enough. It also helps to vary the TTL a little, so that entries created together don't all expire together.

## The cache must be optional

If Redis stops, your site should get slower. It shouldn't stop too.

```ts title="A cache that can fail"
export async function safeGet(key: string): Promise<string | null> {
  try {
    return await redis.get(key);
  } catch {
    return null; // treated as a miss
  }
}
```

Do the same for writes, and set a short command timeout so that a slow Redis can't hold up requests. Then test it: stop Redis while the application is running and click around.

Check the database as well. If it can only survive with the cache in front, the cache is no longer an optimisation, and you should know that before the day it restarts empty.

## Make it visible

Add a header to cached responses:

```http
HTTP/1.1 200 OK
X-Cache: HIT
```

With `HIT`, `MISS` and `BYPASS` you can answer "is this cached?" in the browser's network panel. Count them too. A hit rate of 10% means the cache adds complexity and little else.

## What to remember

Build keys from everything that affects the answer. Let the product decide the TTL. Use a version number when you can't list what to delete, invalidate after the commit, and make sure that the application still works without the cache.

## Related reading

- [Rate limiting with Redis and the token bucket](/blog/redis-rate-limiting-token-bucket)
- [Core Web Vitals in Next.js](/blog/core-web-vitals-nextjs-performance)

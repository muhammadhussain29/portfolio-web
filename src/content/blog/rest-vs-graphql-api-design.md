---
title: "REST or GraphQL? What Each One Asks You to Give Up"
subtitle: "Both can serve the same screen. The difference is who does the work, and which problems arrive six months later."
description: "REST vs GraphQL compared on one real screen: over-fetching, caching, the N+1 problem, query limits, errors and versioning, and a simple way to choose."
publishedAt: 2026-12-25
category: Engineering Practice
tags: [GraphQL, REST APIs, TypeScript, Node.js, Architecture]
cover: graph
---

Comparisons of REST and GraphQL tend to list features. It's more useful to ask what each one costs, because both work and both have large, successful products behind them.

Let's use one screen: a product page that shows the name, the price, the category, the last three reviews and who wrote them.

## The same screen, twice

With REST, a typical set of calls is:

```http
GET /products/42
GET /products/42/reviews?limit=3
GET /users/7
GET /users/9
GET /users/15
```

Five requests, and the user calls can't start until the reviews have arrived. Each answer also contains fields that this page doesn't show.

With GraphQL, the client describes the result:

```text
query ProductPage {
  product(id: "42") {
    name
    price
    category { name }
    reviews(first: 3) {
      rating
      text
      author { name }
    }
  }
}
```

One request, and exactly these fields. That is a real advantage, and it grows with the number of different screens and clients.

## What REST can do about it

Before switching, remember that REST doesn't forbid useful endpoints:

```http
GET /products/42?include=category,reviews.author
```

Or build an endpoint for the page. In Next.js, a Server Component already plays this role. It runs near your data, calls several services in parallel, and sends finished HTML. Many of the round trips that GraphQL was designed to avoid never reach the user's phone.

If you have one web client and control both sides, this may be all you need.

## What GraphQL costs on the server

### Many small queries

Each field has a function, called a *resolver*, that loads it. Simple resolvers lead to this:

```ts title="Runs once per review"
const resolvers = {
  Review: {
    author: (review: { authorId: string }) => db.user.findUnique({ where: { id: review.authorId } }),
  },
};
```

Fifty reviews means fifty queries for users. This is the N+1 problem. The usual answer is a loader that collects the IDs for a moment and fetches them together:

```ts title="loaders.ts"
import DataLoader from "dataloader";

export const createLoaders = () => ({
  user: new DataLoader(async (ids: readonly string[]) => {
    const users = await db.user.findMany({ where: { id: { in: [...ids] } } });
    const byId = new Map(users.map((user) => [user.id, user]));
    return ids.map((id) => byId.get(id) ?? null); // same order as the ids
  }),
});
```

Create the loaders for each request, not once for the whole server. They remember what they loaded, and one user's data must not be served to the next.

### Clients can ask for anything

A REST endpoint has a known cost. A GraphQL client can write this:

```text
{ products(first: 50) { nodes { reviews(first: 50) { author { reviews(first: 50) { text } } } } } }
```

It's a short, valid query for up to 125,000 reviews. So a public GraphQL API needs limits from the first day:

- a maximum page size
- a maximum depth
- a maximum *cost*, which multiplies the page sizes, because depth alone doesn't catch wide queries

[Nexus](/projects/nexus-load-balancer), one of my projects, has a small read-only GraphQL endpoint next to its REST API. The page, depth and cost limits took more thought than the resolvers did.

If only your own apps use the API, you can go further and accept only queries that were registered when you built them.

### Permissions on every path

In REST you protect a URL. In GraphQL the same user record can be reached from `me`, from `review.author` and from `order.customer`. Put the check where the data is loaded, so that every path passes through it.

## What REST gives you for free

**HTTP caching.** `GET /products/42` has an address, so browsers and CDNs can store it:

```http
Cache-Control: public, max-age=60
ETag: "v17"
```

GraphQL requests are usually `POST` to one URL, which those caches ignore. There are ways around it, but you have to build them.

**Status codes.** Monitoring tools understand `404` and `503`. GraphQL often answers `200` with an `errors` list, and possibly half of the data. That is useful when one part of a page fails. It also means that a dashboard full of green can hide a broken API, so you have to look inside the responses.

**Simplicity.** Anyone can test a REST endpoint with `curl`. File uploads, downloads and redirects just work.

## Types, for both

"GraphQL has types" used to be the deciding argument. A GraphQL schema is indeed a contract, and tools can generate TypeScript from it.

REST can have the same with an OpenAPI document. If it's generated from the code that validates requests, it can't drift away from reality. The article on [Next.js with FastAPI](/blog/nextjs-fastapi-type-safe-full-stack) shows this in practice. What matters is that the types are generated, not which protocol they describe.

## Changing the API later

In REST, removing a field may break someone, and you don't know who uses it. That's why teams create `/v2`.

In GraphQL, clients name every field, so you can see which ones are still used, mark the old ones as deprecated, and remove them when the number reaches zero. If you have many clients that update slowly, such as mobile apps, this is one of the best reasons to choose it.

## How to choose

| Your situation | Likely better |
| --- | --- |
| One web app, one team | REST, with an endpoint per page where needed |
| A public API for other developers | REST |
| Files, or heavy use of HTTP caching | REST |
| Several clients with different needs | GraphQL |
| Data that is a graph, shown in many combinations | GraphQL |
| Many teams behind one API | GraphQL |

You can also use both. REST for sign-in, uploads and webhooks, and GraphQL for screens that combine a lot of data, is a common and sensible mix.

If no row speaks clearly to you, choose the one your team already knows. A well-made API of either kind beats a badly made one of the other.

## What to remember

GraphQL moves flexibility to the client and work to the server: batching, limits, caching and permissions. REST keeps the server simple and asks you to design good endpoints. Decide which of those two jobs your team would rather have.

## Related reading

- [Next.js with FastAPI: one contract between two languages](/blog/nextjs-fastapi-type-safe-full-stack)
- [Caching with Redis: cache-aside and invalidation](/blog/redis-cache-aside-invalidation)

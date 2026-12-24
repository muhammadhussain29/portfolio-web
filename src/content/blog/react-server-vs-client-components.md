---
title: "React Server vs Client Components: Where to Draw the Line"
subtitle: "What actually crosses the boundary, why \"use client\" spreads further than people expect, and a few patterns that keep interactive code small."
description: "React Server and Client Components explained: what use client really marks, which props can cross the boundary, and patterns that keep browser JavaScript small."
publishedAt: 2026-12-24
category: Next.js & React
tags: [Next.js, React, Server Components, TypeScript, Performance]
cover: components
---

Add `"use client"` to a file and the error goes away. Do it ten times and most of your app ships to the browser, including the parts that never change after they render.

The directive isn't the problem. The usual misunderstanding is what it marks. This article covers that, then the handful of patterns that solve most real cases. For the wider project structure around it, see [building scalable applications with Next.js](/blog/building-scalable-nextjs-applications).

## The directive marks a door, not a component

`"use client"` doesn't mean "render this only in the browser". Client Components are still rendered to HTML on the server for the first load. They are then hydrated, which is why their code has to be downloaded.

What the directive marks is an entry point. Everything that file imports joins the client bundle too.

```text
page.tsx                    server
 ├─ ArticleBody.tsx         server   no JavaScript sent
 ├─ RelatedPosts.tsx        server   no JavaScript sent
 └─ ShareMenu.tsx           "use client"
     ├─ Popover.tsx         client, because ShareMenu imports it
     └─ format-date.ts      client, because ShareMenu imports it
```

`Popover.tsx` needs no directive of its own. You only need `"use client"` where a server file imports a client one. This also explains the common accident: put the directive on a layout, and everything the layout imports comes along.

## Choosing a side

| The component needs to… | Side |
| --- | --- |
| Read a database, the file system or a secret | Server |
| Render Markdown, or use a large formatting library | Server |
| Hold state, or respond to clicks and typing | Client |
| Use `localStorage`, `matchMedia` or an observer | Client |
| Display data and nothing else | Server |

If a component does both, that is usually a hint to split it.

## Pattern 1: push the state down

Here is a product page where one button needs state, so the whole page became a Client Component:

```tsx title="Before: the whole page is client code"
"use client";

import { useState } from "react";

export function ProductPage({ product }: { product: Product }) {
  const [saved, setSaved] = useState(false);
  return (
    <article>
      <h1>{product.name}</h1>
      <ProductDescription markdown={product.description} />
      <button onClick={() => setSaved(!saved)}>{saved ? "Saved" : "Save"}</button>
    </article>
  );
}
```

The description renderer, and any Markdown library behind it, now ships to every visitor. Moving the state into the button fixes it:

```tsx title="After: only the button is client code"
// ProductPage.tsx, a Server Component
export async function ProductPage({ slug }: { slug: string }) {
  const product = await getProduct(slug);
  return (
    <article>
      <h1>{product.name}</h1>
      <ProductDescription markdown={product.description} />
      <SaveButton productId={product.id} />
    </article>
  );
}
```

`SaveButton` is a few lines with `"use client"` on top. The page can also fetch its own data now, because it runs on the server.

## Pattern 2: pass server content through as children

A collapsible panel needs state, but its contents may not. A Client Component can't import a Server Component and keep it on the server. It *can* receive one as a prop that has already been rendered.

```tsx title="Collapsible.tsx"
"use client";

import { useState, type ReactNode } from "react";

export function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
      </button>
      <div hidden={!open}>{children}</div>
    </section>
  );
}
```

```tsx title="page.tsx"
<Collapsible title="Specification">
  <SpecificationTable productId={product.id} />
</Collapsible>
```

`SpecificationTable` stays on the server. The panel only receives its output. The same trick works for context providers in a root layout: the provider is a Client Component, and the pages inside it are unaffected.

## What can cross the boundary

Props passed from server to client are serialised. Plain objects, arrays, strings, numbers, `Date`, `Map`, `Set`, promises and JSX all work. Ordinary functions and class instances don't.

Two consequences are easy to miss.

**Whatever you pass is public.** It ends up in the page, whether or not you display it.

```tsx
// Sends every column to the browser, including the ones you forgot about
<ProfileCard user={user} />

// Sends what the card shows
<ProfileCard name={user.name} avatarUrl={user.avatarUrl} />
```

**Large props cost something.** Passing a full list so that a Client Component can show three items sends the full list. Filter first.

Server Functions are the exception to the "no functions" rule. A function marked `"use server"` crosses as a reference that the browser can call. Treat each one as a public endpoint: validate its input and check permissions inside it.

## Guard server code explicitly

A helper that reads a secret can be imported by a client file by mistake. Non-public environment variables aren't inlined, so the secret itself shouldn't leak, but you get a confusing runtime failure. The `server-only` package turns that into a build error:

```ts title="lib/billing.ts"
import "server-only";

export async function getInvoices(customerId: string) {
  // Safe to use private environment variables here
}
```

## Browser-only values and hydration

The server can't know the visitor's theme, window size or saved preferences. If the first client render differs from the server's HTML, React reports a hydration mismatch.

For values that live outside React, `useSyncExternalStore` handles it cleanly because it takes a separate server snapshot:

```tsx
const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
};

export function useBestScore() {
  return useSyncExternalStore(
    subscribe,
    () => Number(localStorage.getItem("best") ?? 0),
    () => 0, // used on the server and during hydration
  );
}
```

The [small game on this site](/play) keeps its best score this way.

## An example from this site

The assistant in the corner of this page is a Client Component, and it appears on nearly every route. Loading its answer engine up front would charge every reader for a feature most of them won't open.

So the boundary is drawn twice. The button is a small Client Component in the root layout. The conversation view and its data are fetched the first time someone opens it, using a dynamic `import()`. The pages underneath stay Server Components throughout.

## A quick review before you merge

- Is `"use client"` on the smallest component that needs it?
- Does any client file import something large that only formats data?
- Are you passing whole records where a few fields would do?
- Could a wrapper take `children` instead of importing its contents?
- Does every Server Function validate its input and check access?

Start on the server, and move to the client when something needs the browser. That order gives you small bundles without much effort. The opposite order means hunting for things to move back.

## Related reading

- [Core Web Vitals in Next.js: finding what is actually slow](/blog/core-web-vitals-nextjs-performance)
- [Cookie sessions in Next.js, from login to logout](/blog/nextjs-http-only-cookie-sessions)

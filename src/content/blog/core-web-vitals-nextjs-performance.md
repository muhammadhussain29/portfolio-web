---
title: "Core Web Vitals in Next.js: Finding What Is Actually Slow"
subtitle: "How to read LCP, INP and CLS, trace each one to a cause, and fix it without guessing."
description: "A practical guide to Core Web Vitals in Next.js: measure LCP, INP and CLS, find the real cause, and fix images, fonts, JavaScript and layout shifts in order."
publishedAt: 2026-12-24
category: Next.js & React
tags: [Next.js, Performance, Core Web Vitals, React, Images]
cover: performance
---

A Lighthouse score of 68 tells you a page is slow. It doesn't tell you why, and it is tempting to start with whichever suggestion looks easiest.

It is quicker to work backwards from one metric at a time. Each of the three Core Web Vitals has a short list of likely causes, and most pages have only one or two of them.

## The three numbers

| Metric | Question it answers | Good |
| --- | --- | --- |
| Largest Contentful Paint (LCP) | When does the main content appear? | 2.5 s or less |
| Interaction to Next Paint (INP) | How quickly does the page respond? | 200 ms or less |
| Cumulative Layout Shift (CLS) | Does content jump around? | 0.1 or less |

Each is judged at the 75th percentile of real visits. A fast laptop on office Wi-Fi is not that visitor.

## Measure in two places

**Lab tools** such as Lighthouse are repeatable and good for debugging. Run them against a production build, because development mode is much slower. Run them several times too, and compare medians, since single scores vary.

**Field data** shows what visitors experience. Lighthouse can't measure INP during a normal page load because nobody interacts. It reports Total Blocking Time as a rough stand-in. For real values, collect them:

```tsx title="WebVitals.tsx"
"use client";

import { useReportWebVitals } from "next/web-vitals";

export function WebVitals() {
  useReportWebVitals((metric) => {
    const body = JSON.stringify({
      name: metric.name,
      value: metric.value,
      path: window.location.pathname,
    });
    navigator.sendBeacon("/api/vitals", body);
  });
  return null;
}
```

Record the route with each value. A single average across a site hides the one page that needs work.

## LCP: find the element first

Open the Performance panel in DevTools, record a load, and look for the LCP marker. It names the element. Then ask which part of the wait dominates:

```text
|-- server response --|-- discovering the file --|-- downloading --|-- rendering --|
```

**Slow server response.** The page is probably waiting for data on every request. If the data doesn't change per visitor, cache or prerender it. If only one part is dynamic, wrap that part in `<Suspense>` so the rest can be sent immediately.

**Late discovery.** The browser can't request an image it hasn't seen. Images set by CSS or added by JavaScript are found late. Use a real image element, and mark a known hero image:

```tsx
<Image
  src="/hero.jpg"
  alt="Dashboard showing monthly revenue"
  width={1600}
  height={900}
  sizes="(min-width: 1024px) 60vw, 100vw"
  preload
/>
```

`preload` replaced the older `priority` prop in Next.js 16. Use it for one image per page. If everything is urgent, nothing is.

**Slow download.** Check `sizes`. Without it, a responsive image is assumed to fill the viewport, and a card thumbnail may download a file several times too large.

**Slow rendering.** Look for a hero that starts at `opacity: 0` and waits for JavaScript to animate it. The text may arrive early and still count late. Animate things below the fold, or use CSS that doesn't wait for hydration.

## INP: do less in the handler

INP covers the time from an interaction until the next frame. Long JavaScript tasks delay it, whether they come from your handler or from something else running at that moment.

Filtering a large list on every keystroke is the classic case. The text box should update now, and the list can follow:

```tsx
const [query, setQuery] = useState("");
const deferredQuery = useDeferredValue(query);
const results = useMemo(
  () => products.filter((product) => product.name.toLowerCase().includes(deferredQuery.toLowerCase())),
  [products, deferredQuery],
);
```

React renders the input first and can interrupt the slower list. For very long lists, render fewer rows: paginate or virtualise.

## Send less JavaScript

This helps both metrics. Three questions cover most of it:

- **Does this need to be a Client Component?** Often only a small part does. See [where to draw the line](/blog/react-server-vs-client-components).
- **Is it needed on load?** Dialogs, editors and charts can be imported when they are opened.
- **What do third-party scripts cost?** Load them with `next/script`, and test the page with them blocked to see their real price.

```tsx
const openEditor = async () => {
  const { Editor } = await import("./Editor");
  setEditor(() => Editor);
};
```

This site's chat assistant works this way. The floating button is on nearly every page, but its answer engine and data are only requested when someone opens it.

## CLS: reserve the space

Layout shift nearly always means something arrived without a reserved place.

- **Images and video:** set `width` and `height`, or an `aspect-ratio`.
- **Embeds and banners:** give the container a `min-height`.
- **Fonts:** `next/font` hosts the files with your site and generates a size-adjusted fallback, which reduces the jump when the real font loads.
- **Loading states:** make skeletons the same size as the content they stand in for.

```tsx title="app/layout.tsx"
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
```

Animate with `transform` and `opacity`. Animating `height` or `top` moves everything below it and makes the browser recalculate layout on each frame.

## An order that works

1. Pick the worst metric on your most visited route.
2. Identify the element or interaction behind it.
3. Make one change.
4. Measure again, several times, on a production build.
5. Keep the change only if the numbers moved.

Step five is the one people skip. A "performance" change that improves nothing is just extra code to maintain.

## Keep it from slipping back

Performance usually declines through small additions. A few habits hold it in place: look at the client bundle when adding a dependency, test one mid-range phone rather than only a laptop, and watch field data after releases instead of before them.

None of this requires a rewrite. Most slow pages have one oversized image, one script too many, or one component on the wrong side of the client boundary. Find out which, and fix that.

## Related reading

- [Building scalable applications with Next.js](/blog/building-scalable-nextjs-applications)
- [A scalable design system with Tailwind CSS and TypeScript](/blog/scalable-design-system-tailwind-typescript)

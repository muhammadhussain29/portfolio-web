---
title: "Testing React Components with Vitest and Testing Library"
subtitle: "Tests that find the button a user would find, and keep passing when you rename a variable."
description: "A practical guide to testing React with Vitest and Testing Library: setup, queries by role, async states, mocking fetch, and deciding what isn't worth a test."
publishedAt: 2026-12-25
category: Next.js & React
tags: [Testing, Vitest, React, TypeScript, Accessibility]
cover: testing
---

A test suite can be worse than none. If every small refactoring breaks thirty tests, people stop trusting them, and then stop running them.

Those tests usually check *how* a component works: its state, its class names, the functions it calls. Testing Library pushes you to check *what a person sees and does* instead. This guide sets it up and covers the cases that come up in almost every project.

## Set it up

```bash
pnpm add -D vitest jsdom @vitejs/plugin-react @testing-library/react @testing-library/user-event @testing-library/dom
```

```ts title="vitest.config.ts"
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
  },
});
```

```ts title="tests/setup.ts"
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(cleanup);
```

`jsdom` imitates a browser inside Node.js. It understands HTML and events, but it doesn't calculate layout. Every element is zero pixels wide, so sizes, scrolling and "is it visible on a phone" need a real browser.

## A component to test

```tsx title="NewsletterForm.tsx"
"use client";

import { useState, type FormEvent } from "react";

export function NewsletterForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    setStatus("sending");
    try {
      const response = await fetch("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) });
      setStatus(response.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") return <p role="status">Thanks! Check your inbox.</p>;

  return (
    <form onSubmit={submit}>
      <label htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" required />
      <button disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Subscribe"}</button>
      {status === "error" ? <p role="alert">Something went wrong. Please try again.</p> : null}
    </form>
  );
}
```

## The first test

```tsx title="NewsletterForm.test.tsx"
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NewsletterForm } from "./NewsletterForm";

it("subscribes with the entered address", async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<NewsletterForm />);

  await user.type(screen.getByLabelText("Email address"), "sara@example.com");
  await user.click(screen.getByRole("button", { name: "Subscribe" }));

  expect((await screen.findByRole("status")).textContent).toContain("Check your inbox");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: "sara@example.com" });
});
```

Nothing here mentions `useState` or the `status` variable. Rewrite the form with a Server Action or a form library, and the parts about the user stay the same.

## Choose queries in this order

1. **`getByRole`** with a name: buttons, links, headings, dialogs.
2. **`getByLabelText`**: form fields.
3. **`getByText`**: everything else a person can read.
4. **`getByTestId`**: the last resort, when nothing else identifies the element.

There's a bonus. If `getByRole("button", { name: "Close" })` can't find your button, a screen reader can't name it either. The usual cause is an icon without a label. The test has just found an [accessibility](/blog/accessible-multilingual-interfaces) problem.

## `get`, `query` and `find`

These three confuse everyone at first:

| Prefix | When nothing matches | Use it for |
| --- | --- | --- |
| `getBy` | Throws an error | Things that must be there now |
| `queryBy` | Returns `null` | Checking that something is *absent* |
| `findBy` | Waits, then throws | Things that appear after a moment |

```tsx
expect(screen.queryByRole("alert")).toBeNull();        // not there
expect(await screen.findByRole("alert")).toBeTruthy(); // appears soon
```

If you see a warning about `act(...)`, a state change happened after your test had stopped looking. Waiting for the result with `findBy` almost always fixes it. Don't add a `setTimeout`.

## Test the unhappy paths

The success case is the one you'll click through by hand anyway. The others are where tests earn their place:

```tsx
it("lets the user try again after an error", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  const user = userEvent.setup();
  render(<NewsletterForm />);

  await user.type(screen.getByLabelText("Email address"), "sara@example.com");
  await user.click(screen.getByRole("button", { name: "Subscribe" }));

  expect((await screen.findByRole("alert")).textContent).toContain("try again");
  const button = screen.getByRole<HTMLButtonElement>("button", { name: "Subscribe" });
  expect(button.disabled).toBe(false);
});
```

A button that stays disabled after a failed request is a very common bug, and nobody notices it on a fast connection.

`restoreMocks` doesn't undo `vi.stubGlobal`. Set `unstubGlobals: true` in the config too, or call `vi.unstubAllGlobals()` after each test, so that one test's fake `fetch` can't leak into the next.

## Mock at the edge

Replace the network, the clock and the router. Don't replace your own hooks and child components. A test in which everything around the component is fake only proves that the fakes work.

For Next.js navigation hooks, a small mock is enough:

```ts
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("page=2"),
}));
```

If many tests need a server, look at Mock Service Worker. It answers real `fetch` calls, so the code under test doesn't change at all.

## Server Components

Vitest can render ordinary Server Components, but not `async` ones at the moment. The Next.js documentation recommends end-to-end tests for those.

In practice, move the logic out. A function that turns database rows into display data can be tested without React. What remains in the component is markup, and one browser test for the page covers that.

## What not to test

- That React renders, or that a library does its job.
- Class names and exact HTML. Large snapshots get updated without being read.
- Constants and text that you'd only copy into the test.

A good question is: *what bug would this test catch?* If you can't think of one, skip it.

## What to remember

Find elements the way a user does, wait for results instead of sleeping, mock only the edges, and spend your effort on errors and loading states. When you fix a bug, write the test that would have caught it first. Over time, that gives you exactly the tests you need.

## Related reading

- [CI/CD for a Next.js project with GitHub Actions](/blog/ci-cd-github-actions-nextjs)
- [React Server vs Client Components](/blog/react-server-vs-client-components)

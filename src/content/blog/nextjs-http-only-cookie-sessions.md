---
title: "Cookie Sessions in Next.js, from Login to Logout"
subtitle: "Server-side sessions with HTTP-only cookies in the App Router: creating, reading, extending and revoking them, plus the CSRF rules that go with them."
description: "Build secure cookie sessions in the Next.js App Router: HTTP-only cookies, hashed session tokens, safe checks in Server Components, CSRF defences and logout."
publishedAt: 2026-12-24
category: Identity & Security
tags: [Next.js, Authentication, Sessions, Cookies, Security]
cover: cookies
---

If your web app and its backend are the same Next.js project, you may not need access tokens, refresh tokens or a queue that retries failed requests. A random string in a cookie, and a row in a database, is enough.

This is the older design, and it has one property that signed tokens lack: delete the row and the user is signed out. If you have a separate API or mobile clients, the [JWT and refresh token workflow](/blog/secure-authentication-workflows) may fit better.

The code below is a teaching example. It leaves out rate limiting, email verification and password reset, all of which a real system needs.

## The design

```text
Browser                         Next.js server                  Database
   |  email + password  ------------>|                               |
   |                                 | verify password               |
   |                                 | create random token           |
   |                                 | store SHA-256(token) -------->|
   |<-- Set-Cookie: session=token ---|                               |
   |                                 |                               |
   |  any request + cookie --------->| hash the token, look it up -->|
   |<-- page for that user ----------|<-------- user, expiry --------|
```

The browser holds a random value with no meaning. Everything about the user stays on the server.

## Create the session

```ts title="lib/session.ts"
import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const PRODUCTION = process.env.NODE_ENV === "production";
const COOKIE = PRODUCTION ? "__Host-session" : "session";
const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + LIFETIME_MS);

  await db.session.create({ data: { id: hash(token), userId, expiresAt } });

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: PRODUCTION,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}
```

Two details matter.

**The database stores a hash.** If someone obtains a copy of the table, the hashes can't be used as cookies. A fast hash like SHA-256 is fine here because the token is 256 bits of randomness. Passwords are guessable, so they need a slow one such as Argon2id or bcrypt.

**A new token is created at every login.** Reusing one that existed before sign-in allows session fixation, where an attacker plants a session ID and waits for the victim to log in with it.

## What each cookie attribute does

| Attribute | Protects against |
| --- | --- |
| `HttpOnly` | Scripts reading the token after an XSS bug |
| `Secure` | The cookie being sent over plain HTTP |
| `SameSite=Lax` | Being attached to cross-site POST requests |
| `__Host-` prefix | A subdomain setting or overwriting it |

The `__Host-` prefix is a browser rule. The cookie is only accepted if it is `Secure`, has `Path=/` and has no `Domain`. That is why the development name differs.

`HttpOnly` has limits. A script injected into your page can't read the cookie, but it can still send requests as the user while the page is open. It reduces the damage and doesn't replace preventing XSS.

## Read it in one place

```ts title="lib/session.ts"
import { cache } from "react";

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { id: hash(token) },
    select: { expiresAt: true, user: { select: { id: true, name: true, role: true } } },
  });

  if (!session || session.expiresAt <= new Date()) return null;
  return session.user;
});
```

`cache` from React removes duplicate work within one request, so a layout and three components can all call `getCurrentUser()` for the price of one query. It doesn't share results between users.

The `select` is also a safety measure. The password hash never leaves the database layer, so it can't be passed to a Client Component by accident.

## Check access next to the data

```tsx title="app/account/page.tsx"
import { redirect } from "next/navigation";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const invoices = await getInvoicesFor(user.id);
  return <InvoiceList invoices={invoices} />;
}
```

It is tempting to put this in a layout. Layouts don't re-render on every navigation, so a check there can be stale. Put it in the page and, better still, in the functions that load the data.

`proxy.ts`, called `middleware.ts` before Next.js 16, is good for a quick redirect when there is no cookie at all. It only knows that a cookie exists, not that it is valid, so treat it as a convenience. If you have enabled Cache Components, reading cookies makes that part of the page dynamic, and it needs to sit inside `<Suspense>`.

## Sign in with a Server Function

```ts title="app/login/actions.ts"
"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

const Credentials = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

export async function signIn(_previous: string | null, form: FormData): Promise<string | null> {
  const parsed = Credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Enter your email and password.";

  const user = await verifyPassword(parsed.data.email, parsed.data.password);
  if (!user) return "That email and password don't match.";

  await createSession(user.id);
  redirect("/account");
}
```

The error is the same whether or not the account exists. `verifyPassword` should also take a similar time in both cases, for example by comparing against a dummy hash when no user is found. Otherwise response times reveal which emails are registered.

Cookies can be set in Server Functions and Route Handlers, but not while a Server Component renders. By then the response may already have started.

## Cross-site request forgery

Browsers attach cookies automatically, so another site could try to submit a form to yours. You have several layers:

- `SameSite=Lax` stops cookies on cross-site `POST` requests.
- Server Functions compare the `Origin` header with the host and reject mismatches.
- **Route Handlers have no such check.** If one changes data using the session cookie, add it.

```ts
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}
```

Behind a reverse proxy, compare with your configured public host instead. And never change data in a `GET` handler: `Lax` cookies *are* sent when someone follows a link.

## Extend and revoke

To keep active users signed in, move the expiry forward when a session is more than halfway through its life. Doing it on each request would mean a database write per page. Set an absolute limit too, so a session can't be extended for ever.

Signing out deletes both sides:

```ts title="lib/session.ts"
export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hash(token) } });
  store.set(COOKIE, "", { httpOnly: true, secure: PRODUCTION, sameSite: "lax", path: "/", maxAge: 0 });
}
```

Clearing only the cookie would leave a working session for anyone holding a copy. After a password change, delete the user's other sessions. "Sign out of all devices" is the same query with a different `where`.

## Checklist

- Random token of at least 128 bits, stored hashed
- `HttpOnly`, `Secure`, `SameSite`, and the `__Host-` prefix in production
- New session on login, row deleted on logout
- Access checked beside the data, not only in a layout or proxy
- `Origin` checked in Route Handlers that change data
- Sign-in attempts rate-limited

Sessions like this are unexciting, and that is their strength. There is one place to look when something goes wrong, and one row to delete when it has.

## Related reading

- [Secure authentication workflows with JWTs and refresh tokens](/blog/secure-authentication-workflows)
- [Designing RBAC: roles, permissions and permission matrices](/blog/rbac-roles-permissions-permission-matrices)

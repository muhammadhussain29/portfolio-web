---
title: "Building Secure Authentication Workflows with JWT and Refresh Tokens"
subtitle: "Short-lived access tokens, rotating refresh tokens in HTTP-only cookies, a request queue that refreshes exactly once, and server-side checks that the UI can't bypass."
description: "How to design secure JWT authentication: short-lived access tokens, rotating HTTP-only refresh tokens, a queued Axios refresh and server-enforced access rules."
publishedAt: 2026-12-22
category: Identity & Security
tags: [Authentication, JWT, Security, Axios, Express]
cover: auth-flow
---

Most authentication tutorials stop at "store the token and send it with every request". Real applications need more: tokens that expire, sessions that can be revoked, many requests failing at the same moment when a token expires, and permissions that hold up when someone calls the API directly.

This article walks through the workflow I use for JWT-based authentication in full-stack JavaScript applications. The patterns come from my own projects — the queued token refresh from the Game-Swap frontend and the server-enforced plan limits from ChronoTrack — generalised into examples you can adapt.

## The shape of the system

Two tokens, with different jobs:

| Token | Lifetime | Stored in | Sent to |
| --- | --- | --- | --- |
| Access token (JWT) | Minutes | JavaScript memory | Every API request, as `Authorization: Bearer …` |
| Refresh token | Days | HTTP-only, `Secure` cookie | Only the refresh endpoint |

The access token is short-lived so a leaked copy is only useful briefly. The refresh token is long-lived, so it lives where JavaScript cannot read it: an **HTTP-only cookie**. Even if an attacker manages to run script on your page, they cannot read the refresh token out of storage.

Keeping the access token in memory (not `localStorage`) means it disappears on reload. That's fine: on start-up the app calls the refresh endpoint once and gets a fresh access token.

## Passwords: hash, don't encrypt

Passwords are stored as slow, salted hashes — bcrypt or Argon2 — never encrypted and never in plain text. Hashing in a model hook guarantees no code path can save a raw password:

```ts title="models/user.ts"
import bcrypt from "bcrypt";

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.verifyPassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};
```

On sign-in, return the **same error** for "no such user" and "wrong password" so the endpoint doesn't reveal which emails are registered, and put a rate limiter in front of it.

## Rotating refresh tokens

A refresh token that never changes is a long-lived key. **Rotation** replaces it on every use: the server issues a new refresh token, records it, and invalidates the old one. If an old token ever comes back, either the legitimate client or an attacker is replaying a stolen copy — so the safe response is to revoke the whole session family.

```ts title="routes/auth.ts"
const refreshCookie = {
  httpOnly: true,
  secure: true,
  sameSite: "strict" as const,
  path: "/auth",
};

router.post("/auth/refresh", async (req, res) => {
  const token = req.cookies.refresh_token;
  if (!token) return res.status(401).json({ error: "Not signed in" });

  let payload;
  try {
    payload = verifyRefreshToken(token); // signature + expiry
  } catch {
    return res.status(401).json({ error: "Session expired" });
  }

  const stored = await refreshTokens.findById(payload.jti);
  if (!stored || stored.revokedAt) {
    // A rotated token is being reused: treat the session as compromised.
    await refreshTokens.revokeFamily(payload.family);
    res.clearCookie("refresh_token", refreshCookie);
    return res.status(401).json({ error: "Session revoked" });
  }

  await refreshTokens.revoke(stored.id);
  const next = await issueTokens({ userId: payload.sub, family: payload.family });

  res.cookie("refresh_token", next.refreshToken, { ...refreshCookie, maxAge: 7 * 24 * 60 * 60 * 1000 });
  return res.json({ accessToken: next.accessToken });
});
```

The database stores only each token's ID (`jti`), family and revocation time — never the token itself — so a database leak doesn't hand out working sessions. `sameSite: "strict"` and a narrow `path` keep the cookie off every request except refreshes, which also blunts cross-site request forgery against this endpoint.

## The client: refresh once, queue everything else

Here is the subtle part. A dashboard might fire six API requests when it loads. If the access token has just expired, all six fail with `401` at the same moment. A naive interceptor starts six refreshes — and with rotation enabled, five of them present an already-rotated token and trigger the reuse detection above, signing the user out.

The fix is to share **one in-flight refresh** between every failed request:

```ts title="lib/api.ts"
import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const baseURL = process.env.NEXT_PUBLIC_API_URL;
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export const api = axios.create({ baseURL, withCredentials: true });

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  // The refresh token travels as an HTTP-only cookie; this code never sees it.
  const { data } = await axios.post<{ accessToken: string }>(`${baseURL}/auth/refresh`, null, {
    withCredentials: true,
  });
  setAccessToken(data.accessToken);
  return data.accessToken;
}

type RetriableRequest = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as RetriableRequest | undefined;
    if (error.response?.status !== 401 || !request || request._retried) throw error;
    request._retried = true;

    try {
      // Every concurrent 401 awaits the same promise: one refresh, many retries.
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null;
      });
      const token = await refreshing;
      request.headers.Authorization = `Bearer ${token}`;
      return api(request);
    } catch (refreshError) {
      setAccessToken(null);
      window.location.assign("/login?reason=session-expired");
      throw refreshError;
    }
  },
);
```

Three details make this robust:

- **`refreshing ??=`** — the first failed request starts the refresh; the rest attach to the same promise.
- **`_retried`** — a request is retried at most once, so a genuinely revoked session can't loop forever.
- The refresh call uses the bare `axios` instance, not `api`, so its own failure can't re-enter the interceptor.

## Authorization lives on the server

Authentication proves who someone is. Every request still has to answer whether *this* user may do *this* thing — and that answer must come from the server.

In ChronoTrack, subscription plans limit features: a free plan can create a limited number of projects, for example. The rule is enforced by API middleware that loads the user's plan and checks the limit before the controller runs. The sidebar mirrors the same rules — locked items with a tooltip — so users understand the boundary *before* they hit it. But the lock icon is only a courtesy; removing it in DevTools changes nothing, because the API still refuses.

The same principle applies to roles: protect routes and render role-specific dashboards in the UI for usability, and check roles or permissions in every API handler for security.

## Other details that matter

- **Validate every input** at the API boundary with a schema library such as Zod, and reject unknown fields.
- **Rate-limit** sign-in, sign-up, password reset and refresh endpoints. With several server instances, back the limiter with a shared store such as Redis.
- **Password reset tokens** should be random, single-use, short-lived, and stored hashed — exactly like refresh tokens.
- **Email verification** before granting full access prevents accounts being registered on someone else's address.
- **Log security events** (sign-ins, failed attempts, token reuse, role changes) without logging passwords or tokens.
- **Return 401 vs 403 deliberately**: 401 means "sign in again", 403 means "you're signed in but not allowed".

## Summary

A secure workflow is a set of small, boring decisions that reinforce each other: hashed passwords, short-lived access tokens in memory, rotating refresh tokens in HTTP-only cookies, one queued refresh on the client, and every rule enforced on the server. None of them is complicated on its own — the security comes from not skipping any.

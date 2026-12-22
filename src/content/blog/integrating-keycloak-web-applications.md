---
title: "Integrating Keycloak into a Next.js Application with OpenID Connect"
subtitle: "How the authorization-code flow with PKCE works against Keycloak — realms, clients, tokens, roles and logout — implemented with plain Route Handlers so every step is visible."
description: "A step-by-step guide to integrating Keycloak with Next.js using OpenID Connect: PKCE login, token exchange, JWT verification, role mapping and logout."
publishedAt: 2026-12-22
category: Identity & Security
tags: [Keycloak, OpenID Connect, Next.js, SSO, Authentication]
cover: keycloak
---

Keycloak is an open-source identity and access management server. Instead of building sign-in, password resets, MFA and SSO into every application, you run Keycloak once and let your applications delegate authentication to it using standard protocols. Keycloak authentication workflows are part of my current role, and the fastest way I've found to understand an integration is to build the protocol flow by hand once — even if you later use a library.

This guide does exactly that: a Next.js App Router application that signs users in through Keycloak with **OpenID Connect (OIDC)** and the **authorization-code flow with PKCE**.

## The Keycloak vocabulary you need

- **Realm** — an isolated space with its own users, roles, clients and settings. A company typically has one realm for its workforce or customers.
- **Client** — an application that asks Keycloak to authenticate users. Your Next.js app is a client.
- **Realm roles** — roles shared across every client in the realm, such as `admin`.
- **Client roles** — roles that only mean something to one client, such as `invoices.approve` for a billing app.
- **Issuer** — the base URL of a realm: `https://auth.example.com/realms/acme`. Every OIDC endpoint hangs off it.

Recent Keycloak versions serve realms at `/realms/{realm}` without the old `/auth` prefix. You can confirm every endpoint for your server at the discovery document:

```bash
curl https://auth.example.com/realms/acme/.well-known/openid-configuration
```

## Configure the client in Keycloak

In the admin console, create an **OpenID Connect** client for the application:

1. Turn on **Client authentication** — this makes it a *confidential* client with a secret, appropriate because the token exchange runs on your server.
2. Keep **Standard flow** (the authorization-code flow) enabled. Leave implicit flow off.
3. Set **Valid redirect URIs** to your exact callback, e.g. `https://app.example.com/auth/callback`. Avoid wildcards in production.
4. Set **Valid post logout redirect URIs** to where users land after signing out.
5. Under the advanced settings, require the **PKCE** code challenge method `S256`.

Copy the client ID and secret into server-only environment variables:

```env
KEYCLOAK_ISSUER=https://auth.example.com/realms/acme
KEYCLOAK_CLIENT_ID=billing-web
KEYCLOAK_CLIENT_SECRET=replace-me
APP_URL=https://app.example.com
```

None of these use the `NEXT_PUBLIC_` prefix, so Next.js never inlines them into browser JavaScript.

## The flow at a glance

1. The user visits `/auth/login`. The server creates a random `state` and a PKCE `code_verifier`, stores both in short-lived HTTP-only cookies, and redirects to Keycloak.
2. Keycloak authenticates the user — password, MFA, or an upstream SSO provider.
3. Keycloak redirects back to `/auth/callback?code=…&state=…`.
4. The server checks `state`, exchanges the `code` (plus the verifier and client secret) for tokens, verifies them, and creates the application's own session.

PKCE binds the authorization code to the request that started the flow, so an intercepted code is useless without the verifier. The `state` value protects the callback against cross-site request forgery.

## Endpoints in one place

```ts title="lib/keycloak.ts"
import "server-only";

const issuer = process.env.KEYCLOAK_ISSUER!;

export const keycloak = {
  issuer,
  clientId: process.env.KEYCLOAK_CLIENT_ID!,
  clientSecret: process.env.KEYCLOAK_CLIENT_SECRET!,
  redirectUri: `${process.env.APP_URL}/auth/callback`,
  endpoints: {
    authorize: `${issuer}/protocol/openid-connect/auth`,
    token: `${issuer}/protocol/openid-connect/token`,
    logout: `${issuer}/protocol/openid-connect/logout`,
    jwks: `${issuer}/protocol/openid-connect/certs`,
  },
};
```

The `server-only` import makes the build fail if a Client Component ever imports this file — a cheap guard against leaking the secret.

## Step 1: start the login

```ts title="app/auth/login/route.ts"
import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { keycloak } from "@/lib/keycloak";

const toBase64Url = (buffer: Buffer) => buffer.toString("base64url");

export async function GET() {
  const state = toBase64Url(randomBytes(32));
  const verifier = toBase64Url(randomBytes(32));
  const challenge = toBase64Url(createHash("sha256").update(verifier).digest());

  const url = new URL(keycloak.endpoints.authorize);
  url.search = new URLSearchParams({
    client_id: keycloak.clientId,
    response_type: "code",
    scope: "openid profile email",
    redirect_uri: keycloak.redirectUri,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  const response = NextResponse.redirect(url);
  const cookie = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/auth", maxAge: 600 };
  response.cookies.set("oidc_state", state, cookie);
  response.cookies.set("oidc_verifier", verifier, cookie);
  return response;
}
```

`sameSite: "lax"` matters here: the callback is a top-level navigation coming *from* Keycloak's domain, and `strict` cookies would not be sent with it.

## Step 2: handle the callback

```ts title="app/auth/callback/route.ts"
import { NextResponse, type NextRequest } from "next/server";
import { keycloak } from "@/lib/keycloak";
import { verifyAccessToken, rolesFrom } from "@/lib/tokens";
import { createSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const expectedState = request.cookies.get("oidc_state")?.value;
  const verifier = request.cookies.get("oidc_verifier")?.value;

  if (!code || !state || !verifier || state !== expectedState) {
    return new Response("Sign-in could not be verified. Please try again.", { status: 400 });
  }

  const tokenResponse = await fetch(keycloak.endpoints.token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: keycloak.redirectUri,
      client_id: keycloak.clientId,
      client_secret: keycloak.clientSecret,
      code_verifier: verifier,
    }),
  });
  if (!tokenResponse.ok) {
    return new Response("Sign-in failed while contacting the identity provider.", { status: 502 });
  }

  const tokens = await tokenResponse.json();
  const claims = await verifyAccessToken(tokens.access_token);
  const sessionId = await createSession({
    userId: claims.sub!,
    roles: rolesFrom(claims, keycloak.clientId),
    tokens,
  });

  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.set("session", sessionId, { httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  response.cookies.delete({ name: "oidc_state", path: "/auth" });
  response.cookies.delete({ name: "oidc_verifier", path: "/auth" });
  return response;
}
```

The browser only ever receives an opaque session ID. The Keycloak tokens stay on the server (in a database, Redis, or an encrypted cookie if you prefer stateless sessions).

## Step 3: verify tokens and read roles

Never trust a token's contents before verifying its signature. Keycloak publishes its signing keys at the JWKS endpoint, and the [`jose`](https://github.com/panva/jose) library caches them for you:

```ts title="lib/tokens.ts"
import "server-only";
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { keycloak } from "@/lib/keycloak";

const jwks = createRemoteJWKSet(new URL(keycloak.endpoints.jwks));

type KeycloakClaims = JWTPayload & {
  realm_access?: { roles: string[] };
  resource_access?: Record<string, { roles: string[] }>;
};

export async function verifyAccessToken(token: string): Promise<KeycloakClaims> {
  const { payload } = await jwtVerify(token, jwks, { issuer: keycloak.issuer });
  return payload as KeycloakClaims;
}

export function rolesFrom(claims: KeycloakClaims, clientId: string): string[] {
  return [
    ...(claims.realm_access?.roles ?? []),
    ...(claims.resource_access?.[clientId]?.roles ?? []),
  ];
}
```

Keycloak places realm roles under `realm_access.roles` and client roles under `resource_access.<client-id>.roles`. Map them onto your application's permissions in one function rather than scattering role-name checks across the codebase.

A note on audience: by default, Keycloak access tokens often carry `aud: "account"` rather than your client ID. If your APIs should only accept tokens issued for them, add an **audience mapper** to the client and pass `audience` to `jwtVerify` as well.

## Step 4: refresh and logout

Access tokens are short-lived on purpose. When one expires, the server exchanges the refresh token at the same token endpoint with `grant_type=refresh_token`. If **Revoke Refresh Token** is enabled in the realm, Keycloak issues a new refresh token each time and the old one stops working — always store the newest one.

Logout has two halves: delete your own session, then end the Keycloak session so the user is not silently signed back in:

```ts title="app/auth/logout/route.ts"
import { NextResponse, type NextRequest } from "next/server";
import { keycloak } from "@/lib/keycloak";
import { destroySession, getSessionTokens } from "@/lib/session";

export async function POST(request: NextRequest) {
  const sessionId = request.cookies.get("session")?.value;
  const tokens = sessionId ? await getSessionTokens(sessionId) : null;
  if (sessionId) await destroySession(sessionId);

  const url = new URL(keycloak.endpoints.logout);
  url.search = new URLSearchParams({
    client_id: keycloak.clientId,
    post_logout_redirect_uri: `${process.env.APP_URL}/`,
    ...(tokens?.id_token ? { id_token_hint: tokens.id_token } : {}),
  }).toString();

  const response = NextResponse.redirect(url, 303);
  response.cookies.delete("session");
  return response;
}
```

Logout is a `POST` so that a link embedded on another site cannot sign your users out.

## Protecting pages and APIs

With the session in place, every Server Component, Route Handler and Server Action can load the session and check permissions on the server. A Next.js `proxy.ts` file (the Next.js 16 name for middleware) can redirect anonymous visitors early, but treat it as a convenience: the authoritative check belongs next to the data it protects.

## Should you use a library instead?

Usually, yes — libraries such as Auth.js (which includes a Keycloak provider) or `openid-client` handle discovery, key rotation and edge cases for you. Building the flow once by hand is still worth it: when sign-in breaks in production, you will know which of the four steps above failed and why.

## Checklist

- Use the **authorization-code flow with PKCE**; never the implicit flow.
- Keep the client secret and tokens **on the server**.
- Validate **`state`**, verify token **signatures**, **issuer** and (with a mapper) **audience**.
- Use exact **redirect URIs** and **post-logout URIs**.
- Map Keycloak roles to **application permissions** in one place.
- End both sessions on **logout**.

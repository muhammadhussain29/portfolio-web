---
title: "IAM, RBAC, SSO and MFA: A Practical Guide for Web Developers"
subtitle: "Four acronyms that show up in every enterprise requirements document — what each one actually means, how they fit together, and what they change in your frontend and API code."
description: "A practical guide to IAM, RBAC, SSO and MFA for web developers: the concepts, how they fit together, and how to enforce permissions correctly."
publishedAt: 2026-12-22
category: Identity & Security
tags: [IAM, RBAC, SSO, MFA, Authorization]
cover: identity
featured: true
---

Enterprise requirements documents love acronyms. Within a few pages you will usually meet **IAM**, **RBAC**, **SSO** and **MFA**, often in the same sentence, as if they were one feature. They are not — they are four different answers to four different questions. In my current role I work on user-management, RBAC and permission modules and on SSO and MFA workflows, and the single most useful habit has been keeping those questions separate.

This guide explains each concept from a web developer's point of view: what it is, where it lives, and what it changes in your code.

## Authentication vs authorization

Everything else builds on one distinction:

- **Authentication** answers *who are you?* It verifies an identity — a password, a passkey, a one-time code, a session issued by an identity provider.
- **Authorization** answers *what are you allowed to do?* It decides whether an authenticated identity may perform a specific action on a specific resource.

A user can be perfectly authenticated and still not authorized to delete an invoice. Mixing the two up is the source of most access-control bugs: a route that checks "is someone logged in?" when it should check "is this person allowed to do *this*?"

## IAM: the system, not a feature

**Identity and Access Management** is the umbrella term for the whole system that manages identities and their access over time. It covers:

- **Identity lifecycle** — creating users, inviting them, disabling them when they leave, and deleting or anonymising their data.
- **Credentials** — passwords, passkeys, MFA enrolment, recovery flows.
- **Access policy** — roles, permissions, groups and the rules that combine them.
- **Auditability** — a record of who changed what, and when.

In practice, IAM is rarely one screen. It is the user list, the invite flow, the role editor, the "disable account" button, the security settings page and the audit log — plus the backend rules that make all of them trustworthy. When a ticket says "add IAM", it is worth asking which of these parts it actually means.

## RBAC: modelling who can do what

**Role-Based Access Control** groups permissions into roles and assigns roles to users. Instead of granting forty individual permissions to every new manager, you assign the `manager` role once.

### Roles, permissions and the mapping between them

The model has three parts: **users**, **roles** and **permissions**. Permissions are the stable, fine-grained vocabulary of your application. Roles are named bundles of permissions that can change as the organisation changes.

```ts title="lib/permissions.ts"
export const PERMISSIONS = {
  "users.read": "View users",
  "users.invite": "Invite users",
  "users.disable": "Disable users",
  "roles.manage": "Create and edit roles",
  "billing.read": "View billing",
} as const;

export type Permission = keyof typeof PERMISSIONS;

const ROLE_PERMISSIONS: Record<string, readonly Permission[]> = {
  viewer: ["users.read"],
  manager: ["users.read", "users.invite"],
  admin: ["users.read", "users.invite", "users.disable", "roles.manage", "billing.read"],
};

export function permissionsFor(roles: readonly string[]): Set<Permission> {
  return new Set(roles.flatMap((role) => ROLE_PERMISSIONS[role] ?? []));
}

export function can(roles: readonly string[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}
```

Typing permissions as a union (`Permission`) means a misspelled check fails at compile time instead of silently denying — or granting — access.

### Check permissions, not roles

It is tempting to write `if (user.role === "admin")` throughout the codebase. It works until the business adds a `support` role that needs *some* admin abilities. Now every role check has to be found and edited.

Checking permissions instead — `can(user.roles, "users.disable")` — keeps the code stable. When the organisation's roles change, you edit the role-to-permission mapping (often data in a database or an identity provider), not the application logic.

### Enforce on the server, reflect in the UI

The frontend's job is to *reflect* access: hide or disable controls the user cannot use, and explain why. The server's job is to *enforce* it. Hiding a button is a usability feature, never a security boundary — anyone can call your API directly.

```ts title="app/api/users/[id]/disable/route.ts"
import { getSession } from "@/lib/auth"; // your session helper
import { can } from "@/lib/permissions";

export async function POST(_request: Request, ctx: RouteContext<"/api/users/[id]/disable">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });
  if (!can(session.roles, "users.disable")) {
    return Response.json({ error: "Missing permission: users.disable" }, { status: 403 });
  }

  const { id } = await ctx.params;
  // Disable the user and write an audit-log entry here.
  return new Response(null, { status: 204 });
}
```

Note the two different status codes: **401** means "we don't know who you are", **403** means "we know who you are, and the answer is no". Keeping them distinct makes client-side handling (redirect to sign-in vs. show a message) straightforward.

On the client, the same `can()` helper drives the interface:

```tsx
{can(user.roles, "users.disable") ? (
  <DisableUserButton userId={member.id} />
) : null}
```

Because both sides share one permission vocabulary, the UI and the API cannot drift apart silently.

## SSO: one identity across many applications

**Single Sign-On** lets a user authenticate once with an identity provider (IdP) and then access several applications without signing in again. The applications stop storing passwords altogether; they trust assertions from the IdP.

Two protocols dominate:

- **OpenID Connect (OIDC)** — an identity layer on top of OAuth 2.0. The application redirects the user to the IdP, receives an authorization code, and exchanges it on the server for tokens: an **ID token** describing the authentication, and an **access token** for calling APIs. This is the usual choice for modern web applications.
- **SAML 2.0** — an older, XML-based protocol that is still common for enterprise and workforce applications.

As a web developer you mostly touch the edges: starting the redirect, handling the callback, creating your own application session from the tokens, mapping the IdP's roles or groups onto your permissions, and implementing logout correctly (ending your session *and* the IdP session when required). Self-hosted identity servers such as Keycloak implement these protocols for you, which is why they appear so often in enterprise stacks.

## MFA: proving it's really you

**Multi-Factor Authentication** requires evidence from more than one category:

1. Something you **know** — a password or PIN.
2. Something you **have** — a phone app generating codes, a hardware key, a passkey on a device.
3. Something you **are** — a fingerprint or face, usually unlocking a device-bound credential.

Common second factors, roughly from weakest to strongest:

| Factor | How it works | Notes |
| --- | --- | --- |
| SMS code | A code sent by text message | Vulnerable to SIM swapping and interception; better than nothing |
| TOTP | Time-based codes from an authenticator app (RFC 6238) | Works offline; codes can still be phished |
| Push approval | Approve a prompt in an app | Watch for "MFA fatigue" — repeated prompts until someone taps yes |
| WebAuthn / passkeys | Public-key credential bound to the site's origin | Phishing-resistant: the credential will not sign for a look-alike domain |

### Step-up authentication

MFA does not have to be all-or-nothing. A common pattern is **step-up**: allow normal browsing with an existing session, but require a fresh second factor before sensitive actions — changing the email address, viewing payout details, or editing roles. OIDC providers can report how a session was authenticated through the `amr` (authentication methods) and `acr` (authentication context) claims, which your server can check before allowing the action.

## How the pieces fit together

Follow one request through a well-designed system:

1. A user opens the application and is redirected to the company's identity provider — **SSO**.
2. The IdP checks the password and asks for a passkey — **MFA**.
3. The application receives tokens, creates its own session, and maps the user's groups to roles — **IAM** policy in action.
4. The user clicks *Disable user*. The API checks the `users.disable` permission — **RBAC** — and records an audit entry.

Each step answers a different question, and each can change independently: you can switch the MFA method without touching RBAC, or add a role without touching SSO.

## A short checklist

- Keep **authentication** and **authorization** as separate steps in code.
- Define a typed **permission** vocabulary and check permissions, not role names.
- **Enforce** every rule on the server; the UI only reflects it.
- Return **401** for unknown identities and **403** for denied actions.
- Prefer **OIDC** with the authorization-code flow for new web applications.
- Offer **phishing-resistant MFA** (passkeys) where you can, and use step-up for sensitive actions.
- **Log** access changes: who granted what, to whom, and when.

None of this requires an exotic stack. It requires discipline about which question each piece of code is answering.

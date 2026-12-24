---
title: "Designing RBAC: Roles, Permissions and Permission Matrices"
subtitle: "How to model access so it stays readable at thirty permissions, with inheritance, custom roles and checks that live in one place."
description: "Design role-based access control that scales: naming permissions, building a permission matrix, using inheritance carefully, and enforcing checks on the server."
publishedAt: 2026-12-24
category: Identity & Security
tags: [RBAC, Authorization, TypeScript, Security, IAM]
cover: permissions
---

Access control tends to begin with one line: `if (user.role === "admin")`. Then a manager needs to export reports but not delete them, a contractor needs one project, and the line has become forty lines in different files.

The [introduction to IAM, RBAC, SSO and MFA](/blog/understanding-iam-rbac-sso-mfa) covers the concepts. This article is about the design work that follows: which permissions to define, how roles should relate, and how to keep the whole thing reviewable.

You can try the core ideas, including the matrix, inheritance and custom roles, in the [RBAC Playground](/rbac-playground).

## Ask about permissions, not roles

Code should ask what a user may do, never who they are.

```ts
// Breaks each time a role is added or renamed
if (user.role === "admin" || user.role === "manager") exportReport();

// Keeps working
if (can(user, "reports:export")) exportReport();
```

With the second form, creating a "Finance" role is a data change. With the first, it is a search through the codebase.

## Name permissions as resource and action

A `resource:action` pair is easy to read, sort and search. Start with your resources, then list the actions that exist for each:

```ts title="policy.ts"
export const PERMISSIONS = [
  "users:read",
  "users:create",
  "users:update",
  "users:delete",
  "projects:read",
  "projects:update",
  "reports:read",
  "reports:export",
  "billing:read",
  "billing:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
```

Because `Permission` is a union, a typo such as `"report:export"` fails to compile.

Don't generate every combination. Seven resources and six actions make 42 pairs, and some will be meaningless, like "create billing". An unused permission is worse than a missing one because an administrator can tick it and believe it did something. The playground defines 33, each tied to a control you can see.

`export` deserves its own permission. Reading a customer on screen and downloading all of them carry very different risk. `manage` should be reserved for changing how something works, such as its settings or ownership. If it quietly means "everything", nobody can tell what it grants.

## Draw the matrix

Put permissions down one side and roles across the other:

| Permission | Viewer | Editor | Manager | Admin |
| --- | --- | --- | --- | --- |
| `projects:read` | Yes | Yes | Yes | Yes |
| `projects:update` | No | Yes | Yes | Yes |
| `reports:export` | No | No | Yes | Yes |
| `users:delete` | No | No | No | Yes |

The table is a design tool as much as documentation. Reading across a row answers "who can delete users?", which is what a security review asks. Reading down a column shows whether a role makes sense. Two identical columns probably mean one role too many.

Show it to someone who doesn't write code. If they can spot a mistake in it, the model is doing its job.

## Use inheritance carefully

If Editor is Viewer plus some changes, say so rather than repeating the list:

```ts title="policy.ts"
interface Role {
  id: string;
  inherits?: string;
  grants: readonly Permission[];
}

export function effectivePermissions(roles: readonly Role[], id: string): Set<Permission> {
  const granted = new Set<Permission>();
  const visited = new Set<string>();
  let role = roles.find((item) => item.id === id);

  while (role && !visited.has(role.id)) {
    visited.add(role.id); // stops a cycle from looping forever
    role.grants.forEach((permission) => granted.add(permission));
    const parentId = role.inherits;
    role = roles.find((item) => item.id === parentId);
  }
  return granted;
}
```

An unknown role returns an empty set, so the default is to deny.

Inheritance has a cost, which is distance. A permission added to Viewer reaches every role above it. Three habits keep that manageable:

- **Only add, never subtract.** "Inherits Editor, except deleting" forces readers to evaluate rules in order.
- **Show where a grant came from.** An inherited tick should look different from a direct one, and shouldn't be removable in the wrong place.
- **Branch when jobs differ.** A moderator isn't a junior manager. In the playground, Moderator extends Viewer separately from the Editor and Manager line.

## Custom roles

Sooner or later a customer asks for one. A few rules prevent most problems:

- **Copy permissions when duplicating.** A copy linked to its source changes when the source does, which surprises people.
- **Lock at least one full-access role**, so nobody can remove the last administrator's access.
- **Nobody can grant what they don't hold.** Otherwise permission to edit roles is permission to do anything.
- **Decide what happens on delete.** Reassign the affected users, or fall back to the least-privileged role. Never leave them pointing at nothing.

## Enforce on the server, reflect in the interface

One check function, used everywhere that touches data:

```ts title="app/api/reports/export/route.ts"
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in to continue" }, { status: 401 });
  if (!can(user, "reports:export")) {
    return Response.json({ error: "Missing permission: reports:export" }, { status: 403 });
  }
  return exportReports(user.organisationId);
}
```

The interface uses the same function to decide what to show, as a courtesy to the user. It isn't protection, since anyone can call the endpoint directly.

Whether to hide or disable a control depends on what helps:

- **Hide** sections that have nothing to do with the person's job.
- **Disable with a reason** when they might expect access, and tell them who can grant it.

A greyed-out button with no explanation is a support ticket.

## Where RBAC runs out

"Editors may update articles" is a role rule. "Editors may update *their own* articles" isn't, because it depends on the record. Check both:

```ts
const allowed = can(user, "articles:update") && (article.authorId === user.id || can(user, "articles:manage"));
```

Tenancy is the same kind of check and more important. In a multi-tenant application, filter every query by organisation, whatever the role. If you find yourself creating roles such as `manager-karachi` and `manager-lahore`, the location is an attribute and doesn't belong in the role's name.

## Test the refusals

Permission bugs are quiet. A missing grant gets reported within the hour, while an extra one may never be. So test what each role must *not* do, and review the tests alongside the matrix:

```ts
it.each(["users:delete", "billing:manage"] as const)("viewer is refused %s", (permission) => {
  expect(effectivePermissions(ROLES, "viewer").has(permission)).toBe(false);
});
```

Record changes to roles as well: who changed what, and when.

## The short version

Name what people can do, group it into roles that match real jobs, and keep the check in one function on the server. If the matrix fits on a page and a non-developer can read it, the system will stay manageable as it grows.

## Related reading

- [Understanding IAM, RBAC, SSO and MFA](/blog/understanding-iam-rbac-sso-mfa)
- [Integrating Keycloak into web applications](/blog/integrating-keycloak-web-applications)

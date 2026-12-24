/**
 * A small, dependency-free RBAC model used by the RBAC playground.
 *
 * Permissions are `resource:action` strings. A role grants some permissions
 * and may inherit one predefined role. Everything not granted is denied (deny
 * by default). The same `can()` check drives the UI and the mock "API".
 *
 * Roles are data, not types: visitors create, edit and delete them at runtime,
 * so every function here takes the current role list.
 */

export const RESOURCES = ["dashboard", "users", "projects", "reports", "content", "billing", "settings"] as const;
export type Resource = (typeof RESOURCES)[number];

export const ACTIONS = ["create", "read", "update", "delete", "export", "manage"] as const;
export type Action = (typeof ACTIONS)[number];

/**
 * Every permission the mock console actually checks. Combinations that mean
 * nothing (deleting a dashboard, creating settings) are left out rather than
 * offered as switches that do nothing.
 */
export const PERMISSIONS = [
  "dashboard:read",
  "dashboard:update",
  "dashboard:export",
  "users:create",
  "users:read",
  "users:update",
  "users:delete",
  "users:export",
  "users:manage",
  "projects:create",
  "projects:read",
  "projects:update",
  "projects:delete",
  "projects:export",
  "projects:manage",
  "reports:create",
  "reports:read",
  "reports:delete",
  "reports:export",
  "reports:manage",
  "content:create",
  "content:read",
  "content:update",
  "content:delete",
  "content:export",
  "content:manage",
  "billing:read",
  "billing:update",
  "billing:export",
  "billing:manage",
  "settings:read",
  "settings:update",
  "settings:manage",
] as const satisfies readonly `${Resource}:${Action}`[];
export type Permission = (typeof PERMISSIONS)[number];

const PERMISSION_SET: ReadonlySet<string> = new Set(PERMISSIONS);

export interface Role {
  id: string;
  name: string;
  summary: string;
  /** Predefined roles keep their name and can be reset; custom roles can be renamed and deleted. */
  kind: "predefined" | "custom";
  /** Locked roles cannot be edited at all. */
  locked?: boolean;
  /** A predefined role whose permissions this one includes. */
  inherits?: string;
  /** Permissions granted directly by this role (not inherited). */
  grants: Permission[];
}

/** Least-privileged role; anyone holding a deleted role falls back to it. */
export const FALLBACK_ROLE_ID = "guest";

export const DEFAULT_ROLES: readonly Role[] = [
  {
    id: "super-admin",
    name: "Super Admin",
    summary: "Owns the workspace: everything, including security and plan changes.",
    kind: "predefined",
    locked: true,
    inherits: "admin",
    grants: ["settings:manage", "billing:manage"],
  },
  {
    id: "admin",
    name: "Admin",
    summary: "Runs the workspace day to day. No security policy or plan changes.",
    kind: "predefined",
    inherits: "manager",
    grants: [
      "dashboard:export",
      "users:update",
      "users:delete",
      "users:export",
      "users:manage",
      "projects:delete",
      "projects:export",
      "reports:delete",
      "content:delete",
      "content:export",
      "billing:update",
      "billing:export",
      "settings:read",
      "settings:update",
    ],
  },
  {
    id: "manager",
    name: "Manager",
    summary: "Leads projects and reporting, invites people, publishes content.",
    kind: "predefined",
    inherits: "editor",
    grants: [
      "dashboard:update",
      "users:create",
      "users:read",
      "projects:create",
      "projects:manage",
      "reports:create",
      "reports:export",
      "reports:manage",
      "content:manage",
      "billing:read",
    ],
  },
  {
    id: "editor",
    name: "Editor",
    summary: "Writes and edits content, updates projects. Can't publish.",
    kind: "predefined",
    inherits: "viewer",
    grants: ["content:create", "content:update", "projects:update"],
  },
  {
    id: "viewer",
    name: "Viewer",
    summary: "Reads dashboards, projects, reports and content. Changes nothing.",
    kind: "predefined",
    inherits: "guest",
    grants: ["dashboard:read", "projects:read", "reports:read"],
  },
  {
    id: "moderator",
    name: "Moderator",
    summary: "Publishes or hides content and suspends accounts.",
    kind: "predefined",
    inherits: "viewer",
    grants: ["content:update", "content:manage", "users:read", "users:update"],
  },
  {
    id: "guest",
    name: "Guest",
    summary: "Reads content and nothing else.",
    kind: "predefined",
    grants: ["content:read"],
  },
  {
    id: "custom",
    name: "Custom Role",
    summary: "Yours to shape: rename it, then switch permissions on and off.",
    kind: "custom",
    grants: ["dashboard:read", "content:read"],
  },
];

/* ----------------------------------------------------------- Permissions */

/** The permission for a resource and action, or null when it doesn't apply. */
export function permissionFor(resource: Resource, action: Action): Permission | null {
  const key = `${resource}:${action}`;
  return PERMISSION_SET.has(key) ? (key as Permission) : null;
}

export function resourceOf(permission: Permission): Resource {
  return permission.split(":")[0] as Resource;
}

export function permissionsOf(resource: Resource): Permission[] {
  return PERMISSIONS.filter((permission) => resourceOf(permission) === resource);
}

/* ----------------------------------------------------------------- Roles */

export function findRole(roles: readonly Role[], id: string): Role | undefined {
  return roles.find((role) => role.id === id);
}

/** The role with this id, or the least-privileged role if it no longer exists. */
export function resolveRole(roles: readonly Role[], id: string): Role {
  const role = findRole(roles, id) ?? findRole(roles, FALLBACK_ROLE_ID);
  if (!role) throw new Error(`Fallback role "${FALLBACK_ROLE_ID}" is missing`);
  return role;
}

/** The chain from a role up through everything it inherits (role first). */
export function roleChain(roles: readonly Role[], id: string): Role[] {
  const chain: Role[] = [];
  let current = findRole(roles, id);
  while (current && !chain.includes(current)) {
    chain.push(current);
    current = current.inherits ? findRole(roles, current.inherits) : undefined;
  }
  return chain;
}

/** Every permission the role holds, directly or through inheritance. */
export function effectivePermissions(roles: readonly Role[], id: string): Set<Permission> {
  return new Set(roleChain(roles, id).flatMap((role) => role.grants));
}

/** Deny by default: only an explicit grant somewhere in the chain allows. */
export function can(roles: readonly Role[], id: string, permission: Permission): boolean {
  return roleChain(roles, id).some((role) => role.grants.includes(permission));
}

export type GrantSource = { kind: "direct" } | { kind: "inherited"; from: Role } | { kind: "none" };

/** Where a permission comes from: the role's own grants, an ancestor, or nowhere. */
export function grantSource(roles: readonly Role[], id: string, permission: Permission): GrantSource {
  const [own, ...ancestors] = roleChain(roles, id);
  const inheritedFrom = ancestors.find((role) => role.grants.includes(permission));
  // An inherited grant wins the label: switching the role's own copy off would change nothing.
  if (inheritedFrom) return { kind: "inherited", from: inheritedFrom };
  return own?.grants.includes(permission) ? { kind: "direct" } : { kind: "none" };
}

/** Roles that inherit from `id`, directly or further down. */
export function descendantsOf(roles: readonly Role[], id: string): Role[] {
  return roles.filter((role) => role.id !== id && roleChain(roles, role.id).some((item) => item.id === id));
}

/**
 * Resources where the role may act but not read. The console can't open those
 * pages, so the other permissions there are unreachable: a common policy bug.
 */
export function unreachableResources(roles: readonly Role[], id: string): Resource[] {
  const held = effectivePermissions(roles, id);
  return RESOURCES.filter((resource) => {
    const read = permissionFor(resource, "read");
    return read !== null && !held.has(read) && permissionsOf(resource).some((permission) => held.has(permission));
  });
}

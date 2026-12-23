/**
 * A small, dependency-free RBAC model used by the RBAC playground.
 *
 * Permissions are `resource:action` strings. A role grants some permissions
 * and may inherit another role. Everything not granted is denied (deny by
 * default). The same `can()` check drives both the UI and the mock "API".
 */

export const RESOURCES = ["invoices", "team", "audit", "settings"] as const;
export type Resource = (typeof RESOURCES)[number];

export const PERMISSIONS = [
  "invoices:read",
  "invoices:create",
  "invoices:approve",
  "invoices:update",
  "invoices:export",
  "invoices:delete",
  "team:read",
  "team:invite",
  "team:manage",
  "audit:read",
  "settings:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_IDS = ["viewer", "manager", "admin"] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export interface RoleDefinition {
  id: RoleId;
  label: string;
  /** Another role whose permissions this one includes. */
  inherits?: RoleId;
  /** Permissions granted directly by this role (not inherited). */
  grants: Permission[];
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  viewer: {
    id: "viewer",
    label: "Viewer",
    grants: ["invoices:read", "team:read"],
  },
  manager: {
    id: "manager",
    label: "Manager",
    inherits: "viewer",
    grants: ["invoices:create", "invoices:approve", "invoices:update", "invoices:export", "team:invite", "audit:read"],
  },
  admin: {
    id: "admin",
    label: "Admin",
    inherits: "manager",
    grants: ["invoices:delete", "team:manage", "settings:manage"],
  },
};

export function resourceOf(permission: Permission): Resource {
  return permission.split(":")[0] as Resource;
}

/** The chain from a role up through everything it inherits (role first). */
export function roleChain(roleId: RoleId): RoleDefinition[] {
  const chain: RoleDefinition[] = [];
  const seen = new Set<RoleId>();
  let current: RoleId | undefined = roleId;
  while (current && !seen.has(current)) {
    seen.add(current);
    chain.push(ROLES[current]);
    current = ROLES[current].inherits;
  }
  return chain;
}

/** Every permission the role holds, directly or through inheritance. */
export function effectivePermissions(roleId: RoleId): Set<Permission> {
  return new Set(roleChain(roleId).flatMap((role) => role.grants));
}

/** Deny by default: only an explicit grant somewhere in the chain allows. */
export function can(roleId: RoleId, permission: Permission): boolean {
  return effectivePermissions(roleId).has(permission);
}

export type GrantSource = { kind: "direct" } | { kind: "inherited"; from: RoleId } | { kind: "none" };

/** Where a permission comes from for a role: its own grants, an inherited role, or nowhere. */
export function grantSource(roleId: RoleId, permission: Permission): GrantSource {
  const [own, ...ancestors] = roleChain(roleId);
  if (own.grants.includes(permission)) return { kind: "direct" };
  const from = ancestors.find((role) => role.grants.includes(permission));
  return from ? { kind: "inherited", from: from.id } : { kind: "none" };
}

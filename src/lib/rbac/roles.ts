import {
  DEFAULT_ROLES,
  FALLBACK_ROLE_ID,
  effectivePermissions,
  findRole,
  grantSource,
  permissionsOf,
  type Permission,
  type Resource,
  type Role,
} from "./policy";

/** Role administration as a pure reducer, so every rule can be tested without a browser. */

export const ROLE_NAME_LIMITS = { min: 2, max: 28 } as const;
export const MAX_CUSTOM_ROLES = 6;

export interface RolesState {
  roles: readonly Role[];
  activeId: string;
  /** Permissions the active user just gained or lost; drives the highlight. */
  changed: ReadonlySet<Permission>;
  /** Increments whenever `changed` is recomputed, to replay the highlight. */
  version: number;
  /** Next custom role number. Ids are never reused, even after a delete. */
  nextId: number;
}

export type RolesAction =
  | { type: "select"; id: string }
  | { type: "toggle"; id: string; permission: Permission }
  | { type: "set-resource"; id: string; resource: Resource; granted: boolean }
  | { type: "create"; name: string; copyFrom?: string }
  | { type: "duplicate"; id: string }
  | { type: "rename"; id: string; name: string }
  | { type: "set-parent"; id: string; parent: string | null }
  | { type: "delete"; id: string }
  | { type: "reset-role"; id: string }
  | { type: "reset-all" };

export const INITIAL_ROLES_STATE: RolesState = {
  roles: DEFAULT_ROLES,
  activeId: "manager",
  changed: new Set(),
  version: 0,
  nextId: 1,
};

export function cleanRoleName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

/** Why a role name can't be used, or null when it can. */
export function roleNameError(roles: readonly Role[], name: string, ownId?: string): string | null {
  const clean = cleanRoleName(name);
  if (clean.length < ROLE_NAME_LIMITS.min) return `Use at least ${ROLE_NAME_LIMITS.min} characters.`;
  if (clean.length > ROLE_NAME_LIMITS.max) return `Use at most ${ROLE_NAME_LIMITS.max} characters.`;
  const taken = roles.some((role) => role.id !== ownId && role.name.toLowerCase() === clean.toLowerCase());
  return taken ? `A role called "${clean}" already exists.` : null;
}

export function customRoleCount(roles: readonly Role[]): number {
  return roles.filter((role) => role.kind === "custom").length;
}

/** Only editable-by-design predefined roles can be parents, so cycles are impossible. */
export function possibleParents(roles: readonly Role[]): Role[] {
  return roles.filter((role) => role.kind === "predefined" && !role.locked);
}

/** True when a role differs from how the playground ships it. */
export function isModified(role: Role): boolean {
  const original = findRole(DEFAULT_ROLES, role.id);
  if (!original) return false;
  return (
    original.name !== role.name ||
    original.inherits !== role.inherits ||
    original.grants.length !== role.grants.length ||
    original.grants.some((permission) => !role.grants.includes(permission))
  );
}

function copyName(roles: readonly Role[], name: string): string {
  const base = name.replace(/ copy( \d+)?$/, "").slice(0, ROLE_NAME_LIMITS.max - 8);
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? `${base} copy` : `${base} copy ${n}`;
    if (!roleNameError(roles, candidate)) return candidate;
  }
}

/** Applies new roles and/or a new active role, recording what changed for the active user. */
function commit(state: RolesState, patch: Partial<Pick<RolesState, "roles" | "activeId" | "nextId">>): RolesState {
  const next = { ...state, ...patch };
  const before = effectivePermissions(state.roles, state.activeId);
  const after = effectivePermissions(next.roles, next.activeId);
  const changed = new Set<Permission>();
  for (const permission of before) if (!after.has(permission)) changed.add(permission);
  for (const permission of after) if (!before.has(permission)) changed.add(permission);
  return { ...next, changed, version: state.version + 1 };
}

function updateRole(state: RolesState, id: string, update: (role: Role) => Role): RolesState {
  return commit(state, { roles: state.roles.map((role) => (role.id === id ? update(role) : role)) });
}

function addCustomRole(state: RolesState, role: Pick<Role, "name" | "summary" | "grants">): RolesState {
  const id = `custom-${state.nextId}`;
  return commit(state, {
    roles: [...state.roles, { ...role, id, kind: "custom" }],
    activeId: id,
    nextId: state.nextId + 1,
  });
}

export function rolesReducer(state: RolesState, action: RolesAction): RolesState {
  const { roles } = state;

  switch (action.type) {
    case "select":
      return action.id === state.activeId || !findRole(roles, action.id) ? state : commit(state, { activeId: action.id });

    case "toggle": {
      const role = findRole(roles, action.id);
      // Inherited permissions are changed on the role that grants them.
      if (!role || role.locked || grantSource(roles, role.id, action.permission).kind === "inherited") return state;
      return updateRole(state, role.id, (item) => ({
        ...item,
        grants: item.grants.includes(action.permission)
          ? item.grants.filter((permission) => permission !== action.permission)
          : [...item.grants, action.permission],
      }));
    }

    case "set-resource": {
      const role = findRole(roles, action.id);
      if (!role || role.locked) return state;
      const group = permissionsOf(action.resource);
      const rest = role.grants.filter((permission) => !group.includes(permission));
      const own = action.granted ? group.filter((p) => grantSource(roles, role.id, p).kind !== "inherited") : [];
      return updateRole(state, role.id, (item) => ({ ...item, grants: [...rest, ...own] }));
    }

    case "create": {
      if (roleNameError(roles, action.name) || customRoleCount(roles) >= MAX_CUSTOM_ROLES) return state;
      const source = action.copyFrom ? findRole(roles, action.copyFrom) : undefined;
      return addCustomRole(state, {
        name: cleanRoleName(action.name),
        summary: source ? `Started from ${source.name}.` : "Started with no permissions.",
        grants: source ? [...effectivePermissions(roles, source.id)] : [],
      });
    }

    case "duplicate": {
      const source = findRole(roles, action.id);
      if (!source || customRoleCount(roles) >= MAX_CUSTOM_ROLES) return state;
      // A copy is flat: it owns everything the source could do, so every switch works.
      return addCustomRole(state, {
        name: copyName(roles, source.name),
        summary: `Independent copy of ${source.name}.`,
        grants: [...effectivePermissions(roles, source.id)],
      });
    }

    case "rename": {
      const role = findRole(roles, action.id);
      if (!role || role.kind !== "custom" || roleNameError(roles, action.name, role.id)) return state;
      return { ...state, roles: roles.map((item) => (item.id === role.id ? { ...item, name: cleanRoleName(action.name) } : item)) };
    }

    case "set-parent": {
      const role = findRole(roles, action.id);
      if (!role || role.kind !== "custom") return state;
      if (action.parent !== null && !possibleParents(roles).some((item) => item.id === action.parent)) return state;
      return updateRole(state, role.id, (item) => ({ ...item, inherits: action.parent ?? undefined }));
    }

    case "delete": {
      const role = findRole(roles, action.id);
      if (!role || role.kind !== "custom") return state;
      return commit(state, {
        roles: roles.filter((item) => item.id !== role.id),
        activeId: state.activeId === role.id ? FALLBACK_ROLE_ID : state.activeId,
      });
    }

    case "reset-role": {
      const original = findRole(DEFAULT_ROLES, action.id);
      return original && findRole(roles, action.id) ? updateRole(state, action.id, () => original) : state;
    }

    case "reset-all":
      return commit(state, {
        roles: DEFAULT_ROLES,
        activeId: findRole(DEFAULT_ROLES, state.activeId) ? state.activeId : INITIAL_ROLES_STATE.activeId,
      });
  }
}

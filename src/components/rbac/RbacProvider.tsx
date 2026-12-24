"use client";

import { createContext, useCallback, useContext, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { PERMISSION_INFO } from "@/data/rbac";
import { can as roleCan, resolveRole, type Permission, type Role } from "@/lib/rbac/policy";
import { INITIAL_ROLES_STATE, rolesReducer, type RolesAction } from "@/lib/rbac/roles";

/**
 * How the interface treats a permission the current role lacks:
 * - hide:    the control is not rendered at all
 * - disable: the control is shown, locked, with the missing permission named
 * - off:     no UI checks (a tampered client); only the mock API's check remains
 */
export type EnforcementMode = "hide" | "disable" | "off";

export interface Decision {
  id: number;
  /** Copied at decision time: the role may be renamed or deleted later. */
  roleName: string;
  permission: Permission;
  allowed: boolean;
  /** Where the request was stopped or let through. */
  enforcedBy: "ui" | "api";
}

export interface ApiResponse {
  status: 200 | 403;
  permission: Permission;
  blockedInUi: boolean;
}

interface RbacContextValue {
  roles: readonly Role[];
  /** The role the console is signed in as; also the role being edited. */
  role: Role;
  dispatch: Dispatch<RolesAction>;
  mode: EnforcementMode;
  setMode: (mode: EnforcementMode) => void;
  can: (permission: Permission) => boolean;
  /**
   * Runs an action behind a permission check, logging the decision. Returns
   * whether the action ran. With UI checks on, a denied control never calls
   * the API; with them off, the API check is what refuses it.
   */
  attempt: (permission: Permission, action?: () => void) => boolean;
  decisions: Decision[];
  lastResponse: ApiResponse | null;
  /** Permissions the active role gained or lost with the last change. */
  changed: ReadonlySet<Permission>;
  version: number;
  clearLog: () => void;
}

const RbacContext = createContext<RbacContextValue | null>(null);

const MAX_DECISIONS = 30;

export function RbacProvider({ children }: { children: ReactNode }) {
  const [state, dispatchRoles] = useReducer(rolesReducer, INITIAL_ROLES_STATE);
  const [mode, setMode] = useState<EnforcementMode>("disable");
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [lastResponse, setLastResponse] = useState<ApiResponse | null>(null);
  const nextId = useRef(1);
  const { roles, activeId, changed, version } = state;
  const role = resolveRole(roles, activeId);

  const dispatch = useCallback((action: RolesAction) => {
    dispatchRoles(action);
    // A response belongs to the role that made the request.
    if (action.type !== "toggle" && action.type !== "set-resource" && action.type !== "rename") setLastResponse(null);
  }, []);

  const attempt = useCallback(
    (permission: Permission, action?: () => void) => {
      const allowed = roleCan(roles, role.id, permission);
      const blockedInUi = !allowed && mode !== "off";
      const decision: Decision = {
        id: nextId.current++,
        roleName: role.name,
        permission,
        allowed,
        enforcedBy: blockedInUi ? "ui" : "api",
      };
      setDecisions((list) => [decision, ...list].slice(0, MAX_DECISIONS));
      setLastResponse({ status: allowed ? 200 : 403, permission, blockedInUi });
      if (allowed) action?.();
      return allowed;
    },
    [roles, role, mode],
  );

  const value = useMemo<RbacContextValue>(
    () => ({
      roles,
      role,
      dispatch,
      mode,
      setMode,
      can: (permission) => roleCan(roles, role.id, permission),
      attempt,
      decisions,
      lastResponse,
      changed,
      version,
      clearLog: () => {
        setDecisions([]);
        setLastResponse(null);
      },
    }),
    [roles, role, dispatch, mode, attempt, decisions, lastResponse, changed, version],
  );

  return <RbacContext.Provider value={value}>{children}</RbacContext.Provider>;
}

export function useRbac(): RbacContextValue {
  const context = useContext(RbacContext);
  if (!context) throw new Error("useRbac must be used inside <RbacProvider>");
  return context;
}

/**
 * Class that briefly highlights an element whose permission just changed for
 * the active role. Alternating names restart the animation on every change.
 */
export function useFlashClass(permission: Permission): string {
  const { changed, version } = useRbac();
  if (!changed.has(permission)) return "";
  return version % 2 === 0 ? "rbac-flash-a" : "rbac-flash-b";
}

/** Endpoint and plain-language message for a response, shared by the console and its status bar. */
export function describeResponse(response: ApiResponse, role: Role): string {
  const { label } = PERMISSION_INFO[response.permission];
  if (response.status === 200) return `${label}: allowed for ${role.name}.`;
  return response.blockedInUi
    ? `Blocked in the interface. ${role.name} doesn't include ${response.permission}, so no request was sent.`
    : `The UI let this through, but the API refused it: ${role.name} doesn't include ${response.permission}.`;
}

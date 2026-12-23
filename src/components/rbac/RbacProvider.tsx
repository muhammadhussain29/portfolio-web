"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { PERMISSION_INFO, PERSONAS } from "@/data/rbac";
import { can, effectivePermissions, type Permission, type RoleId } from "@/lib/rbac/policy";

/**
 * How the interface treats a permission the current role lacks:
 * - hide:    the control is not rendered at all
 * - disable: the control is shown, locked, with the missing permission named
 * - off:     no UI checks (a tampered client); only the mock API's check remains
 */
export type EnforcementMode = "hide" | "disable" | "off";

export interface Decision {
  id: number;
  time: string;
  role: RoleId;
  permission: Permission;
  allowed: boolean;
  /** Where the request was stopped or let through. */
  enforcedBy: "ui" | "api";
}

export interface ApiResponse {
  id: number;
  status: 200 | 403;
  endpoint: string;
  message: string;
  blockedInUi: boolean;
}

interface RbacContextValue {
  role: RoleId;
  setRole: (role: RoleId) => void;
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
  /** Permissions whose state changed with the last role switch. */
  changed: ReadonlySet<Permission>;
  /** Increments on every role switch; used to replay highlight animations. */
  roleVersion: number;
  clearLog: () => void;
}

const RbacContext = createContext<RbacContextValue | null>(null);

const MAX_DECISIONS = 30;

function timeNow(): string {
  return new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function RbacProvider({ children, initialRole = "manager" }: { children: ReactNode; initialRole?: RoleId }) {
  const [role, setRoleState] = useState<RoleId>(initialRole);
  const [mode, setMode] = useState<EnforcementMode>("disable");
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [lastResponse, setLastResponse] = useState<ApiResponse | null>(null);
  const [changed, setChanged] = useState<ReadonlySet<Permission>>(new Set());
  const [roleVersion, setRoleVersion] = useState(0);
  const nextId = useRef(1);

  const setRole = useCallback(
    (next: RoleId) => {
      if (next === role) return;
      const before = effectivePermissions(role);
      const after = effectivePermissions(next);
      const diff = new Set<Permission>();
      for (const permission of before) if (!after.has(permission)) diff.add(permission);
      for (const permission of after) if (!before.has(permission)) diff.add(permission);
      setChanged(diff);
      setRoleVersion((version) => version + 1);
      setRoleState(next);
      setLastResponse(null);
    },
    [role],
  );

  const attempt = useCallback(
    (permission: Permission, action?: () => void) => {
      const allowed = can(role, permission);
      const blockedInUi = !allowed && mode !== "off";
      const id = nextId.current++;
      const { endpoint, label } = PERMISSION_INFO[permission];

      setDecisions((list) =>
        [{ id, time: timeNow(), role, permission, allowed, enforcedBy: blockedInUi ? "ui" : "api" } as Decision].concat(list).slice(0, MAX_DECISIONS),
      );

      if (allowed) {
        setLastResponse({ id, status: 200, endpoint, message: `${label}: allowed for ${PERSONAS[role].name}.`, blockedInUi: false });
        action?.();
        return true;
      }

      setLastResponse({
        id,
        status: 403,
        endpoint,
        message: blockedInUi
          ? `Blocked in the interface. The ${role} role doesn't include ${permission}, so no request was sent.`
          : `The UI let this through, but the API refused it: the ${role} role doesn't include ${permission}.`,
        blockedInUi,
      });
      return false;
    },
    [role, mode],
  );

  const value = useMemo<RbacContextValue>(
    () => ({
      role,
      setRole,
      mode,
      setMode,
      can: (permission) => can(role, permission),
      attempt,
      decisions,
      lastResponse,
      changed,
      roleVersion,
      clearLog: () => {
        setDecisions([]);
        setLastResponse(null);
      },
    }),
    [role, setRole, mode, attempt, decisions, lastResponse, changed, roleVersion],
  );

  return <RbacContext.Provider value={value}>{children}</RbacContext.Provider>;
}

export function useRbac(): RbacContextValue {
  const context = useContext(RbacContext);
  if (!context) throw new Error("useRbac must be used inside <RbacProvider>");
  return context;
}

/**
 * Class that briefly highlights an element whose permission changed with the
 * last role switch. Alternating names restart the animation on every switch.
 */
export function useFlashClass(permission: Permission): string {
  const { changed, roleVersion } = useRbac();
  if (!changed.has(permission)) return "";
  return roleVersion % 2 === 0 ? "rbac-flash-a" : "rbac-flash-b";
}

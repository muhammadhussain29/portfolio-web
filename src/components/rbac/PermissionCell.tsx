"use client";

import { Check, Lock } from "lucide-react";
import type { ComponentProps } from "react";
import { PERMISSION_INFO } from "@/data/rbac";
import { descendantsOf, grantSource, type Permission, type Role } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { useFlashClass, useRbac } from "./RbacProvider";
import { tinyButton } from "./styles";

/** A grant is editable on this role unless the role is locked or the grant is inherited. */
export function isEditable(roles: readonly Role[], role: Role, permission: Permission): boolean {
  return !role.locked && grantSource(roles, role.id, permission).kind !== "inherited";
}

interface PermissionCellProps extends Omit<ComponentProps<"button">, "role"> {
  roleId: string;
  permission: Permission;
  /** Called on every activation, including on cells that can't be changed. */
  onInspect: () => void;
}

/**
 * One switch in the editor or the matrix. Filled: granted by this role. Soft:
 * inherited. Empty: denied. Cells that can't be changed stay focusable and
 * explain themselves instead of ignoring the click.
 */
export function PermissionCell({ roleId, permission, onInspect, className, ...rest }: PermissionCellProps) {
  const { roles, role: active, dispatch } = useRbac();
  const flash = useFlashClass(permission);
  const role = roles.find((item) => item.id === roleId);
  if (!role) return null;
  const source = grantSource(roles, role.id, permission);
  const granted = source.kind !== "none";
  const editable = isEditable(roles, role, permission);

  return (
    <button
      type="button"
      {...rest}
      aria-pressed={granted}
      aria-disabled={editable ? undefined : true}
      aria-label={`${role.name}, ${permission}: ${
        source.kind === "inherited" ? `allowed, inherited from ${source.from.name}` : granted ? "allowed" : "denied"
      }${role.locked ? ", locked" : ""}`}
      title={PERMISSION_INFO[permission].label}
      onClick={() => {
        onInspect();
        if (editable) dispatch({ type: "toggle", id: role.id, permission });
      }}
      className={cn(
        "relative inline-flex items-center justify-center rounded-lg border transition-[background-color,border-color,color,transform] duration-150",
        editable ? "cursor-pointer active:scale-95" : "cursor-help",
        source.kind === "direct" && "border-transparent bg-accent-2 text-white dark:text-[#04201d]",
        source.kind === "inherited" && "border-accent-2/30 bg-accent-2/12 text-accent-2",
        source.kind === "none" && "border-border bg-surface text-transparent hover:border-accent-2/60 hover:text-muted",
        role.id === active.id && flash,
        className,
      )}
    >
      {role.locked ? <Lock aria-hidden className="size-3.5" /> : <Check aria-hidden className="size-4" />}
    </button>
  );
}

/** Says what a permission does, why the role has it (or not), and what a change would affect. */
export function PermissionDetail({ roleId, permission }: { roleId: string; permission: Permission }) {
  const { roles, dispatch } = useRbac();
  const role = roles.find((item) => item.id === roleId);
  if (!role) return null;
  const source = grantSource(roles, role.id, permission);
  const affected = descendantsOf(roles, role.id);
  const info = PERMISSION_INFO[permission];

  return (
    <div className="text-sm">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-medium text-foreground">{info.label}</span>
        <code className="font-mono text-xs break-all text-muted">{info.endpoint}</code>
      </p>
      <p className="mt-1 leading-relaxed text-muted" aria-live="polite">
        {role.locked ? (
          `${role.name} is locked so the workspace always has one role that can undo a mistake. Duplicate it to experiment.`
        ) : source.kind === "inherited" ? (
          `${role.name} gets this from ${source.from.name}. Change it on ${source.from.name}, or duplicate ${role.name} for an independent copy.`
        ) : (
          <>
            {source.kind === "direct" ? `Granted by ${role.name}.` : `Denied: ${role.name} doesn't grant it.`}
            {affected.length ? ` A change here also reaches ${affected.map((item) => item.name).join(", ")}.` : ""}
          </>
        )}
      </p>
      {!role.locked && source.kind === "inherited" ? (
        <button type="button" onClick={() => dispatch({ type: "select", id: source.from.id })} className={`${tinyButton} mt-2`}>
          Edit {source.from.name}
        </button>
      ) : null}
    </div>
  );
}

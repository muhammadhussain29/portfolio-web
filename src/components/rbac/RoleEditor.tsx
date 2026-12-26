"use client";

import { Copy, Info, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { ACTION_LABELS, RESOURCE_LABELS } from "@/data/rbac";
import {
  ACTIONS,
  FALLBACK_ROLE_ID,
  RESOURCES,
  can,
  permissionFor,
  permissionsOf,
  resolveRole,
  roleChain,
  unreachableResources,
  type Permission,
  type Role,
} from "@/lib/rbac/policy";
import { MAX_CUSTOM_ROLES, ROLE_NAME_LIMITS, customRoleCount, isModified, possibleParents, roleNameError } from "@/lib/rbac/roles";
import { useGridNavigation } from "@/hooks/useGridNavigation";
import { cn } from "@/utils/cn";
import { PermissionCell, PermissionDetail, isEditable } from "./PermissionCell";
import { useRbac } from "./RbacProvider";
import { dangerButton, fieldClass, smallButton } from "./styles";

const CELL_KEYS = RESOURCES.flatMap((resource) => permissionsOf(resource)).sort((a, b) => {
  const order = (permission: Permission) => {
    const [resource, action] = permission.split(":");
    return RESOURCES.findIndex((r) => r === resource) * 10 + ACTIONS.findIndex((a) => a === action);
  };
  return order(a) - order(b);
});

function RenameForm({ role, onClose }: { role: Role; onClose: () => void }) {
  const { roles, dispatch } = useRbac();
  const [name, setName] = useState(role.name);
  const id = useId();
  const error = roleNameError(roles, name, role.id);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (error) return;
    dispatch({ type: "rename", id: role.id, name });
    onClose();
  };

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      noValidate
    >
      <label htmlFor={id} className="sr-only">
        New name for {role.name}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          autoFocus
          value={name}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setName(event.target.value)}
          maxLength={ROLE_NAME_LIMITS.max}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(fieldClass, "min-w-0 flex-1 font-semibold")}
        />
        <button type="submit" disabled={Boolean(error)} className={smallButton}>
          Save name
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-rose-700 dark:text-rose-400">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function RoleHeader({ role }: { role: Role }) {
  const { roles, dispatch } = useRbac();
  const [panel, setPanel] = useState<"rename" | "delete" | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const parentId = useId();
  const custom = role.kind === "custom";
  const full = customRoleCount(roles) >= MAX_CUSTOM_ROLES;
  const chain = roleChain(roles, role.id).slice(1);

  const close = () => {
    setPanel(null);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  return (
    <div className="border-b border-border p-3 sm:p-4">
      <p className="text-xs text-muted">
        {custom ? "Custom role" : role.locked ? "Predefined role, locked" : "Predefined role"}. {role.summary}
      </p>
      {panel === "rename" ? (
        <div className="mt-1.5">
          <RenameForm role={role} onClose={close} />
        </div>
      ) : (
        <h3 ref={headingRef} tabIndex={-1} className="mt-0.5 text-lg font-semibold tracking-tight break-words text-foreground outline-none">
          {role.name}
        </h3>
      )}

      {custom ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor={parentId} className="text-muted">
            Inherits from
          </label>
          <select
            id={parentId}
            value={role.inherits ?? ""}
            onChange={(event) => dispatch({ type: "set-parent", id: role.id, parent: event.target.value || null })}
            className={fieldClass}
          >
            <option value="">Nothing</option>
            {possibleParents(roles).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="mt-0.5 text-sm text-muted">
          {chain.length ? `Inherits ${chain.map((item) => item.name).join(", then ")}.` : "Inherits nothing. Every permission here is its own."}
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={full}
          title={full ? `Up to ${MAX_CUSTOM_ROLES} custom roles` : undefined}
          onClick={() => {
            dispatch({ type: "duplicate", id: role.id });
            setPanel(null);
          }}
          className={smallButton}
        >
          <Copy aria-hidden className="size-3.5" />
          Duplicate
        </button>
        {custom ? (
          <>
            <button type="button" onClick={() => setPanel(panel === "rename" ? null : "rename")} aria-expanded={panel === "rename"} className={smallButton}>
              <Pencil aria-hidden className="size-3.5" />
              Rename
            </button>
            <button
              type="button"
              onClick={() => setPanel(panel === "delete" ? null : "delete")}
              aria-expanded={panel === "delete"}
              className={dangerButton}
            >
              <Trash2 aria-hidden className="size-3.5" />
              Delete
            </button>
          </>
        ) : null}
        {isModified(role) ? (
          <button type="button" onClick={() => dispatch({ type: "reset-role", id: role.id })} className={smallButton}>
            <RotateCcw aria-hidden className="size-3.5" />
            Reset to default
          </button>
        ) : null}
      </div>

      {panel === "delete" ? (
        <div role="group" aria-label={`Delete ${role.name}`} className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-3 text-sm">
          <p className="text-muted-foreground">
            Delete {role.name}? Anyone holding it falls back to {resolveRole(roles, FALLBACK_ROLE_ID).name}, the role with the least access.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => {
                dispatch({ type: "delete", id: role.id });
                close();
              }}
              className="inline-flex h-9 items-center rounded-lg bg-rose-700 px-3 text-sm font-medium text-white transition-colors hover:bg-rose-800"
            >
              Delete role
            </button>
            <button type="button" onClick={close} className={smallButton}>
              Keep it
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Edits the active role: resources down the side, actions across, one switch per permission. */
export function RoleEditor() {
  const { roles, role, dispatch } = useRbac();
  const [inspected, setInspected] = useState<Permission>("users:manage");
  const grid = useGridNavigation(CELL_KEYS);
  const unreachable = unreachableResources(roles, role.id);

  return (
    <section aria-label="Role editor" className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface">
      <RoleHeader key={role.id} role={role} />

      <div className="p-3 sm:p-4" onKeyDown={grid.onKeyDown}>
        <div aria-hidden className="mb-1 hidden grid-cols-[minmax(0,1fr)_repeat(6,2.5rem)] gap-1 text-center text-[0.68rem] text-muted sm:grid">
          <span />
          {ACTIONS.map((action) => (
            <span key={action}>{ACTION_LABELS[action]}</span>
          ))}
        </div>
        <div className="grid gap-2 sm:gap-1">
          {RESOURCES.map((resource, row) => {
            const group = permissionsOf(resource);
            const editable = group.filter((permission) => isEditable(roles, role, permission));
            const allOn = editable.length > 0 && editable.every((permission) => can(roles, role.id, permission));
            return (
              <div
                key={resource}
                role="group"
                aria-label={RESOURCE_LABELS[resource]}
                className="grid grid-cols-6 items-center gap-1 sm:grid-cols-[minmax(0,1fr)_repeat(6,2.5rem)]"
              >
                <div className="col-span-6 flex items-center justify-between gap-2 sm:col-span-1">
                  <span className="text-sm font-medium text-foreground">{RESOURCE_LABELS[resource]}</span>
                  {editable.length ? (
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "set-resource", id: role.id, resource, granted: !allOn })}
                      className="min-h-6 pointer-coarse:-my-2 pointer-coarse:min-h-9 rounded text-xs text-muted underline-offset-2 hover:text-foreground hover:underline sm:mr-1.5"
                    >
                      {allOn ? "Clear" : "All"}
                      <span className="sr-only"> {RESOURCE_LABELS[resource]} permissions</span>
                    </button>
                  ) : null}
                </div>
                {ACTIONS.map((action, col) => {
                  const permission = permissionFor(resource, action);
                  return (
                    <div key={action} className="flex flex-col items-center gap-0.5">
                      {permission ? (
                        <PermissionCell
                          roleId={role.id}
                          permission={permission}
                          onInspect={() => setInspected(permission)}
                          className="h-10 w-full sm:h-8 sm:pointer-coarse:h-10"
                          {...grid.cellProps(permission, row, col)}
                        />
                      ) : (
                        <span aria-hidden title="Doesn't apply" className="flex h-10 w-full items-center justify-center text-xs text-border-strong sm:h-8 sm:pointer-coarse:h-10">
                          –
                        </span>
                      )}
                      <span aria-hidden className={cn("text-[0.62rem] sm:hidden", permission ? "text-muted" : "invisible")}>
                        {ACTION_LABELS[action]}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded bg-accent-2" /> Granted here
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded border border-accent-2/30 bg-accent-2/12" /> Inherited
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded border border-border-strong" /> Denied
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden>–</span> Doesn&apos;t apply
          </li>
        </ul>
      </div>

      <div className="mt-auto min-h-20 rounded-b-2xl border-t border-border bg-surface-muted/50 p-3 sm:px-4">
        <PermissionDetail roleId={role.id} permission={inspected} />
        {unreachable.length ? (
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span>
              {role.name} can act on {unreachable.map((resource) => RESOURCE_LABELS[resource]).join(", ")} but can&apos;t read it, so those
              pages never open and the other permissions there are out of reach.
            </span>
          </p>
        ) : null}
      </div>
    </section>
  );
}

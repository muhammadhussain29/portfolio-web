"use client";

import { Lock, Plus, RotateCcw } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { PERMISSIONS, effectivePermissions } from "@/lib/rbac/policy";
import { MAX_CUSTOM_ROLES, ROLE_NAME_LIMITS, cleanRoleName, customRoleCount, isModified, roleNameError } from "@/lib/rbac/roles";
import { cn } from "@/utils/cn";
import { useRbac } from "./RbacProvider";
import { fieldClass, smallButton } from "./styles";

function CreateRoleForm({ onClose }: { onClose: () => void }) {
  const { roles, dispatch } = useRbac();
  const [name, setName] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const id = useId();
  const error = submitted ? roleNameError(roles, name) : null;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (roleNameError(roles, name)) return;
    dispatch({ type: "create", name: cleanRoleName(name), ...(copyFrom ? { copyFrom } : {}) });
    onClose();
  };

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      noValidate
      className="mt-3 grid grid-cols-1 gap-3 rounded-2xl border border-accent/30 bg-accent-soft p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start"
    >
      <div>
        <label htmlFor={`${id}-name`} className="text-xs font-medium text-foreground">
          Role name
        </label>
        <input
          id={`${id}-name`}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={ROLE_NAME_LIMITS.max}
          autoComplete="off"
          placeholder="Support agent"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(fieldClass, "mt-1 w-full")}
        />
        {error ? (
          <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-rose-700 dark:text-rose-400">
            {error}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor={`${id}-copy`} className="text-xs font-medium text-foreground">
          Start from
        </label>
        <select
          id={`${id}-copy`}
          value={copyFrom}
          onChange={(event) => setCopyFrom(event.target.value)}
          className={cn(fieldClass, "mt-1 w-full")}
        >
          <option value="">No permissions</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}&apos;s permissions
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2 sm:pt-5">
        <button
          type="submit"
          className="inline-flex h-9 items-center rounded-lg bg-foreground px-3.5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          Create role
        </button>
        <button type="button" onClick={onClose} className={smallButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Role picker: native radios, so arrow keys move between roles. Selecting signs the console in as that role. */
export function RoleList() {
  const { roles, role: active, dispatch } = useRbac();
  const [creating, setCreating] = useState(false);
  const createRef = useRef<HTMLButtonElement>(null);
  const full = customRoleCount(roles) >= MAX_CUSTOM_ROLES;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground" id="rbac-roles-title">
            Roles
          </h3>
          <p className="mt-0.5 text-sm text-muted">Pick one to sign in as it. The editor and console below follow.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => dispatch({ type: "reset-all" })} className={smallButton}>
            <RotateCcw aria-hidden className="size-3.5" />
            Reset all roles
          </button>
          <button
            ref={createRef}
            type="button"
            aria-expanded={creating}
            disabled={full}
            title={full ? `Up to ${MAX_CUSTOM_ROLES} custom roles. Delete one to add another.` : undefined}
            onClick={() => setCreating((open) => !open)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus aria-hidden className="size-4" />
            New role
          </button>
        </div>
      </div>

      {creating && !full ? (
        <CreateRoleForm
          onClose={() => {
            setCreating(false);
            createRef.current?.focus();
          }}
        />
      ) : null}
      {full ? (
        <p className="mt-2 text-xs text-muted">You have {MAX_CUSTOM_ROLES} custom roles, the most this demo keeps. Delete one to add another.</p>
      ) : null}

      <div role="radiogroup" aria-labelledby="rbac-roles-title" className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {roles.map((role) => {
          const checked = role.id === active.id;
          const count = effectivePermissions(roles, role.id).size;
          return (
            <label
              key={role.id}
              className={cn(
                "relative flex cursor-pointer flex-col rounded-2xl border p-3 transition-[border-color,background-color] duration-200 sm:p-3.5",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                checked ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name="rbac-role"
                value={role.id}
                checked={checked}
                onChange={() => dispatch({ type: "select", id: role.id })}
                className="sr-only"
              />
              <span className="flex items-center gap-1.5">
                <span className="min-w-0 truncate text-sm font-semibold text-foreground">{role.name}</span>
                {role.locked ? <Lock aria-hidden className="size-3 shrink-0 text-muted" /> : null}
                {role.kind === "custom" ? (
                  <span className="ml-auto shrink-0 rounded-full border border-accent/25 px-1.5 text-[0.65rem] text-accent">custom</span>
                ) : isModified(role) ? (
                  <span className="ml-auto shrink-0 rounded-full border border-border-strong px-1.5 text-[0.65rem] text-muted">edited</span>
                ) : null}
              </span>
              <span className="mt-1 hidden text-xs leading-relaxed text-muted sm:block">{role.summary}</span>
              <span className="mt-auto pt-2.5">
                <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-surface-muted">
                  <span
                    className="block h-full origin-left rounded-full bg-accent-2 transition-transform duration-300"
                    style={{ transform: `scaleX(${count / PERMISSIONS.length})` }}
                  />
                </span>
                <span className="mt-1.5 block text-xs text-muted-foreground tabular-nums">
                  {count} of {PERMISSIONS.length}
                  <span className="sr-only"> permissions{role.locked ? ", locked role" : ""}</span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

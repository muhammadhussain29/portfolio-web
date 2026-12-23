"use client";

import { Check, X } from "lucide-react";
import { PERMISSION_INFO, RESOURCE_LABELS } from "@/data/rbac";
import { PERMISSIONS, RESOURCES, ROLES, grantSource, resourceOf, roleChain, type Permission } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { useFlashClass, useRbac } from "./RbacProvider";

/** The selected role's definition, written the way it would live in code. */
export function PolicyCode() {
  const { role } = useRbac();
  const definition = ROLES[role];
  const chain = roleChain(role);
  const inheritedCount = chain.slice(1).reduce((total, item) => total + item.grants.length, 0);

  return (
    <section aria-labelledby="rbac-policy-title" className="overflow-hidden rounded-2xl border border-white/10 bg-code">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <h3 id="rbac-policy-title" className="font-mono text-xs text-zinc-300">
          policy/roles.ts
        </h3>
        <span className="font-mono text-[0.7rem] text-zinc-400">
          {definition.grants.length} own{inheritedCount ? `, ${inheritedCount} inherited` : ""}
        </span>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[0.78rem] leading-relaxed text-zinc-200">
        <code>
          <span className="text-violet-300">export const</span> <span className="text-sky-300">{role}</span>
          <span className="text-zinc-400">: </span>
          <span className="text-teal-300">Role</span>
          <span className="text-zinc-400"> = {"{"}</span>
          {"\n"}
          {definition.inherits ? (
            <>
              {"  "}inherits<span className="text-zinc-400">: </span>
              <span className="text-amber-200">&quot;{definition.inherits}&quot;</span>
              <span className="text-zinc-400">,</span>
              {"\n"}
            </>
          ) : null}
          {"  "}grants<span className="text-zinc-400">: [</span>
          {"\n"}
          {definition.grants.map((permission) => (
            <span key={permission}>
              {"    "}
              <span className="text-amber-200">&quot;{permission}&quot;</span>
              <span className="text-zinc-400">,</span>
              {"\n"}
            </span>
          ))}
          {"  "}
          <span className="text-zinc-400">],</span>
          {"\n"}
          <span className="text-zinc-400">{"};"}</span>
          {"\n\n"}
          <span className="text-zinc-400">{"// Not granted or inherited? Denied."}</span>
        </code>
      </pre>
    </section>
  );
}

function PermissionRow({ permission }: { permission: Permission }) {
  const { role, can } = useRbac();
  const flash = useFlashClass(permission);
  const allowed = can(permission);
  const source = grantSource(role, permission);

  return (
    <li className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", flash)}>
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-md",
          allowed ? "bg-accent-2/15 text-accent-2" : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
        )}
      >
        {allowed ? <Check aria-hidden className="size-3.5" /> : <X aria-hidden className="size-3.5" />}
        <span className="sr-only">{allowed ? "Allowed:" : "Denied:"}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate font-mono text-xs", allowed ? "text-foreground" : "text-muted")}>{permission}</span>
        <span className="block truncate text-[0.7rem] text-muted">{PERMISSION_INFO[permission].label}</span>
      </span>
      {source.kind === "inherited" ? (
        <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[0.65rem] text-muted">
          from {ROLES[source.from].label}
        </span>
      ) : null}
    </li>
  );
}

/** Allowed and denied permissions for the selected role, grouped by resource. */
export function EffectivePermissions() {
  const { role, can } = useRbac();
  const allowedCount = PERMISSIONS.filter((permission) => can(permission)).length;

  return (
    <section aria-labelledby="rbac-effective-title" className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="rbac-effective-title" className="text-sm font-semibold text-foreground">
          Effective permissions
        </h3>
        <p className="text-xs text-muted">
          <span className="font-medium text-foreground">{allowedCount}</span> allowed,{" "}
          <span className="font-medium text-foreground">{PERMISSIONS.length - allowedCount}</span> denied
        </p>
      </div>
      <p className="sr-only" aria-live="polite">
        {ROLES[role].label} has {allowedCount} of {PERMISSIONS.length} permissions.
      </p>
      <div className="mt-3 space-y-3">
        {RESOURCES.map((resource) => (
          <div key={resource}>
            <h4 className="px-2 text-[0.7rem] font-medium text-muted">{RESOURCE_LABELS[resource]}</h4>
            <ul className="mt-1">
              {PERMISSIONS.filter((permission) => resourceOf(permission) === resource).map((permission) => (
                <PermissionRow key={permission} permission={permission} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Every authorization decision made in this session, newest first. */
export function DecisionLog() {
  const { decisions } = useRbac();

  return (
    <section aria-labelledby="rbac-log-title" className="rounded-2xl border border-border bg-surface p-4">
      <h3 id="rbac-log-title" className="text-sm font-semibold text-foreground">
        Access decisions
      </h3>
      {decisions.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Nothing checked yet. Try an action the current role can&apos;t perform.
        </p>
      ) : (
        <ol className="relative mt-2 max-h-64 space-y-1 overflow-y-auto pr-1" tabIndex={0} aria-label="Decision history">
          {decisions.map((decision) => (
            <li key={decision.id} className="flex items-center gap-2 rounded-md py-1 text-xs">
              <span
                className={cn(
                  "w-12 shrink-0 rounded px-1 py-0.5 text-center font-mono text-[0.65rem] font-semibold",
                  decision.allowed ? "bg-accent-2/10 text-accent-2" : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
                )}
              >
                {decision.allowed ? "ALLOW" : "DENY"}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground">{decision.permission}</span>
              <span className="shrink-0 text-[0.65rem] text-muted">
                {ROLES[decision.role].label}, {decision.enforcedBy === "ui" ? "UI" : "API"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

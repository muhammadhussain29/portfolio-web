"use client";

import { roleChain } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { useRbac } from "./RbacProvider";

/** The selected role's definition, written the way it would live in code. */
export function PolicyCode() {
  const { roles, role } = useRbac();
  const inherited = new Set(
    roleChain(roles, role.id)
      .slice(1)
      .flatMap((item) => item.grants),
  );

  return (
    <section aria-labelledby="rbac-policy-title" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-code">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <h3 id="rbac-policy-title" className="font-mono text-xs text-zinc-300">
          policy/{role.id}.json
        </h3>
        <span className="font-mono text-[0.7rem] text-zinc-400">
          {role.grants.length} own{inherited.size ? `, ${inherited.size} inherited` : ""}
        </span>
      </div>
      <pre
        tabIndex={0}
        aria-label={`Policy for ${role.name}`}
        className="max-h-72 flex-1 overflow-auto px-4 py-3.5 font-mono text-[0.78rem] leading-relaxed text-zinc-300"
      >
        <code>
          {"{\n  "}
          <span className="text-sky-300">&quot;name&quot;</span>: <span className="text-amber-200">{JSON.stringify(role.name)}</span>
          {",\n  "}
          <span className="text-sky-300">&quot;inherits&quot;</span>:{" "}
          <span className="text-amber-200">{role.inherits ? JSON.stringify(role.inherits) : "null"}</span>
          {",\n  "}
          <span className="text-sky-300">&quot;grants&quot;</span>: [
          {role.grants.map((permission, index) => (
            <span key={permission}>
              {"\n    "}
              <span className="text-amber-200">&quot;{permission}&quot;</span>
              {index < role.grants.length - 1 ? "," : "\n  "}
            </span>
          ))}
          {"]\n}"}
        </code>
      </pre>
    </section>
  );
}

/** Every authorization decision made in this session, newest first. */
export function DecisionLog() {
  const { decisions } = useRbac();

  return (
    <section aria-labelledby="rbac-log-title" className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-4">
      <h3 id="rbac-log-title" className="text-sm font-semibold text-foreground">
        Access decisions
      </h3>
      {decisions.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Nothing checked yet. Use the console: every click is checked against the policy and recorded here.
        </p>
      ) : (
        <ol className="relative mt-2 max-h-64 space-y-1 overflow-y-auto pr-1" tabIndex={0} aria-label="Decision history">
          {decisions.map((decision) => (
            <li key={decision.id} className="flex items-center gap-2 py-1 text-xs">
              <span
                className={cn(
                  "w-12 shrink-0 rounded px-1 py-0.5 text-center font-mono text-[0.65rem] font-semibold",
                  decision.allowed ? "bg-accent-2/10 text-accent-2" : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
                )}
              >
                {decision.allowed ? "ALLOW" : "DENY"}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground">{decision.permission}</span>
              <span className="max-w-[45%] shrink-0 truncate text-[0.7rem] text-muted">
                {decision.roleName}, {decision.enforcedBy === "ui" ? "UI" : "API"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

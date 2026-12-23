"use client";

import { Check, Minus } from "lucide-react";
import { PERMISSION_INFO, RESOURCE_LABELS } from "@/data/rbac";
import { PERMISSIONS, RESOURCES, ROLE_IDS, ROLES, grantSource, resourceOf } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { useRbac } from "./RbacProvider";

/** Every permission against every role; the selected role's column is highlighted. */
export function PermissionMatrix() {
  const { role } = useRbac();

  return (
    <div role="region" aria-labelledby="rbac-matrix-title" tabIndex={0} className="relative overflow-x-auto rounded-3xl border border-border bg-surface card-shadow focus-visible:outline-none">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="px-5 pt-5 pb-3 text-left">
          <span id="rbac-matrix-title" className="block text-base font-semibold text-foreground">
            The whole policy at a glance
          </span>
          <span className="mt-1 block text-sm text-muted">
            A filled check is granted by the role itself; a soft check is inherited from the role before it.
          </span>
        </caption>
        <thead>
          <tr className="border-y border-border text-xs text-muted">
            <th scope="col" className="px-5 py-3 font-medium">
              Permission
            </th>
            {ROLE_IDS.map((id) => (
              <th
                key={id}
                scope="col"
                aria-current={id === role ? "true" : undefined}
                className={cn(
                  "w-28 px-3 py-3 text-center font-medium transition-colors duration-300",
                  id === role && "bg-accent-soft text-accent",
                )}
              >
                {ROLES[id].label}
              </th>
            ))}
          </tr>
        </thead>
        {RESOURCES.map((resource) => (
          <tbody key={resource}>
            <tr>
              <th scope="colgroup" colSpan={4} className="bg-surface-muted/50 px-5 py-1.5 text-xs font-medium text-muted-foreground">
                {RESOURCE_LABELS[resource]}
              </th>
            </tr>
            {PERMISSIONS.filter((permission) => resourceOf(permission) === resource).map((permission) => (
              <tr key={permission} className="border-t border-border">
                <th scope="row" className="px-5 py-2.5 font-normal">
                  <span className="block font-mono text-xs text-foreground">{permission}</span>
                  <span className="block text-xs text-muted">{PERMISSION_INFO[permission].label}</span>
                </th>
                {ROLE_IDS.map((id) => {
                  const source = grantSource(id, permission);
                  return (
                    <td
                      key={id}
                      className={cn("px-3 py-2.5 text-center transition-colors duration-300", id === role && "bg-accent-soft")}
                    >
                      {source.kind === "none" ? (
                        <Minus aria-hidden className="mx-auto size-4 text-border-strong" />
                      ) : (
                        <span
                          aria-hidden
                          className={cn(
                            "mx-auto flex size-6 items-center justify-center rounded-full",
                            source.kind === "direct" ? "bg-accent-2 text-white dark:text-[#04201d]" : "bg-accent-2/15 text-accent-2",
                          )}
                        >
                          <Check className="size-3.5" />
                        </span>
                      )}
                      <span className="sr-only">
                        {source.kind === "none"
                          ? "Denied"
                          : source.kind === "direct"
                            ? "Granted"
                            : `Inherited from ${ROLES[source.from].label}`}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

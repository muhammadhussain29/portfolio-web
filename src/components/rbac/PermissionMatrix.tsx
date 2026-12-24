"use client";

import { useMemo, useState } from "react";
import { PERMISSION_INFO, RESOURCE_LABELS } from "@/data/rbac";
import { RESOURCES, permissionsOf, type Permission, type Resource } from "@/lib/rbac/policy";
import { useGridNavigation } from "@/hooks/useGridNavigation";
import { cn } from "@/utils/cn";
import { PermissionCell, PermissionDetail } from "./PermissionCell";
import { useRbac } from "./RbacProvider";

/** Every permission against every role, editable in place. */
export function PermissionMatrix() {
  const { roles, role: active, dispatch } = useRbac();
  const [filter, setFilter] = useState<Resource | "all">("all");
  const [inspected, setInspected] = useState<{ roleId: string; permission: Permission } | null>(null);
  const resources = useMemo(() => (filter === "all" ? [...RESOURCES] : [filter]), [filter]);
  const rows = useMemo(() => resources.flatMap((resource) => permissionsOf(resource)), [resources]);
  const keys = useMemo(() => rows.flatMap((permission) => roles.map((role) => `${permission}|${role.id}`)), [rows, roles]);
  const grid = useGridNavigation(keys);
  const showDetail = inspected && roles.some((role) => role.id === inspected.roleId);

  return (
    <section aria-labelledby="rbac-matrix-title" className="overflow-hidden rounded-3xl border border-border bg-surface card-shadow">
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div>
          <h3 id="rbac-matrix-title" className="text-base font-semibold text-foreground">
            Permission matrix
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            All {roles.length} roles side by side. Click a cell to grant or revoke it, or a role name to sign in as that role.
          </p>
        </div>
        <div role="group" aria-label="Filter by resource" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
          {(["all", ...RESOURCES] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={cn(
                "h-8 shrink-0 rounded-full border px-3 text-xs font-medium transition-colors",
                filter === item
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {item === "all" ? "All" : RESOURCE_LABELS[item]}
            </button>
          ))}
        </div>
      </div>

      <div
        role="region"
        aria-labelledby="rbac-matrix-title"
        tabIndex={0}
        onKeyDown={grid.onKeyDown}
        className="relative max-h-[34rem] overflow-auto border-y border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">Permissions by role. Use the arrow keys to move between cells.</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 min-w-36 border-r border-b border-border bg-surface px-4 py-3 text-xs font-medium text-muted sm:min-w-56 sm:px-5">
                Permission
              </th>
              {roles.map((role) => (
                <th
                  key={role.id}
                  scope="col"
                  className={cn("sticky top-0 z-10 min-w-[5.5rem] border-b border-border bg-surface p-1.5 text-center align-bottom")}
                >
                  <button
                    type="button"
                    aria-pressed={role.id === active.id}
                    onClick={() => dispatch({ type: "select", id: role.id })}
                    className={cn(
                      "w-full rounded-lg px-1.5 py-1.5 text-xs font-medium break-words transition-colors",
                      role.id === active.id ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
                    )}
                  >
                    {role.name}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          {resources.map((resource) => (
            <tbody key={resource}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={roles.length + 1}
                  className="border-b border-border bg-surface-muted px-4 py-1.5 text-xs font-medium text-muted-foreground sm:px-5"
                >
                  <span className="sticky left-4 sm:left-5">{RESOURCE_LABELS[resource]}</span>
                </th>
              </tr>
              {permissionsOf(resource).map((permission) => (
                <tr key={permission}>
                  <th scope="row" className="sticky left-0 z-10 border-r border-b border-border bg-surface px-4 py-2 font-normal sm:px-5">
                    <span className="block font-mono text-xs text-foreground">{permission}</span>
                    <span className="hidden text-xs text-muted sm:block">{PERMISSION_INFO[permission].label}</span>
                  </th>
                  {roles.map((role, col) => (
                    <td
                      key={role.id}
                      className={cn("border-b border-border p-1.5 text-center transition-colors duration-300", role.id === active.id && "bg-accent-soft")}
                    >
                      <PermissionCell
                        roleId={role.id}
                        permission={permission}
                        onInspect={() => setInspected({ roleId: role.id, permission })}
                        className="size-9"
                        {...grid.cellProps(`${permission}|${role.id}`, rows.indexOf(permission), col)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>

      <div className="min-h-20 bg-surface-muted/50 p-4 sm:px-5">
        {showDetail ? (
          <PermissionDetail roleId={inspected.roleId} permission={inspected.permission} />
        ) : (
          <p className="text-sm text-muted">
            Solid cells are granted by the role itself, soft cells are inherited, empty cells are denied. Select any cell to see why.
          </p>
        )}
      </div>
    </section>
  );
}

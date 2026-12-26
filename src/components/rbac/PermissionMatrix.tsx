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
    <section aria-labelledby="rbac-matrix-title" >
      <div className="flex flex-col gap-2.5 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 id="rbac-matrix-title" className="sr-only">
            Permission matrix
          </h3>
          <p className="text-sm text-muted">Click a cell to grant or revoke it, or a role name to sign in as that role.</p>
        </div>
        <div role="group" aria-label="Filter by resource" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
          {(["all", ...RESOURCES] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={cn(
                "h-7 shrink-0 rounded-full border px-2.5 pointer-coarse:h-9 text-xs font-medium transition-colors",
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
        className="relative max-h-[27rem] overflow-auto border-y border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">Permissions by role. Use the arrow keys to move between cells.</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 min-w-36 border-r border-b border-border bg-surface px-3 py-2 text-xs font-medium text-muted sm:min-w-64 sm:px-4">
                Permission
              </th>
              {roles.map((role) => (
                <th
                  key={role.id}
                  scope="col"
                  className={cn("sticky top-0 z-10 min-w-[5rem] border-b border-border bg-surface p-1 text-center align-bottom")}
                >
                  <button
                    type="button"
                    aria-pressed={role.id === active.id}
                    onClick={() => dispatch({ type: "select", id: role.id })}
                    className={cn(
                      "w-full rounded-md px-1 py-1 text-xs font-medium break-words transition-colors",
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
                  className="border-b border-border bg-surface-muted px-3 py-1 text-xs font-medium text-muted-foreground sm:px-4"
                >
                  <span className="sticky left-3 sm:left-4">{RESOURCE_LABELS[resource]}</span>
                </th>
              </tr>
              {permissionsOf(resource).map((permission) => (
                <tr key={permission}>
                  <th scope="row" className="sticky left-0 z-10 border-r border-b border-border bg-surface px-3 py-1 font-normal sm:px-4">
                    <span className="block font-mono text-xs text-foreground">{permission}</span>
                    <span className="hidden text-xs leading-tight text-muted sm:block">{PERMISSION_INFO[permission].label}</span>
                  </th>
                  {roles.map((role, col) => (
                    <td
                      key={role.id}
                      className={cn("border-b border-border px-1 py-0.5 text-center transition-colors duration-300", role.id === active.id && "bg-accent-soft")}
                    >
                      <PermissionCell
                        roleId={role.id}
                        permission={permission}
                        onInspect={() => setInspected({ roleId: role.id, permission })}
                        className="h-7 w-9 pointer-coarse:h-9"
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

      <div className="min-h-14 bg-surface-muted/50 px-3 py-3 sm:px-4">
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

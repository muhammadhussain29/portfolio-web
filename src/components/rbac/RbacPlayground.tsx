"use client";

import { ModeSwitcher, RoleSwitcher } from "./Controls";
import { DecisionLog, EffectivePermissions, PolicyCode } from "./Inspector";
import { MockConsole } from "./MockConsole";
import { PermissionMatrix } from "./PermissionMatrix";
import { RbacProvider } from "./RbacProvider";

/**
 * Interactive RBAC demo: pick a role and a UI enforcement mode, then use the
 * mock billing console. One policy (src/lib/rbac/policy.ts) drives the
 * console, the inspector and the matrix. Runs entirely in the browser.
 */
export function RbacPlayground() {
  return (
    <RbacProvider>
      <section aria-labelledby="rbac-playground-title" className="flex flex-col gap-6">
        <h2 id="rbac-playground-title" className="sr-only">
          Playground
        </h2>
        <div className="grid grid-cols-1 gap-6 rounded-3xl border border-border bg-surface/80 p-5 card-shadow backdrop-blur-xl sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-10">
          <RoleSwitcher />
          <ModeSwitcher />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <MockConsole />
          <aside aria-label="Policy inspector" className="flex flex-col gap-4">
            <PolicyCode />
            <DecisionLog />
          </aside>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <EffectivePermissions />
          <PermissionMatrix />
        </div>
      </section>
    </RbacProvider>
  );
}

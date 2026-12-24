"use client";

import { DecisionLog, PolicyCode } from "./Inspector";
import { MockConsole } from "./MockConsole";
import { PermissionMatrix } from "./PermissionMatrix";
import { RbacProvider } from "./RbacProvider";
import { RoleEditor } from "./RoleEditor";
import { RoleList } from "./RoleList";

/**
 * Interactive RBAC demo: pick or create a role, edit its permissions and use
 * the mock workspace console as that role. One role list drives the editor,
 * the console and the matrix. Runs entirely in the browser.
 */
export function RbacPlayground() {
  return (
    <RbacProvider>
      <section aria-labelledby="rbac-playground-title" className="flex flex-col gap-6">
        <h2 id="rbac-playground-title" className="sr-only">
          Playground
        </h2>
        <RoleList />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[27rem_minmax(0,1fr)]">
          <RoleEditor />
          <MockConsole />
        </div>
        <PermissionMatrix />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PolicyCode />
          <DecisionLog />
        </div>
      </section>
    </RbacProvider>
  );
}

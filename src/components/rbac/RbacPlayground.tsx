"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/utils/cn";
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
      <section aria-labelledby="rbac-playground-title" className="flex flex-col gap-4">
        <h2 id="rbac-playground-title" className="sr-only">
          Playground
        </h2>
        <RoleList />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[26rem_minmax(0,1fr)]">
          <RoleEditor />
          <MockConsole />
        </div>
        <PolicyViews />
      </section>
    </RbacProvider>
  );
}

const VIEWS = [
  { id: "matrix", label: "Permission matrix", View: PermissionMatrix },
  { id: "policy", label: "Policy file", View: PolicyCode },
  { id: "log", label: "Access decisions", View: DecisionLog },
] as const;

/** Three ways to look at the same policy, in one place. All stay mounted, so filters and scroll positions survive. */
function PolicyViews() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const last = VIEWS.length - 1;
    const next = { ArrowRight: active === last ? 0 : active + 1, ArrowLeft: active === 0 ? last : active - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div role="tablist" aria-label="Policy views" onKeyDown={onKeyDown} className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border px-2 sm:px-3">
        {VIEWS.map((view, index) => (
          <button
            key={view.id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`rbac-tab-${view.id}`}
            aria-selected={index === active}
            aria-controls={`rbac-view-${view.id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className={cn(
              "h-11 shrink-0 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors",
              index === active ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {view.label}
          </button>
        ))}
      </div>
      {VIEWS.map(({ id, View }, index) => (
        <div key={id} role="tabpanel" id={`rbac-view-${id}`} aria-labelledby={`rbac-tab-${id}`} hidden={index !== active}>
          <View />
        </div>
      ))}
    </div>
  );
}

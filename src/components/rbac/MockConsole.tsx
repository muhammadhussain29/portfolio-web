"use client";

import { useReducer, useState, type ComponentType, type SVGProps } from "react";
import { CreditCard, FileText, FolderKanban, LayoutDashboard, Lock, ChartNoAxesColumn, RotateCcw, Settings, ShieldAlert, Users } from "lucide-react";
import { PERMISSION_INFO, RESOURCE_LABELS } from "@/data/rbac";
import { INITIAL_CONSOLE_STATE, consoleReducer } from "@/lib/rbac/console";
import { RESOURCES, can as roleCan, permissionFor, type Permission, type Resource } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { VIEWS } from "./ConsoleViews";
import { ModeSwitcher } from "./ModeSwitcher";
import { describeResponse, useFlashClass, useRbac } from "./RbacProvider";
import { tinyButton } from "./styles";

const ICONS: Record<Resource, ComponentType<SVGProps<SVGSVGElement>>> = {
  dashboard: LayoutDashboard,
  users: Users,
  projects: FolderKanban,
  reports: ChartNoAxesColumn,
  content: FileText,
  billing: CreditCard,
  settings: Settings,
};

/** Opening a page is a read request, so each page is guarded by its read permission. */
function readPermission(resource: Resource): Permission {
  const permission = permissionFor(resource, "read");
  if (!permission) throw new Error(`No read permission for ${resource}`);
  return permission;
}

function NavItem({ resource, current, onSelect }: { resource: Resource; current: boolean; onSelect: (resource: Resource) => void }) {
  const { can, mode, attempt } = useRbac();
  const permission = readPermission(resource);
  const flash = useFlashClass(permission);
  const allowed = can(permission);
  if (!allowed && mode === "hide") return null;
  const locked = !allowed && mode === "disable";
  const Icon = ICONS[resource];

  return (
    <li className="shrink-0">
      <button
        type="button"
        aria-current={current ? "page" : undefined}
        aria-disabled={locked || undefined}
        title={locked ? `Requires ${permission}` : undefined}
        onClick={() => {
          // With UI checks off, a denied page still opens, then shows the 403.
          const ok = attempt(permission);
          if (ok || mode === "off") onSelect(resource);
        }}
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm transition-colors duration-200",
          current ? "bg-surface text-foreground card-shadow" : "text-muted-foreground hover:bg-surface hover:text-foreground",
          locked && "cursor-not-allowed text-muted hover:bg-transparent hover:text-muted",
          flash,
        )}
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        <span className="flex-1">{RESOURCE_LABELS[resource]}</span>
        {locked ? (
          <>
            <Lock aria-hidden className="size-3" />
            <span className="sr-only">(locked, requires {permission})</span>
          </>
        ) : null}
      </button>
    </li>
  );
}

/** Denied page: what was refused, and which roles would have been let in. */
function ForbiddenView({ permission }: { permission: Permission }) {
  const { roles, role } = useRbac();
  const holders = roles.filter((item) => roleCan(roles, item.id, permission)).map((item) => item.name);

  return (
    <div className="flex flex-col items-center justify-center px-2 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-700 dark:text-rose-400">
        <ShieldAlert aria-hidden className="size-5" />
      </span>
      <h4 className="mt-4 text-base font-semibold text-foreground">403: access denied</h4>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
        The page opened, but the API refused <code className="font-mono text-xs text-foreground">{PERMISSION_INFO[permission].endpoint}</code>. {role.name}{" "}
        lacks <code className="font-mono text-xs text-foreground">{permission}</code>, so no data was returned.
      </p>
      <p className="mt-3 max-w-md text-xs text-muted">
        {holders.length ? `Roles that can open it: ${holders.join(", ")}.` : "No role can open this page right now."}
      </p>
    </div>
  );
}

function NoAccessView() {
  const { role } = useRbac();
  return (
    <div className="flex flex-col items-center justify-center px-2 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-muted text-muted-foreground">
        <Lock aria-hidden className="size-5" />
      </span>
      <h4 className="mt-4 text-base font-semibold text-foreground">Nothing to open</h4>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
        {role.name} can&apos;t read any page. That is deny by default at work: grant a Read permission and the page appears here.
      </p>
    </div>
  );
}

/** Result of the last request, with a one-click fix for denials. */
function StatusBar() {
  const { role, can, lastResponse, dispatch } = useRbac();
  const denied = lastResponse?.status === 403;
  const fixed = denied && can(lastResponse.permission);

  return (
    <div
      className={cn(
        "flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 border-t px-4 py-3 text-xs transition-colors duration-300",
        !lastResponse && "border-border text-muted",
        lastResponse && (!denied || fixed) && "border-border bg-accent-2/5 text-muted-foreground",
        denied && !fixed && "border-rose-500/25 bg-rose-500/[0.06] text-muted-foreground",
      )}
    >
      <div role="status" className="flex min-w-0 flex-1 basis-56 items-start gap-3">
        {lastResponse ? (
          <>
            <span
              className={cn(
                "shrink-0 rounded-md px-1.5 py-0.5 font-mono font-semibold",
                denied && !fixed ? "bg-rose-500/10 text-rose-700 dark:text-rose-400" : "bg-accent-2/10 text-accent-2",
              )}
            >
              {fixed ? "Fixed" : lastResponse.blockedInUi ? "Denied" : lastResponse.status}
            </span>
            <span className="min-w-0">
              <span className="block font-mono break-words text-foreground">{PERMISSION_INFO[lastResponse.permission].endpoint}</span>
              <span className="mt-0.5 block">
                {fixed ? `${role.name} now includes ${lastResponse.permission}. Try it again.` : describeResponse(lastResponse, role)}
              </span>
            </span>
          </>
        ) : (
          <span>Click any action. It is checked against the policy and the result shows here.</span>
        )}
      </div>
      {denied && !fixed && !role.locked ? (
        <button
          type="button"
          onClick={() => dispatch({ type: "toggle", id: role.id, permission: lastResponse.permission })}
          className={tinyButton}
        >
          Grant it to {role.name}
        </button>
      ) : null}
    </div>
  );
}

export function MockConsole() {
  const { role, can, mode, clearLog } = useRbac();
  const [state, dispatch] = useReducer(consoleReducer, INITIAL_CONSOLE_STATE);
  const [selected, setSelected] = useState<Resource>("users");

  // With UI checks on, a role change never leaves the user on a page they can't open.
  const readable = RESOURCES.filter((resource) => can(readPermission(resource)));
  const view = mode === "off" || readable.includes(selected) ? selected : readable[0];
  const View = view ? VIEWS[view] : null;

  return (
    <section aria-labelledby="rbac-console-title" className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface card-shadow">
      <div className="flex flex-col gap-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 id="rbac-console-title" className="min-w-0 text-sm text-muted">
            Mock console, signed in as <span className="font-semibold text-foreground">{role.name}</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              dispatch({ type: "reset" });
              clearLog();
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Reset data
          </button>
        </div>
        <ModeSwitcher />
      </div>

      <div className="grid flex-1 grid-cols-1 md:grid-cols-[10.5rem_minmax(0,1fr)]">
        <nav aria-label="Console navigation" className="border-b border-border bg-surface-muted/50 p-2.5 md:border-r md:border-b-0">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {RESOURCES.map((resource) => (
              <NavItem key={resource} resource={resource} current={resource === view} onSelect={setSelected} />
            ))}
          </ul>
        </nav>
        <div className="min-h-[24rem] min-w-0 p-4 sm:p-5">
          {!view || !View ? (
            <NoAccessView />
          ) : can(readPermission(view)) ? (
            <View state={state} dispatch={dispatch} />
          ) : (
            <ForbiddenView permission={readPermission(view)} />
          )}
        </div>
      </div>

      <StatusBar />
    </section>
  );
}

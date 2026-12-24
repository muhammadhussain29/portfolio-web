"use client";

import type { ComponentProps, ComponentType, Dispatch, ReactNode } from "react";
import {
  ArrowRightLeft,
  Ban,
  Banknote,
  CalendarClock,
  Download,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { PLANS, type MockPlan } from "@/data/rbac";
import { WIDGETS, inviteCandidate, type ConsoleAction, type ConsoleState } from "@/lib/rbac/console";
import { resolveRole, type Permission, type Resource } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { GuardedButton } from "./GuardedButton";
import { useFlashClass, useRbac } from "./RbacProvider";

interface ViewProps {
  state: ConsoleState;
  dispatch: Dispatch<ConsoleAction>;
}

/* --------------------------------------------------------------- helpers */

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Quotes a CSV cell and neutralises spreadsheet formulas. */
function csvCell(value: string | number): string {
  const text = String(value);
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}

function downloadCsv(name: string, rows: (string | number)[][]) {
  const blob = new Blob([rows.map((row) => row.map(csvCell).join(",")).join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-demo.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function ViewHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <h4 className="text-base font-semibold text-foreground">{title}</h4>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted">{children}</p>;
}

const PILL: Record<string, string> = {
  Active: "bg-accent-2/10 text-accent-2",
  Published: "bg-accent-2/10 text-accent-2",
  Paid: "bg-accent-2/10 text-accent-2",
  Done: "bg-accent-2/10 text-accent-2",
  Invited: "bg-accent-soft text-accent",
  Planned: "bg-accent-soft text-accent",
  Weekly: "bg-accent-soft text-accent",
  Draft: "bg-surface-muted text-muted-foreground",
  Off: "bg-surface-muted text-muted-foreground",
  Suspended: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Hidden: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Due: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

function Pill({ children }: { children: string }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", PILL[children])}>{children}</span>;
}

interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** Hidden below `sm` to keep rows on one line. */
  secondary?: boolean;
}

function RecordTable<T extends { id: string }>({
  caption,
  rows,
  columns,
  actions,
}: {
  caption: string;
  rows: T[];
  columns: Column<T>[];
  actions: (row: T) => ReactNode;
}) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}, with the actions available to your role</caption>
        <thead>
          <tr className="text-xs text-muted">
            {columns.map((column) => (
              <th key={column.header} scope="col" className={cn("py-2.5 pr-3 font-medium", column.secondary && "hidden sm:table-cell")}>
                {column.header}
              </th>
            ))}
            <th scope="col" className="py-2.5 text-right font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-border">
              {columns.map((column) => (
                <td key={column.header} className={cn("py-2 pr-3 text-muted-foreground", column.secondary && "hidden sm:table-cell")}>
                  {column.cell(row)}
                </td>
              ))}
              <td className="py-2">
                <div className="flex min-h-8 justify-end gap-1">{actions(row)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const RowAction = (props: Omit<ComponentProps<typeof GuardedButton>, "iconOnly" | "variant">) => (
  <GuardedButton {...props} iconOnly variant="ghost" />
);

const Strong = ({ children }: { children: ReactNode }) => <span className="font-medium text-foreground">{children}</span>;

/* ----------------------------------------------------------------- views */

function DashboardView({ state, dispatch }: ViewProps) {
  const { can, mode } = useRbac();
  const totals = [
    { label: "Users", value: state.users.length },
    { label: "Active projects", value: state.projects.filter((item) => item.status === "Active").length },
    { label: "Drafts", value: state.content.filter((item) => item.status === "Draft").length },
    { label: "Invoices due", value: state.invoices.filter((item) => item.status === "Due").length },
  ];

  return (
    <>
      <ViewHeader title="Dashboard">
        <GuardedButton
          permission="dashboard:export"
          label="Export snapshot"
          icon={Download}
          onAction={() => {
            downloadCsv("dashboard", [["Metric", "Value"], ...totals.map((item) => [item.label, item.value])]);
            dispatch({ type: "log", text: "Dashboard snapshot exported" });
          }}
        />
      </ViewHeader>
      {can("dashboard:update") || mode !== "hide" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {WIDGETS.map((widget) => {
            const hidden = state.hiddenWidgets.includes(widget);
            return (
              <GuardedButton
                key={widget}
                permission="dashboard:update"
                label={`${hidden ? "Show" : "Hide"} ${widget.toLowerCase()}`}
                icon={hidden ? Eye : EyeOff}
                variant="ghost"
                onAction={() => dispatch({ type: "widget/toggle", widget })}
              />
            );
          })}
        </div>
      ) : null}
      {!state.hiddenWidgets.includes("Totals") ? (
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {totals.map((item) => (
            <div key={item.label} className="flex flex-col-reverse justify-end rounded-xl bg-surface-muted/70 p-3">
              <dt className="text-xs text-muted">{item.label}</dt>
              <dd className="text-2xl font-semibold text-foreground tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {!state.hiddenWidgets.includes("Recent activity") ? (
        <div className="mt-5">
          <h5 className="text-sm font-medium text-foreground">Recent activity</h5>
          <ol className="mt-1 divide-y divide-border">
            {state.activity.map((event) => (
              <li key={event.id} className="py-2 text-sm text-muted-foreground">
                {event.text}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </>
  );
}

function RoleSelect({ user, dispatch }: { user: ConsoleState["users"][number]; dispatch: ViewProps["dispatch"] }) {
  const { roles, can, mode, attempt } = useRbac();
  const flash = useFlashClass("users:manage");
  const current = resolveRole(roles, user.roleId);
  const allowed = can("users:manage");
  if (!allowed && mode === "hide") return <span>{current.name}</span>;
  const locked = !allowed && mode === "disable";
  const id = `rbac-user-role-${user.id}`;

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg", flash)}>
      <label htmlFor={id} className="sr-only">
        Role for {user.name}
        {locked ? " (locked, requires users:manage)" : ""}
      </label>
      {locked ? <Lock aria-hidden className="size-3 shrink-0 text-muted" /> : null}
      <select
        id={id}
        value={current.id}
        aria-disabled={locked || undefined}
        title={locked ? "Requires users:manage" : undefined}
        onChange={(event) => {
          const next = resolveRole(roles, event.target.value);
          attempt("users:manage", () => dispatch({ type: "user/role", id: user.id, roleId: next.id, roleName: next.name }));
        }}
        className={cn(
          "h-8 max-w-28 rounded-lg border border-border bg-surface px-1.5 text-xs text-foreground",
          locked && "cursor-not-allowed border-dashed text-muted",
        )}
      >
        {roles.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </select>
    </span>
  );
}

function UsersView({ state, dispatch }: ViewProps) {
  const { roles } = useRbac();
  return (
    <>
      <ViewHeader title="Users">
        <GuardedButton
          permission="users:export"
          label="Export"
          icon={Download}
          onAction={() => {
            downloadCsv("users", [
              ["Name", "Email", "Role", "Status"],
              ...state.users.map((user) => [user.name, user.email, resolveRole(roles, user.roleId).name, user.status]),
            ]);
            dispatch({ type: "log", text: "User list exported" });
          }}
        />
        {inviteCandidate(state) ? (
          <GuardedButton permission="users:create" label="Invite user" icon={UserPlus} variant="primary" onAction={() => dispatch({ type: "user/invite" })} />
        ) : null}
      </ViewHeader>
      <RecordTable
        caption="Users"
        rows={state.users}
        columns={[
          { header: "Name", cell: (user) => <Strong>{user.name}</Strong> },
          { header: "Role", cell: (user) => <RoleSelect user={user} dispatch={dispatch} /> },
          { header: "Status", secondary: true, cell: (user) => <Pill>{user.status}</Pill> },
        ]}
        actions={(user) => (
          <>
            {user.status !== "Invited" ? (
              <RowAction
                permission="users:update"
                label={`${user.status === "Suspended" ? "Reactivate" : "Suspend"} ${user.name}`}
                icon={user.status === "Suspended" ? UserCheck : Ban}
                onAction={() => dispatch({ type: "user/suspend", id: user.id })}
              />
            ) : null}
            <RowAction permission="users:delete" label={`Remove ${user.name}`} icon={Trash2} onAction={() => dispatch({ type: "user/remove", id: user.id })} />
          </>
        )}
      />
      {state.users.length === 0 ? <Empty>No users left. Reset the data to restore them.</Empty> : null}
    </>
  );
}

function ProjectsView({ state, dispatch }: ViewProps) {
  return (
    <>
      <ViewHeader title="Projects">
        <GuardedButton
          permission="projects:export"
          label="Export"
          icon={Download}
          onAction={() => {
            downloadCsv("projects", [["Project", "Owner", "Status"], ...state.projects.map((item) => [item.name, item.owner, item.status])]);
            dispatch({ type: "log", text: "Projects exported" });
          }}
        />
        <GuardedButton permission="projects:create" label="New project" icon={Plus} variant="primary" onAction={() => dispatch({ type: "project/create" })} />
      </ViewHeader>
      <RecordTable
        caption="Projects"
        rows={state.projects}
        columns={[
          { header: "Project", cell: (item) => <Strong>{item.name}</Strong> },
          { header: "Owner", secondary: true, cell: (item) => item.owner },
          { header: "Status", cell: (item) => <Pill>{item.status}</Pill> },
        ]}
        actions={(item) => (
          <>
            <RowAction permission="projects:update" label={`Move ${item.name} to its next status`} icon={RefreshCw} onAction={() => dispatch({ type: "project/status", id: item.id })} />
            <RowAction permission="projects:manage" label={`Reassign the owner of ${item.name}`} icon={ArrowRightLeft} onAction={() => dispatch({ type: "project/owner", id: item.id })} />
            <RowAction permission="projects:delete" label={`Delete ${item.name}`} icon={Trash2} onAction={() => dispatch({ type: "project/delete", id: item.id })} />
          </>
        )}
      />
      {state.projects.length === 0 ? <Empty>No projects left. Reset the data to restore them.</Empty> : null}
    </>
  );
}

function ReportsView({ state, dispatch }: ViewProps) {
  return (
    <>
      <ViewHeader title="Reports">
        <GuardedButton permission="reports:create" label="Generate report" icon={Plus} variant="primary" onAction={() => dispatch({ type: "report/create" })} />
      </ViewHeader>
      <RecordTable
        caption="Reports"
        rows={state.reports}
        columns={[
          { header: "Report", cell: (item) => <Strong>{item.name}</Strong> },
          { header: "Rows", secondary: true, cell: (item) => <span className="tabular-nums">{item.rows}</span> },
          { header: "Schedule", cell: (item) => <Pill>{item.schedule}</Pill> },
        ]}
        actions={(item) => (
          <>
            <RowAction
              permission="reports:export"
              label={`Download ${item.name}`}
              icon={Download}
              onAction={() => {
                downloadCsv("report", [["Report", "Rows", "Schedule"], [item.name, item.rows, item.schedule]]);
                dispatch({ type: "log", text: `${item.name} downloaded` });
              }}
            />
            <RowAction
              permission="reports:manage"
              label={item.schedule === "Off" ? `Schedule ${item.name} weekly` : `Stop scheduling ${item.name}`}
              icon={CalendarClock}
              onAction={() => dispatch({ type: "report/schedule", id: item.id })}
            />
            <RowAction permission="reports:delete" label={`Delete ${item.name}`} icon={Trash2} onAction={() => dispatch({ type: "report/delete", id: item.id })} />
          </>
        )}
      />
      {state.reports.length === 0 ? <Empty>No reports left. Reset the data to restore them.</Empty> : null}
    </>
  );
}

function ContentView({ state, dispatch }: ViewProps) {
  return (
    <>
      <ViewHeader title="Content">
        <GuardedButton
          permission="content:export"
          label="Export"
          icon={Download}
          onAction={() => {
            downloadCsv("content", [["Title", "Status", "Revision"], ...state.content.map((item) => [item.title, item.status, item.revision])]);
            dispatch({ type: "log", text: "Content exported" });
          }}
        />
        <GuardedButton permission="content:create" label="New draft" icon={Plus} variant="primary" onAction={() => dispatch({ type: "content/create" })} />
      </ViewHeader>
      <RecordTable
        caption="Content"
        rows={state.content}
        columns={[
          { header: "Title", cell: (item) => <Strong>{item.title}</Strong> },
          { header: "Revision", secondary: true, cell: (item) => <span className="tabular-nums">{item.revision}</span> },
          { header: "Status", cell: (item) => <Pill>{item.status}</Pill> },
        ]}
        actions={(item) => (
          <>
            <RowAction permission="content:update" label={`Edit ${item.title}`} icon={Pencil} onAction={() => dispatch({ type: "content/edit", id: item.id })} />
            <RowAction
              permission="content:manage"
              label={`${item.status === "Published" ? "Hide" : "Publish"} ${item.title}`}
              icon={item.status === "Published" ? EyeOff : Eye}
              onAction={() => dispatch({ type: "content/visibility", id: item.id })}
            />
            <RowAction permission="content:delete" label={`Delete ${item.title}`} icon={Trash2} onAction={() => dispatch({ type: "content/delete", id: item.id })} />
          </>
        )}
      />
      {state.content.length === 0 ? <Empty>No content left. Reset the data to restore it.</Empty> : null}
    </>
  );
}

function BillingView({ state, dispatch }: ViewProps) {
  return (
    <>
      <ViewHeader title="Billing">
        <GuardedButton
          permission="billing:export"
          label="Export invoices"
          icon={Download}
          onAction={() => {
            downloadCsv("invoices", [["Invoice", "Amount (USD)", "Status"], ...state.invoices.map((item) => [item.id, item.amount, item.status])]);
            dispatch({ type: "log", text: "Invoices exported" });
          }}
        />
      </ViewHeader>
      <GuardedField permission="billing:manage" label="Plan" id="rbac-plan">
        {({ run, ...field }) => (
          <select
            {...field}
            value={state.plan}
            onChange={(event) => {
              const plan = event.target.value as MockPlan;
              run(() => dispatch({ type: "plan", plan }));
            }}
          >
            {PLANS.map((plan) => (
              <option key={plan}>{plan}</option>
            ))}
          </select>
        )}
      </GuardedField>
      <RecordTable
        caption="Invoices"
        rows={state.invoices}
        columns={[
          { header: "Invoice", cell: (item) => <span className="font-mono text-xs text-foreground">{item.id}</span> },
          { header: "Amount", cell: (item) => <span className="tabular-nums">{currency.format(item.amount)}</span> },
          { header: "Status", cell: (item) => <Pill>{item.status}</Pill> },
        ]}
        actions={(item) =>
          item.status === "Due" ? (
            <RowAction permission="billing:update" label={`Mark ${item.id} as paid`} icon={Banknote} onAction={() => dispatch({ type: "invoice/paid", id: item.id })} />
          ) : null
        }
      />
    </>
  );
}

interface FieldProps {
  id: string;
  "aria-disabled": true | undefined;
  "aria-describedby": string | undefined;
  className: string;
}

/** A labelled form control bound to one permission; same three behaviours as GuardedButton. */
function GuardedField({
  permission,
  label,
  id,
  description,
  children,
}: {
  permission: Permission;
  label: string;
  id: string;
  description?: string;
  children: (field: FieldProps & { run: (action: () => void) => void }) => ReactNode;
}) {
  const { can, mode, attempt } = useRbac();
  const flash = useFlashClass(permission);
  const allowed = can(permission);
  const locked = !allowed && mode === "disable";
  if (!allowed && mode === "hide") return null;

  return (
    <div className={cn("flex items-center justify-between gap-4 rounded-lg border-b border-border py-3", flash)}>
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-foreground">
          {label}
        </label>
        <p id={`${id}-hint`} className="mt-0.5 text-xs text-muted">
          {locked ? `Locked: requires ${permission}` : description}
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5">
        {locked ? <Lock aria-hidden className="size-3 text-muted" /> : null}
        {children({
          id,
          "aria-disabled": locked || undefined,
          "aria-describedby": locked || description ? `${id}-hint` : undefined,
          className: cn(
            "h-8 rounded-lg border border-border bg-surface px-2 text-xs text-foreground",
            locked && "cursor-not-allowed border-dashed text-muted",
          ),
          run: (action) => attempt(permission, action),
        })}
      </span>
    </div>
  );
}

function SwitchField({
  permission,
  label,
  id,
  description,
  checked,
  onChange,
}: {
  permission: Permission;
  label: string;
  id: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <GuardedField permission={permission} label={label} id={id} description={description}>
      {(field) => (
        <button
          type="button"
          role="switch"
          id={field.id}
          aria-checked={checked}
          aria-disabled={field["aria-disabled"]}
          aria-describedby={field["aria-describedby"]}
          onClick={() => field.run(() => onChange(!checked))}
          className={cn(
            "relative inline-flex h-6 w-10 shrink-0 rounded-full transition-colors duration-200",
            checked ? "bg-accent" : "bg-border-strong",
            field["aria-disabled"] && "cursor-not-allowed opacity-50",
          )}
        >
          <span aria-hidden className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200", checked && "translate-x-4")} />
        </button>
      )}
    </GuardedField>
  );
}

function SettingsView({ state, dispatch }: ViewProps) {
  const { settings } = state;
  const { can, mode } = useRbac();
  return (
    <>
      <ViewHeader title="Settings" />
      <h5 className="mt-4 text-xs font-medium text-muted">General</h5>
      <GuardedField permission="settings:update" label="Workspace name" id="rbac-workspace">
        {({ run, ...field }) => (
          <select
            {...field}
            value={settings.workspace}
            onChange={(event) => {
              const workspace = event.target.value;
              run(() => dispatch({ type: "settings", patch: { workspace }, text: `Workspace renamed to ${workspace}` }));
            }}
          >
            {["Northwind", "Northwind Labs", "Northwind EU"].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
      </GuardedField>
      <SwitchField
        permission="settings:update"
        id="rbac-digest"
        label="Weekly digest"
        description="Email a summary every Monday."
        checked={settings.weeklyDigest}
        onChange={(next) => dispatch({ type: "settings", patch: { weeklyDigest: next }, text: `Weekly digest turned ${next ? "on" : "off"}` })}
      />
      {!can("settings:update") && mode === "hide" ? (
        <p className="mt-2 text-sm text-muted">
          Workspace: {settings.workspace}. Weekly digest: {settings.weeklyDigest ? "on" : "off"}.
        </p>
      ) : null}

      <h5 className="mt-6 text-xs font-medium text-muted">Security</h5>
      <SwitchField
        permission="settings:manage"
        id="rbac-mfa"
        label="Require multi-factor sign-in"
        description="Everyone adds a second factor before their next sign-in."
        checked={settings.requireMfa}
        onChange={(next) => dispatch({ type: "settings", patch: { requireMfa: next }, text: `Multi-factor sign-in turned ${next ? "on" : "off"}` })}
      />
      <SwitchField
        permission="settings:manage"
        id="rbac-sso"
        label="Enforce single sign-on"
        description="Password sign-in is turned off."
        checked={settings.enforceSso}
        onChange={(next) => dispatch({ type: "settings", patch: { enforceSso: next }, text: `Single sign-on ${next ? "enforced" : "made optional"}` })}
      />
      <GuardedField permission="settings:manage" label="Session length" id="rbac-session">
        {({ run, ...field }) => (
          <select
            {...field}
            value={settings.sessionHours}
            onChange={(event) => {
              const sessionHours = Number(event.target.value);
              run(() => dispatch({ type: "settings", patch: { sessionHours }, text: `Session length set to ${sessionHours} h` }));
            }}
          >
            {[1, 8, 24].map((hours) => (
              <option key={hours} value={hours}>
                {hours} {hours === 1 ? "hour" : "hours"}
              </option>
            ))}
          </select>
        )}
      </GuardedField>
      {!can("settings:manage") && mode === "hide" ? (
        <p className="mt-2 text-sm text-muted">Security policy is managed by another role.</p>
      ) : null}
    </>
  );
}

export const VIEWS: Record<Resource, ComponentType<ViewProps>> = {
  dashboard: DashboardView,
  users: UsersView,
  projects: ProjectsView,
  reports: ReportsView,
  content: ContentView,
  billing: BillingView,
  settings: SettingsView,
};

"use client";

import { useReducer, useState, type ComponentType, type Dispatch, type ReactNode, type SVGProps } from "react";
import {
  BadgeCheck,
  Banknote,
  Download,
  FileText,
  Lock,
  Plus,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  INITIAL_INVOICES,
  INITIAL_MEMBERS,
  INITIAL_SETTINGS,
  INVITE_CANDIDATES,
  NEW_INVOICE_CLIENTS,
  PERMISSION_INFO,
  PERSONAS,
  type Invoice,
  type InvoiceStatus,
  type Member,
  type SecuritySettings,
} from "@/data/rbac";
import { ROLE_IDS, ROLES, type Permission, type RoleId } from "@/lib/rbac/policy";
import { cn } from "@/utils/cn";
import { GuardedButton } from "./GuardedButton";
import { useFlashClass, useRbac } from "./RbacProvider";

/* ------------------------------------------------------------------ state */

interface AuditEvent {
  id: number;
  actor: string;
  text: string;
}

interface ConsoleState {
  invoices: Invoice[];
  members: Member[];
  settings: SecuritySettings;
  audit: AuditEvent[];
  seq: number;
}

type ConsoleAction =
  | { type: "invoice/create"; actor: string }
  | { type: "invoice/status"; actor: string; id: string; status: InvoiceStatus }
  | { type: "invoice/delete"; actor: string; id: string }
  | { type: "invoice/export"; actor: string }
  | { type: "member/invite"; actor: string }
  | { type: "member/role"; actor: string; id: string; role: RoleId }
  | { type: "member/remove"; actor: string; id: string }
  | { type: "settings/update"; actor: string; patch: Partial<SecuritySettings>; text: string }
  | { type: "reset" };

const INITIAL_STATE: ConsoleState = {
  invoices: INITIAL_INVOICES,
  members: INITIAL_MEMBERS,
  settings: INITIAL_SETTINGS,
  audit: [
    { id: 2, actor: "Sam Patel", text: "Enabled MFA for all members" },
    { id: 1, actor: "Jordan Lee", text: "Approved INV-1041" },
  ],
  seq: 3,
};

function withAudit(state: ConsoleState, actor: string, text: string): Pick<ConsoleState, "audit" | "seq"> {
  return { audit: [{ id: state.seq, actor, text }, ...state.audit].slice(0, 20), seq: state.seq + 1 };
}

function reducer(state: ConsoleState, action: ConsoleAction): ConsoleState {
  switch (action.type) {
    case "invoice/create": {
      const highest = Math.max(1037, ...state.invoices.map((invoice) => Number(invoice.id.slice(4))));
      const id = `INV-${highest + 1}`;
      const client = NEW_INVOICE_CLIENTS[(highest + 1) % NEW_INVOICE_CLIENTS.length];
      const amount = 1500 + ((highest * 37) % 9) * 650;
      return {
        ...state,
        invoices: [{ id, client, amount, status: "Pending" }, ...state.invoices],
        ...withAudit(state, action.actor, `Created ${id} for ${client}`),
      };
    }
    case "invoice/status":
      return {
        ...state,
        invoices: state.invoices.map((invoice) => (invoice.id === action.id ? { ...invoice, status: action.status } : invoice)),
        ...withAudit(state, action.actor, `${action.status === "Approved" ? "Approved" : "Marked as paid"} ${action.id}`),
      };
    case "invoice/delete":
      return {
        ...state,
        invoices: state.invoices.filter((invoice) => invoice.id !== action.id),
        ...withAudit(state, action.actor, `Deleted ${action.id}`),
      };
    case "invoice/export":
      return { ...state, ...withAudit(state, action.actor, `Exported ${state.invoices.length} invoices to CSV`) };
    case "member/invite": {
      const candidate = INVITE_CANDIDATES.find((person) => !state.members.some((member) => member.email === person.email));
      if (!candidate) return state;
      return {
        ...state,
        members: [...state.members, { id: `i${state.seq}`, ...candidate, role: "viewer", invited: true }],
        ...withAudit(state, action.actor, `Invited ${candidate.name} as Viewer`),
      };
    }
    case "member/role": {
      const member = state.members.find((item) => item.id === action.id);
      if (!member || member.role === action.role) return state;
      return {
        ...state,
        members: state.members.map((item) => (item.id === action.id ? { ...item, role: action.role } : item)),
        ...withAudit(state, action.actor, `Changed ${member.name} to ${ROLES[action.role].label}`),
      };
    }
    case "member/remove": {
      const member = state.members.find((item) => item.id === action.id);
      if (!member) return state;
      return {
        ...state,
        members: state.members.filter((item) => item.id !== action.id),
        ...withAudit(state, action.actor, `Removed ${member.name}`),
      };
    }
    case "settings/update":
      return { ...state, settings: { ...state.settings, ...action.patch }, ...withAudit(state, action.actor, action.text) };
    case "reset":
      return INITIAL_STATE;
  }
}

/* ------------------------------------------------------------- navigation */

type ViewId = "invoices" | "team" | "audit" | "settings";

const NAV: { id: ViewId; label: string; permission: Permission; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "invoices", label: "Invoices", permission: "invoices:read", icon: FileText },
  { id: "team", label: "Team", permission: "team:read", icon: Users },
  { id: "audit", label: "Audit log", permission: "audit:read", icon: ScrollText },
  { id: "settings", label: "Settings", permission: "settings:manage", icon: Settings },
];

function NavItem({
  item,
  current,
  onSelect,
}: {
  item: (typeof NAV)[number];
  current: boolean;
  onSelect: (id: ViewId) => void;
}) {
  const { can, mode, attempt } = useRbac();
  const flash = useFlashClass(item.permission);
  const allowed = can(item.permission);
  if (!allowed && mode === "hide") return null;
  const locked = !allowed && mode === "disable";
  const Icon = item.icon;

  return (
    <li className="shrink-0">
      <button
        type="button"
        aria-current={current ? "page" : undefined}
        aria-disabled={locked || undefined}
        title={locked ? `Requires ${item.permission}` : undefined}
        onClick={() => {
          // Navigation is a read request. With UI checks off, the denied view still opens, then shows the 403.
          const ok = attempt(item.permission);
          if (ok || mode === "off") onSelect(item.id);
        }}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-200",
          current ? "bg-surface text-foreground card-shadow" : "text-muted-foreground hover:bg-surface hover:text-foreground",
          locked && "cursor-not-allowed text-muted hover:bg-transparent hover:text-muted",
          flash,
        )}
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        <span className="flex-1">{item.label}</span>
        {locked ? (
          <>
            <Lock aria-hidden className="size-3.5" />
            <span className="sr-only">(locked, requires {item.permission})</span>
          </>
        ) : null}
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ views */

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const STATUS_STYLES: Record<InvoiceStatus, string> = {
  Pending: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Approved: "bg-accent-soft text-accent",
  Paid: "bg-accent-2/10 text-accent-2",
};

function ViewHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted">{description}</p>
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

function InvoicesView({ state, dispatch, actor }: ViewProps) {
  const exportCsv = () => {
    const rows = [["Invoice", "Client", "Amount (USD)", "Status"], ...state.invoices.map((i) => [i.id, i.client, String(i.amount), i.status])];
    const blob = new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "invoices-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
    dispatch({ type: "invoice/export", actor });
  };

  return (
    <>
      <ViewHeader title="Invoices" description="Fictional clients and amounts.">
        <GuardedButton
          permission="invoices:export"
          label="Export CSV"
          icon={Download}
          onAction={exportCsv}
        />
        <GuardedButton
          permission="invoices:create"
          label="New invoice"
          icon={Plus}
          variant="primary"
          onAction={() => dispatch({ type: "invoice/create", actor })}
        />
      </ViewHeader>

      <div role="region" aria-label="Invoices table" tabIndex={0} className="relative -mx-1 mt-2 overflow-x-auto px-1 focus-visible:outline-none">
        <table className="w-full text-left text-sm sm:min-w-[27rem]">
          <caption className="sr-only">Invoices with the actions available to your role</caption>
          <thead>
            <tr className="text-xs text-muted">
              <th scope="col" className="py-2.5 pr-3 font-medium">Invoice</th>
              <th scope="col" className="hidden py-2.5 pr-3 font-medium sm:table-cell">Client</th>
              <th scope="col" className="py-2.5 pr-3 text-right font-medium">Amount</th>
              <th scope="col" className="py-2.5 pr-3 font-medium">Status</th>
              <th scope="col" className="w-[5.5rem] py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.invoices.map((invoice) => (
              <tr key={invoice.id} className="border-t border-border">
                <th scope="row" className="py-2.5 pr-3 font-mono text-xs font-medium whitespace-nowrap text-foreground">
                  {invoice.id}
                </th>
                <td className="hidden max-w-[9rem] truncate py-2.5 pr-3 text-muted-foreground sm:table-cell">{invoice.client}</td>
                <td className="py-2.5 pr-3 text-right font-mono text-xs text-foreground tabular-nums">{currency.format(invoice.amount)}</td>
                <td className="py-2.5 pr-3">
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLES[invoice.status])}>
                    {invoice.status}
                  </span>
                </td>
                <td className="py-2 text-right">
                  <div className="flex justify-end gap-1">
                    {invoice.status === "Pending" ? (
                      <GuardedButton
                        permission="invoices:approve"
                        label={`Approve ${invoice.id}`}
                        icon={BadgeCheck}
                        iconOnly
                        variant="ghost"
                        onAction={() => dispatch({ type: "invoice/status", actor, id: invoice.id, status: "Approved" })}
                      />
                    ) : null}
                    {invoice.status === "Approved" ? (
                      <GuardedButton
                        permission="invoices:update"
                        label={`Mark ${invoice.id} as paid`}
                        icon={Banknote}
                        iconOnly
                        variant="ghost"
                        onAction={() => dispatch({ type: "invoice/status", actor, id: invoice.id, status: "Paid" })}
                      />
                    ) : null}
                    <GuardedButton
                      permission="invoices:delete"
                      label={`Delete ${invoice.id}`}
                      icon={Trash2}
                      iconOnly
                      variant="ghost"
                      className="hover:text-rose-700 dark:hover:text-rose-400"
                      onAction={() => dispatch({ type: "invoice/delete", actor, id: invoice.id })}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {state.invoices.length === 0 ? (
          <p className="border-t border-border py-6 text-center text-sm text-muted">No invoices. Reset the demo to restore them.</p>
        ) : null}
      </div>
    </>
  );
}

function TeamView({ state, dispatch, actor }: ViewProps) {
  const { can, mode, attempt } = useRbac();
  const manageFlash = useFlashClass("team:manage");
  const canManage = can("team:manage");
  const canInvite = INVITE_CANDIDATES.some((person) => !state.members.some((member) => member.email === person.email));

  return (
    <>
      <ViewHeader title="Team" description="Who has access, and with which role.">
        {canInvite ? (
          <GuardedButton
            permission="team:invite"
            label="Invite member"
            icon={UserPlus}
            variant="primary"
            onAction={() => dispatch({ type: "member/invite", actor })}
          />
        ) : null}
      </ViewHeader>
      <ul className="mt-2 divide-y divide-border">
        {state.members.map((member) => {
          const selectId = `rbac-member-role-${member.id}`;
          const showSelect = canManage || mode !== "hide";
          const selectLocked = !canManage && mode === "disable";
          return (
            <li key={member.id} className="flex flex-wrap items-center gap-3 py-3">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted font-mono text-[0.65rem] font-semibold text-muted-foreground">
                {member.name.split(" ").map((part) => part[0]).join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {member.name}
                  {member.invited ? <span className="ml-2 text-xs font-normal text-muted">Invite sent</span> : null}
                </p>
                <p className="truncate text-xs text-muted">{member.email}</p>
              </div>
              {showSelect ? (
                <div className={cn("flex items-center gap-1.5 rounded-lg", manageFlash)}>
                  <label htmlFor={selectId} className="sr-only">
                    Role for {member.name}
                    {selectLocked ? " (locked, requires team:manage)" : ""}
                  </label>
                  {selectLocked ? <Lock aria-hidden className="size-3.5 text-muted" /> : null}
                  <select
                    id={selectId}
                    value={member.role}
                    aria-disabled={selectLocked || undefined}
                    title={selectLocked ? "Requires team:manage" : undefined}
                    onChange={(event) => {
                      const next = event.target.value as RoleId;
                      if (selectLocked) {
                        attempt("team:manage");
                        return;
                      }
                      attempt("team:manage", () => dispatch({ type: "member/role", actor, id: member.id, role: next }));
                    }}
                    className={cn(
                      "h-8 rounded-lg border border-border bg-surface px-2 text-xs text-foreground",
                      selectLocked && "cursor-not-allowed border-dashed text-muted",
                    )}
                  >
                    {ROLE_IDS.map((id) => (
                      <option key={id} value={id}>
                        {ROLES[id].label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted-foreground">{ROLES[member.role].label}</span>
              )}
              <GuardedButton
                permission="team:manage"
                label={`Remove ${member.name}`}
                icon={Trash2}
                iconOnly
                variant="ghost"
                onAction={() => dispatch({ type: "member/remove", actor, id: member.id })}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function AuditView({ state }: ViewProps) {
  return (
    <>
      <ViewHeader title="Audit log" description="Successful changes made in this console." />
      <ol className="mt-2 divide-y divide-border">
        {state.audit.map((event) => (
          <li key={event.id} className="flex items-baseline gap-3 py-2.5 text-sm">
            <span className="w-24 shrink-0 truncate text-xs font-medium text-foreground">{event.actor}</span>
            <span className="text-muted-foreground">{event.text}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="mt-0.5 block text-xs text-muted">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full bg-border-strong transition-colors duration-200 peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-ring after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 peer-checked:after:translate-x-4"
      />
    </label>
  );
}

function SettingsView({ state, dispatch, actor }: ViewProps) {
  const { attempt } = useRbac();
  const update = (patch: Partial<SecuritySettings>, text: string) =>
    attempt("settings:manage", () => dispatch({ type: "settings/update", actor, patch, text }));

  return (
    <>
      <ViewHeader title="Security settings" description="Organisation-wide sign-in policy." />
      <div className="mt-1 divide-y divide-border">
        <Toggle
          label="Require MFA for all members"
          description="Members must add a second factor before their next sign-in."
          checked={state.settings.requireMfa}
          onChange={(next) => update({ requireMfa: next }, `${next ? "Enabled" : "Disabled"} MFA for all members`)}
        />
        <Toggle
          label="Enforce single sign-on"
          description="Password sign-in is turned off; members sign in through the identity provider."
          checked={state.settings.enforceSso}
          onChange={(next) => update({ enforceSso: next }, `${next ? "Enforced" : "Relaxed"} single sign-on`)}
        />
        <div className="flex items-center justify-between gap-4 py-3">
          <label htmlFor="rbac-session" className="text-sm font-medium text-foreground">
            Session length
          </label>
          <select
            id="rbac-session"
            value={state.settings.sessionHours}
            onChange={(event) => {
              const hours = Number(event.target.value) as SecuritySettings["sessionHours"];
              update({ sessionHours: hours }, `Set session length to ${hours} h`);
            }}
            className="h-8 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
          >
            <option value={1}>1 hour</option>
            <option value={8}>8 hours</option>
            <option value={24}>24 hours</option>
          </select>
        </div>
      </div>
    </>
  );
}

function ForbiddenView({ permission }: { permission: Permission }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-700 dark:text-rose-400">
        <ShieldAlert aria-hidden className="size-5" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-foreground">403: access denied</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted">
        The interface opened this page, but the API refused{" "}
        <code className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs text-foreground">{PERMISSION_INFO[permission].endpoint}</code>{" "}
        because your role lacks <code className="font-mono text-xs text-foreground">{permission}</code>. No data was returned.
      </p>
    </div>
  );
}

interface ViewProps {
  state: ConsoleState;
  dispatch: Dispatch<ConsoleAction>;
  actor: string;
}

/* ---------------------------------------------------------------- console */

export function MockConsole() {
  const { role, can, mode, lastResponse, clearLog } = useRbac();
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const [selected, setView] = useState<ViewId>("invoices");
  const persona = PERSONAS[role];
  const selectedItem = NAV.find((item) => item.id === selected) ?? NAV[0];
  // With UI checks on, a role switch never leaves the user on a page they can't open.
  const view: ViewId = mode !== "off" && !can(selectedItem.permission) ? "invoices" : selected;
  const current = NAV.find((item) => item.id === view) ?? NAV[0];

  const allowed = can(current.permission);
  const viewProps: ViewProps = { state, dispatch, actor: persona.name };

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-surface card-shadow">
      {/* Window chrome */}
      <div className="flex items-center gap-3 border-b border-border bg-surface-muted/50 px-4 py-3">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-border-strong" />
          <span className="size-2.5 rounded-full bg-border-strong" />
          <span className="size-2.5 rounded-full bg-border-strong" />
        </span>
        <p className="min-w-0 flex-1 truncate font-mono text-xs text-muted">billing.example.com/{view}</p>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: "reset" });
            clearLog();
            setView("invoices");
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-surface hover:text-foreground"
        >
          <RotateCcw aria-hidden className="size-3.5" />
          Reset demo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[11.5rem_minmax(0,1fr)]">
        {/* Sidebar */}
        <nav aria-label="Console navigation" className="border-b border-border bg-surface-muted/40 p-3 md:border-r md:border-b-0">
          <div className="mb-3 hidden items-center gap-2.5 px-1 md:flex">
            <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-accent font-mono text-[0.65rem] font-semibold text-accent-foreground">
              {persona.initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">{persona.name}</span>
              <span className="block text-xs text-muted">{ROLES[role].label}</span>
            </span>
          </div>
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {NAV.map((item) => (
              <NavItem key={item.id} item={item} current={item.id === view} onSelect={setView} />
            ))}
          </ul>
        </nav>

        {/* Main */}
        <div className="min-h-[22rem] p-4 sm:p-5">
          {allowed ? (
            <>
              {view === "invoices" ? <InvoicesView {...viewProps} /> : null}
              {view === "team" ? <TeamView {...viewProps} /> : null}
              {view === "audit" ? <AuditView {...viewProps} /> : null}
              {view === "settings" ? <SettingsView {...viewProps} /> : null}
            </>
          ) : (
            <ForbiddenView permission={current.permission} />
          )}
        </div>
      </div>

      {/* Last response */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex min-h-12 items-start gap-3 border-t px-4 py-3 text-xs transition-colors duration-300",
          !lastResponse && "border-border text-muted",
          lastResponse?.status === 200 && "border-border bg-accent-2/5 text-muted-foreground",
          lastResponse?.status === 403 && "border-rose-500/25 bg-rose-500/[0.06] text-muted-foreground",
        )}
      >
        {lastResponse ? (
          <>
            <span
              className={cn(
                "shrink-0 rounded-md px-1.5 py-0.5 font-mono font-semibold",
                lastResponse.status === 200 ? "bg-accent-2/10 text-accent-2" : "bg-rose-500/10 text-rose-700 dark:text-rose-400",
              )}
            >
              {lastResponse.blockedInUi ? "UI" : lastResponse.status}
            </span>
            <span className="min-w-0">
              <span className="font-mono text-foreground">{lastResponse.endpoint}</span>
              <span className="block mt-0.5">{lastResponse.message}</span>
            </span>
          </>
        ) : (
          <span>Click any action. Every click is checked against the policy, and the result shows here.</span>
        )}
      </div>
    </div>
  );
}

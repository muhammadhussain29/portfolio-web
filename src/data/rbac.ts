import type { Permission, Resource, RoleId } from "@/lib/rbac/policy";

/**
 * Mock data for the RBAC playground. Everything here is fictional: the
 * people are placeholder personas and the clients are Microsoft's well-known
 * sample company names. Nothing is sent anywhere; state lives in the browser.
 */

export interface Persona {
  role: RoleId;
  name: string;
  initials: string;
  summary: string;
}

export const PERSONAS: Record<RoleId, Persona> = {
  viewer: {
    role: "viewer",
    name: "Alex Morgan",
    initials: "AM",
    summary: "Reads invoices and the team list. Can't change anything.",
  },
  manager: {
    role: "manager",
    name: "Jordan Lee",
    initials: "JL",
    summary: "Runs day-to-day billing: creates, approves and exports invoices.",
  },
  admin: {
    role: "admin",
    name: "Sam Patel",
    initials: "SP",
    summary: "Everything a manager can do, plus deletes, roles and security settings.",
  },
};

export const RESOURCE_LABELS: Record<Resource, string> = {
  invoices: "Invoices",
  team: "Team",
  audit: "Audit log",
  settings: "Settings",
};

export interface PermissionInfo {
  /** What the permission lets someone do, in plain words. */
  label: string;
  /** The request the mock API would receive. */
  endpoint: string;
}

export const PERMISSION_INFO: Record<Permission, PermissionInfo> = {
  "invoices:read": { label: "View invoices", endpoint: "GET /api/invoices" },
  "invoices:create": { label: "Create invoices", endpoint: "POST /api/invoices" },
  "invoices:approve": { label: "Approve invoices", endpoint: "POST /api/invoices/:id/approve" },
  "invoices:update": { label: "Mark invoices as paid", endpoint: "PATCH /api/invoices/:id" },
  "invoices:export": { label: "Export invoices to CSV", endpoint: "GET /api/invoices/export" },
  "invoices:delete": { label: "Delete invoices", endpoint: "DELETE /api/invoices/:id" },
  "team:read": { label: "View team members", endpoint: "GET /api/team" },
  "team:invite": { label: "Invite members", endpoint: "POST /api/team/invites" },
  "team:manage": { label: "Change roles and remove members", endpoint: "PATCH /api/team/:id" },
  "audit:read": { label: "Read the audit log", endpoint: "GET /api/audit" },
  "settings:manage": { label: "Manage security settings", endpoint: "PUT /api/settings" },
};

export type InvoiceStatus = "Pending" | "Approved" | "Paid";

export interface Invoice {
  id: string;
  client: string;
  amount: number;
  status: InvoiceStatus;
}

export const INITIAL_INVOICES: Invoice[] = [
  { id: "INV-1042", client: "Northwind Traders", amount: 4200, status: "Pending" },
  { id: "INV-1041", client: "Contoso Ltd", amount: 12750, status: "Approved" },
  { id: "INV-1040", client: "Fabrikam Inc", amount: 860, status: "Paid" },
  { id: "INV-1039", client: "Tailspin Toys", amount: 3300, status: "Pending" },
  { id: "INV-1038", client: "Adventure Works", amount: 9100, status: "Approved" },
];

/** Clients used when a new invoice is created in the demo. */
export const NEW_INVOICE_CLIENTS = ["Wide World Importers", "Litware Inc", "Proseware Inc", "Woodgrove Bank"];

export interface Member {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  invited?: boolean;
}

export const INITIAL_MEMBERS: Member[] = [
  { id: "m1", name: "Sam Patel", email: "sam@example.com", role: "admin" },
  { id: "m2", name: "Jordan Lee", email: "jordan@example.com", role: "manager" },
  { id: "m3", name: "Alex Morgan", email: "alex@example.com", role: "viewer" },
  { id: "m4", name: "Riley Chen", email: "riley@example.com", role: "viewer" },
];

export const INVITE_CANDIDATES = [
  { name: "Taylor Brooks", email: "taylor@example.com" },
  { name: "Casey Kim", email: "casey@example.com" },
  { name: "Morgan Diaz", email: "morgan@example.com" },
];

export interface SecuritySettings {
  requireMfa: boolean;
  enforceSso: boolean;
  sessionHours: 1 | 8 | 24;
}

export const INITIAL_SETTINGS: SecuritySettings = { requireMfa: true, enforceSso: false, sessionHours: 8 };

/** Short explanations shown beside the playground. */
export const RBAC_CONCEPTS = [
  {
    title: "Roles bundle permissions",
    body: "People get roles, roles carry permissions. Change what a Manager can do once, and every manager follows.",
  },
  {
    title: "Deny by default",
    body: "Nothing is allowed unless a role grants it. A missing rule means no access, never accidental access.",
  },
  {
    title: "Least privilege",
    body: "Each role gets only what the job needs. Viewers read; only admins delete or change who can do what.",
  },
  {
    title: "The server has the final say",
    body: "Hiding a button is a convenience, not security. Every request is checked again on the server.",
  },
] as const;

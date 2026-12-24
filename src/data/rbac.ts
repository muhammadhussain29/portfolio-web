import type { Action, Permission, Resource } from "@/lib/rbac/policy";

/**
 * Mock data for the RBAC playground. Everything here is fictional: people are
 * placeholder names and nothing is sent anywhere. State lives in the browser.
 */

export const RESOURCE_LABELS: Record<Resource, string> = {
  dashboard: "Dashboard",
  users: "Users",
  projects: "Projects",
  reports: "Reports",
  content: "Content",
  billing: "Billing",
  settings: "Settings",
};

export const ACTION_LABELS: Record<Action, string> = {
  create: "Create",
  read: "Read",
  update: "Update",
  delete: "Delete",
  export: "Export",
  manage: "Manage",
};

export interface PermissionInfo {
  /** What the permission lets someone do, in plain words. */
  label: string;
  /** The request the mock API would receive. */
  endpoint: string;
}

export const PERMISSION_INFO: Record<Permission, PermissionInfo> = {
  "dashboard:read": { label: "Open the dashboard", endpoint: "GET /api/dashboard" },
  "dashboard:update": { label: "Show and hide widgets", endpoint: "PATCH /api/dashboard" },
  "dashboard:export": { label: "Export a snapshot", endpoint: "GET /api/dashboard/export" },
  "users:create": { label: "Invite users", endpoint: "POST /api/users" },
  "users:read": { label: "View the user list", endpoint: "GET /api/users" },
  "users:update": { label: "Suspend and reactivate users", endpoint: "PATCH /api/users/:id" },
  "users:delete": { label: "Remove users", endpoint: "DELETE /api/users/:id" },
  "users:export": { label: "Export the user list", endpoint: "GET /api/users/export" },
  "users:manage": { label: "Assign roles to users", endpoint: "PUT /api/users/:id/role" },
  "projects:create": { label: "Create projects", endpoint: "POST /api/projects" },
  "projects:read": { label: "View projects", endpoint: "GET /api/projects" },
  "projects:update": { label: "Change project status", endpoint: "PATCH /api/projects/:id" },
  "projects:delete": { label: "Delete projects", endpoint: "DELETE /api/projects/:id" },
  "projects:export": { label: "Export projects", endpoint: "GET /api/projects/export" },
  "projects:manage": { label: "Reassign project owners", endpoint: "PUT /api/projects/:id/owner" },
  "reports:create": { label: "Generate reports", endpoint: "POST /api/reports" },
  "reports:read": { label: "View reports", endpoint: "GET /api/reports" },
  "reports:delete": { label: "Delete reports", endpoint: "DELETE /api/reports/:id" },
  "reports:export": { label: "Download reports", endpoint: "GET /api/reports/:id/export" },
  "reports:manage": { label: "Schedule reports", endpoint: "PUT /api/reports/:id/schedule" },
  "content:create": { label: "Write drafts", endpoint: "POST /api/content" },
  "content:read": { label: "Read content", endpoint: "GET /api/content" },
  "content:update": { label: "Edit content", endpoint: "PATCH /api/content/:id" },
  "content:delete": { label: "Delete content", endpoint: "DELETE /api/content/:id" },
  "content:export": { label: "Export content", endpoint: "GET /api/content/export" },
  "content:manage": { label: "Publish and hide content", endpoint: "PUT /api/content/:id/visibility" },
  "billing:read": { label: "View invoices and plan", endpoint: "GET /api/billing" },
  "billing:update": { label: "Mark invoices as paid", endpoint: "PATCH /api/billing/invoices/:id" },
  "billing:export": { label: "Export invoices", endpoint: "GET /api/billing/export" },
  "billing:manage": { label: "Change the plan", endpoint: "PUT /api/billing/plan" },
  "settings:read": { label: "View settings", endpoint: "GET /api/settings" },
  "settings:update": { label: "Edit general settings", endpoint: "PATCH /api/settings" },
  "settings:manage": { label: "Change security policy", endpoint: "PUT /api/settings/security" },
};

/* ------------------------------------------------------------ Mock records */

export interface MockUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  status: "Active" | "Suspended" | "Invited";
}

export const INITIAL_USERS: MockUser[] = [
  { id: "u1", name: "Sam Patel", email: "sam@example.com", roleId: "admin", status: "Active" },
  { id: "u2", name: "Jordan Lee", email: "jordan@example.com", roleId: "editor", status: "Active" },
  { id: "u3", name: "Alex Morgan", email: "alex@example.com", roleId: "viewer", status: "Active" },
  { id: "u4", name: "Riley Chen", email: "riley@example.com", roleId: "custom", status: "Suspended" },
];

export const INVITE_CANDIDATES = [
  { name: "Taylor Brooks", email: "taylor@example.com" },
  { name: "Casey Kim", email: "casey@example.com" },
  { name: "Morgan Diaz", email: "morgan@example.com" },
];

export const PROJECT_STATUSES = ["Planned", "Active", "Done"] as const;
export type MockProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface MockProject {
  id: string;
  name: string;
  owner: string;
  status: MockProjectStatus;
}

export const PROJECT_OWNERS = ["Sam Patel", "Jordan Lee", "Alex Morgan"];

export const INITIAL_PROJECTS: MockProject[] = [
  { id: "p1", name: "Customer portal", owner: "Jordan Lee", status: "Active" },
  { id: "p2", name: "Billing migration", owner: "Sam Patel", status: "Planned" },
  { id: "p3", name: "Help centre", owner: "Alex Morgan", status: "Done" },
];

export const NEW_PROJECT_NAMES = ["Mobile onboarding", "Search rebuild", "Partner API", "Status page"];

export interface MockReport {
  id: string;
  name: string;
  rows: number;
  schedule: "Off" | "Weekly";
}

export const INITIAL_REPORTS: MockReport[] = [
  { id: "r1", name: "Sign-ins by role", rows: 128, schedule: "Weekly" },
  { id: "r2", name: "Permission changes", rows: 42, schedule: "Off" },
];

export const NEW_REPORT_NAMES = ["Inactive accounts", "Project throughput", "Content reviews"];

export interface MockContent {
  id: string;
  title: string;
  status: "Draft" | "Published" | "Hidden";
  revision: number;
}

export const INITIAL_CONTENT: MockContent[] = [
  { id: "c1", title: "Getting started guide", status: "Published", revision: 4 },
  { id: "c2", title: "Release notes", status: "Draft", revision: 2 },
  { id: "c3", title: "Community comment #118", status: "Published", revision: 1 },
];

export const NEW_CONTENT_TITLES = ["Security FAQ", "Migration checklist", "Keyboard shortcuts"];

export interface MockInvoice {
  id: string;
  amount: number;
  status: "Due" | "Paid";
}

export const INITIAL_INVOICES: MockInvoice[] = [
  { id: "INV-1042", amount: 4200, status: "Due" },
  { id: "INV-1041", amount: 4200, status: "Paid" },
  { id: "INV-1040", amount: 3900, status: "Paid" },
];

export const PLANS = ["Starter", "Team", "Enterprise"] as const;
export type MockPlan = (typeof PLANS)[number];

export interface MockSettings {
  workspace: string;
  weeklyDigest: boolean;
  requireMfa: boolean;
  enforceSso: boolean;
  sessionHours: number;
}

export const INITIAL_SETTINGS: MockSettings = {
  workspace: "Northwind",
  weeklyDigest: true,
  requireMfa: true,
  enforceSso: false,
  sessionHours: 8,
};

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
    title: "Inheritance has a cost",
    body: "Give Viewer a permission and every role built on it gets it too. That saves work, and it is how access quietly spreads.",
  },
  {
    title: "The server has the final say",
    body: "Hiding a button is a convenience, not security. Every request is checked again on the server.",
  },
] as const;

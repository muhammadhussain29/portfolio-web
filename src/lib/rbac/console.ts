import {
  INITIAL_CONTENT,
  INITIAL_INVOICES,
  INITIAL_PROJECTS,
  INITIAL_REPORTS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
  INVITE_CANDIDATES,
  NEW_CONTENT_TITLES,
  NEW_PROJECT_NAMES,
  NEW_REPORT_NAMES,
  PROJECT_OWNERS,
  PROJECT_STATUSES,
  type MockContent,
  type MockInvoice,
  type MockPlan,
  type MockProject,
  type MockReport,
  type MockSettings,
  type MockUser,
} from "@/data/rbac";
import { FALLBACK_ROLE_ID } from "./policy";

/** State of the mock workspace the playground's console operates on. */

export const WIDGETS = ["Totals", "Recent activity"] as const;
export type Widget = (typeof WIDGETS)[number];

export interface ConsoleState {
  users: MockUser[];
  projects: MockProject[];
  reports: MockReport[];
  content: MockContent[];
  invoices: MockInvoice[];
  plan: MockPlan;
  settings: MockSettings;
  hiddenWidgets: Widget[];
  activity: { id: number; text: string }[];
  seq: number;
}

export type ConsoleAction =
  | { type: "widget/toggle"; widget: Widget }
  | { type: "user/invite" }
  | { type: "user/suspend"; id: string }
  | { type: "user/role"; id: string; roleId: string; roleName: string }
  | { type: "user/remove"; id: string }
  | { type: "project/create" }
  | { type: "project/status"; id: string }
  | { type: "project/owner"; id: string }
  | { type: "project/delete"; id: string }
  | { type: "report/create" }
  | { type: "report/schedule"; id: string }
  | { type: "report/delete"; id: string }
  | { type: "content/create" }
  | { type: "content/edit"; id: string }
  | { type: "content/visibility"; id: string }
  | { type: "content/delete"; id: string }
  | { type: "invoice/paid"; id: string }
  | { type: "plan"; plan: MockPlan }
  | { type: "settings"; patch: Partial<MockSettings>; text: string }
  | { type: "log"; text: string }
  | { type: "reset" };

export const INITIAL_CONSOLE_STATE: ConsoleState = {
  users: INITIAL_USERS,
  projects: INITIAL_PROJECTS,
  reports: INITIAL_REPORTS,
  content: INITIAL_CONTENT,
  invoices: INITIAL_INVOICES,
  plan: "Team",
  settings: INITIAL_SETTINGS,
  hiddenWidgets: [],
  activity: [
    { id: 2, text: "Release notes saved as a draft" },
    { id: 1, text: "Multi-factor sign-in turned on" },
  ],
  seq: 3,
};

/** First name in the list not already used, so created rows never repeat. */
function unused(names: readonly string[], taken: string[]): string {
  return names.find((name) => !taken.includes(name)) ?? `${names[0]} ${taken.length + 1}`;
}

function patchById<T extends { id: string }>(items: T[], id: string, patch: (item: T) => Partial<T>): T[] {
  return items.map((item) => (item.id === id ? { ...item, ...patch(item) } : item));
}

export function inviteCandidate(state: ConsoleState) {
  return INVITE_CANDIDATES.find((person) => !state.users.some((user) => user.email === person.email));
}

export function consoleReducer(state: ConsoleState, action: ConsoleAction): ConsoleState {
  const id = `n${state.seq}`;
  /** Applies a change and records it in the activity list. */
  const done = (text: string, patch: Partial<ConsoleState> = {}): ConsoleState => ({
    ...state,
    ...patch,
    activity: [{ id: state.seq, text }, ...state.activity].slice(0, 6),
    seq: state.seq + 1,
  });

  switch (action.type) {
    case "widget/toggle": {
      const hidden = state.hiddenWidgets.includes(action.widget);
      return done(`${action.widget} widget ${hidden ? "shown" : "hidden"}`, {
        hiddenWidgets: hidden ? state.hiddenWidgets.filter((item) => item !== action.widget) : [...state.hiddenWidgets, action.widget],
      });
    }
    case "user/invite": {
      const person = inviteCandidate(state);
      if (!person) return state;
      return done(`${person.name} invited`, {
        users: [...state.users, { id, ...person, roleId: FALLBACK_ROLE_ID, status: "Invited" }],
      });
    }
    case "user/suspend": {
      const user = state.users.find((item) => item.id === action.id);
      if (!user) return state;
      const status = user.status === "Suspended" ? "Active" : "Suspended";
      return done(`${user.name} ${status === "Active" ? "reactivated" : "suspended"}`, {
        users: patchById(state.users, user.id, () => ({ status })),
      });
    }
    case "user/role": {
      const user = state.users.find((item) => item.id === action.id);
      if (!user) return state;
      return done(`${user.name} is now ${action.roleName}`, {
        users: patchById(state.users, user.id, () => ({ roleId: action.roleId })),
      });
    }
    case "user/remove": {
      const user = state.users.find((item) => item.id === action.id);
      return user ? done(`${user.name} removed`, { users: state.users.filter((item) => item.id !== user.id) }) : state;
    }
    case "project/create": {
      const name = unused(NEW_PROJECT_NAMES, state.projects.map((item) => item.name));
      return done(`${name} created`, {
        projects: [{ id, name, owner: PROJECT_OWNERS[0], status: "Planned" }, ...state.projects],
      });
    }
    case "project/status":
    case "project/owner": {
      const project = state.projects.find((item) => item.id === action.id);
      if (!project) return state;
      if (action.type === "project/status") {
        const status = PROJECT_STATUSES[(PROJECT_STATUSES.indexOf(project.status) + 1) % PROJECT_STATUSES.length];
        return done(`${project.name} moved to ${status}`, { projects: patchById(state.projects, project.id, () => ({ status })) });
      }
      const owner = PROJECT_OWNERS[(PROJECT_OWNERS.indexOf(project.owner) + 1) % PROJECT_OWNERS.length];
      return done(`${project.name} reassigned to ${owner}`, { projects: patchById(state.projects, project.id, () => ({ owner })) });
    }
    case "project/delete": {
      const project = state.projects.find((item) => item.id === action.id);
      return project ? done(`${project.name} deleted`, { projects: state.projects.filter((item) => item.id !== project.id) }) : state;
    }
    case "report/create": {
      const name = unused(NEW_REPORT_NAMES, state.reports.map((item) => item.name));
      return done(`${name} generated`, { reports: [{ id, name, rows: 60 + state.seq * 7, schedule: "Off" }, ...state.reports] });
    }
    case "report/schedule": {
      const report = state.reports.find((item) => item.id === action.id);
      if (!report) return state;
      const schedule = report.schedule === "Off" ? "Weekly" : "Off";
      return done(schedule === "Weekly" ? `${report.name} scheduled weekly` : `${report.name} unscheduled`, {
        reports: patchById(state.reports, report.id, () => ({ schedule })),
      });
    }
    case "report/delete": {
      const report = state.reports.find((item) => item.id === action.id);
      return report ? done(`${report.name} deleted`, { reports: state.reports.filter((item) => item.id !== report.id) }) : state;
    }
    case "content/create": {
      const title = unused(NEW_CONTENT_TITLES, state.content.map((item) => item.title));
      return done(`${title} drafted`, { content: [{ id, title, status: "Draft", revision: 1 }, ...state.content] });
    }
    case "content/edit": {
      const item = state.content.find((entry) => entry.id === action.id);
      if (!item) return state;
      return done(`${item.title} edited`, { content: patchById(state.content, item.id, (entry) => ({ revision: entry.revision + 1 })) });
    }
    case "content/visibility": {
      const item = state.content.find((entry) => entry.id === action.id);
      if (!item) return state;
      const status = item.status === "Published" ? "Hidden" : "Published";
      return done(`${item.title} ${status.toLowerCase()}`, { content: patchById(state.content, item.id, () => ({ status })) });
    }
    case "content/delete": {
      const item = state.content.find((entry) => entry.id === action.id);
      return item ? done(`${item.title} deleted`, { content: state.content.filter((entry) => entry.id !== item.id) }) : state;
    }
    case "invoice/paid":
      return done(`${action.id} marked as paid`, { invoices: patchById(state.invoices, action.id, () => ({ status: "Paid" })) });
    case "plan":
      return action.plan === state.plan ? state : done(`Plan changed to ${action.plan}`, { plan: action.plan });
    case "settings":
      return done(action.text, { settings: { ...state.settings, ...action.patch } });
    case "log":
      return done(action.text);
    case "reset":
      return INITIAL_CONSOLE_STATE;
  }
}

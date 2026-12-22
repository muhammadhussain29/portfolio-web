import type { ServiceSlug } from "@/types";

/**
 * Client-safe contact configuration shared by the form (instant feedback) and
 * the API route (authoritative Zod validation). Never put secrets here.
 */

export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  subject: { min: 3, max: 120 },
  message: { min: 20, max: 5000 },
  /** Messages with more links than this are rejected as likely spam. */
  maxLinks: 3,
  /** Submissions faster than this after the form appears are rejected. */
  minFillMs: 3000,
  /** Raw request bodies above this size are rejected (bytes). */
  // Worst case: 5,000 chars of 3-byte UTF-8 (with JSON escapes) + other fields + 2 KB Turnstile token.
  maxBodyBytes: 32 * 1024,
} as const;

export interface InquiryOption {
  value: string;
  label: string;
  /** Project enquiries reveal the optional budget and timeline fields. */
  project: boolean;
}

const SERVICE_INQUIRIES: { value: ServiceSlug; label: string }[] = [
  { value: "frontend-development", label: "Frontend development" },
  { value: "full-stack-development", label: "Full-stack application" },
  { value: "saas-dashboards", label: "SaaS or dashboard" },
  { value: "authentication-access-control", label: "Authentication & RBAC" },
  { value: "api-integration", label: "API integration" },
  { value: "ui-implementation", label: "UI implementation" },
  { value: "localization-rtl", label: "Localization & RTL" },
];

export const INQUIRY_OPTIONS: InquiryOption[] = [
  ...SERVICE_INQUIRIES.map((option) => ({ ...option, project: true })),
  { value: "job-opportunity", label: "Job opportunity", project: false },
  { value: "collaboration", label: "Collaboration", project: false },
  { value: "other", label: "Something else", project: false },
];

/** Visitor-provided ranges — not a price list. Edit freely. */
export const BUDGET_OPTIONS = [
  { value: "not-sure", label: "Not sure yet" },
  { value: "under-1k", label: "Under $1,000" },
  { value: "1k-5k", label: "$1,000 – $5,000" },
  { value: "5k-15k", label: "$5,000 – $15,000" },
  { value: "15k-plus", label: "$15,000+" },
] as const;

export const TIMELINE_OPTIONS = [
  { value: "asap", label: "As soon as possible" },
  { value: "within-month", label: "Within a month" },
  { value: "1-3-months", label: "1–3 months" },
  { value: "flexible", label: "Flexible" },
] as const;

export const INQUIRY_VALUES = INQUIRY_OPTIONS.map((option) => option.value) as [string, ...string[]];
export const BUDGET_VALUES = BUDGET_OPTIONS.map((option) => option.value) as [string, ...string[]];
export const TIMELINE_VALUES = TIMELINE_OPTIONS.map((option) => option.value) as [string, ...string[]];

export function labelFor(options: readonly { value: string; label: string }[], value: string | undefined) {
  return options.find((option) => option.value === value)?.label;
}

/**
 * Honeypot input name. Deliberately meaningless, so browser and password-manager
 * autofill never recognises it (a field called "website" can be autofilled).
 */
export const HONEYPOT_FIELD = "hp_contact_ref";

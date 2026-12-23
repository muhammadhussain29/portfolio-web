/**
 * Availability shown on /contact, /services and in the footer.
 *
 * Only verified facts are used by default: the current role (LinkedIn) and
 * openness to relocation (CV). Edit `status` / `headline` when you decide how
 * you want to present freelance or full-time availability.
 */
export const AVAILABILITY = {
  /** "open" shows a green indicator; "limited" amber; "closed" hides the indicator. */
  status: "open" as "open" | "limited" | "closed",
  headline: "Open to conversations",
  detail:
    "Currently a Junior Software Engineer at Intrapreneur. Open to relocation, and happy to hear about roles, collaborations and project enquiries.",
  timezone: "Pakistan Standard Time (UTC+5)",
} as const;

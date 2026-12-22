import { z } from "zod";
import { BUDGET_VALUES, CONTACT_LIMITS, INQUIRY_VALUES, TIMELINE_VALUES } from "@/data/contact";
import { countLinks } from "./validate";
import { HONEYPOT_FIELD } from "@/data/contact";

/** Control characters except tab (\t) and newline (\n). */
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F]/;
/** Any line break — header-like fields must be a single line. */
const LINE_BREAKS = /[\r\n\u2028\u2029]/;
/**
 * Bidi overrides/isolates, directional marks, zero-width space and BOM: they can
 * disguise a subject line in the inbox. ZWJ/ZWNJ stay allowed (emoji, Urdu, Persian).
 */
export const DECEPTIVE_CHARS = /[\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/;

const singleLine = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, `${label} is too short.`)
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine(
      (value) => !LINE_BREAKS.test(value) && !CONTROL_CHARS.test(value) && !DECEPTIVE_CHARS.test(value),
      `${label} contains invalid characters.`,
    );

/** Authoritative server-side validation for /api/contact. */
export const contactSchema = z
  .object({
    name: singleLine("Name", CONTACT_LIMITS.name.min, CONTACT_LIMITS.name.max),
    email: z
      .string({ error: "Email is required." })
      .trim()
      .max(CONTACT_LIMITS.email.max, "Email is too long.")
      .refine((value) => !LINE_BREAKS.test(value), "Email contains invalid characters.")
      .pipe(z.email("Enter a valid email address.")),
    subject: singleLine("Subject", CONTACT_LIMITS.subject.min, CONTACT_LIMITS.subject.max),
    message: z
      .string({ error: "Message is required." })
      .trim()
      .min(CONTACT_LIMITS.message.min, `Message must be at least ${CONTACT_LIMITS.message.min} characters.`)
      .max(CONTACT_LIMITS.message.max, `Message must be ${CONTACT_LIMITS.message.max} characters or fewer.`)
      .refine((value) => !CONTROL_CHARS.test(value.replace(/\r\n?/g, "\n")), "Message contains invalid characters.")
      .refine((value) => countLinks(value) <= CONTACT_LIMITS.maxLinks, `Include no more than ${CONTACT_LIMITS.maxLinks} links.`),
    inquiry: z.enum(INQUIRY_VALUES, { error: "Choose what your message is about." }),
    budget: z.enum(BUDGET_VALUES).optional(),
    timeline: z.enum(TIMELINE_VALUES).optional(),
    /**
     * Milliseconds the visitor spent on the form, measured on the client with a
     * monotonic clock (time-trap heuristic; immune to device clock skew).
     */
    elapsedMs: z.number().int().min(0).max(30 * 24 * 60 * 60 * 1000),
    /** Honeypot — checked before schema validation; must be empty. */
    [HONEYPOT_FIELD]: z.string().max(200).optional(),
    turnstileToken: z.string().max(2048).optional(),
  })
  .strict();

export type ContactSubmission = z.infer<typeof contactSchema>;

/** First message per field, for inline display. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const flattened = z.flattenError(error);
  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(flattened.fieldErrors) as [string, string[] | undefined][]) {
    if (messages?.[0]) result[field] = messages[0];
  }
  return result;
}

import { CONTACT_LIMITS } from "@/data/contact";

/**
 * Lightweight client-side checks for instant feedback. The API route repeats
 * every rule with Zod and is the only authority.
 */
export type ContactField = "name" | "email" | "subject" | "message" | "inquiry";
export type FieldErrors = Partial<Record<ContactField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_PATTERN = /\bhttps?:\/\/|\bwww\./gi;

export function countLinks(text: string): number {
  return text.match(URL_PATTERN)?.length ?? 0;
}

export function validateField(field: ContactField, rawValue: string): string | undefined {
  const value = rawValue.trim();
  switch (field) {
    case "name":
      if (!value) return "Enter your name.";
      if (value.length < CONTACT_LIMITS.name.min) return "Name is too short.";
      if (value.length > CONTACT_LIMITS.name.max) return `Keep your name under ${CONTACT_LIMITS.name.max} characters.`;
      return undefined;
    case "email":
      if (!value) return "Enter your email address so I can reply.";
      if (value.length > CONTACT_LIMITS.email.max || !EMAIL_PATTERN.test(value)) {
        return "Enter a valid email address, like name@example.com.";
      }
      return undefined;
    case "subject":
      if (!value) return "Add a short subject.";
      if (value.length < CONTACT_LIMITS.subject.min) return "Subject is too short.";
      if (value.length > CONTACT_LIMITS.subject.max) {
        return `Keep the subject under ${CONTACT_LIMITS.subject.max} characters.`;
      }
      return undefined;
    case "message":
      if (!value) return "Write a message.";
      if (value.length < CONTACT_LIMITS.message.min) {
        return `Add a little more detail — at least ${CONTACT_LIMITS.message.min} characters.`;
      }
      if (value.length > CONTACT_LIMITS.message.max) {
        return `Keep the message under ${CONTACT_LIMITS.message.max.toLocaleString("en-US")} characters.`;
      }
      if (countLinks(value) > CONTACT_LIMITS.maxLinks) {
        return `Include no more than ${CONTACT_LIMITS.maxLinks} links.`;
      }
      return undefined;
    case "inquiry":
      return value ? undefined : "Choose what your message is about.";
  }
}

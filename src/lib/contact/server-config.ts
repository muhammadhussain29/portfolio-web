import "server-only";
import { PROFILE } from "@/data/profile";

/**
 * Server-only contact configuration. Secrets are read from process.env at
 * request time and never exported to client code.
 *
 * Required for delivery:  RESEND_API_KEY, CONTACT_FROM_EMAIL
 * Optional:               CONTACT_TO_EMAIL (defaults to the verified profile email)
 *                         TURNSTILE_SECRET_KEY (+ NEXT_PUBLIC_TURNSTILE_SITE_KEY)
 */
export interface ContactServerConfig {
  resendApiKey: string | null;
  fromAddress: string | null;
  /** Fixed recipient — never derived from the request. */
  recipient: string;
  turnstileSecret: string | null;
}

/** "Name <email@domain>" or "email@domain", single line, no control chars. */
const FROM_PATTERN = /^(?:[^<>\r\n]{1,64} <[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/;
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function readEnv(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

export function getContactConfig(): ContactServerConfig {
  const from = readEnv("CONTACT_FROM_EMAIL");
  const to = readEnv("CONTACT_TO_EMAIL");

  return {
    resendApiKey: readEnv("RESEND_API_KEY"),
    fromAddress: from && FROM_PATTERN.test(from) ? from : null,
    recipient: to && EMAIL_PATTERN.test(to) ? to : PROFILE.email,
    turnstileSecret: readEnv("TURNSTILE_SECRET_KEY"),
  };
}

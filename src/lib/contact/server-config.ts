import "server-only";
import { PROFILE } from "@/data/profile";

/**
 * Server-only contact configuration. Secrets are read from process.env at
 * request time and never exported to client code.
 *
 * Required for delivery, one of:
 *   SMTP (e.g. Gmail):    MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD
 *                         (+ MAIL_PORT, MAIL_FROM_ADDRESS, MAIL_FROM_NAME)
 *   Resend:               RESEND_API_KEY, CONTACT_FROM_EMAIL
 * SMTP is used when both are set.
 * Optional:               CONTACT_TO_EMAIL (defaults to the verified profile email)
 *                         TURNSTILE_SECRET_KEY (+ NEXT_PUBLIC_TURNSTILE_SITE_KEY)
 */
export interface SmtpConfig {
  host: string;
  port: number;
  username: string;
  password: string;
}

export interface ContactServerConfig {
  smtp: SmtpConfig | null;
  /** Sender for SMTP: "Name <address>". */
  smtpFrom: string | null;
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

function readSmtp(): Pick<ContactServerConfig, "smtp" | "smtpFrom"> {
  const host = readEnv("MAIL_HOST");
  const username = readEnv("MAIL_USERNAME");
  const password = readEnv("MAIL_PASSWORD");
  const port = Number(readEnv("MAIL_PORT") ?? "587");
  const address = readEnv("MAIL_FROM_ADDRESS") ?? username;
  const name = readEnv("MAIL_FROM_NAME") ?? "Portfolio contact form";
  const from = `${name} <${address}>`;

  if (!host || !username || !password || !Number.isInteger(port) || !FROM_PATTERN.test(from)) {
    return { smtp: null, smtpFrom: null };
  }
  return { smtp: { host, port, username, password }, smtpFrom: from };
}

export function getContactConfig(): ContactServerConfig {
  const from = readEnv("CONTACT_FROM_EMAIL");
  const to = readEnv("CONTACT_TO_EMAIL");

  return {
    ...readSmtp(),
    resendApiKey: readEnv("RESEND_API_KEY"),
    fromAddress: from && FROM_PATTERN.test(from) ? from : null,
    recipient: to && EMAIL_PATTERN.test(to) ? to : PROFILE.email,
    turnstileSecret: readEnv("TURNSTILE_SECRET_KEY"),
  };
}

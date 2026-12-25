import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sign-in for the analytics page: one shared password, checked on the server, and a
 * signed cookie. It keeps the statistics private, but it is only as strong as the
 * password, and there are no accounts or second factor.
 */

export const SESSION_COOKIE = "analytics_session";
const SESSION_MS = 12 * 60 * 60 * 1000;

const readPassword = () => process.env.ANALYTICS_PASSWORD?.trim() ?? "";
const digest = (value: string) => createHash("sha256").update(value).digest();

export const isPasswordSet = () => readPassword() !== "";

export function isPassword(value: string): boolean {
  return isPasswordSet() && timingSafeEqual(digest(value), digest(readPassword()));
}

/** Changing the password or the API token ends every session. */
function sign(expires: string): Buffer {
  const key = digest(`analytics-session:${readPassword()}:${process.env.GOATCOUNTER_API_TOKEN ?? ""}`);
  return createHmac("sha256", key).update(expires).digest();
}

export function createSession(): string {
  const expires = String(Date.now() + SESSION_MS);
  return `${expires}.${sign(expires).toString("hex")}`;
}

export function isSession(value: string | undefined): boolean {
  const match = /^(\d{13})\.([0-9a-f]{64})$/.exec(value ?? "");
  if (!match || !isPasswordSet() || Number(match[1]) < Date.now()) return false;
  return timingSafeEqual(Buffer.from(match[2], "hex"), sign(match[1]));
}

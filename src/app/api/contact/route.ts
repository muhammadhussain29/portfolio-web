import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { CONTACT_LIMITS, HONEYPOT_FIELD } from "@/data/contact";
import { IS_SITE_URL_CONFIGURED, SITE_URL } from "@/lib/config";
import { buildContactEmail, sendWithResend } from "@/lib/contact/email";
import { SlidingWindowLimiter } from "@/lib/contact/rate-limit";
import { contactSchema, fieldErrorsFrom } from "@/lib/contact/schema";
import { getContactConfig } from "@/lib/contact/server-config";
import { sendWithSmtp } from "@/lib/contact/smtp";
import { verifyTurnstile } from "@/lib/contact/turnstile";

/**
 * POST /api/contact
 *
 * Pipeline (cheapest checks first):
 *  1. Content-Type must be application/json                    → 415
 *  2. Origin / Sec-Fetch-Site must be same-origin              → 403
 *  3. Body size cap (Content-Length, then actual length)       → 413
 *  4. Per-IP rate limit (5 / 10 min; only with a trusted IP)  → 429 + Retry-After
 *  5. Parse JSON                                               → 400
 *  6. Honeypot filled                                          → 200 (silently dropped)
 *  7. Zod validation                                           → 400 + field errors
 *  8. Time-trap (submitted too fast)                           → 400
 *  9. Turnstile (only when TURNSTILE_SECRET_KEY is set)        → 400
 * 10. Email provider configured                                → 503
 * 11. Global send cap (30 / hour per instance)                 → 429
 * 12. Send via SMTP or Resend (fixed recipient, escaped)       → 200 | 502
 *
 * Logs contain an outcome, a reason and a keyed, truncated IP hash — never
 * the message, name or email address.
 */

const perIpLimiter = new SlidingWindowLimiter(5, 10 * 60 * 1000);
const globalSendLimiter = new SlidingWindowLimiter(30, 60 * 60 * 1000, 1);
const GLOBAL_KEY = "global";

/** Extra allowed origins, e.g. both apex and www: CONTACT_ALLOWED_ORIGINS="https://a.com,https://www.a.com". */
const EXTRA_ORIGINS = (process.env.CONTACT_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((value) => {
    try {
      return new URL(value.trim()).origin;
    } catch {
      return null;
    }
  })
  .filter((value): value is string => value !== null && value !== "null");

const BASE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

function json(status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...BASE_HEADERS, ...headers } });
}

/**
 * Client IP for rate limiting, read only from a header a trusted proxy sets:
 *  - on Vercel, `x-vercel-forwarded-for` (set by the platform);
 *  - elsewhere, the header named in CONTACT_IP_HEADER (e.g. `cf-connecting-ip`,
 *    `x-real-ip`, or `x-forwarded-for`, whose RIGHTMOST hop is used).
 * Without one, the IP is unknown: forwarding headers are client-controlled
 * unless a proxy overwrites them, so they are not trusted by default.
 */
const IP_HEADER = (
  process.env.CONTACT_IP_HEADER?.trim() || (process.env.VERCEL ? "x-vercel-forwarded-for" : "")
).toLowerCase();

function clientIp(request: Request): string | null {
  if (!IP_HEADER) return null;
  const value = request.headers.get(IP_HEADER);
  if (!value) return null;
  const hops = value.split(",").map((hop) => hop.trim()).filter(Boolean);
  const ip = IP_HEADER === "x-forwarded-for" ? hops.at(-1) : hops[0];
  return ip && ip.length <= 64 ? ip : null;
}

/** Per-process key: log hashes correlate within an instance but can't be reversed by brute force. */
const IP_HASH_KEY = randomBytes(32);

function hashIp(ip: string | null): string {
  if (!ip) return "unknown";
  return createHmac("sha256", IP_HASH_KEY).update(ip).digest("hex").slice(0, 12);
}

/** Reads the body with a hard byte cap, so chunked uploads can't exhaust memory. */
async function readBodyLimited(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}


function requestOrigin(request: Request): { origin: string | null; hostname: string | null } {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return { origin: null, hostname: null };
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const protocol =
    forwardedProto === "https" || forwardedProto === "http"
      ? forwardedProto
      : new URL(request.url).protocol.replace(":", "");
  try {
    const url = new URL(`${protocol}://${host}`);
    return { origin: url.origin, hostname: url.hostname };
  } catch {
    return { origin: null, hostname: null };
  }
}

function log(outcome: "sent" | "rejected" | "dropped" | "failed", reason: string, ipHash: string, extra = {}) {
  const entry = JSON.stringify({ scope: "contact", outcome, reason, ip: ipHash, ...extra });
  if (outcome === "failed") console.error(entry);
  else console.info(entry);
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const ipHash = hashIp(ip);

  // 1. Content type
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    log("rejected", "content-type", ipHash);
    return json(415, { ok: false, error: "Unsupported content type." });
  }

  // 2. Origin — browsers always send Origin on cross-origin and same-origin POSTs.
  const self = requestOrigin(request);
  const allowedOrigins = new Set<string>();
  if (self.origin) allowedOrigins.add(self.origin);
  if (IS_SITE_URL_CONFIGURED) allowedOrigins.add(new URL(SITE_URL).origin);
  for (const extra of EXTRA_ORIGINS) allowedOrigins.add(extra);

  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin || !allowedOrigins.has(origin) || (fetchSite && fetchSite !== "same-origin")) {
    log("rejected", "origin", ipHash);
    return json(403, { ok: false, error: "Request origin not allowed." });
  }

  // 3. Body size
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > CONTACT_LIMITS.maxBodyBytes) {
    log("rejected", "body-too-large", ipHash);
    return json(413, { ok: false, error: "Message is too large." });
  }
  const raw = await readBodyLimited(request, CONTACT_LIMITS.maxBodyBytes);
  if (raw === null) {
    log("rejected", "body-too-large", ipHash);
    return json(413, { ok: false, error: "Message is too large." });
  }

  // 4. Per-IP rate limit (counts every attempt that reaches this point). Skipped
  //    when no trusted IP is available — one shared bucket would block everyone;
  //    the global send cap (step 11) still applies.
  const limit = ip ? perIpLimiter.take(ip) : null;
  if (limit && !limit.allowed) {
    log("rejected", "rate-limit-ip", ipHash);
    return json(
      429,
      { ok: false, error: "Too many messages from this connection. Try again later.", retryAfter: limit.retryAfterSeconds },
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  // 5. JSON
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    log("rejected", "invalid-json", ipHash);
    return json(400, { ok: false, error: "Invalid request body." });
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    log("rejected", "invalid-json", ipHash);
    return json(400, { ok: false, error: "Invalid request body." });
  }

  // 6. Honeypot — pretend success so bots learn nothing.
  const honeypot = (payload as Record<string, unknown>)[HONEYPOT_FIELD];
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    log("dropped", "honeypot", ipHash);
    return json(200, { ok: true });
  }

  // 7. Schema validation
  const parsed = contactSchema.safeParse(payload);
  if (!parsed.success) {
    log("rejected", "validation", ipHash);
    return json(400, {
      ok: false,
      error: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    });
  }
  const submission = parsed.data;

  // 8. Time-trap: real people take more than a few seconds to fill the form.
  //    Measured on the client with a monotonic clock, so clock skew can't matter.
  const now = Date.now();
  if (submission.elapsedMs < CONTACT_LIMITS.minFillMs) {
    log("rejected", "time-trap", ipHash);
    return json(400, { ok: false, error: "Please take a moment to review your message, then send it again." });
  }

  const config = getContactConfig();

  // 9. Turnstile (optional)
  if (config.turnstileSecret) {
    if (!submission.turnstileToken) {
      log("rejected", "turnstile-missing", ipHash);
      return json(400, { ok: false, error: "Complete the verification check, then send again." });
    }
    const expectedHostnames = [self.hostname, IS_SITE_URL_CONFIGURED ? new URL(SITE_URL).hostname : null].filter(
      (value): value is string => Boolean(value),
    );
    const verification = await verifyTurnstile({
      secret: config.turnstileSecret,
      token: submission.turnstileToken,
      remoteIp: ip,
      expectedHostnames,
    });
    if (!verification.ok) {
      log("rejected", verification.reason, ipHash);
      return json(400, { ok: false, error: "Verification failed. Refresh the check and try again." });
    }
  }

  // 10. Provider configuration — never pretend delivery works without it.
  const { smtp, smtpFrom, resendApiKey, fromAddress } = config;
  if (!(smtp && smtpFrom) && !(resendApiKey && fromAddress)) {
    log("failed", "email-not-configured", ipHash);
    return json(503, {
      ok: false,
      code: "not_configured",
      error: "The contact form isn't connected to an email service yet. Please email me directly instead.",
    });
  }

  // 11. Global cap protects the inbox and provider quota from distributed abuse.
  const globalLimit = globalSendLimiter.check(GLOBAL_KEY, now);
  if (!globalLimit.allowed) {
    log("rejected", "rate-limit-global", ipHash);
    return json(
      429,
      { ok: false, error: "The contact form is receiving a lot of messages. Try again later or email me directly." },
      { "Retry-After": String(globalLimit.retryAfterSeconds) },
    );
  }
  globalSendLimiter.take(GLOBAL_KEY, now);

  // 12. Send
  const email = buildContactEmail(submission, new Date(now));
  const message = { to: config.recipient, replyTo: submission.email, email };
  const result =
    smtp && smtpFrom
      ? await sendWithSmtp({ ...message, smtp, from: smtpFrom })
      : await sendWithResend({
          ...message,
          apiKey: resendApiKey ?? "",
          from: fromAddress ?? "",
          idempotencyKey: `contact-${randomUUID()}`,
        });

  if (!result.ok) {
    log("failed", "provider-error", ipHash, { status: result.status, code: result.code });
    return json(502, {
      ok: false,
      code: "send_failed",
      error: "Your message couldn't be sent right now. Please try again in a few minutes or email me directly.",
    });
  }

  log("sent", "ok", ipHash, { inquiry: submission.inquiry });
  return json(200, { ok: true });
}

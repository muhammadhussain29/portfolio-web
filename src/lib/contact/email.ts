import "server-only";
import { BUDGET_OPTIONS, INQUIRY_OPTIONS, TIMELINE_OPTIONS, labelFor } from "@/data/contact";
import { SITE_CONFIG } from "@/lib/config";
import type { ContactSubmission } from "./schema";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Single line, no control characters, bounded — safe for an email header. */
export function toHeaderValue(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F\u2028\u2029]+/g, " ")
    .replace(/[\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export interface ContactEmail {
  subject: string;
  text: string;
  html: string;
}

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const received = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

/**
 * The email that reaches my inbox. Tables and inline styles, because many mail
 * clients ignore everything else. The style block only adds a dark theme and
 * smaller padding on phones, so nothing breaks where it is stripped.
 */
export function buildContactEmail(submission: ContactSubmission, receivedAt: Date): ContactEmail {
  const inquiry = labelFor(INQUIRY_OPTIONS, submission.inquiry) ?? submission.inquiry;
  const budget = labelFor(BUDGET_OPTIONS, submission.budget);
  const timeline = labelFor(TIMELINE_OPTIONS, submission.timeline);
  const receivedText = `${received.format(receivedAt)} (Pakistan time)`;

  const subject = toHeaderValue(`[Portfolio] ${submission.subject} — ${submission.name}`, 160);
  // The address was validated; encoding keeps characters like & or ? out of the link's query.
  const replyHref = `mailto:${encodeURIComponent(submission.email).replace("%40", "@")}?subject=${encodeURIComponent(
    toHeaderValue(`Re: ${submission.subject}`, 160),
  )}`;

  const details: [string, string][] = [
    ["Name", submission.name],
    ["Email", submission.email],
    ["About", inquiry],
    ...(budget ? ([["Budget", budget]] as [string, string][]) : []),
    ...(timeline ? ([["Timeline", timeline]] as [string, string][]) : []),
    ["Received", receivedText],
  ];

  const text = [
    `New message from the contact form on ${SITE_CONFIG.name}'s portfolio.`,
    "",
    `Subject: ${submission.subject}`,
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    submission.message,
    "",
    "—",
    `Reply to this email to answer ${submission.name} directly.`,
  ].join("\n");

  const rows = details
    .map(([label, value]) => {
      const content =
        label === "Email"
          ? `<a class="accent" href="${escapeHtml(replyHref)}" style="color:#4a41d8;text-decoration:underline">${escapeHtml(value)}</a>`
          : escapeHtml(value);
      return `<tr><td class="muted line" width="96" style="padding:10px 12px 10px 0;border-bottom:1px solid #ddd9d0;${FONT};font-size:14px;line-height:20px;color:#625c54;vertical-align:top">${label}</td><td class="ink line" style="padding:10px 0;border-bottom:1px solid #ddd9d0;${FONT};font-size:14px;line-height:20px;color:#1c1917;vertical-align:top;word-break:break-word">${content}</td></tr>`;
    })
    .join("");

  const message = escapeHtml(submission.message).replace(/\r\n?|\n/g, "<br>");
  const preview = escapeHtml(toHeaderValue(`${inquiry}: ${submission.message}`, 120));

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<style>
:root{color-scheme:light dark}
@media (max-width:480px){.pad{padding-left:20px!important;padding-right:20px!important}}
@media (prefers-color-scheme:dark){
.page{background:#131315!important}
.card{background:#1a1a1d!important;border-color:#303036!important}
.note{background:#232327!important;border-left-color:#9ba2ff!important}
.ink{color:#e9e7e4!important}
.muted{color:#a3a2a9!important}
.accent{color:#9ba2ff!important}
.line{border-color:#303036!important}
.button{background:#9ba2ff!important}
.button a{color:#101024!important}
}
</style>
</head>
<body class="page" style="margin:0;padding:0;background:#f5f3ee">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preview}</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f3ee">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#fdfcfa;border:1px solid #ddd9d0;border-radius:12px;text-align:left">
<tr><td class="pad" style="padding:28px 32px 0">
<p class="muted" style="margin:0;${FONT};font-size:14px;line-height:20px;color:#625c54">Portfolio contact form &middot; <span class="accent" style="color:#4a41d8;font-weight:600">${escapeHtml(inquiry)}</span></p>
<h1 class="ink" style="margin:8px 0 0;${FONT};font-size:22px;line-height:30px;font-weight:600;color:#1c1917;word-break:break-word">${escapeHtml(submission.subject)}</h1>
</td></tr>
<tr><td class="pad" style="padding:20px 32px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="note ink" style="padding:18px 20px;background:#f0ede6;border-left:3px solid #4a41d8;${FONT};font-size:16px;line-height:26px;color:#1c1917;word-break:break-word">${message}</td>
</tr></table>
</td></tr>
<tr><td class="pad" style="padding:24px 32px 0">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="button" style="background:#4a41d8;border-radius:22px"><a href="${escapeHtml(replyHref)}" style="display:inline-block;padding:12px 24px;${FONT};font-size:15px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none">Reply to ${escapeHtml(submission.name)}</a></td>
</tr></table>
</td></tr>
<tr><td class="pad" style="padding:20px 32px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>
</td></tr>
<tr><td class="pad muted" style="padding:16px 32px 28px;${FONT};font-size:13px;line-height:20px;color:#625c54">Replying to this email also goes straight to the sender.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}

export type SendResult = { ok: true; id: string | null } | { ok: false; status: number; code: string };

/** Sends through Resend's REST API. The recipient is always server-configured. */
export async function sendWithResend(options: {
  apiKey: string;
  from: string;
  to: string;
  replyTo: string;
  email: ContactEmail;
  idempotencyKey: string;
}): Promise<SendResult> {
  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": options.idempotencyKey,
      },
      body: JSON.stringify({
        from: options.from,
        to: [options.to],
        reply_to: options.replyTo,
        subject: options.email.subject,
        html: options.email.html,
        text: options.email.text,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });

    if (response.ok) {
      const data = (await response.json().catch(() => null)) as { id?: string } | null;
      return { ok: true, id: data?.id ?? null };
    }

    // Only the provider's error *code* is kept — never the request content.
    const error = (await response.json().catch(() => null)) as { name?: string } | null;
    return { ok: false, status: response.status, code: error?.name ?? "unknown" };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return { ok: false, status: 0, code: timedOut ? "timeout" : "network_error" };
  }
}

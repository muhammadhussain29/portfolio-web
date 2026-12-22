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

export function buildContactEmail(submission: ContactSubmission, receivedAt: Date): ContactEmail {
  const inquiry = labelFor(INQUIRY_OPTIONS, submission.inquiry) ?? submission.inquiry;
  const budget = labelFor(BUDGET_OPTIONS, submission.budget);
  const timeline = labelFor(TIMELINE_OPTIONS, submission.timeline);

  const subject = toHeaderValue(`[Portfolio] ${submission.subject} — ${submission.name}`, 160);

  const details: [string, string][] = [
    ["Name", submission.name],
    ["Email", submission.email],
    ["Enquiry", inquiry],
    ...(budget ? ([["Budget", budget]] as [string, string][]) : []),
    ...(timeline ? ([["Timeline", timeline]] as [string, string][]) : []),
    ["Subject", submission.subject],
    ["Received", `${receivedAt.toISOString().replace("T", " ").slice(0, 16)} UTC`],
  ];

  const text = [
    `New message from the contact form on ${SITE_CONFIG.name}'s portfolio.`,
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    submission.message,
    "",
    "—",
    "Reply to this email to answer the sender directly.",
  ].join("\n");

  const rows = details
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#71717a;font-size:13px;vertical-align:top;white-space:nowrap">${escapeHtml(
          label,
        )}</td><td style="padding:6px 0;color:#18181b;font-size:14px">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const message = escapeHtml(submission.message).replace(/\r?\n/g, "<br>");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(
    subject,
  )}</title></head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px">
<tr><td style="padding:24px 28px 8px">
<p style="margin:0 0 4px;color:#4f46e5;font-size:12px;letter-spacing:.08em;text-transform:uppercase">Portfolio contact form</p>
<h1 style="margin:0;color:#18181b;font-size:20px;line-height:1.3">${escapeHtml(submission.subject)}</h1>
</td></tr>
<tr><td style="padding:12px 28px"><table role="presentation" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
<tr><td style="padding:8px 28px 24px">
<div style="padding:16px 18px;background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;color:#18181b;font-size:15px;line-height:1.6">${message}</div>
<p style="margin:16px 0 0;color:#71717a;font-size:12px">Reply to this email to answer ${escapeHtml(submission.name)} directly.</p>
</td></tr>
</table>
</body></html>`;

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

import "server-only";
import nodemailer from "nodemailer";
import type { ContactEmail, SendResult } from "./email";
import type { SmtpConfig } from "./server-config";

/** Sends through an SMTP server such as Gmail. The recipient is always server-configured. */
export async function sendWithSmtp(options: {
  smtp: SmtpConfig;
  from: string;
  to: string;
  replyTo: string;
  email: ContactEmail;
}): Promise<SendResult> {
  const { host, port, username, password } = options.smtp;
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true, // Never send the password over an unencrypted connection.
    auth: { user: username, pass: password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    const info = await transport.sendMail({
      from: options.from,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.email.subject,
      text: options.email.text,
      html: options.email.html,
    });
    return { ok: true, id: info.messageId ?? null };
  } catch (error) {
    // Only the error code is kept: SMTP messages can contain addresses.
    const { code, responseCode } = error as { code?: string; responseCode?: number };
    return { ok: false, status: responseCode ?? 0, code: code ?? "smtp_error" };
  } finally {
    transport.close();
  }
}

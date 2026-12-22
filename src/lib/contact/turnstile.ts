import "server-only";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const TURNSTILE_ACTION = "contact";

/**
 * Cloudflare's documented test secrets (1x…AA pass, 2x…AA fail, 3x…AA spent)
 * always report hostname "example.com", so the hostname check is skipped for
 * them. Production secrets are always checked.
 */
const TEST_SECRET = /^[123]x0+AA$/;

interface SiteverifyResponse {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
}

export type TurnstileResult = { ok: true } | { ok: false; reason: string };

export async function verifyTurnstile(options: {
  secret: string;
  token: string;
  remoteIp: string | null;
  expectedHostnames: string[];
}): Promise<TurnstileResult> {
  const body = new URLSearchParams({ secret: options.secret, response: options.token });
  if (options.remoteIp) body.set("remoteip", options.remoteIp);

  let data: SiteverifyResponse;
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!response.ok) return { ok: false, reason: `siteverify-http-${response.status}` };
    data = (await response.json()) as SiteverifyResponse;
  } catch {
    return { ok: false, reason: "siteverify-unreachable" };
  }

  if (!data.success) return { ok: false, reason: `turnstile-${data["error-codes"]?.join(",") || "failed"}` };

  if (!TEST_SECRET.test(options.secret)) {
    if (!data.hostname || !options.expectedHostnames.includes(data.hostname)) {
      return { ok: false, reason: "turnstile-hostname-mismatch" };
    }
    if (data.action && data.action !== TURNSTILE_ACTION) return { ok: false, reason: "turnstile-action-mismatch" };
  }

  return { ok: true };
}

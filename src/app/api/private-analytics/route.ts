import { cookies } from "next/headers";
import { z } from "zod";
import { AnalyticsError, loadReport } from "@/lib/analytics/goatcounter";
import { ANALYTICS_API, type ErrorKind, type Problem } from "@/lib/analytics/report";
import { createSession, isPassword, isPasswordSet, isSession, SESSION_COOKIE } from "@/lib/analytics/session";
import { SlidingWindowLimiter } from "@/lib/contact/rate-limit";

/**
 * /api/private-analytics
 *
 *  POST    { password }      signs in: sets a signed, HttpOnly cookie for 12 hours
 *  DELETE                    signs out
 *  GET     ?start&end        the statistics, only with that cookie
 *
 * GoatCounter's API token stays on the server. Without the sign-in check this route
 * would hand the statistics to anyone who knows its address.
 */

const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } as const;
const STATUS: Record<ErrorKind, number> = {
  signin: 401,
  password: 401,
  attempts: 429,
  "no-password": 503,
  "no-token": 503,
  key: 502,
  permission: 502,
  busy: 502,
  network: 502,
  response: 502,
  request: 400,
};

/** Wrong passwords, counted for the whole server: the caller's IP can't be trusted without a known proxy. */
const wrongPasswords = new SlidingWindowLimiter(20, 10 * 60 * 1000, 1);
const EVERYONE = "all";

const fail = (error: ErrorKind, problem?: Problem) => Response.json({ error, problem }, { status: STATUS[error], headers: HEADERS });

const MAX_RANGE_MS = 800 * 24 * 60 * 60 * 1000;
const rangeSchema = z
  .object({ start: z.iso.datetime(), end: z.iso.datetime() })
  .refine(({ start, end }) => {
    const length = Date.parse(end) - Date.parse(start);
    return length > 0 && length <= MAX_RANGE_MS;
  });

export async function POST(request: Request) {
  if (!isPasswordSet()) return fail("no-password");
  // A cross-site form can't send JSON, so this also stops other sites from signing in.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail("request");
  if (Number(request.headers.get("content-length") ?? Infinity) > 1024) return fail("request");
  if (!wrongPasswords.check(EVERYONE).allowed) return fail("attempts");

  const body = z.object({ password: z.string().max(256) }).safeParse(await request.json().catch(() => null));
  if (!body.success) return fail("request");
  if (!isPassword(body.data.password)) {
    wrongPasswords.take(EVERYONE);
    return fail("password");
  }

  const protocol = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol;
  (await cookies()).set(SESSION_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: protocol.startsWith("https"),
    path: ANALYTICS_API,
  });
  return Response.json({ ok: true }, { headers: HEADERS });
}

export async function DELETE() {
  (await cookies()).set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "strict", path: ANALYTICS_API, maxAge: 0 });
  return Response.json({ ok: true }, { headers: HEADERS });
}

export async function GET(request: Request) {
  if (!isPasswordSet()) return fail("no-password");
  if (!isSession((await cookies()).get(SESSION_COOKIE)?.value)) return fail("signin");

  const query = new URL(request.url).searchParams;
  const range = rangeSchema.safeParse({ start: query.get("start"), end: query.get("end") });
  const recent = query.has("recentStart")
    ? rangeSchema.safeParse({ start: query.get("recentStart"), end: query.get("recentEnd") })
    : null;
  if (!range.success || recent?.success === false) return fail("request");

  try {
    return Response.json(await loadReport(range.data, recent?.data ?? null, request.signal), { headers: HEADERS });
  } catch (error) {
    if (error instanceof AnalyticsError) return fail(error.kind, error.problem);
    if (request.signal.aborted) return new Response(null, { status: 499 });
    throw error;
  }
}

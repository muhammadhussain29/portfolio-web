import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** The visitor analytics host, if one is connected. */
function readAnalyticsOrigin(): string {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_GOATCOUNTER_URL?.trim() ?? "");
    return /^https?:$/.test(url.protocol) ? ` ${url.origin}` : "";
  } catch {
    return "";
  }
}

const analyticsOrigin = readAnalyticsOrigin();

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com${analyticsOrigin && " https://gc.zgo.at"}`,
  "style-src 'self' 'unsafe-inline'",
  // GoatCounter's script falls back to an image where sendBeacon is missing.
  `img-src 'self' data: blob:${analyticsOrigin}`,
  "font-src 'self'",
  `connect-src 'self'${analyticsOrigin}${isDev ? " ws: wss:" : ""}`,
  "frame-src 'self' https://challenges.cloudflare.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
].join("; ");

const nextConfig: NextConfig = {
  // The Docker image runs the standalone server. `pnpm build` and `pnpm start` stay as they are.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  // Images are stored as sized WebP files and served as they are. Resizing them on
  // request needs sharp, whose native code stops the whole server on processors
  // older than x86-64-v2, so sharp isn't shipped with the server either.
  images: { unoptimized: true },
  outputFileTracingExcludes: { "**": ["./node_modules/**/@img/**", "./node_modules/**/sharp/**"] },
  // The README is the only document kept in this folder, so `next dev` shouldn't
  // recreate AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  // Blog Markdown is read from disk by `use cache` loaders; make sure the
  // files ship with the server output for any background revalidation.
  outputFileTracingIncludes: {
    "/blog": ["./src/content/blog/**/*"],
    "/blog/**": ["./src/content/blog/**/*"],
    "/api/blog-index": ["./src/content/blog/**/*"],
    "/api/assistant": ["./src/content/blog/**/*"],
    "/sitemap.xml": ["./src/content/blog/**/*"],
    "/rss.xml": ["./src/content/blog/**/*"],
  },
  partialPrefetching: true,
  poweredByHeader: false,
  // Security headers. The CSP is static (no nonces), because a nonce-based CSP
  // would force every page to render dynamically. 'unsafe-inline' for scripts is
  // therefore needed for Next's inline bootstrap and the theme script; every
  // other directive is strict. The only third parties are Cloudflare Turnstile and,
  // when it is configured, GoatCounter (its script host and the site's own counter).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/private-analytics",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

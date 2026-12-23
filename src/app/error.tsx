"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Container } from "@/components/ui/Container";

/**
 * Segment error boundary. Shows no error details (production errors from
 * Server Components are already redacted); only the digest, which matches the
 * server log entry.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main id="main" className="relative isolate flex flex-1 items-center overflow-hidden py-32">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0" />
      </div>
      <Container>
        <p className="font-mono text-sm text-muted">Error</p>
        <h1 className="mt-4 max-w-2xl text-balance text-4xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
          This page didn&apos;t load.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
          Something went wrong while rendering it. Try again, and if it keeps happening, the homepage and the rest of
          the site still work.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 text-[0.95rem] font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <RotateCcw aria-hidden className="size-4" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-12 items-center rounded-full border border-border bg-surface px-6 text-[0.95rem] font-medium text-foreground transition-colors hover:border-border-strong"
          >
            Go to the homepage
          </Link>
        </div>
        {digest ? <p className="mt-10 font-mono text-xs text-muted">Reference: {digest}</p> : null}
      </Container>
    </main>
  );
}

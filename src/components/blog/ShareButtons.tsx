"use client";

import { Check, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { LinkedInIcon } from "@/components/ui/BrandIcons";
import { useMounted } from "@/hooks/useMounted";

interface ShareButtonsProps {
  title: string;
  /** Path of the article; the absolute URL comes from the current location. */
  path: string;
}

const buttonClass =
  "inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition-[border-color,color,background-color] duration-200 hover:border-border-strong hover:text-foreground focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

/**
 * Share links built from the visitor's current URL, so they always point at the
 * real deployment. Rendered only after mount (they depend on `location`).
 */
export function ShareButtons({ title, path }: ShareButtonsProps) {
  const mounted = useMounted();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  if (!mounted) return <div className="h-10" aria-hidden />;

  const url = new URL(path, window.location.origin).toString();
  const canShare = typeof navigator.share === "function";
  const encodedUrl = encodeURIComponent(url);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copy} className={buttonClass}>
        {copied ? <Check aria-hidden className="size-4 text-accent-2" /> : <Link2 aria-hidden className="size-4" />}
        <span className="sr-only">{copied ? "Link copied" : "Copy link"}</span>
      </button>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
      >
        <LinkedInIcon className="size-4" />
        <span className="sr-only">Share on LinkedIn (opens in a new tab)</span>
      </a>
      <a
        href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
      >
        <XIcon className="size-3.5" />
        <span className="sr-only">Share on X (opens in a new tab)</span>
      </a>
      {canShare ? (
        <button
          type="button"
          onClick={() => navigator.share({ title, url }).catch(() => undefined)}
          className={buttonClass}
        >
          <Share2 aria-hidden className="size-4" />
          <span className="sr-only">More sharing options</span>
        </button>
      ) : null}
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copied to clipboard" : ""}
      </span>
    </div>
  );
}

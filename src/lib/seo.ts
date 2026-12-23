import type { Metadata } from "next";
import { EDUCATION, PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { CORE_STACK } from "@/data/skills";
import { IS_SITE_URL_CONFIGURED, SITE_CONFIG, SITE_URL } from "@/lib/config";

/**
 * Central SEO helpers. Canonical URLs and og:url are emitted only when
 * NEXT_PUBLIC_SITE_URL is configured, so local builds never advertise
 * localhost as canonical.
 */

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${SITE_URL}/`).toString();
}

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  /** Open Graph type; defaults to "website". */
  type?: "website" | "article" | "profile";
  /** Full <title> without the site-name template. */
  absoluteTitle?: boolean;
  keywords?: string[];
  noindex?: boolean;
  /** The route has its own opengraph-image file; don't override it with the site default. */
  hasOwnImage?: boolean;
  article?: {
    publishedTime: string;
    modifiedTime?: string;
    tags?: string[];
    section?: string;
  };
}

/** Search results truncate around 60–65 characters; past that, drop the site-name suffix. */
const MAX_TITLE_WITH_SUFFIX = 65;

/**
 * Site-wide share image (src/app/opengraph-image.tsx). A page that sets its own
 * `openGraph` replaces the parent's, image included, so it is repeated here.
 * Routes with their own opengraph-image file pass `hasOwnImage` to keep it.
 */
const DEFAULT_SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${SITE_CONFIG.name}, software developer`,
};

export function pageMetadata(options: PageMetadataOptions): Metadata {
  const absolute =
    options.absoluteTitle || `${options.title} | ${SITE_CONFIG.name}`.length > MAX_TITLE_WITH_SUFFIX;
  const socialTitle = absolute ? options.title : `${options.title} — ${SITE_CONFIG.name}`;

  return {
    title: absolute ? { absolute: options.title } : options.title,
    description: options.description,
    ...(options.keywords ? { keywords: options.keywords } : {}),
    alternates: {
      ...(IS_SITE_URL_CONFIGURED ? { canonical: options.path } : {}),
      types: { "application/rss+xml": [{ url: "/rss.xml", title: `${SITE_CONFIG.name} — Blog` }] },
    },
    ...(options.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: options.type ?? "website",
      title: socialTitle,
      description: options.description,
      siteName: SITE_CONFIG.name,
      locale: SITE_CONFIG.locale,
      ...(options.hasOwnImage ? {} : { images: [DEFAULT_SHARE_IMAGE] }),
      ...(IS_SITE_URL_CONFIGURED ? { url: options.path } : {}),
      ...(options.article
        ? {
            publishedTime: options.article.publishedTime,
            ...(options.article.modifiedTime ? { modifiedTime: options.article.modifiedTime } : {}),
            authors: [PROFILE.name],
            ...(options.article.tags ? { tags: options.article.tags } : {}),
            ...(options.article.section ? { section: options.article.section } : {}),
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: options.description,
      ...(options.hasOwnImage ? {} : { images: [DEFAULT_SHARE_IMAGE.url] }),
    },
  };
}

/* -------------------------------------------------------- Structured data */

export const PERSON_ID = absoluteUrl("/#person");
export const WEBSITE_ID = absoluteUrl("/#website");

export function personSchema() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PROFILE.name,
    alternateName: PROFILE.fullName,
    jobTitle: PROFILE.currentTitle,
    worksFor: { "@type": "Organization", name: PROFILE.currentCompany },
    url: absoluteUrl("/"),
    email: `mailto:${PROFILE.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hyderabad",
      addressRegion: "Sindh",
      addressCountry: "PK",
    },
    alumniOf: { "@type": "CollegeOrUniversity", name: EDUCATION.institution },
    knowsAbout: [...CORE_STACK, "RBAC", "SSO", "MFA", "Keycloak"],
    sameAs: SOCIAL_LINKS.filter((link) => link.platform !== "email").map((link) => link.href),
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: SITE_CONFIG.name,
    description: SITE_CONFIG.description,
    inLanguage: "en",
    publisher: { "@id": PERSON_ID },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Wraps one or more nodes in a single JSON-LD document. */
export function jsonLdGraph(...nodes: Record<string, unknown>[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}

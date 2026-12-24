import type { NavItem, SiteConfig } from "@/types";

export const SITE_CONFIG: SiteConfig = {
  name: "Muhammad Hussain",
  shortName: "MH",
  title: "Muhammad Hussain — Software Developer",
  description:
    "Muhammad Hussain is a software developer building enterprise web apps with Next.js, React and TypeScript: dashboards, RBAC, SSO, MFA and scalable frontends.",
  copyrightYear: 2026,
  locale: "en_US",
  keywords: [
    "Muhammad Hussain",
    "Software Developer",
    "Frontend Developer",
    "Full-Stack Developer",
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Node.js",
    "RBAC",
    "Hyderabad",
    "Pakistan",
  ],
};

/**
 * Canonical site URL. No production domain exists yet, so it comes from the
 * environment with a local fallback (used for absolute Open Graph URLs).
 */
function parseSiteUrl(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : undefined;
  } catch {
    return undefined;
  }
}

/** Empty or invalid values (e.g. a copied `.env.example`) are treated as unset. */
const CONFIGURED_SITE_URL = parseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** True once a real production URL is provided via NEXT_PUBLIC_SITE_URL. */
export const IS_SITE_URL_CONFIGURED = Boolean(CONFIGURED_SITE_URL);

export const SITE_URL = CONFIGURED_SITE_URL ?? "http://localhost:3000";

export const NAV_ITEMS: NavItem[] = [
  { key: "home", label: "Home", href: "/#home", sectionId: "home" },
  { key: "about", label: "About", href: "/#about", sectionId: "about" },
  { key: "experience", label: "Experience", href: "/#experience", sectionId: "experience" },
  { key: "projects", label: "Projects", href: "/projects", sectionId: "projects" },
  { key: "services", label: "Services", href: "/services" },
  { key: "blog", label: "Blog", href: "/blog" },
  { key: "contact", label: "Contact", href: "/contact", sectionId: "contact" },
];

/** Extra links for the footer (sections and resources not in the main bar). */
export const FOOTER_LINKS: { label: string; href: string }[] = [
  { label: "Skills", href: "/#skills" },
  { label: "Education", href: "/#education" },
  { label: "RBAC Playground", href: "/rbac-playground" },
  { label: "Games", href: "/games" },
  { label: "RSS feed", href: "/rss.xml" },
];

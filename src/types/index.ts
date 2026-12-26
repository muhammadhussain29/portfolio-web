export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export type NavKey = "home" | "about" | "experience" | "projects" | "services" | "blog" | "contact";

export interface NavItem {
  key: NavKey;
  label: string;
  href: string;
  /** Landing-page section id used for scroll-spy on the home page. */
  sectionId?: string;
}

export interface SiteConfig {
  name: string;
  shortName: string;
  title: string;
  description: string;
  /** Hardcoded so prerendering stays deterministic under Cache Components. */
  copyrightYear: number;
  locale: string;
  keywords: string[];
}

export type SocialPlatform = "linkedin" | "github" | "email";

export interface SocialLink {
  platform: SocialPlatform;
  label: string;
  /** Visible handle, e.g. "muhammadhussain29". */
  handle: string;
  href: string;
}

export interface Profile {
  name: string;
  fullName: string;
  role: string;
  currentTitle: string;
  currentCompany: string;
  location: string;
  relocation: string;
  email: string;
  resumePath: string;
  resumeFileName: string;
}

export interface Role {
  title: string;
  employmentType?: string;
  start: string;
  end: string;
  /** ISO-like value (YYYY-MM) for <time dateTime>. */
  startIso: string;
  endIso?: string;
  current?: boolean;
  summary?: string;
  responsibilities: string[];
}

export interface Experience {
  company: string;
  location: string;
  period: string;
  roles: Role[];
  highlights: string[];
  technologies: string[];
  /** Optional link to an on-site demo of this kind of work. */
  demo?: { label: string; href: string };
}

export type ProjectVisualKind =
  | "trade-in"
  | "time-tracking"
  | "load-balancer"
  | "marquee"
  | "scroll-pin"
  | "notes"
  | "weather"
  | "community"
  | "storefront"
  | "morph"
  | "portal"
  | "attendance";

export interface ProjectLink {
  label: string;
  href: string;
  kind: "demo" | "source";
}

/** Normalised buckets used by the /projects filters. */
export type ProjectCategory =
  | "Full-Stack"
  | "Frontend & Motion"
  | "Web Apps"
  | "E-Commerce UI"
  | "Academic Systems";

/** Completion status as recorded in the projects README overview table. */
export type ProjectStatus = "Complete" | "Frontend Prototype" | "Partially Implemented";

export interface TechGroup {
  label: string;
  items: string[];
}

export interface ProjectImage {
  /** Path under /public, e.g. /projects/<slug>/dashboard.webp */
  src: string;
  alt: string;
  width: number;
  height: number;
}

/** A screen recording of the real running project, served from /public. */
export interface ProjectVideo {
  /** Path under /public, e.g. /projects/<slug>/videos/demo.mp4 (H.264 MP4). */
  src: string;
  /** Still frame shown before playback; one of the project's real screenshots. */
  poster: string;
  /** Plain description of what the recording shows, used as the accessible label. */
  description: string;
  width: number;
  height: number;
}

export interface Project {
  slug: string;
  name: string;
  title: string;
  /** Display category shown on cards (short). */
  category: string;
  /** Filter bucket. */
  group: ProjectCategory;
  status: ProjectStatus;
  /** Short status qualifier from the README, e.g. "Static UI". */
  statusNote?: string;
  /** Position on the landing page (1 is the first) when featured. */
  featured?: number;
  tagline: string;
  /** Card description. */
  description: string;
  role: string;
  /** Card highlights. */
  highlights: string[];
  /** Card stack badges. */
  stack: string[];
  tags: string[];
  /** Normalised technology names used by the technology filter. */
  technologies: string[];
  links: ProjectLink[];
  /** Honest explanation when links are missing or limited. */
  linkNote?: string;
  visual: ProjectVisualKind;
  caseStudy: ProjectCaseStudy;
}

/** Card-level data (no case-study body) — safe to pass to client components. */
export type ProjectSummary = Omit<Project, "caseStudy">;

export interface ProjectCaseStudy {
  overview: string;
  problem: string;
  objectives: string[];
  solution: string;
  features: string[];
  techGroups: TechGroup[];
  architecture: string[];
  implementation: string[];
  contributions: string[];
  challenges: string[];
  achievements: string[];
  /** What is implemented vs. stubbed, when the README records it. */
  scope?: {
    implemented: string[];
    notImplemented: string[];
  };
  /** Real screenshots only. Empty until assets are added to /public/projects/<slug>/. */
  gallery: ProjectImage[];
  /** Optional walkthrough recording of the real running project. */
  video?: ProjectVideo;
}

export interface SkillCategory {
  title: string;
  description: string;
  icon: SkillIcon;
  skills: string[];
}

export type SkillIcon =
  | "languages"
  | "frontend"
  | "backend"
  | "libraries"
  | "databases"
  | "security"
  | "tools"
  | "design";

export interface Education {
  institution: string;
  shortName: string;
  campus: string;
  degree: string;
  period: string;
  status: string;
  cgpa: string;
  finalYearProject: {
    title: string;
    description: string;
  };
  certifications: string[];
}

/* ------------------------------------------------------------------ Blog */

export type BlogCategory = 
  | "Next.js & React"
  | "Identity & Security"
  | "Backend & Infrastructure"
  | "AI & Data"
  | "Engineering Practice"
  | "Developer Tooling";

/** Illustrative, typographic cover motifs (no stock or fake imagery). */
export type BlogCover = 
  | "architecture"
  | "identity"
  | "keycloak"
  | "auth-flow"
  | "enterprise"
  | "ai-tooling"
  | "components"
  | "design-system"
  | "performance"
  | "permissions"
  | "cookies"
  | "api"
  | "containers"
  | "decision-trees"
  | "rtl"
  | "accessibility"
  | "balancing"
  | "circuit"
  | "rate-limit"
  | "cache"
  | "streams"
  | "webhooks"
  | "transactions"
  | "graph"
  | "testing"
  | "pipeline";

export interface PostHeading {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** Frontmatter + derived fields. Serializable — safe to pass to client components. */
export interface PostMeta {
  slug: string;
  title: string;
  subtitle: string;
  /** Meta description (search results / social cards). */
  description: string;
  /** ISO date, YYYY-MM-DD. */
  publishedAt: string;
  updatedAt?: string;
  category: BlogCategory;
  tags: string[];
  featured: boolean;
  cover: BlogCover;
  /** Optional real cover image under /public. Falls back to the illustrative cover. */
  coverImage?: { src: string; alt: string; width: number; height: number };
  readingMinutes: number;
  wordCount: number;
}

export interface Post extends PostMeta {
  html: string;
  headings: PostHeading[];
}

/* -------------------------------------------------------------- Services */

export type ServiceSlug =
  | "frontend-development"
  | "full-stack-development"
  | "saas-dashboards"
  | "authentication-access-control"
  | "api-integration"
  | "ui-implementation"
  | "localization-rtl";

export type ServiceIcon = "frontend" | "fullstack" | "dashboard" | "security" | "api" | "design" | "language";

export interface Service {
  slug: ServiceSlug;
  title: string;
  /** Used in the contact form's enquiry options and compact lists. */
  shortTitle: string;
  icon: ServiceIcon;
  summary: string;
  description: string;
  deliverables: string[];
  technologies: string[];
  /** Verified sources: project slugs and experience company names. */
  evidence: {
    projects: string[];
    experience: string[];
    /** Interactive demos on this site. */
    demos?: { label: string; href: string }[];
  };
  /** Optional, configurable. Omit until a price is decided. */
  pricing?: { label: string; note?: string };
}

export interface WorkflowStep {
  title: string;
  description: string;
}

export interface ServiceFaq {
  question: string;
  answer: string;
}

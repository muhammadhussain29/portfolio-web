/**
 * Shapes for the portfolio assistant: a compact, serialisable digest of the
 * site's own data (built on the server) and the answers the local engine
 * produces from it. No language model is involved anywhere.
 */

export interface KbLink {
  label: string;
  href: string;
}

export interface KbProject {
  slug: string;
  name: string;
  title: string;
  category: string;
  group: string;
  status: string;
  statusNote?: string;
  linkNote?: string;
  tagline: string;
  role: string;
  featured: boolean;
  technologies: string[];
  tags: string[];
  links: (KbLink & { kind: "demo" | "source" })[];
  /** What the project set out to solve. */
  problem: string;
  features: string[];
  architecture: string[];
  challenges: string[];
  /** Implementation, architecture and contribution notes; searched for evidence about a technology. */
  details: string[];
}

export interface KbPost {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  category: string;
  tags: string[];
}

export interface KbExperience {
  company: string;
  location: string;
  period: string;
  roles: { title: string; employmentType?: string; start: string; end: string; current: boolean }[];
  summary?: string;
  responsibilities: string[];
  highlights: string[];
  technologies: string[];
}

export interface KnowledgeBase {
  profile: {
    name: string;
    fullName: string;
    role: string;
    currentTitle: string;
    currentCompany: string;
    location: string;
    relocation: string;
    email: string;
  };
  about: { focus: readonly string[]; enjoys: string };
  availability: { headline: string; detail: string; timezone: string };
  social: KbLink[];
  resume: KbLink;
  pricing: { label: string; note: string };
  projects: KbProject[];
  experience: KbExperience[];
  skills: { title: string; skills: string[] }[];
  education: {
    institution: string;
    campus: string;
    degree: string;
    period: string;
    status: string;
    cgpa: string;
    fyp: { title: string; description: string };
    certifications: string[];
  };
  services: { slug: string; title: string; summary: string; technologies: string[] }[];
  posts: KbPost[];
}

/* ---------------------------------------------------------------- Answers */

export interface AnswerListItem {
  title: string;
  detail?: string;
  href?: string;
}

export type AnswerBlock =
  | { type: "text"; text: string }
  | { type: "list"; items: AnswerListItem[] }
  | { type: "note"; text: string };

export type Confidence = "high" | "medium" | "low" | "none";

export interface AnswerTrace {
  /** Which handler produced the answer, e.g. "technology". */
  intent: string;
  /** Query terms that drove the match. */
  terms: string[];
  /** Typo corrections applied, as "from → to". */
  corrections: string[];
  /** Strongest candidates considered, best first. */
  matches: { label: string; score: number }[];
  confidence: Confidence;
}

/** A project slug, or the final-year project, which has no page of its own. */
export type Subject = { kind: "project"; slug: string } | { kind: "fyp" };

/** What the engine remembers between questions. Rebuilt from the questions after a reload. */
export interface ChatContext {
  subject?: Subject;
  /** Projects already recommended or described, so "another one" finds a new one. */
  seen: readonly string[];
  /** How often each kind of answer was given, used to vary the wording. */
  counts: Readonly<Record<string, number>>;
}

export interface Answer {
  blocks: AnswerBlock[];
  links: KbLink[];
  followUps: string[];
  /** What the answer was about, so a follow-up such as "is there a demo?" can refer to it. */
  subject?: Subject;
  trace: AnswerTrace;
}

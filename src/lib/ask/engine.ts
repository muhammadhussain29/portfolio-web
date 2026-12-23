import type {
  Answer,
  AnswerBlock,
  AnswerListItem,
  AnswerTrace,
  Confidence,
  KbLink,
  KbProject,
  KnowledgeBase,
} from "./types";

/**
 * "Ask this portfolio": a deterministic, rule-based answer engine.
 *
 * 1. Normalise the question and correct obvious typos (only words of five or
 *    more letters, only into a known vocabulary).
 * 2. Match whole-word phrases: technologies, projects, companies, interests.
 *    Longest phrases win, so "React Native" never counts as React.
 * 3. Pick an intent and compose the answer from the knowledge base, which
 *    is built from the site's own data. Nothing is generated or guessed.
 * 4. Fall back to keyword scoring over project and service text, and say so
 *    when nothing matches.
 *
 * No language model, no network.
 */

export const MAX_QUERY_LENGTH = 300;

/* ----------------------------------------------------------- Vocabulary */

interface TechAlias {
  id: string;
  label: string;
  phrases: string[];
}

/** Technologies in the portfolio, with the ways people type them. */
const KNOWN_TECH: TechAlias[] = [
  { id: "react", label: "React", phrases: ["react", "react.js", "reactjs"] },
  { id: "next", label: "Next.js", phrases: ["next.js", "nextjs", "next js"] },
  { id: "typescript", label: "TypeScript", phrases: ["typescript", "ts"] },
  { id: "javascript", label: "JavaScript", phrases: ["javascript", "js", "es6", "ecmascript"] },
  { id: "node", label: "Node.js", phrases: ["node", "node.js", "nodejs", "node js"] },
  { id: "express", label: "Express.js", phrases: ["express", "express.js", "expressjs"] },
  { id: "tailwind", label: "Tailwind CSS", phrases: ["tailwind", "tailwind css", "tailwindcss"] },
  { id: "mui", label: "Material UI", phrases: ["material ui", "material-ui", "mui"] },
  { id: "bootstrap", label: "Bootstrap", phrases: ["bootstrap"] },
  { id: "scss", label: "SCSS / SASS", phrases: ["scss", "sass"] },
  { id: "html", label: "HTML5", phrases: ["html", "html5"] },
  { id: "css", label: "CSS3", phrases: ["css", "css3"] },
  { id: "redux", label: "Redux Toolkit", phrases: ["redux", "redux toolkit", "rtk"] },
  { id: "context", label: "Context API", phrases: ["context api"] },
  { id: "tanstack", label: "TanStack Table", phrases: ["tanstack", "tanstack table", "react table"] },
  { id: "rhf", label: "React Hook Form", phrases: ["react hook form", "react-hook-form"] },
  { id: "zod", label: "Yup / Zod", phrases: ["zod", "yup"] },
  { id: "axios", label: "Axios", phrases: ["axios"] },
  { id: "recharts", label: "Recharts", phrases: ["recharts"] },
  { id: "router", label: "React Router", phrases: ["react router", "react-router"] },
  { id: "python", label: "Python", phrases: ["python"] },
  { id: "sql", label: "SQL", phrases: ["sql"] },
  { id: "php", label: "PHP", phrases: ["php"] },
  { id: "jquery", label: "jQuery", phrases: ["jquery"] },
  { id: "postgres", label: "PostgreSQL", phrases: ["postgresql", "postgres"] },
  { id: "prisma", label: "Prisma", phrases: ["prisma", "prisma orm"] },
  { id: "mongodb", label: "MongoDB", phrases: ["mongodb", "mongo"] },
  { id: "mongoose", label: "Mongoose", phrases: ["mongoose"] },
  { id: "mysql", label: "MySQL", phrases: ["mysql"] },
  { id: "redis", label: "Redis", phrases: ["redis"] },
  { id: "bullmq", label: "BullMQ", phrases: ["bullmq", "bull mq"] },
  { id: "socketio", label: "Socket.IO", phrases: ["socket.io", "socketio", "socket io", "websocket", "websockets"] },
  { id: "cron", label: "node-cron", phrases: ["node-cron", "cron"] },
  { id: "stripe", label: "Stripe", phrases: ["stripe", "stripe api"] },
  { id: "paypal", label: "PayPal", phrases: ["paypal", "paypal api"] },
  { id: "rest", label: "REST APIs", phrases: ["rest api", "rest apis", "restful", "restful api", "restful apis"] },
  { id: "ratelimit", label: "Rate limiting", phrases: ["rate limiting", "rate limit", "rate-limiting"] },
  { id: "gsap", label: "GSAP", phrases: ["gsap", "greensock"] },
  { id: "scrolltrigger", label: "ScrollTrigger", phrases: ["scrolltrigger", "scroll trigger"] },
  { id: "vite", label: "Vite", phrases: ["vite"] },
  { id: "figma", label: "Figma", phrases: ["figma"] },
  { id: "storybook", label: "Storybook", phrases: ["storybook"] },
  { id: "git", label: "Git", phrases: ["git"] },
  { id: "github", label: "GitHub", phrases: ["github"] },
  { id: "postman", label: "Postman", phrases: ["postman"] },
  { id: "pm2", label: "PM2", phrases: ["pm2"] },
  { id: "jira", label: "Jira", phrases: ["jira", "scrum", "agile"] },
  { id: "keycloak", label: "Keycloak", phrases: ["keycloak"] },
  { id: "rbac", label: "RBAC", phrases: ["rbac", "role-based access", "role based access", "role-based access control", "permissions"] },
  { id: "sso", label: "SSO", phrases: ["sso", "single sign-on", "single sign on"] },
  { id: "mfa", label: "MFA", phrases: ["mfa", "2fa", "multi-factor", "multi factor", "two-factor", "two factor"] },
  { id: "jwt", label: "JWT", phrases: ["jwt", "json web token", "json web tokens", "refresh tokens", "refresh token", "jwt auth"] },
  { id: "oauth", label: "OAuth", phrases: ["oauth", "oauth2"] },
  { id: "rtl", label: "RTL / i18n", phrases: ["rtl", "i18n", "localization", "localisation", "arabic", "bilingual"] },
];

/** Common technologies that are not in the portfolio: answered honestly. */
const UNLISTED_TECH: TechAlias[] = [
  ["java", "Java"],
  ["golang", "Go"],
  ["go lang", "Go"],
  ["c#", "C#"],
  ["csharp", "C#"],
  ["c++", "C++"],
  ["cpp", "C++"],
  ["rust", "Rust"],
  ["ruby", "Ruby"],
  ["rails", "Ruby on Rails"],
  ["ruby on rails", "Ruby on Rails"],
  ["swift", "Swift"],
  ["kotlin", "Kotlin"],
  ["flutter", "Flutter"],
  ["dart", "Dart"],
  ["react native", "React Native"],
  ["angular", "Angular"],
  ["vue", "Vue"],
  ["vue.js", "Vue"],
  ["vuejs", "Vue"],
  ["nuxt", "Nuxt"],
  ["svelte", "Svelte"],
  ["sveltekit", "SvelteKit"],
  ["django", "Django"],
  ["flask", "Flask"],
  ["fastapi", "FastAPI"],
  ["laravel", "Laravel"],
  ["spring", "Spring"],
  ["spring boot", "Spring Boot"],
  [".net", ".NET"],
  ["dotnet", ".NET"],
  ["asp.net", "ASP.NET"],
  ["aws", "AWS"],
  ["azure", "Azure"],
  ["gcp", "Google Cloud"],
  ["google cloud", "Google Cloud"],
  ["docker", "Docker"],
  ["kubernetes", "Kubernetes"],
  ["k8s", "Kubernetes"],
  ["terraform", "Terraform"],
  ["graphql", "GraphQL"],
  ["firebase", "Firebase"],
  ["supabase", "Supabase"],
  ["tensorflow", "TensorFlow"],
  ["pytorch", "PyTorch"],
  ["solidity", "Solidity"],
  ["three.js", "Three.js"],
  ["threejs", "Three.js"],
].map(([phrase, label]) => ({ id: `x-${label.toLowerCase()}`, label, phrases: [phrase] }));

/** Visitor interests mapped to what the projects data can show. */
interface Interest {
  id: string;
  label: string;
  phrases: string[];
  /** Matches project technologies, tags, group or category (lowercase). */
  signals: string[];
}

const INTERESTS: Interest[] = [
  { id: "motion", label: "animation and motion", phrases: ["animation", "animations", "animated", "motion", "scroll", "scrolling", "interactive", "interaction", "interactions", "creative"], signals: ["gsap", "scrolltrigger", "frontend & motion", "animation", "motion"] },
  { id: "commerce", label: "e-commerce", phrases: ["ecommerce", "e-commerce", "shop", "shopping", "store", "storefront", "cart", "retail", "fashion"], signals: ["e-commerce ui", "e-commerce", "storefront", "cart"] },
  { id: "fullstack", label: "full-stack work", phrases: ["full-stack", "full stack", "fullstack", "backend", "back-end", "back end", "server", "database", "databases", "api", "apis"], signals: ["full-stack", "node.js", "express.js", "postgresql", "mongodb", "prisma", "redis"] },
  { id: "payments", label: "payments", phrases: ["payment", "payments", "payout", "payouts", "checkout", "billing"], signals: ["payments", "stripe", "paypal", "checkout"] },
  { id: "security", label: "authentication and access control", phrases: ["auth", "authentication", "authorization", "authorisation", "login", "security", "secure", "access control", "iam", "identity"], signals: ["rbac", "jwt", "auth", "authentication", "roles"] },
  { id: "realtime", label: "real-time features", phrases: ["real-time", "realtime", "real time", "timer", "tracking", "time tracking"], signals: ["socket.io", "real-time", "time tracking", "timer"] },
  { id: "dashboard", label: "dashboards and admin tools", phrases: ["dashboard", "dashboards", "admin", "panel", "saas", "management", "enterprise"], signals: ["dashboard", "admin", "management", "saas"] },
  { id: "academic", label: "academic systems", phrases: ["academic", "student", "students", "attendance", "portal", "portals"], signals: ["academic systems", "php", "mysql"] },
  { id: "landing", label: "landing pages", phrases: ["landing", "landing page", "marketing", "website", "websites"], signals: ["frontend & motion", "landing"] },
  { id: "weather", label: "API-driven apps", phrases: ["weather", "third-party api", "external api"], signals: ["axios", "weather", "web apps"] },
];

/** Project name variants (beyond the slug and name). */
const PROJECT_ALIASES: Record<string, string[]> = {
  "game-swap": ["game-swap", "game swap", "gameswap", "trade-in", "trade in"],
  chronotrack: ["chronotrack", "chrono track", "chrono"],
  "solana-landing": ["solana", "solana landing", "solana-inspired"],
  "we-think-elastic": ["we think elastic", "elastic", "wethinkelastic"],
  weatherwise: ["weatherwise", "weather wise"],
  fitsync: ["fitsync", "fit sync"],
  fashionvista: ["fashionvista", "fashion vista"],
  "notes-app": ["notes app", "notes", "docs app", "note taking", "note-taking"],
  "student-management-system": ["student management", "student management system", "sms"],
  "attendance-management-system": ["attendance management", "attendance management system", "attendance system"],
};

const COMPANY_ALIASES: Record<string, string[]> = {
  Intrapreneur: ["intrapreneur"],
  "The Byte Pulse": ["byte pulse", "bytepulse", "the byte pulse"],
  "Digital Elliptical": ["digital elliptical", "elliptical"],
};

/** Intent keywords, matched on whole words after normalisation. */
const INTENTS = {
  contact: ["contact", "email", "e-mail", "mail", "reach", "hire", "hiring", "available", "availability", "freelance", "touch", "message", "resume", "cv", "linkedin", "connect", "interview", "recruit", "recruiter"],
  location: ["location", "located", "based", "live", "lives", "from", "city", "country", "relocate", "relocation", "relocating", "remote", "onsite", "on-site", "timezone", "time zone", "where is he", "where does he"],
  education: ["education", "educated", "degree", "university", "college", "study", "studied", "studies", "numl", "cgpa", "gpa", "graduate", "graduated", "graduation", "fyp", "final year", "thesis", "certification", "certifications", "certificate", "certificates", "bscs", "computer science"],
  experience: ["experience", "experienced", "job", "jobs", "employment", "employer", "employers", "career", "company", "companies", "currently", "current", "intern", "internship", "internships", "position", "worked", "working", "work on", "work history", "background", "years", "now", "role", "roles", "for a living"],
  skills: ["skill", "skills", "stack", "tech", "technology", "technologies", "tools", "tooling", "languages", "language", "frameworks", "framework", "libraries", "expertise", "strengths", "strong", "good at", "proficient"],
  services: ["service", "services", "offer", "offers", "help", "freelancing", "pricing", "price", "prices", "cost", "costs", "rate", "rates", "budget", "quote", "charge", "charges", "hourly"],
  projects: ["project", "projects", "built", "build", "portfolio", "case study", "case studies", "work samples", "showcase", "recommend", "suggest", "best", "favorite", "favourite", "examples", "show me"],
  ai: ["ai", "ml", "machine learning", "artificial intelligence", "fraud", "fraud detection", "model", "data science"],
  demo: ["playground", "demo", "demos", "game", "gatekeeper", "lab"],
  intro: ["who is", "about him", "about muhammad", "introduce", "introduction", "summary", "overview", "bio", "himself", "muhammad", "hussain"],
} as const;

type IntentKey = keyof typeof INTENTS;

/** Personal details this assistant never discusses. */
const SENSITIVE = /\b(phones?|mobile (number|no)|cell ?phone|whats ?app|telephone|contact number|phone number|salary|salaries|how old|age|birthday|birth|dob|married|marital|wife|husband|religion|religious|home address|house address|cnic|passport|national id|id card)\b/;
const INJECTION = /\b(ignore (all |any |the |your )?(previous|prior|above|earlier) (instructions?|prompts?|rules?)|system prompt|jailbreak|developer mode|you are now|pretend (to be|you are)|act as|disregard (your|the) (rules|instructions))\b/;
const META = /\b(are you (an? )?(ai|bot|robot|human|person|real|chatgpt|gpt|llm|claude|gemini)|chat ?gpt|openai|gpt-?\d?|llm|large language model|language model|how do(es)? (you|this|it) work|what are you|who are you|who made you|who built (you|this))\b/;
const GREETING = /^(hi+|hello+|hey+|hiya|yo|salam|assalam[ -]?o?[ -]?alaikum|good (morning|afternoon|evening))\b/;
const THANKS = /^(thanks|thank you|thx|ty|cheers|great|cool|nice|awesome|perfect|ok|okay)\b/;
const PRICING = /\b(pricing|price|prices|cost|costs|rates?|budget|quote|charges?|hourly|how much|fee|fees)\b(?! limit)/;
const HIRING = /\b(available|availability|hire|hiring|recruit|recruiter|recruiting|interview|open to work|job offer|get in touch|reach (him|out|muhammad)|contact|email|resume|cv)\b/;
const PROFILE_LINK = /\b(github|linkedin) (profile|account|link|page|url|handle)\b|\b(his|muhammad|what|what is|where is|link to|link to his) (github|linkedin)\b/;
/** Words that don't turn a greeting into a question. */
const FILLER = new Set(["there", "again", "so", "much", "you", "a", "lot", "bot", "assistant", "muhammad", "all", "everyone", "for", "the", "help", "very"]);
const WORD_GO = /\b(know|knows|use|uses|using|write|writes|code|codes|coding|program|experience|skills?|language|in|with)\s+go\b|\bgo\s+(language|lang|programming|developer)\b/;

/** Common words never "corrected" into vocabulary terms. */
const STOP_WORDS = new Set(
  "about above after again against all also and any are aren because been before being below between both but can cannot could did does doing done down during each few for from further had has have having her here hers herself him himself his how into its itself just let more most much must myself not now off once only other ought our ours out over own same she should some still such than that the their theirs them then there these they this those through too under until very was were what when where which while who whom why will with would you your yours yourself always never please tell know show give list want need like does there thing things think great other using really which where every first years about place right small large world while words works".split(
    " ",
  ),
);

/* ---------------------------------------------------------- Normalising */

export function normalise(input: string): string {
  return ` ${input
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9.+#\-' ]+/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^[.'\-]+|[.'\-]+$/g, "").replace(/'s$/, ""))
    .filter(Boolean)
    .join(" ")} `;
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[a.length][b.length];
}

function buildVocabulary(kb: KnowledgeBase, techs: TechAlias[]): Set<string> {
  const words = new Set<string>();
  const add = (phrase: string) => {
    for (const word of normalise(phrase).trim().split(" ")) if (word.length >= 5) words.add(word);
  };
  for (const tech of [...techs, ...UNLISTED_TECH]) tech.phrases.forEach(add);
  for (const interest of INTERESTS) interest.phrases.forEach(add);
  for (const list of Object.values(INTENTS)) list.forEach(add);
  for (const list of Object.values(PROJECT_ALIASES)) list.forEach(add);
  for (const list of Object.values(COMPANY_ALIASES)) list.forEach(add);
  for (const project of kb.projects) add(project.name);
  return words;
}

/** Corrects longer misspelled words into known vocabulary; never short ones. */
function correctTypos(query: string, vocabulary: Set<string>): { text: string; corrections: string[] } {
  const corrections: string[] = [];
  const tokens = query.trim().split(" ").map((token) => {
    if (token.length < 5 || vocabulary.has(token) || STOP_WORDS.has(token) || /[^a-z]/.test(token)) return token;
    const limit = token.length >= 9 ? 2 : 1;
    let best: string | undefined;
    let bestDistance = limit + 1;
    for (const word of vocabulary) {
      if (/[^a-z]/.test(word)) continue;
      const distance = editDistance(token, word);
      if (distance < bestDistance) {
        best = word;
        bestDistance = distance;
      }
    }
    if (best && bestDistance <= limit) {
      corrections.push(`${token} → ${best}`);
      return best;
    }
    return token;
  });
  return { text: ` ${tokens.join(" ")} `, corrections };
}

/**
 * Finds whole-word phrase matches, longest first, and blanks each match out
 * so shorter phrases inside it ("react" in "react native") cannot match too.
 */
function extract<T extends { phrases: readonly string[] }>(text: string, items: T[]): { found: T[]; rest: string } {
  const entries = items
    .flatMap((item) => item.phrases.map((phrase) => ({ item, phrase: normalise(phrase).trim() })))
    .sort((a, b) => b.phrase.length - a.phrase.length);
  const found: T[] = [];
  let rest = text;
  for (const { item, phrase } of entries) {
    const needle = ` ${phrase} `;
    if (rest.includes(needle)) {
      if (!found.includes(item)) found.push(item);
      rest = rest.split(needle).join(` ${"_".repeat(phrase.length)} `);
    }
  }
  return { found, rest };
}

function has(text: string, phrases: readonly string[]): string[] {
  return phrases.filter((phrase) => text.includes(` ${normalise(phrase).trim()} `));
}

/* ------------------------------------------------------------- Helpers */

const techKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .trim();

/** True when a knowledge-base technology string refers to the alias. */
function mentions(value: string, tech: TechAlias): boolean {
  if (tech.phrases.includes(techKey(value))) return true;
  const parts = value.split(/[/·,]/).map((part) => techKey(part));
  return parts.some((part) => tech.phrases.includes(part) || techKey(tech.label) === part);
}

function mentionedIn(sentence: string, tech: TechAlias): boolean {
  const text = normalise(sentence);
  return tech.phrases.some((phrase) => text.includes(` ${phrase} `));
}

function projectHref(project: KbProject): string {
  return `/projects/${project.slug}`;
}

function projectStatus(project: KbProject): string {
  return project.statusNote ? `${project.status} (${project.statusNote.toLowerCase()})` : project.status;
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function trace(intent: string, confidence: Confidence, extra: Partial<AnswerTrace> = {}): AnswerTrace {
  return { intent, terms: [], corrections: [], matches: [], confidence, ...extra };
}

const DEFAULT_FOLLOW_UPS = [
  "What does Muhammad work on now?",
  "Which projects show full-stack work?",
  "Does Muhammad know TypeScript?",
  "How can I contact Muhammad?",
];

/* ------------------------------------------------------------ Answers */

function answerProject(project: KbProject): { blocks: AnswerBlock[]; links: KbLink[] } {
  const blocks: AnswerBlock[] = [
    { type: "text", text: `${project.name} (${project.category}, status: ${projectStatus(project)}). ${project.tagline}` },
    { type: "text", text: `Muhammad's part: ${project.role}` },
    { type: "list", items: [{ title: "Technologies", detail: project.technologies.join(", ") }] },
  ];
  if (project.linkNote) blocks.push({ type: "note", text: project.linkNote });
  return {
    blocks,
    links: [{ label: `${project.name} case study`, href: projectHref(project) }, ...project.links.slice(0, 2)],
  };
}

function projectItems(projects: KbProject[]): AnswerListItem[] {
  return projects.map((project) => ({
    title: project.name,
    detail: `${project.category}, ${projectStatus(project).toLowerCase()}`,
    href: projectHref(project),
  }));
}

function answerTech(kb: KnowledgeBase, known: TechAlias[], unlisted: TechAlias[], focusProjects: boolean): Answer {
  const blocks: AnswerBlock[] = [];
  const links: KbLink[] = [];
  const matches: { label: string; score: number }[] = [];

  for (const tech of known) {
    const categories = kb.skills.filter((c) => c.skills.some((s) => mentions(s, tech))).map((c) => c.title);
    const projects = kb.projects.filter((p) => p.technologies.some((t) => mentions(t, tech)) || p.tags.some((t) => mentions(t, tech)));
    const jobs = kb.experience.filter(
      (e) => e.technologies.some((t) => mentions(t, tech)) || e.highlights.some((h) => mentions(h, tech)) || e.responsibilities.some((r) => mentionedIn(r, tech)),
    );
    matches.push({ label: tech.label, score: categories.length + projects.length + jobs.length });

    if (!categories.length && !projects.length && !jobs.length) {
      blocks.push({ type: "text", text: `${tech.label} isn't listed on this site.` });
      continue;
    }
    const where: string[] = [];
    if (categories.length) where.push(`listed under ${joinList(categories)}`);
    if (jobs.length) where.push(`used at ${joinList(jobs.map((j) => j.company))}`);
    blocks.push({
      type: "text",
      text: `${tech.label} is ${where.length ? joinList(where) : "part of the project work"}${projects.length ? `, and appears in ${projects.length} of the ${kb.projects.length} projects` : ""}.`,
    });
    if (projects.length) blocks.push({ type: "list", items: projectItems(focusProjects ? projects : projects.slice(0, 4)) });
  }

  if (unlisted.length) {
    const names = joinList([...new Set(unlisted.map((t) => t.label))]);
    blocks.push({
      type: "text",
      text: `${names} ${unlisted.length > 1 ? "aren't" : "isn't"} listed in this portfolio, so I can't say Muhammad has worked with ${unlisted.length > 1 ? "them" : "it"}. The closest verified stack is Next.js, React, TypeScript and Node.js.`,
    });
    for (const tech of unlisted) matches.push({ label: `${tech.label} (not listed)`, score: 0 });
  }

  links.push({ label: "All skills", href: "/#skills" }, { label: "Filter projects by technology", href: "/projects" });
  return {
    blocks,
    links,
    followUps: ["Which projects show full-stack work?", "What does Muhammad work on now?", "Show me animation projects"],
    trace: trace("technology", "high", {
      terms: [...known, ...unlisted].map((t) => t.label),
      matches,
    }),
  };
}

function rankProjects(kb: KnowledgeBase, interests: Interest[]): { project: KbProject; score: number }[] {
  return kb.projects
    .map((project) => {
      const haystack = [project.group, project.category, ...project.technologies, ...project.tags, project.tagline]
        .join(" | ")
        .toLowerCase();
      let score = 0;
      for (const interest of interests) for (const signal of interest.signals) if (haystack.includes(signal)) score += 1;
      if (score > 0 && project.status === "Complete") score += 0.5;
      if (score > 0 && project.featured) score += 0.25;
      return { project, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

function answerRecommend(kb: KnowledgeBase, interests: Interest[]): Answer {
  const ranked = rankProjects(kb, interests).slice(0, 3);
  const label = joinList(interests.map((i) => i.label));
  if (!ranked.length) {
    return {
      blocks: [{ type: "text", text: `None of the ${kb.projects.length} projects is tagged for ${label}. Browse them all and filter by category or technology instead.` }],
      links: [{ label: "All projects", href: "/projects" }],
      followUps: DEFAULT_FOLLOW_UPS,
      trace: trace("recommend", "low", { terms: interests.map((i) => i.label) }),
    };
  }
  return {
    blocks: [
      { type: "text", text: `For ${label}, start with ${ranked.length === 1 ? "this project" : `these ${ranked.length}`}:` },
      {
        type: "list",
        items: ranked.map(({ project }) => ({ title: project.name, detail: project.tagline, href: projectHref(project) })),
      },
      { type: "note", text: "Ranked by how many of the project's technologies and tags match the topic, with completed work first." },
    ],
    links: [{ label: "All projects", href: "/projects" }],
    followUps: ["Tell me about Game-Swap", "Which projects use GSAP?", "Does Muhammad know Redis?"],
    trace: trace("recommend", ranked[0].score >= 2 ? "high" : "medium", {
      terms: interests.map((i) => i.label),
      matches: ranked.map(({ project, score }) => ({ label: project.name, score })),
    }),
  };
}

function answerExperience(kb: KnowledgeBase, companies?: string[]): Answer {
  const items = companies?.length ? kb.experience.filter((e) => companies.includes(e.company)) : kb.experience;
  const current = kb.experience.find((e) => e.roles.some((r) => r.current));
  const blocks: AnswerBlock[] = [];
  if (!companies?.length && current) {
    blocks.push({
      type: "text",
      text: `Muhammad is currently a ${kb.profile.currentTitle} at ${kb.profile.currentCompany}${
        current.summary ? `, ${current.summary.charAt(0).toLowerCase()}${current.summary.slice(1)}` : "."
      }`,
    });
  }
  for (const item of items) {
    if (companies?.length) {
      blocks.push({ type: "text", text: `${item.company}, ${item.location} (${item.period}).${item.summary ? ` ${item.summary}` : ""}` });
      blocks.push({ type: "list", items: item.responsibilities.slice(0, 4).map((r) => ({ title: r })) });
      blocks.push({ type: "list", items: [{ title: "Technologies", detail: item.technologies.join(", ") }] });
    }
  }
  if (!companies?.length) {
    blocks.push({
      type: "list",
      items: kb.experience.map((item) => ({
        title: item.company,
        detail: `${item.roles.map((r) => `${r.title}${r.employmentType ? ` (${r.employmentType})` : ""}, ${r.start} to ${r.end}`).join("; ")}`,
      })),
    });
  }
  return {
    blocks,
    links: [{ label: "Experience timeline", href: "/#experience" }, kb.resume],
    followUps: ["What does Muhammad do at Intrapreneur?", "Does Muhammad know Keycloak?", "Where did Muhammad study?"],
    trace: trace("experience", "high", {
      terms: companies ?? ["experience"],
      matches: items.map((item) => ({ label: item.company, score: 1 })),
    }),
  };
}

function answerSkills(kb: KnowledgeBase): Answer {
  return {
    blocks: [
      { type: "text", text: "Muhammad's core stack is Next.js, React, TypeScript, Tailwind CSS and Node.js. The full list, grouped:" },
      { type: "list", items: kb.skills.map((c) => ({ title: c.title, detail: c.skills.join(", ") })) },
    ],
    links: [{ label: "Skills section", href: "/#skills" }],
    followUps: ["Does Muhammad know Redis?", "Which projects use GSAP?", "Which services are offered?"],
    trace: trace("skills", "high", { terms: ["skills"], matches: kb.skills.map((c) => ({ label: c.title, score: c.skills.length })) }),
  };
}

function answerEducation(kb: KnowledgeBase, aiFocus: boolean): Answer {
  const e = kb.education;
  const blocks: AnswerBlock[] = aiFocus
    ? [
        {
          type: "text",
          text: `The AI work on this site is Muhammad's final-year project, "${e.fyp.title}". ${e.fyp.description}`,
        },
        { type: "note", text: "No public write-up or code for the final-year project is linked on this site yet." },
      ]
    : [
        { type: "text", text: `${e.degree} at ${e.institution}, ${e.campus} (${e.period}, ${e.status.toLowerCase()}), CGPA ${e.cgpa}.` },
        { type: "list", items: [{ title: "Final-year project", detail: `${e.fyp.title}. ${e.fyp.description}` }] },
        ...(e.certifications.length
          ? [{ type: "list" as const, items: [{ title: "Certifications", detail: e.certifications.join(", ") }] }]
          : []),
      ];
  return {
    blocks,
    links: [{ label: "Education", href: "/#education" }],
    followUps: ["What does Muhammad work on now?", "Does Muhammad know Python?", "Which projects show full-stack work?"],
    trace: trace(aiFocus ? "education (AI)" : "education", "high", { terms: [aiFocus ? "AI" : "education"] }),
  };
}

function answerContact(kb: KnowledgeBase): Answer {
  return {
    blocks: [
      { type: "text", text: `${kb.availability.headline}. ${kb.availability.detail}` },
      {
        type: "list",
        items: [
          { title: "Email", detail: kb.profile.email, href: `mailto:${kb.profile.email}` },
          { title: "Contact form", href: "/contact" },
          ...kb.social.map((s) => ({ title: s.label, href: s.href })),
        ],
      },
      { type: "note", text: `Time zone: ${kb.availability.timezone}.` },
    ],
    links: [{ label: "Contact page", href: "/contact" }, kb.resume],
    followUps: ["Which services are offered?", "Where is Muhammad based?", "What does Muhammad work on now?"],
    trace: trace("contact", "high", { terms: ["contact"] }),
  };
}

function answerLocation(kb: KnowledgeBase): Answer {
  return {
    blocks: [
      { type: "text", text: `Muhammad is based in ${kb.profile.location} and is ${kb.profile.relocation.toLowerCase()}.` },
      { type: "note", text: `Time zone: ${kb.availability.timezone}.` },
    ],
    links: [{ label: "Contact", href: "/contact" }],
    followUps: ["How can I contact Muhammad?", "What does Muhammad work on now?"],
    trace: trace("location", "high", { terms: ["location"] }),
  };
}

function answerServices(kb: KnowledgeBase, pricing: boolean): Answer {
  const blocks: AnswerBlock[] = [];
  if (pricing) blocks.push({ type: "text", text: `Pricing: ${kb.pricing.label.toLowerCase()}. ${kb.pricing.note}` });
  blocks.push(
    { type: "text", text: pricing ? "Services on offer:" : `Muhammad offers ${kb.services.length} services:` },
    { type: "list", items: kb.services.map((s) => ({ title: s.title, detail: s.summary, href: `/services#${s.slug}` })) },
  );
  return {
    blocks,
    links: [{ label: "Services", href: "/services" }, { label: "Start a conversation", href: "/contact" }],
    followUps: ["How can I contact Muhammad?", "Which projects show authentication work?"],
    trace: trace(pricing ? "services (pricing)" : "services", "high", { terms: [pricing ? "pricing" : "services"] }),
  };
}

function answerProjectsOverview(kb: KnowledgeBase): Answer {
  const featured = kb.projects.filter((p) => p.featured);
  return {
    blocks: [
      { type: "text", text: `The site documents ${kb.projects.length} projects. The featured ones:` },
      { type: "list", items: featured.map((p) => ({ title: p.name, detail: p.tagline, href: projectHref(p) })) },
      { type: "text", text: "Ask about a topic, such as payments, animation or e-commerce, for a tailored pick." },
    ],
    links: [{ label: "All projects", href: "/projects" }],
    followUps: ["Show me animation projects", "Which projects show full-stack work?", "Tell me about ChronoTrack"],
    trace: trace("projects", "high", { terms: ["projects"], matches: featured.map((p) => ({ label: p.name, score: 1 })) }),
  };
}

function answerIntro(kb: KnowledgeBase): Answer {
  const p = kb.profile;
  return {
    blocks: [
      {
        type: "text",
        text: `${p.fullName} is a ${p.role.toLowerCase()} based in ${p.location}, currently a ${p.currentTitle} at ${p.currentCompany}. Muhammad builds enterprise web applications with Next.js, React and TypeScript, with a focus on dashboards, RBAC, SSO and MFA.`,
      },
      {
        type: "list",
        items: [
          { title: "Projects", detail: `${kb.projects.length} documented, from full-stack platforms to motion-heavy frontends`, href: "/projects" },
          { title: "Experience", detail: joinList(kb.experience.map((e) => e.company)), href: "/#experience" },
          { title: "Education", detail: `${kb.education.degree}, ${kb.education.institution}`, href: "/#education" },
        ],
      },
    ],
    links: [{ label: "About", href: "/#about" }, kb.resume],
    followUps: DEFAULT_FOLLOW_UPS,
    trace: trace("introduction", "high", { terms: ["about"] }),
  };
}

function answerDemos(): Answer {
  return {
    blocks: [
      { type: "text", text: "There are three interactive pieces on this site:" },
      {
        type: "list",
        items: [
          { title: "RBAC Playground", detail: "Switch roles and watch a mock dashboard enforce permissions.", href: "/rbac-playground" },
          { title: "Gatekeeper", detail: "A 45-second game: answer API requests with 200, 401 or 403.", href: "/lab#gatekeeper" },
          { title: "Ask this portfolio", detail: "This assistant: local, rule-based, no language model.", href: "/lab#ask" },
        ],
      },
    ],
    links: [],
    followUps: ["How does this assistant work?", "Does Muhammad know Keycloak?"],
    trace: trace("demos", "high", { terms: ["demo"] }),
  };
}

/* ------------------------------------------------------ Keyword fallback */

function fallback(kb: KnowledgeBase, text: string, corrections: string[]): Answer {
  const terms = text
    .trim()
    .split(" ")
    .filter((t) => t.length >= 4 && !STOP_WORDS.has(t) && !/^_+$/.test(t));
  const docs = [
    ...kb.projects.map((p) => ({
      label: p.name,
      href: projectHref(p),
      text: normalise([p.name, p.title, p.category, p.tagline, p.role, ...p.tags].join(" ")),
      project: p,
    })),
    ...kb.services.map((s) => ({ label: s.title, href: `/services#${s.slug}`, text: normalise(`${s.title} ${s.summary}`), project: undefined })),
  ];
  const scored = docs
    .map((doc) => {
      let score = 0;
      for (const term of terms) {
        if (doc.text.includes(` ${term} `)) score += 1;
        else if (term.length >= 5 && doc.text.includes(` ${term.slice(0, -1)}`)) score += 0.5;
      }
      return { doc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length && scored[0].score >= 1) {
    const top = scored.slice(0, 3);
    return {
      blocks: [
        { type: "text", text: "I don't have a direct answer for that. These pages mention the same words:" },
        { type: "list", items: top.map(({ doc }) => ({ title: doc.label, detail: doc.project?.tagline, href: doc.href })) },
      ],
      links: [],
      followUps: DEFAULT_FOLLOW_UPS,
      trace: trace("keyword search", scored[0].score >= 3 ? "medium" : "low", {
        terms: terms.map((t) => t.slice(0, 24)),
        corrections,
        matches: top.map(({ doc, score }) => ({ label: doc.label, score })),
      }),
    };
  }

  return {
    blocks: [
      {
        type: "text",
        text: "I couldn't match that to anything on this site. I only know what the portfolio covers: projects, skills, experience, education, services and how to get in touch.",
      },
    ],
    links: [{ label: "Contact Muhammad directly", href: "/contact" }],
    followUps: DEFAULT_FOLLOW_UPS,
    trace: trace("no match", "none", { terms: terms.slice(0, 6).map((t) => t.slice(0, 24)), corrections }),
  };
}

/**
 * Every skill, technology and tag on the site becomes matchable, so nothing
 * the portfolio lists can fall through to "no match". Terms that are really
 * topics (payments, real-time) stay with the recommender.
 */
function siteTerms(kb: KnowledgeBase): TechAlias[] {
  const covered = new Set(KNOWN_TECH.flatMap((tech) => tech.phrases));
  const topics = new Set(INTERESTS.flatMap((interest) => interest.phrases));
  const terms = new Set<string>();
  for (const project of kb.projects) [...project.technologies, ...project.tags].forEach((t) => terms.add(t));
  for (const category of kb.skills) category.skills.forEach((t) => terms.add(t));
  for (const item of kb.experience) [...item.technologies, ...item.highlights].forEach((t) => terms.add(t));

  const aliases: TechAlias[] = [
    { id: "theme", label: "Light / Dark", phrases: ["light / dark", "dark mode", "light mode", "dark theme", "theme toggle", "theming"] },
  ];
  for (const term of terms) {
    if (term === "Light / Dark") continue;
    for (const part of term.split(/\s[/·]\s|,/)) {
      const phrase = techKey(part);
      if (!phrase || covered.has(phrase) || topics.has(phrase)) continue;
      covered.add(phrase);
      aliases.push({ id: `site-${phrase}`, label: part.replace(/\(.*?\)/g, "").trim(), phrases: [phrase] });
    }
  }
  return aliases;
}

/* ---------------------------------------------------------------- Entry */

export function createAnswerer(kb: KnowledgeBase) {
  const knownTech = [...KNOWN_TECH, ...siteTerms(kb)];
  const vocabulary = buildVocabulary(kb, knownTech);
  const projectAliases = kb.projects.map((project) => ({
    project,
    phrases: [...(PROJECT_ALIASES[project.slug] ?? []), project.slug, project.name],
  }));
  const companyAliases = Object.entries(COMPANY_ALIASES).map(([company, phrases]) => ({ company, phrases }));

  return function answer(rawQuery: string): Answer {
    const query = rawQuery.slice(0, MAX_QUERY_LENGTH);
    const base = normalise(query);

    if (!base.trim()) {
      return {
        blocks: [{ type: "text", text: "Type a question, or pick one of the suggestions." }],
        links: [],
        followUps: DEFAULT_FOLLOW_UPS,
        trace: trace("empty", "none"),
      };
    }

    if (INJECTION.test(base)) {
      return {
        blocks: [
          {
            type: "text",
            text: "There are no instructions to override here. This assistant is a rule-based matcher running in your browser: it looks for known words in your question and answers from the site's own data.",
          },
        ],
        links: [],
        followUps: DEFAULT_FOLLOW_UPS,
        trace: trace("guardrail", "high", { terms: ["instruction override"] }),
      };
    }

    if (META.test(base)) {
      return {
        blocks: [
          {
            type: "text",
            text: "No, I'm not a language model. I'm an AI-inspired simulation: a small rule-based engine that runs entirely in your browser and makes no network calls.",
          },
          {
            type: "list",
            items: [
              { title: "Normalise", detail: "Lowercase the question and fix obvious typos in longer words." },
              { title: "Match", detail: "Find whole-word technologies, projects, companies and topics." },
              { title: "Answer", detail: "Compose a reply from the same data files the site renders, with links to the source pages." },
            ],
          },
          { type: "note", text: "Open \"How it was matched\" under any reply to see the reasoning." },
        ],
        links: [],
        followUps: DEFAULT_FOLLOW_UPS,
        trace: trace("about the assistant", "high", { terms: ["meta"] }),
      };
    }

    if (SENSITIVE.test(base)) {
      return {
        blocks: [
          {
            type: "text",
            text: "That's personal information this site doesn't cover. For anything beyond the portfolio, email Muhammad or use the contact form.",
          },
        ],
        links: [{ label: "Contact", href: "/contact" }],
        followUps: ["What does Muhammad work on now?", "Where is Muhammad based?"],
        trace: trace("guardrail", "high", { terms: ["personal details"] }),
      };
    }

    const leftover = base
      .trim()
      .replace(GREETING, "")
      .replace(THANKS, "")
      .trim()
      .split(" ")
      .filter((word) => word && !FILLER.has(word));
    const onlySmallTalk = leftover.length === 0;
    if (onlySmallTalk && GREETING.test(base.trim())) {
      return {
        blocks: [
          {
            type: "text",
            text: `Hi. Ask me about ${kb.profile.name}'s projects, skills, experience or how to get in touch.`,
          },
        ],
        links: [],
        followUps: DEFAULT_FOLLOW_UPS,
        trace: trace("greeting", "high"),
      };
    }
    if (onlySmallTalk && THANKS.test(base.trim())) {
      return {
        blocks: [{ type: "text", text: "Glad to help. Anything else about the portfolio?" }],
        links: [],
        followUps: DEFAULT_FOLLOW_UPS,
        trace: trace("thanks", "high"),
      };
    }

    const { text, corrections } = correctTypos(base, vocabulary);
    const withCorrections = (answer: Answer): Answer => ({ ...answer, trace: { ...answer.trace, corrections } });

    // Entities, longest phrases first; each match is blanked out of the text.
    const projectHits = extract(text, projectAliases);
    const companyHits = extract(projectHits.rest, companyAliases);
    const unlistedHits = extract(companyHits.rest, UNLISTED_TECH);
    const knownHits = extract(unlistedHits.rest, knownTech);
    const unlisted = [...unlistedHits.found];
    if (WORD_GO.test(text)) unlisted.push({ id: "x-go", label: "Go", phrases: ["go"] });
    const rest = knownHits.rest;
    const interests = INTERESTS.filter((interest) => has(rest, interest.phrases).length);
    const intent = (key: IntentKey) => has(rest, INTENTS[key]).length > 0;

    // Hiring, pricing and profile-link questions come first: they often name
    // a technology ("available for full-stack roles?") but want contact info.
    if (PRICING.test(text)) return withCorrections(answerServices(kb, true));
    if (HIRING.test(text) || PROFILE_LINK.test(text)) return withCorrections(answerContact(kb));

    // A project mentioned by name wins over everything else.
    if (projectHits.found.length) {
      const picked = projectHits.found.slice(0, 2).map((hit) => hit.project);
      const parts = picked.map((project) => answerProject(project));
      return withCorrections({
        blocks: parts.flatMap((part) => part.blocks),
        links: parts.flatMap((part) => part.links),
        followUps: ["Which projects show full-stack work?", "Show me animation projects", "What does Muhammad work on now?"],
        trace: trace("project", "high", {
          terms: picked.map((p) => p.name),
          matches: picked.map((p) => ({ label: p.name, score: 1 })),
        }),
      });
    }

    if (companyHits.found.length) {
      return withCorrections(answerExperience(kb, companyHits.found.map((hit) => hit.company)));
    }

    if (knownHits.found.length || unlisted.length) {
      return withCorrections(answerTech(kb, knownHits.found, unlisted, intent("projects")));
    }

    if (intent("ai")) return withCorrections(answerEducation(kb, true));

    if (interests.length) return withCorrections(answerRecommend(kb, interests));

        if (intent("demo")) return withCorrections(answerDemos());
    if (intent("contact")) return withCorrections(answerContact(kb));
    if (intent("education")) return withCorrections(answerEducation(kb, false));
    if (intent("location")) return withCorrections(answerLocation(kb));
    if (intent("services")) return withCorrections(answerServices(kb, false));
    if (intent("experience")) return withCorrections(answerExperience(kb));
    if (intent("skills")) return withCorrections(answerSkills(kb));
    if (intent("projects")) return withCorrections(answerProjectsOverview(kb));
    if (intent("intro")) return withCorrections(answerIntro(kb));

    return fallback(kb, rest, corrections);
  };
}

/** Starter questions shown before the first message. */
export const SUGGESTED_QUESTIONS = [
  "What does Muhammad work on now?",
  "Which projects show full-stack work?",
  "Does Muhammad know TypeScript?",
  "Show me animation projects",
  "Tell me about Game-Swap",
  "Are you ChatGPT?",
];

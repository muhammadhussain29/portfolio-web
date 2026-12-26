import { GAMES } from "@/data/games";
import { isRomanUrdu, matchSmallTalk, translateRomanUrdu, type SmallTalkMatch } from "./smalltalk";
import type {
  Answer,
  AnswerBlock,
  AnswerTrace,
  ChatContext,
  Confidence,
  KbLink,
  KbProject,
  KnowledgeBase,
} from "./types";

/**
 * The portfolio assistant: a deterministic, rule-based answer engine.
 *
 * 1. Normalise the question, answer small talk, turn common Roman Urdu phrases
 *    into English keywords and correct obvious typos (only words of five or more
 *    letters, only into a known vocabulary).
 * 2. Match whole-word phrases: technologies, projects, companies, interests.
 *    Longest phrases win, so "React Native" never counts as React.
 * 3. Pick an intent and compose the answer from the knowledge base, which
 *    is built from the site's own data. Nothing is generated or guessed.
 * 4. Resolve follow-ups ("is there a demo?", "tell me more") against the last
 *    project that was discussed.
 * 5. Fall back to keyword scoring over project and service text, and say so
 *    when nothing matches.
 *
 * No language model. Questions are answered in the browser and never sent anywhere.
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
  { id: "socketio", label: "Socket.IO", phrases: ["socket.io", "socketio", "socket io"] },
  { id: "websocket", label: "WebSockets / SSE", phrases: ["websocket", "websockets", "web sockets", "sse", "server-sent events", "server sent events"] },
  { id: "graphql", label: "GraphQL", phrases: ["graphql", "graph ql"] },
  { id: "docker", label: "Docker", phrases: ["docker", "docker compose", "containers", "containerization", "containerisation"] },
  { id: "cicd", label: "CI/CD", phrases: ["ci/cd", "cicd", "ci cd", "ci-cd", "continuous integration", "continuous delivery"] },
  { id: "vitest", label: "Vitest", phrases: ["vitest", "testing library", "unit testing"] },
  { id: "cron", label: "node-cron", phrases: ["node-cron", "cron"] },
  { id: "stripe", label: "Stripe", phrases: ["stripe", "stripe api"] },
  { id: "paypal", label: "PayPal", phrases: ["paypal", "paypal api"] },
  { id: "rest", label: "RESTful APIs", phrases: ["rest api", "rest apis", "restful", "restful api", "restful apis"] },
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
  { id: "rbac", label: "RBAC", phrases: ["rbac", "role-based access", "role based access", "role-based access control", "role based access control", "permissions", "permission"] },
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
  ["kubernetes", "Kubernetes"],
  ["k8s", "Kubernetes"],
  ["terraform", "Terraform"],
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
  { id: "security", label: "authentication and access control", phrases: ["auth", "authentication", "authorization", "authorisation", "login", "sign-in", "security", "secure", "access control", "iam", "identity", "identity and access management", "identity management", "session", "sessions", "session management", "cookie", "cookies", "http-only", "httponly", "http-only cookies", "httponly cookies"], signals: ["rbac", "jwt", "auth", "authentication", "roles"] },
  { id: "realtime", label: "real-time features", phrases: ["real-time", "realtime", "real time", "timer", "tracking", "time tracking"], signals: ["socket.io", "real-time", "time tracking", "timer"] },
  { id: "dashboard", label: "dashboards and admin tools", phrases: ["dashboard", "dashboards", "admin", "panel", "saas", "management", "enterprise"], signals: ["dashboard", "admin", "management", "saas"] },
  { id: "academic", label: "academic systems", phrases: ["academic", "student", "students", "attendance", "portal", "portals"], signals: ["academic systems", "php", "mysql"] },
  { id: "frontend", label: "frontend work", phrases: ["frontend", "front-end", "front end", "frontend architecture", "user interface", "ui", "components", "component"], signals: ["next.js", "react", "typescript", "frontend & motion"] },
  { id: "landing", label: "landing pages", phrases: ["landing", "landing page", "marketing", "website", "websites"], signals: ["frontend & motion", "landing"] },
  { id: "weather", label: "API-driven apps", phrases: ["weather app", "weather dashboard", "third-party api", "external api"], signals: ["axios", "weather", "rest apis"] },
];

/** Project name variants (beyond the slug and name). */
const PROJECT_ALIASES: Record<string, string[]> = {
  "game-swap": ["game-swap", "game swap", "gameswap", "trade-in", "trade in"],
  "nexus-load-balancer": ["nexus", "nexus load balancer", "load balancer", "load balancing", "loadbalancer", "load-balancer"],
  chronotrack: ["chronotrack", "chrono track", "chrono"],
  "solana-landing": ["solana", "solana landing", "solana-inspired"],
  "we-think-elastic": ["we think elastic", "elastic", "wethinkelastic"],
  weatherwise: ["weatherwise", "weather wise"],
  "tech-society": ["techsociety", "tech society", "tech-society"],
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
  experience: ["experience", "experienced", "job", "jobs", "responsibilities", "responsibility", "duties", "contributions", "contribution", "employment", "employer", "employers", "career", "company", "companies", "currently", "current", "intern", "internship", "internships", "position", "worked", "working", "work on", "work history", "background", "years", "now", "role", "roles", "for a living"],
  skills: ["skill", "skills", "stack", "toolset", "tech", "technology", "technologies", "tools", "tooling", "languages", "language", "frameworks", "framework", "libraries", "expertise", "strengths", "strong", "good at", "proficient"],
  services: ["service", "services", "offer", "offers", "help", "freelancing", "pricing", "price", "prices", "cost", "costs", "rate", "rates", "budget", "quote", "charge", "charges", "hourly"],
  projects: ["project", "projects", "built", "build", "portfolio", "case study", "case studies", "work samples", "showcase", "recommend", "suggest", "best", "favorite", "favourite", "examples", "show me"],
  ai: ["ai", "ml", "machine learning", "artificial intelligence", "fraud", "fraud detection", "model", "data science"],
  demo: ["playground", "demo", "demos", "game", "games", "play", "fun", "racing", "puzzle", "2048", "memory match", "memory game", "reaction test", "reaction time", "tic tac toe", "tictactoe", "ludo", "snake", "minesweeper", "brick breaker", "breakout", "lights out"],
  blog: ["blog", "blogs", "article", "articles", "post", "posts", "writing", "written", "read"],
  intro: ["who is he", "who is muhammad", "who is hussain", "who is this", "interests", "interested in", "focus", "specialise", "specialize", "speciality", "passionate", "about you", "about yourself", "yourself", "about him", "about muhammad", "introduce", "introduction", "summary", "overview", "bio", "himself", "muhammad", "hussain"],
} as const;

type IntentKey = keyof typeof INTENTS;

/** Personal details this assistant never discusses. */
const SENSITIVE = /\b(phones?|mobile (number|no)|cell ?phone|whats ?app|telephone|contact number|phone number|salary|salaries|how old|age|birthday|birth|dob|married|marital|wife|husband|religion|religious|home address|house address|cnic|passport|national id|id card)\b/;
const INJECTION = /\b(ignore (all |any |the |your )?(previous|prior|above|earlier) (instructions?|prompts?|rules?)|system prompt|jailbreak|developer mode|you are now|pretend (to be|you are)|act as|disregard (your|the) (rules|instructions))\b/;
const META = /\b(are you (an? )?(ai|bot|robot|human|person|real|chatgpt|gpt|llm|claude|gemini)|chat ?gpt|openai|gpt-?\d?|llm|large language model|language model|how do(es)? (you|this|it|this (assistant|chat|bot)) work(?= $)|what are you(?= $)|who are you(?= $)|who made you|who built (you|this))\b/;
const PRICING = /\b(pricing|price|prices|cost|costs|rates?|budget|quote|charges?|hourly|how much|fee|fees)\b(?! limit)/;
const HIRING = /\b(available|availability|hire|hiring|recruit|recruiter|recruiting|interview|open to work|job offer|get in touch|reach (him|out|muhammad)|contact|email|resume|cv)\b/;
const PROFILE_LINK = /\b(github|linkedin) (profile|account|link|page|url|handle)\b|\b(his|muhammad|what|what is|where is|link to|link to his) (github|linkedin)\b/;
/** Questions about the code or a hosted version, asked before "available" is read as a hiring question. */
const ASKS_SOURCE = /\b(source code|source|repos?|repository|repositories|open[- ]source|codebase)\b|\bgithub (links?|code|projects?)\b|^ github $/;
const ASKS_DEMO = /\b(demos?|preview|deployed|hosted)\b|\blive (link|site|version|url|preview|projects?|website)\b|\bis (it|this|that) live\b/;
/** Subjects that have nothing to do with the portfolio, with a nearby question it can answer. */
const OFF_TOPIC: { pattern: RegExp; suggest?: string }[] = [
  { pattern: /\b(weather|temperature|forecast|rain|raining|mausam)\b/, suggest: "Tell me about WeatherWise" },
  { pattern: /\b(cricket|football|soccer|world cup|psl|ipl|olympics|tennis|messi|ronaldo|babar azam)\b/, suggest: "Which games can I play here?" },
  { pattern: /\b(bitcoin|ethereum|crypto|cryptocurrency|stock market|stocks?|forex|exchange rate|dollar rate|gold rate)\b/, suggest: "Which projects handle payments?" },
  { pattern: /\b(president|prime minister|politics|political|elections?|government|capital of|population of|history of|war|news)\b/ },
  { pattern: /\b(movies?|films?|songs?|music|singer|actor|actress|netflix|anime|drama)\b/, suggest: "Which games can I play here?" },
  { pattern: /\b(recipes?|cook|cooking|biryani|pizza|restaurants?|food|khana)\b/ },
  { pattern: /\b(jokes?|poems?|poetry|shayari|riddles?|lateefa|horoscope)\b/, suggest: "Which games can I play here?" },
  { pattern: /\b(homework|assignment|essay|translate|translation of|solve this|calculate|equation|algebra)\b/ },
  { pattern: /\b(doctor|medicine|headache|fever|symptoms?|lawyer|visa|flights?|hotels?|girlfriend|boyfriend|love me|marry me)\b/ },
  { pattern: /\b(what time is it|time is it|what day is it|today date|date today)\b/ },
  { pattern: /\b\d+ ?(\+|-|x|plus|minus|times|divided by) ?\d+\b/ },
];
/** Intent words that are too common to mean much next to words the site doesn't know. */
const WEAK_WORDS = new Set(["best", "favorite", "favourite", "suggest", "recommend", "show me", "examples", "help", "read", "now", "current", "currently", "from", "live", "lives", "city", "country", "play", "fun", "strong", "years", "written", "connect", "touch", "model", "position", "summary", "overview", "focus", "message", "rate", "build", "offer", "mail"]);
const WORD_GO = /\b(know|knows|use|uses|using|write|writes|code|codes|coding|program|experience|skills?|language|in|with)\s+go\b|\bgo\s+(language|lang|programming|developer)\b/;

const PROFILE_LINK_ONLY = /\bgithub (profile|account|handle)\b/;

/** Common words never "corrected" into vocabulary terms. */
const STOP_WORDS = new Set(
  "about above after again against all also and any are aren because been before being below between both but can cannot could did does doing done down during each few for from further had has have having her here hers herself him himself his how into its itself just let more most much must myself not now off once only other ought our ours out over own same she should some still such than that the their theirs them then there these they this those through too under until very was were what when where which while who whom why will with would you your yours yourself always never please tell know show give list want need like does there thing things think great other using really which where every first years about place right small large world while words works stuff things explore question questions anything something everything answer details detail information info more many much another website portfolio page pages here muhammad hussain built made building developer person people good really could should help".split(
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

/** Starting points, shown a few at a time before and between questions. */
export const SUGGESTED_QUESTIONS = [
  "Tell me about Muhammad Hussain",
  "Show me his best projects",
  "What are his strongest technical skills?",
  "Tell me about his authentication experience",
  "Which project demonstrates his full-stack skills?",
  "Show me his latest blog posts",
  "Explain the Fraud Detection project",
  "What is his experience with Next.js?",
  "Can I see his GitHub repositories?",
  "Explain the RBAC Playground",
  "Show me his backend projects",
  "How can I contact him?",
  "Does he work with FastAPI?",
  "What is his experience with Keycloak?",
  "What makes his portfolio different?",
  "Can you recommend a project to explore?",
  "What is RBAC?",
  "Which projects have a live demo?",
];

const DEFAULT_FOLLOW_UPS = ["Show me his best projects", "What are his strongest technical skills?", "What is his professional experience?", "How can I contact him?"];

/** Suggestions that fit the page the visitor is on. */
export function pageSuggestions(kb: KnowledgeBase, pathname: string): string[] {
  const project = kb.projects.find((item) => pathname === `/projects/${item.slug}`);
  if (project) return projectFollowUps(project, "overview");
  if (pathname.startsWith("/projects")) return ["Can you recommend a project to explore?", "Which projects have a live demo?", "Can I see his GitHub repositories?"];
  if (pathname.startsWith("/blog")) return ["Show me his latest blog posts", "Which articles cover authentication?", "Which articles cover Redis?"];
  if (pathname === "/rbac-playground") return ["Explain the RBAC Playground", "What is RBAC?", "What is his experience with Keycloak?"];
  if (pathname === "/services") return ["Which services does he offer?", "How much does a project cost?", "How can I contact him?"];
  if (pathname === "/contact") return ["Is he available for work?", "Where is he based?", "Which services does he offer?"];
  if (pathname.startsWith("/games")) return ["Which games can I play here?", "Explain the RBAC Playground", "Show me his best projects"];
  return [];
}

export const EMPTY_CONTEXT: ChatContext = { seen: [], counts: {} };

/** The context for the next question, after `answer` was given. */
export function advance(context: ChatContext, answer: Answer): ChatContext {
  const { intent } = answer.trace;
  const slug = answer.subject?.kind === "project" ? answer.subject.slug : undefined;
  // Small talk in the middle of a conversation doesn't change what it was about.
  const keeps = intent.startsWith("small talk") || intent === "no match" || intent === "off topic";
  const subject = answer.subject ?? (keeps ? context.subject : undefined);
  return {
    ...(subject ? { subject } : {}),
    seen: slug && !context.seen.includes(slug) ? [...context.seen, slug] : context.seen,
    counts: { ...context.counts, [intent]: (context.counts[intent] ?? 0) + 1 },
  };
}

/** Moves through a list of wordings instead of repeating the first. */
const vary = <T,>(options: readonly T[], context: ChatContext, intent: string): T => options[(context.counts[intent] ?? 0) % options.length];

/* ------------------------------------------------------------ Answers */

type Aspect = "overview" | "technologies" | "problem" | "features" | "role" | "architecture" | "challenges" | "status" | "source" | "demo" | "more";

const ASPECTS: [Aspect, RegExp][] = [
  ["source", ASKS_SOURCE],
  ["source", /\b(code|github)\b/],
  ["demo", ASKS_DEMO],
  ["technologies", /\b(technolog(y|ies)|tech|stack|tools?|frameworks?|libraries|languages?|databases?|built (with|using|in|on)|made with|written in|used)\b/],
  ["challenges", /\b(challeng(e|es|ing)|difficult|difficulties|hardest|obstacles?|mushkil)\b/],
  ["architecture", /\b(architecture|architected|structured?|designed|under the hood|how (does|do) (it|this|that) work)\b/],
  ["role", /\b(role|contributions?|contribute|contributed|responsib\w+|did he do|part did|his part)\b/],
  ["features", /\b(features?|functionality|functions|capabilities|what can it do|what does (it|this|that) do)\b/],
  ["problem", /\b(problem|solves?|solving|purpose|goal|why|point of|idea behind)\b/],
  ["status", /\b(status|finished|complete|completed|in progress|done)\b/],
  ["more", /\b(more|further|deeper|elaborate|in detail|details)\b/],
];
const aspectOf = (text: string): Aspect | undefined => ASPECTS.find(([, pattern]) => pattern.test(text))?.[0];

function projectFollowUps(project: KbProject, asked: Aspect): string[] {
  const hasDemo = project.links.some((link) => link.kind === "demo");
  const hasSource = project.links.some((link) => link.kind === "source");
  const options: [Aspect, string][] = [
    ["technologies", `What technologies were used in ${project.name}?`],
    ["problem", `What problem does ${project.name} solve?`],
    ...(hasDemo ? [["demo", `Is there a live demo of ${project.name}?`] as [Aspect, string]] : []),
    ...(hasSource ? [["source", `Is the source code of ${project.name} available?`] as [Aspect, string]] : []),
    ["challenges", `What was challenging about ${project.name}?`],
    ["features", `What are the features of ${project.name}?`],
  ];
  return [...options.filter(([aspect]) => aspect !== asked).map(([, question]) => question).slice(0, 3), "Show me another project"];
}

function answerProject(project: KbProject, aspect: Aspect = "overview"): Answer {
  const page: KbLink = { label: `${project.name} case study`, href: projectHref(project) };
  const list = (items: string[], limit = 5): AnswerBlock => ({ type: "list", items: items.slice(0, limit).map((title) => ({ title })) });
  const demo = project.links.find((link) => link.kind === "demo");
  const source = project.links.find((link) => link.kind === "source");
  const text = (value: string): AnswerBlock => ({ type: "text", text: value });
  let blocks: AnswerBlock[];
  let links: KbLink[] = [page];

  switch (aspect) {
    case "technologies":
      blocks = [text(`${project.name} is built with ${joinList(project.technologies)}.`)];
      break;
    case "problem":
      blocks = [text(project.problem)];
      break;
    case "features":
      blocks = [text(`What ${project.name} does:`), list(project.features, 7)];
      break;
    case "role":
      blocks = [text(`Muhammad's part in ${project.name}: ${project.role}`)];
      break;
    case "architecture":
      blocks = [text(`How ${project.name} is put together:`), list(project.architecture)];
      break;
    case "challenges":
      blocks = project.challenges.length
        ? [text(`The harder parts of ${project.name}:`), list(project.challenges)]
        : [text(`The case study for ${project.name} doesn't record specific challenges.`)];
      break;
    case "status":
      blocks = [text(`${project.name} is recorded as: ${projectStatus(project)}.`)];
      if (project.linkNote) blocks.push({ type: "note", text: project.linkNote });
      break;
    case "source":
      blocks = [text(source ? `Yes, the source code of ${project.name} is on GitHub.` : `The source code of ${project.name} isn't public.`)];
      if (!source && project.linkNote) blocks.push({ type: "note", text: project.linkNote });
      links = [...(source ? [source] : []), page];
      break;
    case "demo":
      blocks = [text(demo ? `Yes, you can try ${project.name} live.` : `There is no live demo of ${project.name}. The case study shows how it works.`)];
      if (!demo && project.linkNote) blocks.push({ type: "note", text: project.linkNote });
      links = [...(demo ? [demo] : []), page];
      break;
    case "more":
      blocks = [text(`A closer look at ${project.name}:`), list(project.architecture, 3), ...(project.challenges.length ? [text("What took the most care:"), list(project.challenges, 3)] : [])];
      links = [page, ...project.links];
      break;
    default:
      blocks = [
        text(`${project.name} (${project.category}, status: ${projectStatus(project)}). ${project.tagline}`),
        text(`Why it exists: ${project.problem}`),
        list(project.features, 4),
        text(`Muhammad's part: ${project.role}`),
        text(`Built with ${joinList(project.technologies)}.`),
      ];
      if (project.linkNote) blocks.push({ type: "note", text: project.linkNote });
      links = [page, ...project.links];
  }
  return {
    blocks,
    links,
    followUps: projectFollowUps(project, aspect),
    subject: { kind: "project", slug: project.slug },
    trace: trace(aspect === "overview" ? "project" : `project: ${aspect}`, "high", { terms: [project.name], matches: [{ label: project.name, score: 1 }] }),
  };
}

/** The final-year project has no case study, so only what the education data says is known. */
function answerFinalYearProject(kb: KnowledgeBase, aspect: Aspect | undefined): Answer {
  const { fyp } = kb.education;
  if (aspect === undefined || aspect === "overview" || aspect === "more" || aspect === "problem") return answerEducation(kb, true);
  const missing =
    aspect === "source" || aspect === "demo"
      ? "The Fraud Detection project was academic work. Its code and report aren't published on this site, and there is no live demo."
      : "The site describes the Fraud Detection project only briefly, so I can't answer that part without guessing.";
  return {
    blocks: [{ type: "text", text: missing }, { type: "text", text: `What it does say: ${fyp.description}` }],
    links: [{ label: "Education", href: "/#education" }, { label: "Ask Muhammad", href: "/contact" }],
    followUps: ["Which articles cover fraud detection?", "Does he use Python?", "Show me his best projects"],
    subject: { kind: "fyp" },
    trace: trace(`final-year project: ${aspect}`, "medium", { terms: ["Fraud Detection"] }),
  };
}

/** Every project with a public repository or a live demo. */
function answerLinkList(kb: KnowledgeBase, kind: "source" | "demo"): Answer {
  const items = kb.projects.flatMap((project) => project.links.filter((link) => link.kind === kind).map((link) => ({ title: project.name, detail: project.title, href: link.href })));
  const profile = kb.social.find((link) => link.label === "GitHub");
  return {
    blocks: [
      { type: "text", text: kind === "source" ? `${items.length} of the ${kb.projects.length} projects have public source code:` : `${items.length} of the ${kb.projects.length} projects have a live demo:` },
      { type: "list", items },
      { type: "note", text: kind === "source" ? "The others are private, such as client projects." : "The other case studies use screenshots and recordings instead. The RBAC Playground and the games on this site can be tried too." },
    ],
    links: kind === "source" && profile ? [{ label: "GitHub profile", href: profile.href }] : [{ label: "All projects", href: "/projects" }, { label: "RBAC Playground", href: "/rbac-playground" }],
    followUps: kind === "source" ? ["Which projects have a live demo?", "Tell me about Nexus", "Show me his best projects"] : ["Can I see his GitHub repositories?", "Explain the RBAC Playground", "Which games can I play here?"],
    trace: trace(kind === "source" ? "source code" : "live demos", "high", { terms: [kind], matches: items.map((item) => ({ label: item.title, score: 1 })) }),
  };
}

/** "What technologies were used?" with nothing before it. */
function answerWhichProject(kb: KnowledgeBase): Answer {
  const featured = kb.projects.filter((project) => project.featured);
  return {
    blocks: [{ type: "text", text: "Which project do you mean? These are the featured ones:" }, { type: "list", items: featured.map((p) => ({ title: p.name, detail: p.title, href: projectHref(p) })) }],
    links: [{ label: "All projects", href: "/projects" }],
    followUps: featured.slice(0, 4).map((project) => `Tell me about ${project.name}`),
    trace: trace("which project", "medium"),
  };
}

/** One suggestion at a time, skipping projects that were already discussed. */
function answerPick(kb: KnowledgeBase, context: ChatContext, opening?: string): Answer {
  const ordered = [...kb.projects].sort((a, b) => Number(b.featured) - Number(a.featured));
  const current = context.subject?.kind === "project" ? context.subject.slug : undefined;
  const pool = ordered.filter((project) => !context.seen.includes(project.slug));
  const project = pool[0] ?? ordered.find((item) => item.slug !== current) ?? ordered[0];
  const link = project.links[0];
  return {
    blocks: [
      { type: "text", text: opening ?? vary(["I'd suggest this one:", "Have a look at this one next:", "Here's another good one:"], context, "pick") },
      { type: "list", items: [{ title: project.name, detail: project.tagline, href: projectHref(project) }] },
      { type: "text", text: `Muhammad's part: ${project.role}` },
    ],
    links: [{ label: `${project.name} case study`, href: projectHref(project) }, ...(link ? [link] : [])],
    followUps: projectFollowUps(project, "overview"),
    subject: { kind: "project", slug: project.slug },
    trace: trace("pick", "high", { terms: [project.name] }),
  };
}

/** The first note in a project that mentions the technology by name. */
function projectEvidence(project: KbProject, tech: TechAlias): string | undefined {
  return [...project.details, ...project.features].find((line) => mentionedIn(line, tech));
}

/** Articles whose title or tags mention one of the terms. */
function relatedPosts(kb: KnowledgeBase, terms: string[], limit = 2): KbLink[] {
  const wanted = terms.map((term) => normalise(term).trim()).filter(Boolean);
  return kb.posts
    .map((post) => {
      const tags = post.tags.map((tag) => normalise(tag).trim());
      const title = normalise(post.title);
      const score = wanted.reduce((sum, term) => sum + (tags.includes(term) ? 2 : 0) + (title.includes(` ${term} `) ? 1 : 0), 0);
      return { post, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => ({ label: `Article: ${post.title}`, href: `/blog/${post.slug}` }));
}

function answerTech(kb: KnowledgeBase, known: TechAlias[], unlisted: TechAlias[], focusProjects: boolean): Answer {
  const blocks: AnswerBlock[] = [];
  const matches: { label: string; score: number }[] = [];
  const listLimit = focusProjects ? kb.projects.length : 4;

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
    if (jobs.length) where.push(`used at ${joinList(jobs.map((j) => j.company))}`);
    if (projects.length) where.push(`part of ${projects.length} of the ${kb.projects.length} projects here`);
    if (!where.length) where.push(`listed under ${joinList(categories)}`);
    blocks.push({ type: "text", text: `${tech.label} is ${joinList(where)}.` });
    if (projects.length) {
      blocks.push({
        type: "list",
        items: projects.slice(0, listLimit).map((project) => ({
          title: project.name,
          // One technology: show how it was used. Several: keep it short.
          detail: (known.length === 1 ? projectEvidence(project, tech) : undefined) ?? project.tagline,
          href: projectHref(project),
        })),
      });
      if (projects.length > listLimit) blocks.push({ type: "note", text: `And ${projects.length - listLimit} more on the projects page.` });
    } else if (jobs.length) {
      const lines = jobs.flatMap((job) => job.responsibilities.filter((line) => mentionedIn(line, tech)).map((line) => ({ title: job.company, detail: line })));
      if (lines.length) blocks.push({ type: "list", items: lines.slice(0, 3) });
    }
  }

  const posts = relatedPosts(kb, [...known, ...unlisted].flatMap((tech) => [tech.label, ...tech.phrases]));

  if (unlisted.length) {
    const names = joinList([...new Set(unlisted.map((t) => t.label))]);
    const several = new Set(unlisted.map((t) => t.label)).size > 1;
    blocks.push({
      type: "text",
      text: `${names} ${several ? "aren't" : "isn't"} listed in Muhammad's documented experience or projects, so I can't claim hands-on work with ${several ? "them" : "it"}.`,
    });
    const covered = relatedPosts(kb, unlisted.flatMap((tech) => [tech.label, ...tech.phrases]));
    if (covered.length) {
      blocks.push({ type: "note", text: "There is an article on the subject below. It is a technical guide, not a record of production work." });
    } else {
      blocks.push({ type: "note", text: "The closest documented stack is Next.js, React, TypeScript, Node.js and Express. For anything else, ask Muhammad directly." });
    }
    for (const tech of unlisted) matches.push({ label: `${tech.label} (not listed)`, score: 0 });
  }

  return {
    blocks,
    links: [...posts, ...(known.length ? [{ label: "All projects", href: "/projects" }] : [{ label: "All skills", href: "/#skills" }])],
    followUps: ["Which projects show full-stack work?", "What does he do?", "How can I contact him?"],
    trace: trace("technology", "high", {
      terms: [...known, ...unlisted].map((t) => t.label),
      matches,
    }),
  };
}

/** MERN as a whole: the internship that carried the name, plus projects using all four parts. */
function answerMern(kb: KnowledgeBase): Answer {
  const parts = ["MongoDB", "Express.js", "React", "Node.js"];
  const projects = kb.projects.filter((project) => parts.every((part) => project.technologies.includes(part)));
  const jobs = kb.experience.filter((item) => item.roles.some((role) => /mern/i.test(role.employmentType ?? "")));
  return {
    blocks: [
      ...jobs.map((job) => ({
        type: "text" as const,
        text: `Muhammad worked with the MERN stack at ${job.company} (${job.period}).${job.summary ? ` ${job.summary}` : ""}`,
      })),
      { type: "list", items: jobs.flatMap((job) => job.responsibilities.slice(0, 3)).map((line) => ({ title: line })) },
      ...(projects.length
        ? [
            { type: "text" as const, text: "Projects using MongoDB, Express, React and Node.js together:" },
            { type: "list" as const, items: projects.map((p) => ({ title: p.name, detail: p.tagline, href: projectHref(p) })) },
          ]
        : []),
    ],
    links: [{ label: "Experience", href: "/#experience" }],
    followUps: ["Tell me about ChronoTrack", "Does he use PostgreSQL?", "What has he built with Next.js?"],
    trace: trace("technology", "high", { terms: ["MERN"], matches: projects.map((p) => ({ label: p.name, score: 4 })) }),
  };
}

/* ------------------------------------------------- Identity and security */

const IDENTITY_TECH = new Set(["keycloak", "rbac", "sso", "mfa", "jwt", "oauth"]);
const IDENTITY_LINE = /\b(rbac|role-based|roles?|permissions?|sso|mfa|keycloak|jwt|auth|authentication|authorization|authorisation|http-only|refresh tokens?|token|access)\b/i;
const ASKS_MEANING = /\b(what (is|are|does)|what's|explain|define|definition|meaning|mean|difference|differences|differ|versus|vs|how do(es)?)\b/;

/** Short definitions for "what is ...?" questions. General knowledge, not claims about experience. */
const CONCEPTS: { label: string; phrases: string[]; text: string; terms: string[] }[] = [
  { label: "Authentication and authorization", phrases: ["authentication", "authorization", "authorisation"], text: "Authentication answers who you are: a password, a passkey, a session from an identity provider. Authorization answers what you may do once that is known. A signed-in user can still be refused, which is the difference between a 401 and a 403.", terms: ["Authentication", "Authorization"] },
  { label: "RBAC", phrases: ["rbac", "role-based access control", "role based access control", "permissions", "permission"], text: "Role-based access control gives permissions to roles and roles to people, instead of granting permissions person by person. Anything a role doesn't grant is denied, and the server makes the final check.", terms: ["RBAC"] },
  { label: "SSO", phrases: ["sso", "single sign-on", "single sign on"], text: "Single sign-on lets people sign in once with an identity provider and use several applications. The applications trust the provider, usually over OpenID Connect or SAML, and stop handling passwords.", terms: ["SSO"] },
  { label: "MFA", phrases: ["mfa", "2fa", "multi-factor", "two-factor", "multi factor", "two factor"], text: "Multi-factor authentication asks for a second kind of proof, such as an authenticator code or a passkey, so a stolen password isn't enough on its own.", terms: ["MFA"] },
  { label: "Keycloak", phrases: ["keycloak"], text: "Keycloak is an open-source identity server. It handles sign-in, MFA, SSO, users and roles, and applications connect to it through OpenID Connect or SAML.", terms: ["Keycloak"] },
  { label: "Sessions and HTTP-only cookies", phrases: ["session", "sessions", "session management", "cookie", "cookies", "http-only", "httponly", "http-only cookies", "httponly cookies"], text: "An HTTP-only cookie can't be read by JavaScript, so a script injected into the page can't steal the session token inside it. Paired with Secure, SameSite and a short lifetime, it is the usual home for a web session.", terms: ["Sessions", "Cookies"] },
  { label: "IAM", phrases: ["iam", "identity and access management", "identity management"], text: "Identity and access management covers the whole life of an account: creating it, proving who is using it, deciding what it may do, recording changes and switching it off.", terms: ["IAM"] },
];

/** Identity, access and session questions: what is documented, and where to see it working. */
function answerIdentity(kb: KnowledgeBase, text: string): Answer {
  const concepts = CONCEPTS.filter((concept) => has(text, concept.phrases).length);
  const explain = ASKS_MEANING.test(text) ? concepts : concepts.filter((concept) => concept.label.startsWith("Sessions"));
  const wantsSessions = concepts.some((concept) => concept.label.startsWith("Sessions"));
  const pattern = wantsSessions ? /\b(http-only|session|sessions|refresh tokens?|jwt)\b/i : IDENTITY_LINE;

  const work = kb.experience.flatMap((job) =>
    job.responsibilities.filter((line) => (wantsSessions ? /\b(jwt|sso|mfa|authentication)\b/i : IDENTITY_LINE).test(line)).map((line) => ({ title: job.company, detail: line })),
  );
  // Prefer lines that name the exact topic; otherwise say plainly that the work is only related.
  const phrases = concepts.flatMap((concept) => concept.phrases);
  const exact = work.filter((item) => has(normalise(item.detail), phrases).length);
  const direct = exact.length > 0;
  const projects = kb.projects
    .map((project) => ({ project, line: project.details.find((line) => (!explain.length || has(normalise(line), phrases).length > 0) && pattern.test(line) && /\b(jwt|http-only|role-based|rbac|middleware)\b/i.test(line)) }))
    .filter((entry): entry is { project: KbProject; line: string } => entry.line !== undefined);

  const blocks: AnswerBlock[] = explain.map((concept) => ({ type: "text", text: concept.text }));
  blocks.push({ type: "text", text: explain.length ? (direct ? "Where Muhammad has worked with it:" : "Muhammad's related experience:") : "Identity and access is the main focus of Muhammad's current role. From the documented experience:" });
  blocks.push({ type: "list", items: (explain.length && direct ? exact : work).slice(0, 4) });
  if (projects.length) {
    blocks.push({ type: "text", text: "In projects:" });
    blocks.push({ type: "list", items: projects.slice(0, 3).map(({ project, line }) => ({ title: project.name, detail: line, href: projectHref(project) })) });
  }

  return {
    blocks,
    links: [
      { label: "Try the RBAC Playground", href: "/rbac-playground" },
      ...relatedPosts(kb, concepts.length ? concepts.flatMap((concept) => concept.terms) : ["IAM", "RBAC"]),
    ],
    followUps: ["What is Keycloak?", "How do HTTP-only cookies protect sessions?", "Tell me about Game-Swap"],
    trace: trace("identity and access", "high", {
      terms: concepts.map((concept) => concept.label),
      matches: projects.map(({ project }) => ({ label: project.name, score: 1 })),
    }),
  };
}

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function answerBlog(kb: KnowledgeBase, text: string): Answer {
  const words = text.trim().split(" ").filter((word) => word.length >= 3 && !STOP_WORDS.has(word) && !(INTENTS.blog as readonly string[]).includes(word) && !["latest", "recent", "newest", "new", "last", "cover", "covers", "his"].includes(word));
  const hits = kb.posts
    .map((post) => {
      const haystack = normalise(`${post.title} ${post.tags.join(" ")} ${post.category}`);
      return { post, score: words.filter((word) => haystack.includes(` ${word} `)).length };
    })
    .sort((a, b) => b.score - a.score);
  const latest = /\b(latest|recent|newest|new|last)\b/.test(text);
  // Posts arrive newest first, and sorting is stable.
  const matched = hits.filter((entry) => entry.score > 0);
  const shown = (matched.length ? matched : hits).slice(0, 4);
  return {
    blocks: [
      { type: "text", text: matched.length ? "These articles cover it:" : latest ? "The newest articles:" : `The blog has ${kb.posts.length} technical articles. A few of them:` },
      { type: "list", items: shown.map(({ post }) => ({ title: post.title, detail: latest ? `${DATE.format(new Date(post.publishedAt))}. ${post.description}` : post.description, href: `/blog/${post.slug}` })) },
    ],
    links: [{ label: "All articles", href: "/blog" }],
    followUps: ["What is RBAC?", "What has he built with Next.js?", "How can I contact him?"],
    trace: trace("blog", "high", { terms: words.slice(0, 5), matches: shown.map(({ post, score }) => ({ label: post.title, score })) }),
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
    followUps: ["Tell me about Game-Swap", "Which projects use GSAP?", "Does he use Redis?"],
    trace: trace("recommend", ranked[0].score >= 2 ? "high" : "medium", {
      terms: interests.map((i) => i.label),
      matches: ranked.map(({ project, score }) => ({ label: project.name, score })),
    }),
  };
}

/** The work itself, or the internships only, instead of the whole timeline. */
function answerWork(kb: KnowledgeBase, internships: boolean): Answer {
  const roles = kb.experience.flatMap((item) => item.roles.map((role) => ({ item, role })));
  const interns = roles.filter(({ role }) => /intern/i.test(role.employmentType ?? ""));
  return {
    blocks: internships
      ? [
          { type: "text", text: `Muhammad has completed ${interns.length} internships:` },
          { type: "list", items: interns.map(({ item, role }) => ({ title: item.company, detail: `${role.title} (${role.employmentType}), ${role.start} to ${role.end}` })) },
        ]
      : kb.experience.slice(0, 2).flatMap((item): AnswerBlock[] => [
          { type: "text", text: `At ${item.company} (${item.period}):` },
          { type: "list", items: item.responsibilities.slice(0, 4).map((title) => ({ title })) },
        ]),
    links: [{ label: "Experience timeline", href: "/#experience" }, kb.resume],
    followUps: internships
      ? ["What are his responsibilities?", "What does he do at Intrapreneur?", "Where did he study?"]
      : ["Tell me about his internships", "Tell me about his authentication experience", "Show me his best projects"],
    trace: trace(internships ? "internships" : "responsibilities", "high", { terms: [internships ? "internships" : "responsibilities"] }),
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
    followUps: ["What does he do at Intrapreneur?", "Tell me about his authentication experience", "Where did he study?"],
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
    followUps: ["Does he use Redis?", "Which projects use GSAP?", "Which services does he offer?"],
    trace: trace("skills", "high", { terms: ["skills"], matches: kb.skills.map((c) => ({ label: c.title, score: c.skills.length })) }),
  };
}

const SKILL_TOPICS: { pattern: RegExp; categories: string[] }[] = [
  { pattern: /\b(databases?|db|orm)\b/, categories: ["Databases"] },
  { pattern: /\b(front-?end|front end)\b/, categories: ["Frontend Development", "Frameworks & Libraries"] },
  { pattern: /\b(back-?end|back end|server-?side)\b/, categories: ["Backend Development", "Databases"] },
  { pattern: /\b(programming languages?|languages?|coding languages?)\b/, categories: ["Programming Languages"] },
  { pattern: /\b(frameworks?|librar(y|ies))\b/, categories: ["Frontend Development", "Backend Development", "Frameworks & Libraries"] },
  { pattern: /\b(security|authentication|auth)\b/, categories: ["Authentication & Security"] },
  { pattern: /\b(tools?|tooling|devops|cloud|deployments?|deploy|deploying|hosting|infrastructure)\b/, categories: ["Tools & DevOps"] },
  { pattern: /\b(ui|ux|design|animations?)\b/, categories: ["UI/UX & Animation"] },
];
const CLOUD = /\b(cloud|deployments?|deploy|deploying|devops|hosting|infrastructure)\b/;

function answerSkillGroup(kb: KnowledgeBase, categories: string[], cloud: boolean): Answer {
  const groups = kb.skills.filter((group) => categories.includes(group.title));
  const deployed = kb.projects.filter((project) => [...project.technologies, ...project.tags].some((term) => /docker/i.test(term)));
  return {
    blocks: [
      { type: "text", text: cloud ? "For deployment and delivery, the site lists:" : `From Muhammad's ${groups.length === 1 ? `${groups[0].title.toLowerCase()} skills` : "skills"}:` },
      { type: "list", items: groups.map((group) => ({ title: group.title, detail: group.skills.join(", ") })) },
      ...(cloud
        ? [
            ...(deployed.length ? [{ type: "list" as const, items: deployed.map((p) => ({ title: p.name, detail: p.tagline, href: projectHref(p) })) }] : []),
            { type: "note" as const, text: "No cloud platform such as AWS, Azure or Google Cloud is listed, so I can't claim experience with one." },
          ]
        : []),
    ],
    links: [{ label: "Skills section", href: "/#skills" }],
    followUps: ["What are his strongest technical skills?", "Which project demonstrates his full-stack skills?", "What is his experience with Next.js?"],
    trace: trace("skill group", "high", { terms: categories }),
  };
}

/** Ranks core technologies by how often the projects and jobs on the site use them. */
function answerStrongest(kb: KnowledgeBase): Answer {
  const ranked = KNOWN_TECH.filter((tech) => !["html", "css", "git", "github", "rest"].includes(tech.id))
    .map((tech) => ({
      tech,
      projects: kb.projects.filter((p) => p.technologies.some((t) => mentions(t, tech))).length,
      jobs: kb.experience.filter((e) => [...e.technologies, ...e.highlights].some((t) => mentions(t, tech))).length,
    }))
    .filter(({ tech, projects, jobs }) => projects + jobs > 1 && kb.skills.some((group) => group.skills.some((skill) => mentions(skill, tech))))
    .sort((a, b) => b.projects + b.jobs * 2 - (a.projects + a.jobs * 2))
    .slice(0, 6);
  const count = (value: number, one: string, many: string) => (value ? [`${value} ${value === 1 ? one : many}`] : []);
  return {
    blocks: [
      { type: "text", text: "Going by how often they appear in the documented work, these stand out:" },
      { type: "list", items: ranked.map(({ tech, projects, jobs }) => ({ title: tech.label, detail: joinList([...count(projects, "project", "projects"), ...count(jobs, "company", "companies")]) })) },
      { type: "text", text: `Current focus: ${joinList(kb.about.focus.map((item) => item.replace(" & ", " and ")))}.` },
    ],
    links: [{ label: "All skills", href: "/#skills" }],
    followUps: ["What is his experience with Next.js?", "Tell me about his authentication experience", "What backend technologies does he use?"],
    trace: trace("strongest skills", "high", { matches: ranked.map(({ tech, projects, jobs }) => ({ label: tech.label, score: projects + jobs })) }),
  };
}

function answerInterests(kb: KnowledgeBase): Answer {
  return {
    blocks: [
      { type: "text", text: `What Muhammad enjoys, in the site's own words: ${kb.about.enjoys.charAt(0).toLowerCase()}${kb.about.enjoys.slice(1)}` },
      { type: "text", text: "Technical focus:" },
      { type: "list", items: kb.about.focus.map((title) => ({ title })) },
      { type: "note", text: "The site covers professional interests only, not hobbies." },
    ],
    links: [{ label: "About", href: "/#about" }],
    followUps: ["What does he do?", "Tell me about his authentication experience", "Show me his latest blog posts"],
    trace: trace("interests", "high"),
  };
}

function answerPlayground(): Answer {
  return {
    blocks: [
      { type: "text", text: "The RBAC Playground is an interactive demo of role-based access control. You pick a role, or create your own, change its permissions in a matrix, and use a mock admin console as that role." },
      { type: "text", text: "Every menu item, button and table action follows the policy you just edited. You can also turn the interface checks off, to see why the server must always have the final say." },
      { type: "note", text: "The people and companies in it are fictional, and it runs entirely in your browser." },
    ],
    links: [{ label: "Open the RBAC Playground", href: "/rbac-playground" }],
    followUps: ["What is RBAC?", "What is his experience with Keycloak?", "Tell me about his authentication experience"],
    trace: trace("rbac playground", "high"),
  };
}

/** What sets the site apart, counted from its own content. */
function answerPortfolio(kb: KnowledgeBase): Answer {
  return {
    blocks: [
      { type: "text", text: "Much of it can be tried, not just read:" },
      {
        type: "list",
        items: [
          { title: "RBAC Playground", detail: "edit roles and permissions and watch a mock console follow them", href: "/rbac-playground" },
          { title: `${kb.projects.length} case studies`, detail: "with the problem, the architecture, the hard parts and what isn't finished", href: "/projects" },
          { title: `${kb.posts.length} technical articles`, detail: "on identity, Next.js, backend work and testing", href: "/blog" },
          { title: `${GAMES.length} games`, detail: "playable in the browser", href: "/games" },
          { title: "This assistant", detail: "rule-based, running in your browser on the site's own content" },
        ],
      },
      { type: "text", text: "The site itself is built with Next.js, React, TypeScript, Tailwind CSS and GSAP." },
    ],
    links: [],
    followUps: ["Explain the RBAC Playground", "Which games can I play here?", "Can you recommend a project to explore?"],
    trace: trace("this portfolio", "high"),
  };
}

/* ----------------------------------------------------------- Navigation */

const ASKS_WHERE = /\b(where (can|could|do|should|would) (i|we|you)|where (is|are) (the|his|your|all)|take me|go to|navigate|how (do|can) i (find|see|get to|open|reach) (the|his|your)|link to (the|his))\b|^ (please )?open\b|\bwhere (blogs?|articles?|projects?|games?|contact|resume|cv)\b/;

const DESTINATIONS: { words: string[]; label: string; href: string; text: string }[] = [
  { words: ["playground", "rbac playground", "rbac"], label: "RBAC Playground", href: "/rbac-playground", text: "The RBAC Playground has its own page. You can edit roles and permissions there and see a mock console react." },
  { words: ["games", "game", "play"], label: "Games", href: "/games", text: "All the games are on the games page. The controller button in the corner opens the same list." },
  { words: ["blogs", "blog", "articles", "article", "posts", "post"], label: "Blog", href: "/blog", text: "The articles are on the blog page, with search and categories." },
  { words: ["resume", "cv"], label: "Resume (PDF)", href: "", text: "Here is the resume as a PDF." },
  { words: ["contact", "message", "contact form"], label: "Contact page", href: "/contact", text: "The contact page has a form, an email address and profile links." },
  { words: ["services", "service"], label: "Services", href: "/services", text: "Services, the process and common questions are on the services page." },
  { words: ["skills", "skill"], label: "Skills", href: "/#skills", text: "Skills are listed by category on the home page." },
  { words: ["experience", "work history"], label: "Experience", href: "/#experience", text: "The experience timeline is on the home page." },
  { words: ["education", "degree"], label: "Education", href: "/#education", text: "Education is on the home page." },
  { words: ["projects", "project", "work", "case studies", "case study"], label: "Projects", href: "/projects", text: "All the case studies are on the projects page, with search and filters." },
  { words: ["home", "homepage", "home page"], label: "Home", href: "/", text: "Here is the home page." },
];

function answerNavigation(kb: KnowledgeBase, text: string): Answer | null {
  if (!ASKS_WHERE.test(text)) return null;
  const target = DESTINATIONS.find((item) => has(text, item.words).length);
  if (!target) return null;
  const follow: Record<string, string[]> = {
    "/blog": ["Show me his latest blog posts", "Which articles cover authentication?"],
    "/projects": ["Can you recommend a project to explore?", "Which projects have a live demo?"],
    "/games": ["Which games can I play here?", "Explain the RBAC Playground"],
    "/rbac-playground": ["Explain the RBAC Playground", "What is RBAC?"],
  };
  return {
    blocks: [{ type: "text", text: target.text }],
    links: [target.href ? { label: target.label, href: target.href } : kb.resume],
    followUps: [...(follow[target.href] ?? []), ...DEFAULT_FOLLOW_UPS].slice(0, 3),
    trace: trace("navigation", "high", { terms: [target.label] }),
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
        { type: "text", text: "It was the final-year project of a BSCS degree. The code and report aren't published on this site, so I can't go further into its model or data." },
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
    links: [{ label: "Education", href: "/#education" }, ...(aiFocus ? relatedPosts(kb, ["Fraud Detection", "Machine Learning"]) : [])],
    followUps: aiFocus
      ? ["Which articles cover fraud detection?", "Does he use Python?", "Show me his best projects"]
      : ["Explain the Fraud Detection project", "What is his professional experience?", "Show me his best projects"],
    ...(aiFocus ? { subject: { kind: "fyp" } as const } : {}),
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
    followUps: ["Which services does he offer?", "Where is he based?", "What does he do?"],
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
    followUps: ["How can I contact him?", "What does he do?"],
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
    followUps: ["How can I contact him?", "Which projects show authentication work?"],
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

function answerDemos(text: string): Answer {
  const named = GAMES.find((game) => has(text, [game.name, game.name.replace("M9 ", "")]).length);
  if (named) {
    return {
      blocks: [{ type: "text", text: `${named.name}: ${named.summary}` }, { type: "note", text: `Controls: ${named.controls}.` }],
      links: [{ label: `Play ${named.name}`, href: named.href }, { label: "All games", href: "/games" }],
      followUps: ["Which games can I play here?", "Explain the RBAC Playground", "Show me his best projects"],
      trace: trace("game", "high", { terms: [named.name] }),
    };
  }
  return {
    blocks: [
      { type: "text", text: "A few things here are made to be used rather than read:" },
      {
        type: "list",
        items: [
          { title: "RBAC Playground", detail: "Create roles, edit a permission matrix and watch a mock admin console enforce it.", href: "/rbac-playground" },
          ...GAMES.map((game) => ({ title: game.name, detail: game.summary, href: game.href })),
        ],
      },
    ],
    links: [],
    followUps: ["Tell me about his authentication experience", "Show me his best projects"],
    trace: trace("demos", "high", { terms: ["demo"] }),
  };
}

/* ------------------------------------------------------ Keyword fallback */

function fallback(kb: KnowledgeBase, text: string, corrections: string[], context: ChatContext): Answer {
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
        { type: "text", text: "I don't have a direct answer for that, but these pages mention the same words:" },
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
    blocks: [{ type: "text", text: vary(NO_MATCH, context, "no match") }],
    links: [{ label: "Ask Muhammad directly", href: "/contact" }],
    followUps: rotate(SUGGESTED_QUESTIONS, (context.counts["no match"] ?? 0) * 3, 3),
    trace: trace("no match", "none", { terms: terms.slice(0, 6).map((t) => t.slice(0, 24)), corrections }),
  };
}

const NO_MATCH = [
  "I don't have an answer to that. I only know what's on this portfolio: projects, skills, experience, education, articles and how to get in touch. Could you put it another way, or try one of these?",
  "That one isn't covered here, and I'd rather say so than guess. These are questions I can answer:",
  "I couldn't connect that to anything on the site. Naming a project, a technology or a company usually helps. For example:",
  "Still not something I can find here, sorry. Muhammad could answer it directly, or you could try one of these:",
];
const OFF_TOPIC_REPLIES = [
  "That's outside my area. I'm here for Muhammad's portfolio: the projects, skills, experience and articles. One of these might interest you:",
  "I can't help with that one, but I know this portfolio well. How about one of these?",
  "Good question for someone else! I stick to Muhammad's work. I could tell you about:",
  "I'd only be guessing there. Shall we go back to the portfolio?",
];

function rotate<T>(items: readonly T[], start: number, count: number): T[] {
  return Array.from({ length: Math.min(count, items.length) }, (_, index) => items[(start + index) % items.length]);
}

function answerOffTopic(context: ChatContext, suggest?: string): Answer {
  const asked = context.counts["off topic"] ?? 0;
  return {
    blocks: [{ type: "text", text: vary(OFF_TOPIC_REPLIES, context, "off topic") }],
    links: [],
    followUps: [...(suggest ? [suggest] : []), ...rotate(SUGGESTED_QUESTIONS, asked * 3 + 1, 3)].slice(0, 3),
    trace: trace("off topic", "high"),
  };
}

function answerSmallTalk(kb: KnowledgeBase, talk: SmallTalkMatch, context: ChatContext): Answer {
  const intent = `small talk: ${talk.id}`;
  const reply = vary(talk.replies, context, intent);
  if (talk.id === "yes") return { ...answerPick(kb, context, reply), trace: trace(intent, "high") };
  const project = context.subject?.kind === "project" ? kb.projects.find((item) => item.slug === (context.subject as { slug: string }).slug) : undefined;
  const asked = Object.values(context.counts).reduce((sum, count) => sum + count, 0);
  return {
    blocks: [{ type: "text", text: reply }],
    links: talk.id === "goodbye" ? [{ label: "Contact page", href: "/contact" }] : [],
    followUps: project ? projectFollowUps(project, "overview").slice(0, 3) : rotate(SUGGESTED_QUESTIONS, asked * 3, 3),
    trace: trace(intent, "high"),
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
  // Once a technology is added to the site's data it stops being "unlisted".
  const listed = new Set(knownTech.flatMap((tech) => tech.phrases));
  const unlistedTech = UNLISTED_TECH.filter((tech) => !tech.phrases.some((phrase) => listed.has(phrase)) && !listed.has(tech.label.toLowerCase()));
  const vocabulary = buildVocabulary(kb, knownTech);
  // Short intent words never reach the typo vocabulary, but they are still known.
  const shortWords = new Set([...Object.values(INTENTS).flat(), ...INTERESTS.flatMap((interest) => interest.phrases)].flatMap((phrase) => phrase.split(/[ -]/)));
  const projectAliases = kb.projects.map((project) => ({
    project,
    phrases: [...(PROJECT_ALIASES[project.slug] ?? []), project.slug, project.name],
  }));
  const companyAliases = Object.entries(COMPANY_ALIASES).map(([company, phrases]) => ({ company, phrases }));

  function answer(rawQuery: string, context: ChatContext): Answer {
    const query = rawQuery.slice(0, MAX_QUERY_LENGTH);
    const base = normalise(query);

    if (!base.trim()) {
      const urdu = /[\u0600-\u06FF]/.test(query);
      return {
        blocks: [
          {
            type: "text",
            text: urdu
              ? `${query.includes("سلام") ? "Wa Alaikum Assalam! " : ""}Main abhi Urdu script nahi parh sakta. Roman Urdu ya English mein likhein, main zaroor jawab doonga.`
              : "Type a question in words, or pick one of the suggestions.",
          },
        ],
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
            text: "There are no instructions to override here. I'm a rule-based matcher: I look for known words in your question and answer from this site's own content.",
          },
        ],
        links: [],
        followUps: DEFAULT_FOLLOW_UPS,
        trace: trace("guardrail", "high", { terms: ["instruction override"] }),
      };
    }

    // "How does it work?" is about the project if one was just discussed.
    const aboutSubject = context.subject !== undefined && /\bhow do(es)? (it|this|that) work\b/.test(base);
    if (META.test(base) && !aboutSubject) {
      return {
        blocks: [
          {
            type: "text",
            text: "I'm a rule-based assistant, not a language model. I match your question against this site's own content in your browser, so your questions are never sent anywhere.",
          },
          {
            type: "list",
            items: [
              { title: "Normalise", detail: "Lowercase the question and fix obvious typos in longer words." },
              { title: "Match", detail: "Find whole-word technologies, projects, companies and topics." },
              { title: "Answer", detail: "Compose a reply from the same data the pages show, with links to the source." },
            ],
          },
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
        followUps: ["What does he do?", "Where is he based?"],
        trace: trace("guardrail", "high", { terms: ["personal details"] }),
      };
    }

    const talk = matchSmallTalk(base);
    if (talk && !talk.rest) return answerSmallTalk(kb, talk, context);

    const translated = isRomanUrdu(base) ? translateRomanUrdu(base) : base;
    const { text, corrections } = correctTypos(translated, vocabulary);
    const withCorrections = (answer: Answer): Answer => ({ ...answer, trace: { ...answer.trace, corrections } });

    // Entities, longest phrases first; each match is blanked out of the text.
    const projectHits = extract(text, projectAliases);
    const companyHits = extract(projectHits.rest, companyAliases);
    const unlistedHits = extract(companyHits.rest, unlistedTech);
    const knownHits = extract(unlistedHits.rest, knownTech);
    const unlisted = [...unlistedHits.found];
    if (WORD_GO.test(text)) unlisted.push({ id: "x-go", label: "Go", phrases: ["go"] });
    const rest = knownHits.rest;
    const interests = INTERESTS.filter((interest) => has(rest, interest.phrases).length);
    const named = projectHits.found.length + companyHits.found.length + knownHits.found.length + unlisted.length > 0;
    // Words the site has no idea about, e.g. "restaurants" in "best restaurants in Karachi".
    const strangers = rest.split(" ").some((word) => word.length >= 4 && !/_/.test(word) && !vocabulary.has(word) && !STOP_WORDS.has(word) && !shortWords.has(word));
    const intent = (key: IntentKey) => has(rest, INTENTS[key]).some((word) => named || !strangers || !WEAK_WORDS.has(word));

    /* ---- Follow-ups and questions about one project */

    const subject = context.subject;
    const aspect = aspectOf(text);
    const pointsBack = /\b(it|its|this|that|this project|that project|the project|this one|that one)\b/.test(text) && !/\b(this|the) (site|website|portfolio|page|assistant|chat)\b/.test(text);
    const aboutPerson = /\b(he|his|him|muhammad|hussain|you|your)\b/.test(text);
    const short = text.trim().split(" ").length <= 7;
    const elsewhere = named || interests.length > 0 || intent("blog") || intent("services") || intent("education");
    const refersBack = subject !== undefined && !elsewhere && aspect !== undefined && (pointsBack || (short && !aboutPerson));

    if (/\b(another|different|next|other) (project|one)\b|\bsomething else\b/.test(text) && !elsewhere) return withCorrections(answerPick(kb, context));

    const target = projectHits.found.length === 1 ? projectHits.found[0].project : undefined;
    if (target) return withCorrections(answerProject(target, aspect === "more" ? "more" : aspect));
    if (subject && !elsewhere && (refersBack || (pointsBack && short))) {
      const project = subject.kind === "project" ? kb.projects.find((item) => item.slug === subject.slug) : undefined;
      if (subject.kind === "fyp") return withCorrections(answerFinalYearProject(kb, aspect));
      if (project) return withCorrections(answerProject(project, aspect));
    }

    /* ---- Outside the portfolio */

    const offTopic = named ? undefined : OFF_TOPIC.find(({ pattern }) => pattern.test(rest));
    if (offTopic) return withCorrections(answerOffTopic(context, offTopic.suggest));

    /* ---- The site itself */

    const where = projectHits.found.length ? null : answerNavigation(kb, text);
    if (/\bplayground\b/.test(text)) return withCorrections(answerPlayground());
    if (where) return withCorrections(where);
    if (/\b(what makes|different about|special about|unique about)\b.*\b(portfolio|site|website)\b|\b(portfolio|site|website) (different|special|unique)\b|\b(this|the|his|your) (portfolio|site|website)\b.*\b(built|made|created|stack|technolog\w*|use[sd]?)\b|\b(built|made|created)\b.*\bthis (portfolio|site|website)\b/.test(text))
      return withCorrections(answerPortfolio(kb));

    if (ASKS_SOURCE.test(text) && !PROFILE_LINK_ONLY.test(text)) return withCorrections(answerLinkList(kb, "source"));
    if (ASKS_DEMO.test(text) && !/\b(rbac|games?|play)\b/.test(text)) return withCorrections(answerLinkList(kb, "demo"));

    // Hiring, pricing and profile-link questions come first: they often name
    // a technology ("available for full-stack roles?") but want contact info.
    if (PRICING.test(text)) return withCorrections(answerServices(kb, true));
    if (HIRING.test(text) || PROFILE_LINK.test(text)) return withCorrections(answerContact(kb));

    // A project mentioned by name wins over everything else.
    if (projectHits.found.length) {
      const parts = projectHits.found.slice(0, 2).map((hit) => answerProject(hit.project));
      return withCorrections({
        ...parts[0],
        blocks: parts.flatMap((part) => part.blocks),
        links: parts.flatMap((part) => part.links),
        followUps: projectHits.found.slice(0, 2).map((hit) => `What technologies were used in ${hit.project.name}?`),
        trace: trace("project", "high", { terms: projectHits.found.map((hit) => hit.project.name) }),
      });
    }

    if (companyHits.found.length) {
      return withCorrections(answerExperience(kb, companyHits.found.map((hit) => hit.company)));
    }

    if (/\bmern\b/.test(text)) return withCorrections(answerMern(kb));

    /* ---- Skills by strength or by group */

    const asksProjects = /\b(projects?|built|case stud(y|ies))\b/.test(rest);
    if (/\b(strongest|strong|best|top|main|core|key) (technical |tech )?(skills?|technolog\w+|expertise|strengths?|stack)\b|\bbest at\b|\bstrengths?\b|\bskills best\b/.test(rest)) return withCorrections(answerStrongest(kb));
    if (!asksProjects && !knownHits.found.length && !unlisted.length && !intent("blog")) {
      const asksSkills = /\b(technolog\w*|tech|skills?|stack|tools?|tooling|frameworks?|librar\w+|languages?|databases?|devops|cloud|deployments?|deploy|hosting)\b/.test(rest);
      const group = asksSkills ? SKILL_TOPICS.find(({ pattern }) => pattern.test(rest)) : undefined;
      if (group) return withCorrections(answerSkillGroup(kb, group.categories, CLOUD.test(rest)));
    }

    if (intent("blog") && !intent("projects")) return withCorrections(answerBlog(kb, text));

    // Identity questions, unless they are clearly about another technology.
    const identityHits = knownHits.found.filter((tech) => IDENTITY_TECH.has(tech.id));
    const asksIdentity = identityHits.length > 0 || interests.some((interest) => interest.id === "security");
    if (asksIdentity && identityHits.length === knownHits.found.length && !unlisted.length) {
      return withCorrections(answerIdentity(kb, text));
    }

    if (knownHits.found.length || unlisted.length) {
      return withCorrections(answerTech(kb, knownHits.found, unlisted, intent("projects")));
    }

    if (/\bacademic (background|qualifications?|record|history)\b|\bqualifications?\b/.test(rest)) return withCorrections(answerEducation(kb, false));
    if (intent("ai")) return withCorrections(answerEducation(kb, true));

    if (intent("demo")) return withCorrections(answerDemos(text));
    if (/\b(interests?|interested in|hobby|hobbies|passionate|passions?|enjoys?|free time)\b/.test(rest)) return withCorrections(answerInterests(kb));
    if (/\bintern(ship|ships)?\b/.test(rest)) return withCorrections(answerWork(kb, true));
    if (/\b(responsib\w+|duties|contributions?)\b/.test(rest)) return withCorrections(answerWork(kb, false));
    if (/\bwhat (does|do|did) (he|you|muhammad|hussain|muhammad hussain) do\b/.test(rest)) return withCorrections(answerExperience(kb));
    if (/\b(recommend|suggest)\b/.test(rest) && !interests.length && intent("projects")) return withCorrections(answerPick(kb, context));
    // "What technologies were used?" or "what problem does the project solve?" with no project in mind.
    if (aspect && aspect !== "more" && !aboutPerson && !interests.length && /\b(were used|was used|the project|the problem|this project|it)\b/.test(rest)) return withCorrections(answerWhichProject(kb));
    if (interests.length) return withCorrections(answerRecommend(kb, interests));
    if (intent("contact")) return withCorrections(answerContact(kb));
    if (intent("education")) return withCorrections(answerEducation(kb, false));
    if (intent("location")) return withCorrections(answerLocation(kb));
    if (intent("services")) return withCorrections(answerServices(kb, false));
    if (intent("experience")) return withCorrections(answerExperience(kb));
    if (intent("skills")) return withCorrections(answerSkills(kb));
    if (intent("projects")) return withCorrections(answerProjectsOverview(kb));
    if (intent("intro")) return withCorrections(answerIntro(kb));

    return fallback(kb, rest, corrections, context);
  }

  /** A greeting or Roman Urdu wrapped around a question is acknowledged before the answer. */
  return function reply(rawQuery: string, context: ChatContext = EMPTY_CONTEXT): Answer {
    const result = answer(rawQuery, context);
    const { intent, confidence } = result.trace;
    if (intent.startsWith("small talk") || intent === "empty" || intent === "guardrail") return result;
    const base = normalise(rawQuery.slice(0, MAX_QUERY_LENGTH));
    const talk = matchSmallTalk(base);
    const roman = isRomanUrdu(base);
    const failed = confidence === "none" || intent === "off topic";
    const lead = [
      talk?.lead,
      roman ? (failed ? vary(ROMAN_FAILED, context, intent) : vary(ROMAN_LEADS, context, intent)) : undefined,
    ].filter(Boolean);
    if (!lead.length) return result;
    // A failed answer in Roman Urdu replaces the English wording; the site's content itself is in English.
    const blocks = roman && failed ? result.blocks.slice(1) : result.blocks;
    return { ...result, blocks: [{ type: "text", text: lead.join(" ") }, ...blocks] };
  };
}

const ROMAN_LEADS = ["Ji zaroor! Tafseel English mein hai:", "Ye lijiye:", "Bilkul, dekhiye:"];
const ROMAN_FAILED = [
  "Maazrat, iska jawab is portfolio mein nahi hai. Main projects, skills, experience aur articles ke bare mein bata sakta hoon. Inmein se kuch poochhein:",
  "Ye mere dairay se bahar hai, aur main andaza nahi lagana chahta. Ye sawal pooch sakte hain:",
];

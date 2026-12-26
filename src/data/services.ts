import type { Service, ServiceFaq, WorkflowStep } from "@/types";

/**
 * Services offered, derived only from verified experience (CV, LinkedIn) and
 * documented projects (projects README). Every service lists its evidence,
 * which the /services page renders as "Relevant work".
 *
 * Pricing is intentionally not fixed. Set `pricing` on a service (or edit
 * SERVICES_PRICING) when packages are decided.
 */
export const SERVICES: Service[] = [
  {
    slug: "frontend-development",
    title: "Frontend development with React & Next.js",
    shortTitle: "Frontend development",
    icon: "frontend",
    summary: "Fast, accessible interfaces built from typed, reusable components.",
    description:
      "Production frontends in Next.js, React and TypeScript — from a single marketing page to a multi-role application. I structure code around reusable components, keep state predictable, and integrate your APIs cleanly.",
    deliverables: [
      "Next.js (App Router) or React application in TypeScript",
      "Reusable component library styled with Tailwind CSS or Material UI",
      "State management with Redux Toolkit or Context where it is needed",
      "REST API integration with loading, empty and error states",
      "Responsive, cross-browser layouts with accessibility built in",
    ],
    technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Material UI", "Redux Toolkit"],
    evidence: {
      projects: ["game-swap", "chronotrack", "fitsync"],
      experience: ["Intrapreneur", "Digital Elliptical"],
    },
  },
  {
    slug: "full-stack-development",
    title: "Full-stack web applications",
    shortTitle: "Full-stack application",
    icon: "fullstack",
    summary: "A Next.js frontend and a Node.js API designed together.",
    description:
      "End-to-end web applications with a Next.js frontend and a Node.js / Express backend on MongoDB or PostgreSQL. Data models, REST APIs, authentication and the interface are planned as one system, so features ship without friction between layers.",
    deliverables: [
      "Express REST API with validation and consistent error handling",
      "Data modelling in MongoDB (Mongoose) or PostgreSQL (Prisma)",
      "JWT authentication with protected routes on both sides",
      "Frontend integrated with the API from day one",
      "Environment-based configuration and deployment notes",
    ],
    technologies: ["Next.js", "Node.js", "Express.js", "MongoDB", "PostgreSQL", "Prisma"],
    evidence: {
      projects: ["chronotrack", "game-swap", "nexus-load-balancer"],
      experience: ["The Byte Pulse"],
    },
  },
  {
    slug: "saas-dashboards",
    title: "SaaS platforms, dashboards & admin panels",
    shortTitle: "SaaS or dashboard",
    icon: "dashboard",
    summary: "Data-heavy tools with tables, charts, roles and subscriptions.",
    description:
      "Dashboards and management systems that people use every day: sortable data tables, charts, user management, admin workflows and subscription plans. Plan limits are enforced on the server and reflected clearly in the interface.",
    deliverables: [
      "Admin and user dashboards with role-aware navigation",
      "Data grids with TanStack Table, charts with Recharts",
      "User management: invites, roles and account status",
      "Subscription plans with Stripe Checkout and webhooks",
      "Forms with React Hook Form and schema validation",
    ],
    technologies: ["Next.js", "TanStack Table", "Recharts", "Stripe", "React Hook Form", "Zod / Yup"],
    evidence: {
      projects: ["chronotrack", "game-swap", "nexus-load-balancer"],
      experience: ["Intrapreneur", "The Byte Pulse"],
    },
  },
  {
    slug: "authentication-access-control",
    title: "Authentication & access control",
    shortTitle: "Authentication & RBAC",
    icon: "security",
    summary: "Sign-in flows and permissions that are enforced, not just hidden.",
    description:
      "JWT authentication with refresh tokens, role-based access control and protected routes — with permissions checked on the server and mirrored in the UI. In my current role I also work on SSO, MFA and Keycloak authentication workflows and permission-management modules.",
    deliverables: [
      "Sign-in, sign-up, password reset and email verification flows",
      "Access and refresh tokens with automatic, queued token refresh",
      "Role- and permission-based access (RBAC) on API and UI",
      "Protected routes and role-specific dashboards",
      "SSO / MFA integration with an identity provider such as Keycloak",
    ],
    technologies: ["JWT", "RBAC", "Keycloak", "SSO", "MFA", "OAuth"],
    evidence: {
      projects: ["game-swap", "chronotrack"],
      experience: ["Intrapreneur", "The Byte Pulse"],
      demos: [{ label: "Try the RBAC playground", href: "/rbac-playground" }],
    },
  },
  {
    slug: "api-integration",
    title: "API & third-party integrations",
    shortTitle: "API integration",
    icon: "api",
    summary: "Payments, webhooks and external services wired in reliably.",
    description:
      "Connecting your application to the services it depends on: REST APIs, payment providers, webhooks and browser SDKs. Integrations are typed, failures are handled visibly, and secrets stay on the server.",
    deliverables: [
      "REST API clients with typed requests and interceptors",
      "Stripe Checkout and verified webhook handling",
      "Third-party SDKs, e.g. barcode scanning or geolocation",
      "Graceful loading, retry and error states in the UI",
      "Environment variables and secret handling documented",
    ],
    technologies: ["REST APIs", "Axios", "Stripe", "Webhooks", "Socket.IO"],
    evidence: {
      projects: ["chronotrack", "game-swap", "weatherwise"],
      experience: ["Intrapreneur", "Digital Elliptical"],
    },
  },
  {
    slug: "ui-implementation",
    title: "Figma-to-code UI & responsive design",
    shortTitle: "UI implementation",
    icon: "design",
    summary: "Designs translated faithfully into responsive, accessible code.",
    description:
      "Turning Figma designs into pixel-accurate, responsive interfaces — or designing the flows in Figma first. Components are documented, keyboard accessible and animated with purpose using GSAP where motion helps the story.",
    deliverables: [
      "Responsive pages and components from Figma designs",
      "Wireframes and interactive prototypes in Figma",
      "Component documentation in Storybook",
      "Accessible markup, focus states and reduced-motion support",
      "Purposeful motion with GSAP and ScrollTrigger",
    ],
    technologies: ["Figma", "Tailwind CSS", "Storybook", "GSAP", "Accessibility"],
    evidence: {
      projects: ["solana-landing", "we-think-elastic", "fashionvista"],
      experience: ["Intrapreneur", "Digital Elliptical"],
    },
  },
  {
    slug: "localization-rtl",
    title: "Localization & RTL interfaces",
    shortTitle: "Localization & RTL",
    icon: "language",
    summary: "Bilingual Arabic / English interfaces that work in both directions.",
    description:
      "Arabic and English localization with full right-to-left support. Layouts are built with direction-aware styles so the same components work in both reading directions without duplicated code.",
    deliverables: [
      "Translation structure for multilingual content",
      "Direction-aware layouts (RTL / LTR) and logical CSS properties",
      "Mirrored navigation, icons and component states",
      "Locale-aware formatting for dates and numbers",
    ],
    technologies: ["i18n", "RTL / LTR", "Next.js", "Tailwind CSS"],
    evidence: {
      projects: [],
      experience: ["Intrapreneur"],
    },
  },
];

/** Shown where a fixed price would go. Edit once packages are defined. */
export const SERVICES_PRICING = {
  label: "Scoped per project",
  note: "Every project is estimated after a short conversation about goals, scope and timeline. There are no fixed packages yet.",
} as const;

/** A real sequence, so the steps are numbered on the page. */
export const WORKFLOW: WorkflowStep[] = [
  {
    title: "Understand the goal",
    description:
      "We talk through what you're building, who it's for and what success looks like. I ask about constraints early: existing code, design, deadlines.",
  },
  {
    title: "Scope and plan",
    description:
      "You get a written scope: features, technical approach, milestones and what is explicitly out of scope, so there are no surprises later.",
  },
  {
    title: "Design and prototype",
    description:
      "When a design doesn't exist yet, I wireframe and prototype key flows in Figma. When it does, I review it for edge cases before building.",
  },
  {
    title: "Build in small increments",
    description:
      "Work is delivered in reviewable pieces through Git, so you can see progress, test features and change direction early.",
  },
  {
    title: "Test, review and launch",
    description:
      "Responsive, accessibility and cross-browser checks, then deployment and a final review of everything against the agreed scope.",
  },
  {
    title: "Hand over",
    description:
      "Clean, typed code plus documentation on how to run, configure and extend the project, so your team can own it confidently.",
  },
];

/** Working principles, phrased as practice — no promised outcomes or metrics. */
export const EXPECTATIONS = [
  {
    title: "Typed, readable code",
    description: "TypeScript, consistent structure and components your next developer can understand.",
  },
  {
    title: "Security by default",
    description: "Validation and permission checks on the server, secrets kept out of the browser.",
  },
  {
    title: "Accessible and responsive",
    description: "Keyboard navigation, visible focus, reduced-motion support and layouts tested down to mobile.",
  },
  {
    title: "Clear communication",
    description: "Written scope, visible progress in Git and honest updates when something changes.",
  },
] as const;

export const SERVICE_FAQS: ServiceFaq[] = [
  {
    question: "What kind of projects are a good fit?",
    answer:
      "Web applications built with React and Next.js: dashboards, SaaS tools, admin panels, authentication and permission flows, and polished marketing or product pages implemented from a design.",
  },
  {
    question: "Can you work inside an existing codebase?",
    answer:
      "Yes. Most of my professional work has been in team codebases, so I'm used to following existing conventions, working through pull requests and leaving the code cleaner than I found it.",
  },
  {
    question: "Do you design as well as develop?",
    answer:
      "I can wireframe and prototype flows in Figma and build interfaces from those prototypes. For a full brand identity or complex visual design, I work best alongside a dedicated designer.",
  },
  {
    question: "How is pricing decided?",
    answer:
      "Projects are scoped individually. After a short conversation about goals, features and timeline, you get a written scope and an estimate. There are no fixed packages at the moment.",
  },
  {
    question: "Where are you based?",
    answer:
      "Hyderabad, Sindh, Pakistan (Pakistan Standard Time, UTC+5). I'm open to relocating and can coordinate across time zones for remote work.",
  },
  {
    question: "How do we get started?",
    answer:
      "Send a message through the contact page with what you're building, your timeline and any links to designs or existing code. I'll reply with questions or a suggested next step.",
  },
];

import type { SkillCategory } from "@/types";

/** Only technologies listed in the CV/LinkedIn or verified in the projects README. */
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    title: "Programming Languages",
    description: "Typed, modern JavaScript first — plus the languages behind my academic and backend work.",
    icon: "languages",
    skills: ["TypeScript", "JavaScript (ES6+)", "Python", "SQL", "PHP", "HTML5", "CSS3"],
  },
  {
    title: "Frontend Development",
    description: "Responsive, accessible interfaces built from reusable component systems.",
    icon: "frontend",
    skills: [
      "Next.js",
      "React.js",
      "Tailwind CSS",
      "Material UI",
      "Bootstrap",
      "SCSS / SASS",
      "Responsive Design",
      "RTL / LTR Interfaces",
    ],
  },
  {
    title: "Backend Development",
    description: "APIs, background jobs and integrations that power full-stack products.",
    icon: "backend",
    skills: [
      "Node.js",
      "Express.js",
      "RESTful APIs",
      "Socket.IO",
      "BullMQ",
      "node-cron",
      "Stripe API",
      "PayPal API",
    ],
  },
  {
    title: "Frameworks & Libraries",
    description: "State, data and form tooling for complex, data-heavy applications.",
    icon: "libraries",
    skills: [
      "Redux Toolkit",
      "Context API",
      "TanStack Table",
      "React Hook Form",
      "Yup / Zod",
      "Axios",
      "Recharts",
      "React Router",
    ],
  },
  {
    title: "Databases",
    description: "Relational and document data modelling, from schema to queries.",
    icon: "databases",
    skills: ["PostgreSQL", "Prisma ORM", "MongoDB", "Mongoose", "MySQL", "Redis"],
  },
  {
    title: "Authentication & Security",
    description: "Identity and access flows for enterprise and SaaS applications.",
    icon: "security",
    skills: [
      "RBAC",
      "SSO",
      "MFA",
      "Keycloak",
      "JWT · Refresh Tokens",
      "OAuth",
      "Protected Routes",
      "Rate Limiting",
    ],
  },
  {
    title: "Tools & DevOps",
    description: "Version control, testing surfaces, documentation and delivery.",
    icon: "tools",
    skills: [
      "Git",
      "GitHub",
      "Postman",
      "Vite",
      "npm / Yarn",
      "Storybook",
      "PM2",
      "GitHub Pages",
      "Jira · Agile / Scrum",
    ],
  },
  {
    title: "UI/UX & Animation",
    description: "Designing in Figma and bringing interfaces to life with purposeful motion.",
    icon: "design",
    skills: [
      "Figma",
      "Wireframing",
      "Prototyping",
      "Design Systems",
      "Accessibility",
      "GSAP",
      "ScrollTrigger",
    ],
  },
];

/** Core stack surfaced in the hero. */
export const CORE_STACK = ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js"] as const;

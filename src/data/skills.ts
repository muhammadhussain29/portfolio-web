import type { SkillCategory } from "@/types";

/** Only technologies listed in the CV/LinkedIn or verified in the projects README. */
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    title: "Programming Languages",
    skills: ["TypeScript", "JavaScript (ES6+)", "Python", "SQL", "PHP", "HTML5", "CSS3"],
  },
  {
    title: "Frontend Development",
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
    skills: [
      "Node.js",
      "Express.js",
      "RESTful APIs",
      "GraphQL",
      "Socket.IO",
      "WebSockets / SSE",
      "BullMQ",
      "node-cron",
      "Stripe API",
      "PayPal API",
    ],
  },
  {
    title: "Frameworks & Libraries",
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
    skills: ["PostgreSQL", "Prisma ORM", "MongoDB", "Mongoose", "MySQL", "Redis"],
  },
  {
    title: "Authentication & Security",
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
    skills: [
      "Docker",
      "Docker Compose",
      "CI/CD",
      "Git",
      "GitHub",
      "Vitest",
      "Testing Library",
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

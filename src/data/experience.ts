import type { Experience } from "@/types";

/**
 * Roles and dates follow the LinkedIn export (newest source); CV details are
 * merged in where they add verified information.
 */
export const EXPERIENCE: Experience[] = [
  {
    company: "Intrapreneur",
    location: "Hyderabad, Sindh",
    period: "Oct 2026 — Present",
    roles: [
      {
        title: "Junior Software Engineer",
        start: "Dec 2026",
        end: "Present",
        startIso: "2026-12",
        current: true,
        summary:
          "Building enterprise web applications with a focus on identity, access and permission management.",
        responsibilities: [
          "Developing enterprise web applications using Next.js, React.js and TypeScript.",
          "Building scalable dashboards, User Management, RBAC and permission management modules.",
          "Implementing SSO, MFA and Keycloak authentication workflows.",
          "Implementing Arabic/English localization with full RTL support.",
          "Developing reusable UI components with Tailwind CSS and Material UI.",
          "Integrating REST APIs, managing application state and optimizing performance, accessibility and responsiveness.",
        ],
      },
      {
        title: "Frontend Developer",
        employmentType: "Internship",
        start: "Oct 2026",
        end: "Nov 2026",
        startIso: "2026-10",
        endIso: "2026-11",
        responsibilities: [
          "Developed frontend applications using Next.js, React.js and TypeScript.",
          "Designed UI/UX workflows and interactive prototypes in Figma, then translated them into responsive interfaces.",
          "Built reusable components with Tailwind CSS and Material UI following modular, clean architecture.",
          "Worked on API integration, Storybook, technical documentation and role-based interfaces.",
        ],
      },
    ],
    highlights: ["RBAC", "SSO", "MFA", "Keycloak", "IAM", "i18n · RTL"],
    demo: { label: "See RBAC in action in the playground", href: "/rbac-playground" },
    technologies: [
      "Next.js",
      "React.js",
      "TypeScript",
      "Tailwind CSS",
      "Material UI",
      "Storybook",
      "Figma",
      "REST APIs",
    ],
  },
  {
    company: "The Byte Pulse",
    location: "Hyderabad, Sindh",
    period: "Dec 2025 — May 2026",
    roles: [
      {
        title: "Full-Stack Developer",
        start: "Mar 2026",
        end: "May 2026",
        startIso: "2026-03",
        endIso: "2026-05",
        summary:
          "Transitioned from MERN Stack Intern to Junior Developer based on performance.",
        responsibilities: [
          "Developed full-stack SaaS platforms, dashboards and management systems with Next.js, Node.js, Express.js and MongoDB.",
          "Implemented JWT authentication, authorization, role-based access and subscription workflows.",
          "Developed REST APIs and integrated frontends with backend services.",
          "Managed state with Redux Toolkit and Context API; contributed to debugging, testing and deployments.",
        ],
      },
      {
        title: "Full-Stack Developer",
        employmentType: "MERN Stack Internship",
        start: "Dec 2025",
        end: "Feb 2026",
        startIso: "2025-12",
        endIso: "2026-02",
        responsibilities: [
          "Assisted in developing web applications using React.js, Next.js and Node.js.",
          "Built responsive, reusable frontend components and contributed to SaaS management dashboards.",
          "Integrated REST APIs, implemented application features and collaborated through Git and GitHub.",
        ],
      },
    ],
    highlights: ["SaaS", "JWT Auth", "RBAC", "Subscriptions"],
    technologies: [
      "Next.js",
      "React.js",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Redux Toolkit",
      "Tailwind CSS",
      "Git",
    ],
  },
  {
    company: "Digital Elliptical",
    location: "Hyderabad, Sindh",
    period: "Aug 2025 — Sep 2025",
    roles: [
      {
        title: "Frontend Developer",
        employmentType: "Internship",
        start: "Aug 2025",
        end: "Sep 2025",
        startIso: "2025-08",
        endIso: "2025-09",
        responsibilities: [
          "Developed responsive, reusable frontend components using React.js.",
          "Translated Figma designs into responsive, cross-browser compatible interfaces.",
          "Integrated RESTful APIs and collaborated closely with designers and backend developers.",
          "Improved UI responsiveness and performance through debugging and code optimization.",
        ],
      },
    ],
    highlights: ["Figma to UI", "REST APIs", "Performance"],
    technologies: ["React.js", "JavaScript", "Tailwind CSS", "REST APIs", "Figma"],
  },
];

import type { Project } from "@/types";

/** Source: projects README §10. */
export const attendanceManagementSystem: Project = {
  slug: "attendance-management-system",
  name: "Attendance Management System",
  title: "GSAP-Animated Attendance Portal & Teacher Suite",
  category: "Academic Portal",
  group: "Academic Systems",
  status: "Partially Implemented",
  statusNote: "HOD portal not built",
  tagline:
    "PHP, MySQL, Tailwind CSS and GSAP attendance portal with public student lookup, percentage calculations and teacher mark/edit/view workflows.",
  description:
    "PHP, MySQL, Tailwind CSS and GSAP attendance portal featuring public student percentage lookup and a complete teacher mark/edit/view workflow.",
  role: "Built the animated landing and login pages, the public attendance views and the complete teacher attendance workflow.",
  highlights: [
    "Public attendance lookup with automatic percentage calculation",
    "Teacher portal to mark, edit and search slot-based (1–5) records",
    "GSAP entrance timelines on landing and login pages",
  ],
  stack: ["PHP", "MySQL", "Tailwind CSS", "GSAP"],
  tags: ["Teacher Portal", "Slot-based Records"],
  technologies: ["PHP", "MySQL", "Tailwind CSS", "GSAP", "JavaScript"],
  links: [
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/Student-Attendance-System",
      kind: "source",
    },
  ],
  linkNote: "No live demo is available for this project.",
  visual: "attendance",
  caseStudy: {
    overview:
      "A university attendance tracking web application built with PHP, MySQL, Tailwind CSS and GSAP, offering public student attendance lookup and a full teacher workflow for marking, editing and reviewing slot-based class attendance.",
    problem:
      "Paper attendance sheets are slow to maintain and hard to query. This portal lets teachers manage slot-based records digitally while students check their attendance percentages instantly.",
    objectives: [
      "Provide a fast, filterable public student attendance lookup with automatic percentage calculation.",
      "Enable teachers to mark, edit and review slot-based (1–5) attendance per course.",
      "Pair functional PHP/MySQL workflows with modern Tailwind CSS styling and GSAP entrance animations.",
    ],
    solution:
      "A GSAP-animated landing and login experience leads into two working flows backed by a centralised MySQL connection. Students and visitors can query attendance by semester, department or roll number to see calculated percentages and drill into course-by-course slot logs. Authenticated teachers select their assigned courses to mark daily slot-based attendance, edit past records or search course logs.",
    features: [
      "Animated landing and login pages powered by GSAP timelines and CSS keyframe rotating border rings.",
      "Public attendance overview filterable by semester, department and roll number, with automatic overall percentages.",
      "Student attendance detail view with course-wise summary tables and chronological present/absent slot logs.",
      "Teacher dashboard listing assigned courses with direct links to mark, edit and view attendance.",
      "Slot-based attendance marking and editing (slots 1–5, date picker, present/absent) and searchable course logs.",
    ],
    techGroups: [
      { label: "Frontend", items: ["HTML5", "Tailwind CSS", "Custom CSS", "JavaScript", "Font Awesome"] },
      { label: "Animation", items: ["GSAP 3.12", "CSS keyframes"] },
      { label: "Backend", items: ["PHP (mysqli)"] },
      { label: "Database", items: ["MySQL"] },
    ],
    architecture: [
      "Multi-page server-rendered PHP application.",
      "Centralised database connection and authentication handlers in a dedicated php/ folder.",
      "Animations separated into js/ and styling into css/.",
    ],
    implementation: [
      "A centralised UTF-8 database connection shared across pages.",
      "Dynamic overall and per-course attendance percentage aggregation across enrolled courses.",
      "Prepared-statement login that stores the user's name and role in the session.",
    ],
    contributions: [
      "Built the animated landing and login pages.",
      "Implemented the centralised PHP database connection and the public attendance search and detail views.",
      "Built the complete teacher mark, edit and view attendance workflow.",
    ],
    challenges: [
      "Aggregating per-course and overall attendance percentages cleanly across variable course enrollments.",
    ],
    achievements: [
      "An end-to-end teacher attendance workflow: mark, edit, and search or view by date and class slot.",
      "Public student attendance lookup with automatic overall and per-course percentages.",
      "GSAP entrance timelines and CSS keyframe animations integrated into a PHP/MySQL application.",
    ],
    scope: {
      implemented: [
        "Animated landing and login, public attendance lookup and detail drill-down.",
        "Full teacher portal: dashboard, mark, edit and view.",
      ],
      notImplemented: [
        "The HOD (head of department) dashboard is a placeholder page.",
        "“Forgot password” is static text, not a working flow.",
      ],
    },
    gallery: [],
  },
};

import type { Project } from "@/types";

/** Source: projects README §9. */
export const studentManagementSystem: Project = {
  slug: "student-management-system",
  name: "Student Management System",
  title: "NUML Student Portal & Course Enrollment System",
  category: "Academic Portal",
  group: "Academic Systems",
  status: "Partially Implemented",
  statusNote: "Faculty portal not built",
  tagline:
    "Server-rendered PHP and MySQL university portal for student profiles, AJAX course enrollment and per-course attendance tracking.",
  description:
    "PHP and MySQL university student portal featuring session auth, AJAX course enrollment, profile photo uploads and per-course attendance tracking.",
  role: "Built the database-driven student portal, session flow, AJAX enrollment endpoints, profile handlers and Bootstrap UI.",
  highlights: [
    "Role-guarded PHP session authentication",
    "jQuery AJAX course add/drop with live table filtering",
    "Per-course attendance views and profile management",
  ],
  stack: ["PHP", "MySQL", "jQuery", "Bootstrap 5"],
  tags: ["AJAX", "Session Auth"],
  technologies: ["PHP", "MySQL", "jQuery", "Bootstrap", "JavaScript"],
  links: [
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/Student-Managment-System",
      kind: "source",
    },
  ],
  linkNote: "No live demo is available for this project.",
  visual: "portal",
  caseStudy: {
    overview:
      "A multi-page PHP and MySQL academic portal branded for NUML. Students can view their academic records, manage enrolled courses via jQuery AJAX, inspect per-course attendance logs, and update profile photos, personal details and passwords.",
    problem:
      "Student academic data, course registration and attendance often live in disconnected manual records. This portal centralises them in one web application.",
    objectives: [
      "Implement role-guarded student and faculty login sessions backed by MySQL prepared statements.",
      "Enable asynchronous course add/drop workflows without full-page reloads.",
      "Let students maintain their contact information, profile photos and passwords directly.",
    ],
    solution:
      "Built with procedural PHP (mysqli), MySQL, Bootstrap 5 and jQuery, the system implements session-based role authentication for students and faculty. In the student portal, students see their CGPA and enrolled courses, add or drop courses asynchronously with semester, code and name filtering, view per-course attendance tables and upload profile images stored directly in MySQL.",
    features: [
      "Role-based login redirecting students and faculty to their respective dashboards, with logout and unauthorised-access pages.",
      "Student dashboard with profile photo, department, semester, CGPA, overall attendance and enrolled courses.",
      "Course management with jQuery AJAX add/drop and client-side filtering by semester, course code and name.",
      "Per-course attendance view with date, timing and status tables for each enrolled course.",
      "Profile editor with dedicated endpoints for photo upload, personal details, contact info and password change.",
    ],
    techGroups: [
      { label: "Frontend", items: ["HTML5", "CSS3", "Bootstrap 5", "jQuery", "Font Awesome"] },
      { label: "Backend", items: ["PHP (procedural mysqli)"] },
      { label: "Database", items: ["MySQL"] },
    ],
    architecture: [
      "Multi-page server-rendered PHP architecture with internal AJAX endpoints for course mutations.",
      "CSS modularised per view, with edit handlers separated into focused PHP scripts.",
    ],
    implementation: [
      "mysqli prepared statements for login and student queries.",
      "Profile images stored as binary LONGBLOB data and rendered inline as base64.",
      "Asynchronous course add/drop endpoints paired with multi-criteria jQuery filtering.",
    ],
    contributions: [
      "Built the database-driven student portal and the authentication/session flow.",
      "Implemented the AJAX course enrollment endpoints and profile/photo upload handlers.",
      "Designed the responsive Bootstrap UI.",
    ],
    challenges: ["Managing multi-slot course columns consistently across dashboard, enrollment and attendance queries."],
    achievements: [
      "A complete multi-page student portal with MySQL-backed profiles, course registration and per-course attendance logs.",
      "jQuery AJAX course add/drop with semester, code and name filtering.",
      "Binary image upload and inline base64 rendering in PHP and MySQL.",
    ],
    scope: {
      implemented: [
        "Full student portal: login, dashboard, AJAX course add/drop, attendance viewing, and profile, contact, photo and password editing.",
      ],
      notImplemented: [
        "The faculty dashboard is a navigation stub without working pages.",
        "“Forgot password” is not implemented.",
      ],
    },
    gallery: [],
  },
};

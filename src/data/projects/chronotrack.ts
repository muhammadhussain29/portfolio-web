import type { Project } from "@/types";

/** Source: projects README §1 and the CV (Time Tracking & Invoicing SaaS). */
export const chronotrack: Project = {
  slug: "chronotrack",
  name: "ChronoTrack",
  title: "Time Tracking, Invoicing & Subscription SaaS",
  category: "Full-Stack SaaS",
  group: "Full-Stack",
  status: "Complete",
  featured: 3,
  tagline:
    "Subscription-gated time tracking, project management, analytics and automated PDF invoicing built with Next.js, Express, MongoDB, Stripe and Socket.IO.",
  description:
    "A full-stack SaaS for freelancers and teams to track billable hours in real time, manage projects and clients, analyse earnings and export PDF invoices. Plan limits are enforced in the API and shown in the UI.",
  role: "Designed and developed both the Next.js TypeScript frontend and the Express / MongoDB backend.",
  highlights: [
    "Live timer with single-active-timer enforcement plus manual time entries",
    "Stripe Checkout and verified webhooks driving FREE / PAID / ENTERPRISE tiers",
    "Feature and limit middlewares mirrored by locked navigation states in the UI",
    "Recharts analytics, PDF invoices, Socket.IO notifications and cron jobs",
  ],
  stack: ["Next.js", "TypeScript", "Tailwind CSS", "Node.js", "Express.js", "MongoDB", "Stripe", "Socket.IO"],
  tags: ["SaaS", "Subscriptions", "RBAC", "Real-time"],
  technologies: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Node.js",
    "Express.js",
    "MongoDB",
    "Stripe",
    "Socket.IO",
  ],
  links: [],
  linkNote: "This is a client project, so its source code is private and there is no public demo.",
  visual: "time-tracking",
  caseStudy: {
    overview:
      "ChronoTrack is a full-stack SaaS platform that lets freelancers and teams track billable hours in real time, manage projects and tasks, generate timesheets and financial reports, export PDF invoices and subscribe to tiered plans enforced by backend middleware and Stripe billing.",
    problem:
      "Time logs end up fragmented, billing is calculated manually in spreadsheets and subscription entitlements go unmonitored. ChronoTrack unifies live time tracking, project and client rate management, automated PDF invoicing and server-enforced plan limits in one platform.",
    objectives: [
      "Deliver a live start/stop timer with single-active-timer enforcement alongside manual time entry.",
      "Enforce dynamic subscription tiers (FREE, PAID, ENTERPRISE) at both the API middleware and UI navigation layers.",
      "Automate recurring weekly summary notifications, subscription expiry warnings and Stripe checkout fulfilment.",
    ],
    solution:
      "ChronoTrack is a decoupled two-part system: a Next.js 16 App Router TypeScript frontend and an Express.js 5 + MongoDB/Mongoose backend. It offers three experiences — a public marketing site (landing, features, pricing); a subscriber workspace with live timers, project and task management, daily and weekly timesheets, Recharts analytics, PDF invoice generation and real-time notifications; and an administrative portal for user management, subscription plan CRUD and 12-month platform analytics.",
    features: [
      "Live time tracker with start/stop controls, running-timer recovery and manual time entry CRUD with soft deletes.",
      "Project and task management with hourly rates, client names, ACTIVE / COMPLETED statuses and time estimates.",
      "Daily, weekly, project and client reports with billable vs. non-billable hours and earnings calculations.",
      "Deterministic invoice numbers and downloadable PDF invoices streamed with pdfkit.",
      "Tiered subscriptions powered by Stripe Checkout Sessions and webhook verification.",
      "Real-time notifications via Socket.IO and scheduled node-cron jobs for expiry warnings and weekly summaries.",
      "Admin dashboard for user suspension and deletion, dynamic plan CRUD, subscriber tracking and 12-month analytics.",
    ],
    techGroups: [
      { label: "Frontend", items: ["Next.js 16 (App Router)", "React 19", "TypeScript", "Tailwind CSS v4"] },
      { label: "UI & data", items: ["Recharts", "TanStack Table", "React Hook Form", "Yup", "Axios", "Swiper", "React Toastify"] },
      { label: "Backend", items: ["Node.js", "Express.js 5", "Socket.IO", "node-cron", "pdfkit", "Nodemailer"] },
      { label: "Data", items: ["MongoDB", "Mongoose"] },
      { label: "Security", items: ["JWT", "bcrypt", "Helmet", "express-rate-limit", "hpp", "CORS"] },
      { label: "Integrations", items: ["Stripe Checkout & Webhooks", "SMTP email"] },
    ],
    architecture: [
      "Decoupled client–server architecture: a Next.js frontend and an Express API.",
      "MVC-style controller and route separation built on a shared BaseController.",
      "An Express middleware pipeline — isUser, isAdmin, attachSubscription, checkFeature, checkLimit, error handling and API logging.",
      "Webhook idempotency through transaction ID checks during Stripe fulfilment.",
      "MongoDB models for users, projects, tasks, time entries, subscriptions, plans, payments, notifications and API logs.",
    ],
    implementation: [
      "checkFeature and checkLimit middlewares validate subscription entitlements against MongoDB plan records before projects, tasks or time entries can be created.",
      "Plan gating is mirrored in the sidebar with locked icons and tooltips, so users understand plan boundaries before hitting a restricted API.",
      "Multi-dimensional aggregation pipelines power the daily, weekly, project and client reports.",
      "Stripe Checkout fulfilment includes duplicate-transaction protection; invoices are streamed as PDFs with pdfkit.",
    ],
    contributions: [
      "Built both the Next.js TypeScript frontend and the Express/MongoDB backend — marketing pages, auth flows, user dashboard, admin portal, Stripe webhook handler, PDF generator and cron jobs.",
      "Created reusable TextInput, SelectInput, Textarea, Modal, ConfirmationDialog and DataTable components.",
      "Wrote custom hooks (useConfirmation, usePagination) and formatting utilities for dates, durations, prices and times.",
      "Implemented JWT authentication with bcrypt password hashing, role-based routing (USER vs. ADMIN) and layout-level route guards.",
    ],
    challenges: [
      "Synchronising subscription expiration and real-time notifications across scheduled node-cron jobs, Socket.IO user rooms and Handlebars emails.",
      "Keeping plan entitlements consistent between server-side enforcement and the client navigation state.",
    ],
    achievements: [
      "A full-stack SaaS architecture with role-based access control, dynamic subscription plans and automated Stripe billing.",
      "Real-time WebSocket notifications alongside scheduled background jobs.",
      "Server-side PDF invoice generation and multi-view analytics dashboards.",
      "Modular, type-safe UI components and validation schemas with TypeScript, React Hook Form and Yup.",
    ],
    gallery: [
      {
        src: "/projects/chronotrack/screenshots/landing.webp",
        alt: "ChronoTrack landing page hero with the tagline “Focus on work, we’ll handle the time.”",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/chronotrack/screenshots/dashboard-overview.webp",
        alt: "ChronoTrack dashboard with tracked-hours, project and task totals above the start/stop timer",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/chronotrack/screenshots/weekly-hours-chart.webp",
        alt: "Weekly tracked-hours bar chart and the recent time entries list on the ChronoTrack dashboard",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/chronotrack/screenshots/time-entries.webp",
        alt: "Time entries table with project, task, description, start and end times, duration and billable status",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/chronotrack/screenshots/reports-weekly.webp",
        alt: "Weekly report with total, billable and non-billable hours, earnings and a daily activity chart",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/chronotrack/screenshots/timesheet-weekly.webp",
        alt: "Weekly timesheet showing hours per project for each day and the weekly total",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/chronotrack/screenshots/invoice-generated.webp",
        alt: "Invoice generated from tracked time for a project and billing period, with line items and total",
        width: 1440,
        height: 1537,
      },
      {
        src: "/projects/chronotrack/screenshots/admin-subscription-plans.webp",
        alt: "Admin subscription management listing the Free, Pro and Enterprise plans",
        width: 1440,
        height: 900,
      },
    ],
    video: {
      src: "/projects/chronotrack/videos/demo.mp4",
      poster: "/projects/chronotrack/videos/poster.webp",
      description:
        "Walkthrough of ChronoTrack running locally with demo data: starting and stopping the timer on the dashboard, then the time entries, tasks, weekly timesheet and weekly report, and generating an invoice for a billing period.",
      width: 1280,
      height: 720,
    },
  },
};

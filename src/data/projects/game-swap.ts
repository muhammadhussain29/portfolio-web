import type { Project } from "@/types";

/**
 * Source: projects README §4 and the CV. Role wording follows the CV, which
 * credits the frontend and backend *integration*; backend/worker systems are
 * described as the platform's architecture rather than sole authorship.
 *
 * Claims re-checked against the Game-Swap source. The screenshots and video come
 * from a local build with sample data; third-party APIs were not called.
 */
export const gameSwap: Project = {
  slug: "game-swap",
  name: "Game-Swap",
  title: "Video Game Trade-In, Logistics & Payout Platform",
  category: "Full-Stack Marketplace",
  group: "Full-Stack",
  status: "Complete",
  featured: 2,
  tagline:
    "Production-structured trade-in marketplace featuring barcode scanning, live PriceCharting valuation, EasyPost shipping labels and multi-channel payouts.",
  description:
    "A production-structured trade-in marketplace where sellers scan or search games, receive live condition-based valuations, ship multi-box trade-ins with automated USPS labels and get paid through PayPal, Venmo or mailed checks.",
  role: "Built the end-to-end frontend — authentication, dashboards, checkout, shipments, payouts and admin workflows — and contributed to backend integration with the API team.",
  highlights: [
    "In-browser UPC barcode scanning with the Scandit Web SDK and PriceCharting valuations",
    "Multi-step, idempotent checkout with box packing, weight limits, insurance and EasyPost shipping labels",
    "JWT access/refresh tokens with queued Axios 401 refresh and USER / ADMIN / OWNER roles",
    "Separate Redis + BullMQ worker process for payouts, label refunds, email and price caching",
  ],
  stack: ["Next.js", "TypeScript", "Redux Toolkit", "Express.js", "PostgreSQL", "Prisma", "Redis", "BullMQ"],
  tags: ["RBAC", "Barcode Scanning", "Payments", "Webhooks"],
  technologies: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Redux Toolkit",
    "Node.js",
    "Express.js",
    "PostgreSQL",
    "Prisma",
    "Redis",
  ],
  links: [],
  linkNote:
    "This is a client project, so its source code is private. There is no verified live demo: the codebase references the production domain zanesh.com in its metadata, but its availability has not been verified. The screenshots and demo video show a local build with sample accounts, records and prices.",
  visual: "trade-in",
  caseStudy: {
    overview:
      "Game-Swap (Zanesh.com) is a full-stack video game trade-in platform. Users scan or search games by UPC or title, receive live condition-based valuations via PriceCharting, pack multi-box shipments with automated USPS EasyPost shipping labels, and receive payouts via PayPal, Venmo or mailed checks.",
    problem:
      "Valuing used video games, generating multi-box USPS shipping labels, reconciling box deductions and issuing secure payouts to sellers is a manual, error-prone process. Game-Swap automates that entire pipeline.",
    objectives: [
      "Provide instant game valuation using PriceCharting API lookups and in-browser Scandit barcode scanning.",
      "Automate USPS shipping label creation, tracking updates and label refund processing via EasyPost.",
      "Support reliable, idempotent multi-channel payouts (PayPal, Venmo, Checkeeper) backed by BullMQ queues and PostgreSQL transactions.",
    ],
    solution:
      "The platform pairs a Next.js 16 + TypeScript + Redux Toolkit frontend with an Express.js + PostgreSQL (Prisma) + Redis/BullMQ backend and a dedicated background worker process. Sellers scan physical game barcodes in the browser, manage a persistent trade-in cart, and complete a multi-step box-packing and insurance checkout protected by UUID idempotency keys. Shipments are tracked through EasyPost webhooks, while administrators and owners manage shipments, deductions, refunds, the game catalogue, IP bans and bulk payout runs from a dedicated portal.",
    features: [
      "In-browser barcode scanner powered by the Scandit Web SDK, with PriceCharting UPC/search integration and condition pricing (loose, complete, new, graded).",
      "Game catalogue with title search, console and A–Z filters and recent searches, feeding a trade-in cart that Redux Toolkit persists per user.",
      "Multi-step checkout (review → boxes → details → summary) with a standard box size, 60-game and 20 lb limits per box, a free-shipping threshold, optional extra insurance and a UUID idempotency key.",
      "Automated USPS label purchasing (Ground Advantage, Priority, Express), address verification, tracking webhooks and label refunds via EasyPost.",
      "Multi-channel payouts via PayPal Payouts, Venmo and Checkeeper mailed checks, with secondary payout password authentication.",
      "User dashboard for batch tracking and payout settings, plus an Admin/Owner portal with Recharts analytics, deductions, bulk payout runs, refunds, game catalogue management, IP ban controls and editable shipping and minimum-value settings.",
    ],
    techGroups: [
      { label: "Frontend", items: ["Next.js 16 (App Router)", "React 19", "TypeScript", "Tailwind CSS v4", "Redux Toolkit"] },
      { label: "UI & data", items: ["TanStack Table", "Recharts", "React Hook Form", "Yup", "Axios"] },
      { label: "Backend", items: ["Node.js", "Express.js", "BullMQ", "Zod", "Nodemailer"] },
      { label: "Data", items: ["PostgreSQL", "Prisma ORM", "Redis (ioredis)"] },
      { label: "Integrations", items: ["Scandit Web SDK", "PriceCharting API", "EasyPost API", "PayPal Payouts", "Checkeeper API"] },
      { label: "Tooling", items: ["ESLint", "PM2", "Prisma CLI", "Nodemon"] },
    ],
    architecture: [
      "Decoupled frontend, API server and BullMQ worker process — queued work (mail, payouts, refunds, price caching, search history, API logs) runs in a standalone worker managed alongside the web server via PM2.",
      "Express backend split into routes, controllers and services, with Zod validation middleware and a shared BaseController.",
      "Redis for 24-hour price caching, distributed locking and rate limiting.",
      "Webhook idempotency and signature verification for EasyPost and PayPal events.",
      "PostgreSQL schema managed with Prisma across 28 migrations.",
    ],
    implementation: [
      "An Axios instance with automatic 401 token-refresh queuing, so concurrent requests wait for a single refresh instead of failing.",
      "Scandit WASM barcode scanning integrated directly into the trade-in flow.",
      "Redux slices for auth, cart, checkout and settings, plus reusable DataTable, Modal and CopyableId components.",
      "Multi-box shipping rate filtering and webhook reconciliation for EasyPost and PayPal.",
    ],
    contributions: [
      "Developed the end-to-end frontend: authentication, dashboards, checkout, shipment management, payouts and admin workflows.",
      "Built responsive, reusable UI components, translating Figma designs into pixel-perfect interfaces.",
      "Implemented role-based dashboards, protected routes, React Hook Form + Yup validation and Redux Toolkit state management.",
      "Integrated REST APIs with Axios, JWT access/refresh token authentication and Scandit barcode scanning for inventory management.",
      "Contributed to backend integration and functionality, collaborating with backend developers on API workflows and feature implementation.",
      "Improved quality through responsive design, debugging, performance optimisation and cross-browser compatibility.",
    ],
    challenges: [
      "Preventing duplicate shipment batch submissions with UUID idempotency keys.",
      "Guarding concurrent payouts with Redis locks and secondary payout tokens.",
      "Caching PriceCharting responses to respect API rate limits.",
    ],
    achievements: [
      "A multi-process Node.js system (Express API + BullMQ worker + Redis + PostgreSQL/Prisma) with 28 database migrations.",
      "Four external commerce and logistics APIs (PriceCharting, EasyPost, PayPal/Venmo, Checkeeper) plus Scandit barcode scanning.",
      "Hardened security layers: HTTP-only refresh token rotation, secondary payout authorisation, IP banning, Redis-backed rate limiting and Zod validation.",
      "A complete multi-step trade-in checkout and an Admin/Owner operations portal with analytics and bulk payout runs.",
    ],
    gallery: [
      {
        src: "/projects/game-swap/screenshots/home.png",
        alt: "Zanesh (Game-Swap) landing page with the headline “Turn Your Games Into Cash Instantly”",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/game-listing.png",
        alt: "Trade-in catalogue filtered to PlayStation 5, with title search, a barcode scanner button and A–Z filters",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/game-valuation.png",
        alt: "Game valuation dialog with loose, complete, new and graded sample prices, a quantity control and the estimated trade value",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/trade-cart.png",
        alt: "Trade-in cart drawer with three games in different conditions, the minimum shipping amount and the estimated payout",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/box-packing.png",
        alt: "Box-packing checkout step where games are assigned to a shipping box with weight usage and shipping rules",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/trade-summary.png",
        alt: "Checkout summary with box contents, insurance coverage options, deductions and the estimated payout",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/seller-dashboard.png",
        alt: "Seller dashboard with total, pending and completed shipments and total earnings, shown with sample data",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/trade-batches.png",
        alt: "Seller’s trade batches table with status, declared value and payout for each batch, shown with sample data",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/batch-details.png",
        alt: "Trade batch detail page with box contents, shipping service, insurance and payout summary",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/admin-dashboard.png",
        alt: "Admin dashboard with user, order and payout totals above a monthly shipments chart, shown with sample data",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/admin-payments.png",
        alt: "Admin monthly payments chart with total, average, highest and lowest payouts above recent shipments",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/admin-shipments.png",
        alt: "Admin shipment batches table with customer, status, declared value and payout columns",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/game-swap/screenshots/admin-payouts.png",
        alt: "Admin payout history listing sample PayPal, Venmo and check payouts with their status",
        width: 2160,
        height: 1350,
      },
    ],
    video: {
      src: "/projects/game-swap/videos/demo.mp4",
      poster: "/projects/game-swap/videos/poster.png",
      description:
        "Walkthrough of Game-Swap (branded Zanesh) running locally with sample data and prices: searching for a game, choosing its condition, packing a box and reviewing the trade summary, then the seller dashboard and batch details, and the admin charts, shipments and payout history. The trade is not submitted, because shipping labels and payouts need live third-party accounts.",
      width: 1280,
      height: 720,
    },
  },
};

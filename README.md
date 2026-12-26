# Muhammad Hussain — Portfolio

My personal portfolio: projects with full case studies, a technical blog, an interactive RBAC playground, a small games hub and a chat assistant that answers from the site's own content.

**Live site:** [hussainportfolio.teamtrio.online](https://hussainportfolio.teamtrio.online)

![Home page of the portfolio](.github/assets/home.png)

## Features

- **Projects.** 12 projects with filters and search. Each has a case study covering the problem, architecture, challenges and results, with screenshots and demo videos where they exist.
- **Blog.** 26 Markdown articles with full-text search, category and tag filters, numbered pages and shareable URLs. Includes a table of contents, highlighted code. Feed readers can find the RSS feed at `/rss.xml`.
- **RBAC playground.** Edit roles in a permission matrix and see a mock admin console react.
- **Games.** Ten browser games: Night Run (racing), Ludo, Snake, Minesweeper, 2048, Memory Match, Reaction Test, Tic Tac Toe, Brick Breaker and Lights Out.
- **Assistant.** A rule-based chat widget. Questions are matched in the browser and never leave it.
- **Contact form.** Server-side validation, rate limits, optional Cloudflare Turnstile, and delivery over SMTP or Resend.
- **Accessible and fast.** Keyboard support, reduced-motion support, light and dark themes, prerendered pages.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components), React 19 |
| Language | TypeScript (strict) |
| Styling and motion | Tailwind CSS v4, GSAP |
| Content | Markdown with `marked`, code highlighting with Shiki |
| Validation and email | Zod, Nodemailer or Resend |
| Tooling | pnpm, ESLint |

## Getting started

You need Node.js 22 or newer and [pnpm](https://pnpm.io).

```bash
pnpm install
cp .env.example .env.local   # every value is optional for local development
pnpm dev                     # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the development server |
| `pnpm build` | Creates the production build |
| `pnpm start` | Serves the production build |
| `pnpm lint` | Runs ESLint |
| `pnpm exec next typegen && pnpm exec tsc --noEmit` | Generates the route types and checks types |

## Environment variables

`.env.example` lists every variable with a comment. Real values belong in `.env.local`, which Git ignores.

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Production. Used in canonical URLs, the sitemap, RSS and social previews. Set it **before** building |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | Sending contact messages over SMTP. For Gmail, use an app password |
| `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | Optional sender details |
| `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` | Sending through Resend instead of SMTP |
| `CONTACT_TO_EMAIL` | Optional inbox. Defaults to the address in `src/data/profile.ts` |
| `CONTACT_IP_HEADER` | The header in which your proxy passes the visitor's IP, for the per-visitor limit |
| `CONTACT_ALLOWED_ORIGINS` | Extra origins that may submit the form |
| `NEXT_PUBLIC_GOATCOUNTER_URL` | Optional, cookie-free visit counts with [GoatCounter](https://www.goatcounter.com). Set it **before** building |
| `GOATCOUNTER_API_TOKEN`, `ANALYTICS_PASSWORD` | Optional, server-only. Reading the visit counts back |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile. Set both to turn it on |

Without email settings the form says that it isn't configured and shows the email address instead. Rate limits are kept in memory, so they reset on a restart and aren't shared between server instances.

## Project structure

```text
public/                 Images, project media and the resume
src/
├── app/                Routes, API handlers, sitemap, RSS and social images
├── components/         UI, grouped by feature
├── content/blog/       Articles in Markdown (site content, not documentation)
├── data/               Profile, experience, skills, services, projects, games
├── hooks/              Shared React hooks
├── lib/                Blog engine, search, assistant, game rules, RBAC, contact, SEO
├── types/              Shared types
└── utils/              Small helpers
```

### Routes

| Route | Content |
| --- | --- |
| `/` | Hero, about, experience, skills, featured projects, contact |
| `/projects`, `/projects/[slug]` | Project explorer and case studies |
| `/services` | Services, process and FAQ |
| `/blog`, `/blog/[slug]` | Article list with search, and the articles |
| `/rbac-playground` | Role editor, permission matrix and mock console |
| `/games`, `/games/*`, `/play` | Games hub, the games and Night Run |
| `/contact` | Contact form |
| `/api/contact` | Validates and sends contact messages |
| `/api/assistant`, `/api/blog-index` | Prerendered data for the assistant and the blog search |
| `/sitemap.xml`, `/robots.txt`, `/rss.xml` | Generated from the content |

## Editing the content

**Profile, experience and skills** are in `src/data/profile.ts`, `experience.ts` and `skills.ts`.

**A new project:** add a file to `src/data/projects/`, register it in `index.ts`, and put its images in `public/projects/<slug>/`.

Images are served exactly as they are stored, so save them as WebP, about 1440 px wide. `next/image` does not resize them on request: that needs sharp, which can stop the server on older processors.

**A new article:** add `src/content/blog/<slug>.md`. The file name becomes the URL.

```yaml
---
title: "Article title"
subtitle: "One sentence under the title."
description: "70 to 170 characters for cards and search engines."
publishedAt: 2026-12-25
category: Backend & Infrastructure
tags: [Docker, Node.js]
cover: containers
---
```

The build checks these fields and stops with a clear message if one is missing or invalid. Categories and covers are listed in `src/data/blog.ts`. Optional fields are `updatedAt`, `featured` and `draft`.

## Deployment

The site runs as a normal Node.js server:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.example \
NEXT_PUBLIC_GOATCOUNTER_URL=https://your-code.goatcounter.com/count \
pnpm build
pnpm start
```

`NEXT_PUBLIC_` values are fixed at build time, so changing one needs a new build. The other variables are read by the running server.

The `Dockerfile` builds the same site as a small image that listens on port 3000. Pass the `NEXT_PUBLIC_` values as build arguments, and everything else to the running container.

Every push to `main` runs type checks, lint and a build in GitHub Actions. With the repository variable `DEPLOY_ENABLED` set to `true`, it then deploys over SSH using a copy of `scripts/deploy.sh` on the server. The script builds a new image, tries it out, replaces only the site's own Compose service, and puts the previous image back if the health check fails.

Put it behind a proxy that provides HTTPS. Security headers, including a content security policy, are set in `next.config.ts`.

## Contact

[LinkedIn](https://www.linkedin.com/in/muhammad-hussain-mughal-213069248) · [GitHub](https://github.com/muhammadhussain29) · [Contact form](https://hussainportfolio.teamtrio.online/contact)

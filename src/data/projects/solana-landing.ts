import type { Project } from "@/types";

/** Source: projects README §2 and the CV (Solana-Inspired Landing Page). */
export const solanaLanding: Project = {
  slug: "solana-landing",
  name: "Solana-Inspired Landing Page",
  title: "Interactive Web3 Landing Page with GSAP",
  category: "Frontend · Motion",
  group: "Frontend & Motion",
  status: "Complete",
  statusNote: "Static UI",
  featured: 3,
  tagline:
    "Responsive landing page inspired by Solana's ecosystem showcase, with GSAP marquees, interactive tabs and mega-dropdown navigation.",
  description:
    "A responsive React 19 and Tailwind CSS v4 landing page inspired by Solana's ecosystem site — translating a dense, animation-heavy brand system into clean, reusable components.",
  role: "Built the complete frontend, typography setup, GSAP carousel and marquee systems.",
  highlights: [
    "Seamless GSAP infinite marquee with mixed single and stacked card columns",
    "Auto-playing carousel with pause-on-hover and dot controls",
    "Five-category mega-dropdown navigation with an animated mobile drawer",
  ],
  stack: ["React", "Vite", "Tailwind CSS v4", "GSAP"],
  tags: ["Motion Design", "Responsive", "Web3 UI"],
  technologies: ["React", "Vite", "Tailwind CSS", "GSAP", "JavaScript"],
  links: [
    {
      label: "Live Demo",
      href: "https://muhammadhussain29.github.io/solana-landing-clone/",
      kind: "demo",
    },
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/solana-landing-clone",
      kind: "source",
    },
  ],
  visual: "marquee",
  caseStudy: {
    overview:
      "A client-side React 19 and Tailwind CSS v4 implementation of the Solana ecosystem landing experience, with custom typography, GSAP-powered carousels and infinite marquees, interactive growth category tabs and a Search / Ask AI modal interface.",
    problem:
      "The project demonstrates translating a dense, animation-heavy Web3 brand design system into clean, responsive, componentised React code without relying on heavy UI component libraries.",
    objectives: [
      "Recreate complex multi-column dropdown navigation and mobile accordion menus cleanly.",
      "Implement smooth, hardware-accelerated GSAP carousels and infinite marquee loops with pause-on-hover.",
      "Maintain consistent custom typography and responsive layouts across breakpoints.",
    ],
    solution:
      "Built with React 19, Vite 7, Tailwind CSS v4 and GSAP 3.13, the single-page application composes 15+ modular components: a multi-column mega-dropdown navbar with colour-coded category accents, a five-slide auto-playing news carousel, simulated live transaction stat cards, an interactive category switcher and a seamless infinite horizontal gallery marquee. It is configured for deployment on GitHub Pages.",
    features: [
      "Five-category mega-dropdown navbar with click-outside dismissal and a GSAP-animated mobile hamburger menu.",
      "Full-screen Search / Ask AI modal overlay with body-scroll lock, mode toggle and example prompt chips.",
      "Five-slide GSAP news carousel with 4-second autoplay, pause-on-hover, previous/next arrows and dot indicators.",
      "Live data stat cards with an interval-driven simulated transaction counter.",
      "Interactive growth and case study sections with category tabs (Payment, Gaming, NFTs, DeFi, DAOs).",
      "Infinite horizontal gallery marquee pairing large cards with two-row stacked small cards.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 19", "Tailwind CSS v4", "JavaScript (JSX)"] },
      { label: "Animation", items: ["GSAP 3.13"] },
      { label: "Libraries", items: ["react-icons"] },
      { label: "Tooling", items: ["Vite 7", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "Modular component-based SPA: a Home page composing 15+ UI components.",
      "Local React state (useState, useRef, useEffect) for menus, modals, slides and tabs — no external state library.",
      "Self-hosted .woff2 fonts via @font-face and Tailwind CSS v4 without UI frameworks, keeping dependencies minimal.",
      "GitHub Pages deployment with a configured Vite base path.",
    ],
    implementation: [
      "The gallery marquee uses gsap.to with modifiers to create a seamless infinite loop that pauses on hover and groups consecutive small items into two-row columns.",
      "The carousel combines gsap.to animations with DOM node reordering for continuous sliding.",
      "Reusable card primitives — Slide, StatsBox, LiveDataCard, CaseBox, GrowthBox and BlurredBox.",
    ],
    contributions: [
      "Built the complete responsive frontend application.",
      "Set up custom @font-face typography and the Tailwind CSS v4 styling system.",
      "Engineered the GSAP carousel and marquee systems and all interactive UI components.",
    ],
    challenges: [
      "Keeping the marquee loop smooth across mixed card heights.",
      "Locking background scroll cleanly while the Search / Ask AI modal is open.",
    ],
    achievements: [
      "A seamless GSAP infinite marquee supporting mixed single-card and stacked two-row columns.",
      "A custom multi-column mega-dropdown with click-outside handling and GSAP mobile drawer animations.",
      "Custom typography and Tailwind CSS v4 styling with GitHub Pages deployment.",
    ],
    scope: {
      implemented: [
        "Navigation menus, modal overlay, carousel, marquee, category tabs and simulated live counters.",
      ],
      notImplemented: [
        "The Search / Ask AI modal is UI-only and does not run live search or AI requests.",
        "CTA buttons and dropdown links are static and do not navigate to sub-routes.",
        "Ecosystem data and the live counter are simulated client-side; there are no API integrations.",
      ],
    },
    gallery: [
      {
        src: "/projects/solana-landing/screenshots/overview.png",
        alt: "Solana landing page clone hero with the headline “Powerful for developers. Fast for everyone.”",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/solana-landing/screenshots/mega-dropdown.png",
        alt: "Open mega-dropdown in the navbar with colour-coded category columns",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/solana-landing/screenshots/live-data.png",
        alt: "“Made for mass adoption” live data section with Fast, Decentralized, Scalable and Energy Efficient stat cards",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/solana-landing/screenshots/case-studies.png",
        alt: "Case studies section of the Solana landing page clone",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/solana-landing/screenshots/growth-tabs.png",
        alt: "Growth section with category tabs switching the featured content",
        width: 2160,
        height: 1350,
      },
    ],
    video: {
      src: "/projects/solana-landing/videos/demo.mp4",
      poster: "/projects/solana-landing/videos/poster.png",
      description:
        "Walkthrough of the Solana landing page clone: the navbar mega-dropdowns, the news slider, scrolling through the page sections and switching the growth category tabs.",
      width: 1280,
      height: 720,
    },
  },
};

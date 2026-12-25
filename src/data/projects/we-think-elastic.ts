import type { Project } from "@/types";

/** Source: projects README §3 (Animated Website with GSAP) and the CV (Animated Agency Website). */
export const weThinkElastic: Project = {
  slug: "we-think-elastic",
  name: "We Think Elastic",
  title: "Scroll-Driven GSAP Agency Showcase",
  category: "Interactive Web Experience",
  group: "Frontend & Motion",
  status: "Complete",
  statusNote: "Static UI",
  tagline:
    "Creative agency showcase featuring a frame-by-frame preloader, custom cursor tracking and GSAP ScrollTrigger horizontal pinning.",
  description:
    "Scroll-driven Next.js and GSAP agency showcase featuring a 9-frame preloader, custom cursor tracking, scrubbed video expansion and horizontal scroll pinning.",
  role: "Built the entire animated showcase — fluid typography, preloader, scroll-aware navbar, custom cursor and ScrollTrigger sections.",
  highlights: [
    "9-frame animated preloader with a staggered hero entrance",
    "Pinned horizontal-scroll typography section with scrubbed ScrollTrigger",
    "Custom cursor that activates over video and image project cards",
  ],
  stack: ["Next.js", "React", "Tailwind CSS", "GSAP", "ScrollTrigger"],
  tags: ["Motion Design", "ScrollTrigger", "Creative Dev"],
  technologies: ["Next.js", "React", "Tailwind CSS", "GSAP", "JavaScript"],
  links: [
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/Animated-site-with-GSAP",
      kind: "source",
    },
  ],
  linkNote: "No live demo is available for this project.",
  visual: "scroll-pin",
  caseStudy: {
    overview:
      "A Next.js 16 and GSAP-powered creative agency showcase built around scroll-choreographed animation: video and image project cards, horizontal scroll pinning and a custom cursor overlay.",
    problem:
      "Creative agency sites live or die by motion. This project demonstrates advanced scroll choreography, lifecycle-safe GSAP cleanup inside React and fluid typography and media presentation.",
    objectives: [
      "Synchronise multiple GSAP timelines and ScrollTrigger animations within React using gsap.context() for clean unmounting.",
      "Build a pinned horizontal scroll section and a brand video that expands with scroll progress.",
      "Provide responsive clamp() typography and an animated mobile drawer menu.",
    ],
    solution:
      "Implemented in Next.js 16 (App Router) and React 19 with Tailwind CSS, the single-page showcase orchestrates a 9-frame timed preloader, scroll-direction-aware header visibility, ScrollTrigger-driven brand video expansion, a pinned horizontal-scrolling expertise banner and 24 partner logos. All timelines and ScrollTrigger instances are scoped with gsap.context() for clean React lifecycle management.",
    features: [
      "A 9-frame animated preloader that cycles image assets before collapsing smoothly into the page.",
      "A scroll-direction-aware sticky navbar that hides on scroll down and reveals on scroll up.",
      "A timeline-animated mobile hamburger that morphs into an X and reveals the navigation drawer.",
      "A custom floating cursor that tracks the mouse and activates over project cards.",
      "ScrollTrigger-scrubbed brand video expansion and staggered tagline and heading reveals.",
      "A pinned horizontal-scrolling expertise section.",
      "Five media project cards (.mp4 and .webp), 24 partner logos, a morphing oval hover CTA and footer.",
    ],
    techGroups: [
      { label: "Frontend", items: ["Next.js 16 (App Router)", "React 19", "Tailwind CSS", "JavaScript"] },
      { label: "Animation", items: ["GSAP 3.15", "ScrollTrigger"] },
      { label: "Tooling", items: ["PostCSS", "Autoprefixer"] },
    ],
    architecture: [
      "A single client component wrapped by the Next.js App Router page and layout.",
      "All animation scoped with gsap.context() to a container ref, with ctx.revert() on unmount.",
      "Media assets centralised in the public folder, with modular CSS utilities in globals.css.",
    ],
    implementation: [
      "Timeouts and window event listeners are cleared on cleanup to prevent memory leaks or double-binding in React.",
      "Paused GSAP timelines drive the mobile menu toggle alongside scrubbed ScrollTrigger pinning.",
      "GSAP ScrollTrigger scrub and pin were chosen over CSS-only scroll effects for smooth cross-browser interpolation.",
    ],
    contributions: [
      "Built the entire Next.js animated showcase.",
      "Wrote the custom fluid typography rules with clamp().",
      "Implemented the GSAP preloader, scroll-aware navbar, custom cursor and ScrollTrigger sections.",
    ],
    challenges: [
      "Coordinating the preloader timing (1.8s collapse) with the delayed hero text entrance.",
      "Keeping clamp()-based display typography balanced across viewports.",
    ],
    achievements: [
      "A multi-stage GSAP choreography combining a 9-frame preloader, scroll-aware navbar and custom cursor.",
      "ScrollTrigger horizontal pinning and scrubbed video and text animations with React-safe cleanup.",
      "Fluid display typography and responsive mobile drawer animations.",
    ],
    scope: {
      implemented: ["Preloader, scroll animations, pinning, custom cursor, navigation drawer and all showcase sections."],
      notImplemented: [
        "Navigation links and the “discover all our projects” button are static UI without sub-routes.",
      ],
    },
    gallery: [
      {
        src: "/projects/we-think-elastic/screenshots/hero.png",
        alt: "Hero with the oversized “Hello” headline and the “We are the team we think elastic” line",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/we-think-elastic/screenshots/brand-video.png",
        alt: "Brand video that widens to full width as the page scrolls",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/we-think-elastic/screenshots/tagline.png",
        alt: "“We help marks to grow faster” tagline revealed line by line on scroll",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/we-think-elastic/screenshots/project-grid.png",
        alt: "Staggered project grid with image tiles and their service labels",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/we-think-elastic/screenshots/expertise-pinned-scroll.png",
        alt: "Pinned “Expertise” section where the heading slides horizontally as you scroll",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/we-think-elastic/screenshots/contact-call-to-action.png",
        alt: "Closing “Let's talk about it around a good coffee” call to action",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/we-think-elastic/screenshots/mobile-tagline.png",
        alt: "Mobile layout of the scroll-revealed tagline",
        width: 1170,
        height: 2532,
      },
    ],
    video: {
      src: "/projects/we-think-elastic/videos/demo.mp4",
      poster: "/projects/we-think-elastic/videos/poster.png",
      description:
        "Scroll-through of the GSAP agency showcase: the intro loader, the hero reveal, the widening brand video, the project grid with the custom cursor, the pinned horizontal “Expertise” scroll and the closing call to action.",
      width: 1280,
      height: 720,
    },
  },
};

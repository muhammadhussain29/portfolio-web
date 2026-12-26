import type { Project } from "@/types";

/** Source: the Tech-Society repository. Its people, events, figures and photos are sample content. */
export const techSociety: Project = {
  slug: "tech-society",
  name: "TechSociety",
  title: "Student Tech Community Website",
  category: "Community Website",
  group: "Web Apps",
  status: "Frontend Prototype",
  statusNote: "Sample content",
  tagline:
    "Four-page Next.js and TypeScript website for a student tech community, with an event countdown, filterable team and event lists, and a photo lightbox.",
  description:
    "Next.js and TypeScript website for a student tech community, with an events page, a team directory and a filterable photo gallery.",
  role: "Built the first version in HTML and Bootstrap, then rebuilt it with Next.js, TypeScript and Tailwind CSS.",
  highlights: [
    "Rebuilt from HTML and Bootstrap in Next.js and TypeScript",
    "Events page with a live countdown, search and category filters",
    "Photo gallery with a lightbox that works with the arrow keys",
  ],
  stack: ["Next.js", "TypeScript", "Tailwind CSS", "React"],
  tags: ["App Router", "Static Export", "Community Website"],
  technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
  links: [
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/Tech-Society",
      kind: "source",
    },
  ],
  linkNote: "No live demo is available for this project.",
  visual: "community",
  caseStudy: {
    overview:
      "A website for a student tech community with home, team, gallery and events pages. It started as HTML and Bootstrap pages and is now a Next.js project written in TypeScript.",
    problem:
      "A student society needs one place to introduce itself, show its team, announce events and share photos. In the HTML version, shared parts such as the navigation had to be repeated on every page.",
    objectives: [
      "Move the HTML and Bootstrap pages to reusable, typed React components.",
      "Keep team, gallery and event content in data files, apart from the layout.",
      "Let visitors filter people, photos and events without a page reload.",
    ],
    solution:
      "The site uses the Next.js App Router with a shared navbar and footer. Each page is a route, and the parts that need state, such as the countdown, filters and lightbox, are client components. Content comes from typed data files, and the site can also be built as static files for GitHub Pages.",
    features: [
      "Home page with an introduction, a photo preview, a team preview and a contact form.",
      "Team page with messages from the leads and a directory that filters by department.",
      "Gallery with category filters, a “Load More” button and a lightbox with arrow-key and Escape support.",
      "Events page with a countdown, a registration dialog, and search and category filters for past events.",
      "Sections that fade or slide in as they scroll into view.",
      "Responsive layout with a mobile navigation menu.",
    ],
    techGroups: [
      { label: "Frontend", items: ["Next.js 16 (App Router)", "React 19", "TypeScript", "Tailwind CSS 4"] },
      { label: "Libraries", items: ["lucide-react"] },
      { label: "Services", items: ["Web3Forms (contact form)", "Lorem Picsum (sample photos)"] },
      { label: "Tooling", items: ["ESLint", "gh-pages"] },
    ],
    architecture: [
      "Four App Router routes share one layout with the navbar, footer and fonts.",
      "Interactive parts are separate client components: EventsClient, GalleryClient, TeamDirectory and ContactSection.",
      "Team, gallery and event content lives in typed files under src/data.",
    ],
    implementation: [
      "A small Reveal component uses IntersectionObserver for the scroll animations, so no animation library is needed.",
      "Event search checks the title, speaker and description, together with the selected category.",
      "The countdown updates every second and clears its timer when the page is left.",
      "A build script exports the site for a GitHub Pages subfolder.",
    ],
    contributions: [
      "Built the original HTML and Bootstrap site.",
      "Rebuilt it with Next.js, TypeScript and Tailwind CSS.",
      "Wrote the countdown, filters, lightbox, registration dialog and contact form.",
    ],
    challenges: [
      "Moving separate HTML pages to shared components without losing a section.",
      "Making a Next.js site work from a subfolder on GitHub Pages.",
    ],
    achievements: [
      "Four pages that share one layout and one set of typed content files.",
      "Filters, search and a keyboard-friendly lightbox written without extra UI libraries.",
    ],
    scope: {
      implemented: [
        "All four pages, navigation, filters, event search, countdown and lightbox.",
        "Contact form that sends through Web3Forms.",
      ],
      notImplemented: [
        "The people, events, figures and photos are sample content.",
        "The event registration form is a demo and doesn't send or save anything.",
        "The countdown always starts 14 days from the visit instead of using a real event date.",
      ],
    },
    gallery: [
      {
        src: "/projects/tech-society/screenshots/home-hero.webp",
        alt: "TechSociety home page with the welcome headline, two photos and a row of sample figures",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/about-mission.webp",
        alt: "“Who Are We?” section with About Us and Our Mission cards",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/events-countdown.webp",
        alt: "Upcoming event with its poster, a countdown and a Register Now button",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/events-filtered.webp",
        alt: "Past events filtered to workshops, next to the search field",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/gallery-grid.webp",
        alt: "Gallery grid with category filters above photos of different sizes",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/team-leads.webp",
        alt: "Messages from the president and vice president next to placeholder portraits",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/team-members.webp",
        alt: "Team directory with department filters and member cards",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/contact-form.webp",
        alt: "Contact section with a name, email and message form",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/tech-society/screenshots/mobile-home.webp",
        alt: "Mobile view of the TechSociety home page",
        width: 1170,
        height: 2532,
      },
      {
        src: "/projects/tech-society/screenshots/mobile-menu.webp",
        alt: "Mobile view with the navigation menu open",
        width: 1170,
        height: 2532,
      },
    ],
    video: {
      src: "/projects/tech-society/videos/demo.mp4",
      poster: "/projects/tech-society/videos/poster.webp",
      description:
        "Walkthrough of TechSociety: scrolling the home page, filtering past events, viewing the event countdown, browsing the gallery by category and filtering the team directory.",
      width: 1280,
      height: 720,
    },
  },
};

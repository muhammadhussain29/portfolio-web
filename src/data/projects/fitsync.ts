import type { Project } from "@/types";

/** Source: projects README §7. */
export const fitsync: Project = {
  slug: "fitsync",
  name: "FitSync",
  title: "Multi-Page Fitness Club & Store SPA",
  category: "Fitness Brand · Store UI",
  group: "E-Commerce UI",
  status: "Frontend Prototype",
  statusNote: "Cart and forms are UI-only",
  tagline:
    "Five-page React and Tailwind CSS v4 fitness platform with a product catalogue, aspect-ratio-aware gallery, membership tiers and a slide-over cart drawer.",
  description:
    "Multi-page React and Tailwind CSS v4 fitness brand and store UI featuring a 24-product catalogue, aspect-ratio-aware gallery and membership tiers.",
  role: "Designed and developed the five-page SPA, 22 modular components, the Context product provider and the dynamic gallery.",
  highlights: [
    "Five routes with React Router v7 and a scroll-aware navbar",
    "24 products filtered by category through React Context",
    "Gallery that detects each image's aspect ratio to assign grid spans",
  ],
  stack: ["React", "React Router", "Tailwind CSS v4", "Vite"],
  tags: ["Multi-page SPA", "Context API"],
  technologies: ["React", "React Router", "Tailwind CSS", "Vite", "JavaScript"],
  links: [
    {
      label: "Live Demo",
      href: "https://muhammadhussain29.github.io/FitSync/",
      kind: "demo",
    },
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/FitSync",
      kind: "source",
    },
  ],
  visual: "storefront",
  caseStudy: {
    overview:
      "A multi-page React 18 single-page application for a modern fitness club and supplement/equipment brand, spanning Home, Products, Blog, Gallery and Membership pages with React Router v7 and a slide-over shopping cart drawer.",
    problem:
      "A fitness studio needs one cohesive digital home for gym facilities, trainer showcases, membership plans and supplement and gear merchandising. FitSync brings them together in a single SPA.",
    objectives: [
      "Deliver a multi-page fitness brand experience using React Router v7 and reusable section components.",
      "Build a responsive, aspect-ratio-aware photo gallery with incremental pagination.",
      "Create a modular product catalogue and slide-over cart UI ready for future backend and state integration.",
    ],
    solution:
      "Built with React 18, Vite 6, React Router v7 and Tailwind CSS v4, FitSync showcases 24 fitness products across featured, supplements and accessory categories, a 28-image gallery that detects image aspect ratios, trainer profiles, FAQ accordions, testimonial sliders and three membership tiers. Navigation, gallery pagination, sliders, accordions and the cart drawer are implemented; checkout and forms are structured as frontend prototypes ready for backend integration.",
    features: [
      "A five-route SPA (Home, Products, Blog, Gallery, Membership) with a scroll-hideable navbar and mobile drawer.",
      "A product catalogue filtering 24 products into featured, supplements and accessory sections via React Context.",
      "A dynamic gallery that computes each image's natural aspect ratio to assign wide or tall grid spans, with “View More” pagination up to 28 images.",
      "Interactive FAQ accordion, review slider, trainer showcase and three-tier membership pricing.",
      "Slide-over cart drawer with backdrop and floating scroll-to-top and cart buttons.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 18", "React Router v7", "Tailwind CSS v4", "JavaScript (JSX)"] },
      { label: "State", items: ["React Context API"] },
      { label: "Libraries", items: ["lucide-react", "react-icons"] },
      { label: "Tooling", items: ["Vite 6", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "Multi-page React Router SPA with a Context provider (ProductsList) wrapping the Home and Product pages.",
      "Centralised constant data files feeding 22 modular UI components.",
    ],
    implementation: [
      "onLoad image inspection (naturalWidth / naturalHeight) assigns wide or tall CSS grid classes dynamically.",
      "Scroll-direction-aware navbar visibility, paginated gallery loading and multi-category product filtering.",
      "Reusable ProductCard, ReviewCard, AchievementCard, RecentBlogCard, FAQ, SecondaryHeader and Cart components.",
    ],
    contributions: [
      "Built the five-page FitSync SPA and its 22 modular components.",
      "Implemented the React Context product provider and the dynamic masonry gallery.",
      "Configured GitHub Pages deployment.",
    ],
    challenges: [
      "Handling mixed-orientation gallery photography cleanly without hardcoding per-image dimensions.",
    ],
    achievements: [
      "A five-page React Router v7 application with 22 modular, reusable components.",
      "Dynamic aspect-ratio grid calculation with incremental gallery pagination.",
      "A scroll-aware navbar, FAQ accordions, testimonial sliders and a slide-over cart drawer.",
    ],
    scope: {
      implemented: [
        "Multi-page routing, scroll-aware navbar and smooth-scroll links.",
        "Product category filtering, gallery pagination, FAQ accordions and review sliders.",
        "Cart drawer open/close state.",
      ],
      notImplemented: [
        "Cart items and badge count are static; add, remove and quantity controls are not wired up.",
        "Buy Now, Proceed to Checkout, Join Now and Read More buttons have no active handlers.",
        "Newsletter and footer forms do not submit, and footer blog and legal sub-routes are not defined.",
      ],
    },
    gallery: [
      {
        src: "/projects/fitsync/screenshots/home-hero.png",
        alt: "FitSync home page hero with the “Push Your Limits” headline, navigation and the floating cart button",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/fitsync/screenshots/about.png",
        alt: "“About FitSync” section with Who We Are and What We Offer cards",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/fitsync/screenshots/product-catalogue.png",
        alt: "Product page catalogue cards for “Hot Picks Of The Month” and supplements, with prices",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/fitsync/screenshots/gallery-page.png",
        alt: "Gallery page grid mixing wide and tall photos sized by their aspect ratio",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/fitsync/screenshots/blog-posts.png",
        alt: "Blog page post cards with date badges, authors and Read More buttons",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/fitsync/screenshots/mobile-menu.png",
        alt: "Mobile view with the navigation menu open",
        width: 1170,
        height: 2532,
      },
    ],
    video: {
      src: "/projects/fitsync/videos/demo.mp4",
      poster: "/projects/fitsync/videos/poster.png",
      description:
        "Walkthrough of FitSync: scrolling the home page sections, browsing the product catalogue, loading more gallery photos and opening membership FAQ answers.",
      width: 1280,
      height: 720,
    },
  },
};

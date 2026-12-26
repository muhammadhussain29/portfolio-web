import type { Project } from "@/types";

/** Source: projects README §8. */
export const fashionvista: Project = {
  slug: "fashionvista",
  name: "FashionVista",
  title: "GSAP-Animated E-Commerce Landing Prototype",
  category: "E-Commerce · Motion",
  group: "E-Commerce UI",
  status: "Frontend Prototype",
  statusNote: "No checkout or backend",
  tagline:
    "Single-page React and GSAP e-commerce landing prototype with a morphing hero carousel, hover-reveal product cards and a slide-over cart drawer.",
  description:
    "React and GSAP e-commerce landing prototype with a morphing four-slide hero carousel, hover-reveal product cards and interactive FAQ and testimonial sections.",
  role: "Built the landing sections, GSAP navbar and hero carousel animations, product hover cards, testimonial slider and FAQ accordion.",
  highlights: [
    "Four-slide GSAP hero with a morphing organic background shape",
    "Scroll-aware navbar with a staggered GSAP entrance",
    "CSS hover-reveal product cards, testimonials and FAQ accordion",
  ],
  stack: ["React", "GSAP", "Tailwind CSS", "Vite"],
  tags: ["Motion Design", "useGSAP"],
  technologies: ["React", "GSAP", "Tailwind CSS", "Vite", "JavaScript"],
  links: [
    {
      label: "Live Demo",
      href: "https://muhammadhussain29.github.io/E-Commerce-with-React/",
      kind: "demo",
    },
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/E-Commerce-with-React",
      kind: "source",
    },
  ],
  visual: "morph",
  caseStudy: {
    overview:
      "A single-page React 18 and GSAP e-commerce landing prototype showcasing fashion apparel through an animated four-slide hero carousel, product hover-reveal cards, brand stats, customer testimonials and an FAQ accordion.",
    problem:
      "Standard e-commerce landing pages often feel static. FashionVista explores how GSAP motion design and CSS hover-reveal product cards can turn them into engaging visual storefronts.",
    objectives: [
      "Build a smooth GSAP-choreographed hero slider with morphing background geometry.",
      "Create interactive product cards, testimonial carousels and FAQ accordions using modular React components.",
      "Prototype a slide-over cart drawer accessible from the navigation bar.",
    ],
    solution:
      "FashionVista pairs React 18, Vite and Tailwind CSS with @gsap/react's useGSAP hook. It features a scroll-hideable navbar with a staggered entrance, a four-slide hero carousel with morphing organic border-radius shapes and previous/next/dot controls, an eight-product grid with hover-reveal effects, a four-slide testimonial carousel and a seven-item FAQ accordion.",
    features: [
      "GSAP-animated navbar with an entrance stagger timeline, scroll-direction hide/show and a mobile menu toggle.",
      "Four-slide hero carousel with GSAP slide-out/slide-in transitions and border-radius shape morphing.",
      "Eight-product grid with CSS hover-reveal card overlays.",
      "Why Us, stats and blog sections, a four-slide testimonial carousel and a seven-item FAQ accordion.",
      "Slide-over cart where you can add products, change quantities and see the subtotal.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 18", "Tailwind CSS", "JavaScript (JSX)"] },
      { label: "Animation", items: ["GSAP 3.12", "@gsap/react (useGSAP)"] },
      { label: "Libraries", items: ["react-icons"] },
      { label: "Tooling", items: ["Vite", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "Single-page React component hierarchy (App → Navbar, Home, Footer, Cart) using local useState/useRef and useGSAP animation hooks.",
      "GSAP handles hero and navbar timelines, while lightweight CSS transitions drive product card hover reveals.",
    ],
    implementation: [
      "useGSAP animates hero slide transitions and the morphing container geometry whenever the slide index changes.",
      "Previous, next and dot controls are synchronised with GSAP slide-out/slide-in timelines.",
      "Reusable ProductCard, StatsCard, WhyUsCard, TestimonialCard, RecentBlogCard, CartItem and FAQ components.",
    ],
    contributions: [
      "Built the landing page sections.",
      "Implemented the GSAP navbar and hero carousel animations.",
      "Created the CSS hover-reveal product cards, testimonial slider and FAQ accordion.",
    ],
    challenges: ["Coordinating smooth GSAP slide transitions without visual flicker across four distinct hero slides."],
    achievements: [
      "An interactive four-slide GSAP hero carousel with morphing shape geometry via @gsap/react.",
      "A scroll-direction-aware navbar with staggered GSAP entrance animations.",
      "Hover-reveal product cards, testimonial carousels and an FAQ accordion.",
    ],
    scope: {
      implemented: [
        "GSAP navbar and hero carousel animations and the scroll-aware header.",
        "Testimonial slider, FAQ accordion and a cart with quantities, removal and a subtotal.",
      ],
      notImplemented: [
        "Navbar links and the search icon have no routes or handlers.",
        "The cart lasts until the page is reloaded, and there is no checkout.",
        "View Catalog and Read More buttons and the footer form are non-functional.",
      ],
    },
    gallery: [
      {
        src: "/projects/fashionvista/screenshots/hero.webp",
        alt: "FashionVista hero slide “Elevate Your Style With FashionVista” with carousel arrows and slide dots",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/fashionvista/screenshots/hero-slide-2.webp",
        alt: "Second hero carousel slide, “Discover Your Style”, after the GSAP slide transition",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/fashionvista/screenshots/why-us-and-stats.webp",
        alt: "Why Us cards and the stats strip with customer, product, years and orders counts",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/fashionvista/screenshots/product-grid.webp",
        alt: "Eight-product grid with product name, price in rupees and star rating on each card",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/fashionvista/screenshots/blog.webp",
        alt: "“Stay In Style” blog section with three dated article cards",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/fashionvista/screenshots/faq.webp",
        alt: "FAQ accordion with the first question expanded",
        width: 1440,
        height: 900,
      },
    ],
    video: {
      src: "/projects/fashionvista/videos/demo.mp4",
      poster: "/projects/fashionvista/videos/poster.webp",
      description:
        "Walkthrough of FashionVista: cycling the GSAP hero carousel, scrolling to the product grid and hovering cards to reveal the Buy Now overlay, the blog and testimonial carousel, and opening FAQ answers.",
      width: 1280,
      height: 720,
    },
  },
};

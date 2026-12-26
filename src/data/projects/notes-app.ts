import type { Project } from "@/types";

/** Source: projects README §5 (Notes with React) and the CV (Notes Management Application). */
export const notesApp: Project = {
  slug: "notes-app",
  name: "Docs — Notes App",
  title: "Client-Side React Notes Application",
  category: "Productivity Web App",
  group: "Web Apps",
  status: "Complete",
  tagline:
    "Minimalist, responsive note-taking app with full CRUD operations, modal previews and SweetAlert2 confirmations.",
  description:
    "Responsive React and Tailwind CSS note-taking app with full CRUD operations, SweetAlert2 confirmations and localStorage persistence.",
  role: "Built all six UI components, the CRUD handlers, localStorage sync and GitHub Pages deployment.",
  highlights: [
    "Create, preview, edit, delete and clear-all workflows",
    "SweetAlert2 validation and destructive-action confirmations",
    "Automatic localStorage persistence with stable uuid keys",
  ],
  stack: ["React", "Vite", "Tailwind CSS", "SweetAlert2"],
  tags: ["CRUD", "LocalStorage"],
  technologies: ["React", "Vite", "Tailwind CSS", "JavaScript"],
  links: [
    {
      label: "Live Demo",
      href: "https://muhammadhussain29.github.io/Notes-with-react/",
      kind: "demo",
    },
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/Notes-with-react",
      kind: "source",
    },
  ],
  visual: "notes",
  caseStudy: {
    overview:
      "A lightweight client-side note-taking application built with React 18, Vite and Tailwind CSS that lets users create, view, edit and delete notes persisted in browser localStorage.",
    problem:
      "Sometimes you just need a fast, zero-signup scratchpad. Docs provides browser-persisted note capture and organisation without any backend overhead.",
    objectives: [
      "Implement complete client-side CRUD with unique IDs and localStorage synchronisation.",
      "Prevent accidental data loss using SweetAlert2 confirmation modals.",
      "Deliver a clean, responsive card grid across mobile, tablet and desktop.",
    ],
    solution:
      "A fixed background watermark, top action navbar and responsive note cards provide distraction-free note management. Users open a modal editor to create or update titled notes with automatic DD-Mon-YYYY timestamps, inspect full note contents in a dedicated preview modal, and confirm single deletions or bulk “Clear All” actions through SweetAlert2 dialogs.",
    features: [
      "Create notes with a heading, description and auto-formatted DD-Mon-YYYY date.",
      "Validation alert when attempting to save an empty note.",
      "Full-note reader modal with a scrollable description and quick edit/delete actions.",
      "Edit existing notes, delete individual notes or clear all notes with confirmation prompts.",
      "Persistent browser storage using localStorage.",
      "Empty-state messaging and a responsive card layout.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 18", "Tailwind CSS", "JavaScript (JSX)"] },
      { label: "Libraries", items: ["SweetAlert2", "react-icons", "uuid"] },
      { label: "Storage", items: ["Browser localStorage"] },
      { label: "Tooling", items: ["Vite", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "Component-based SPA with centralised state in App, synchronised to storage via useEffect.",
      "Presentation components (Background, Note) separated from modal editors and viewers (Addnotepanel, ShowNote) using forwardRef.",
    ],
    implementation: [
      "useEffect hydrates and persists the notes array in localStorage.",
      "uuid assigns a stable unique identifier to every note.",
      "Create, read-modal, edit, single-delete and clear-all workflows are coordinated with SweetAlert2 confirmation guards.",
    ],
    contributions: [
      "Built all six UI components: Navbar, Background, Foreground, Note, Addnotepanel and ShowNote.",
      "Implemented the CRUD handlers and localStorage synchronisation.",
      "Configured Vite and gh-pages for static production deployment.",
    ],
    challenges: [
      "Handling empty-input validation.",
      "Supporting scrollable long-form note previews without breaking card grid alignment.",
    ],
    achievements: [
      "A complete client-side CRUD workflow with localStorage persistence and uuid key management.",
      "SweetAlert2 validation and confirmation dialogs guarding destructive actions.",
      "Static production deployment with Vite and GitHub Pages.",
    ],
    gallery: [
      {
        src: "/projects/notes-app/screenshots/notes-grid.webp",
        alt: "Notes grid with four note cards showing headings, descriptions, dates and edit and delete buttons",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/add-note-panel.webp",
        alt: "“Add A Note” modal with heading and description fields, the auto-filled date and a Save button",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/note-preview.webp",
        alt: "Note preview modal showing the full note with Edit and Delete actions",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/delete-confirmation.webp",
        alt: "SweetAlert2 confirmation dialog shown before a note is deleted",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/empty-state.webp",
        alt: "Empty state with the “No Notes Found” message and the Docs watermark",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/mobile-notes.webp",
        alt: "Mobile view with stacked full-width note cards",
        width: 1170,
        height: 2532,
      },
    ],
    video: {
      src: "/projects/notes-app/videos/demo.mp4",
      poster: "/projects/notes-app/videos/poster.webp",
      description:
        "Walkthrough of the Notes app: adding notes, opening one in the preview modal, editing it, and deleting a note through the confirmation dialog. Notes are saved in the browser's localStorage.",
      width: 1280,
      height: 720,
    },
  },
};

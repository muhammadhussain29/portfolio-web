import type { Project } from "@/types";

/** Source: the Notes-with-react repository and the CV (Notes Management Application). */
export const notesApp: Project = {
  slug: "notes-app",
  name: "Docs — Notes App",
  title: "Client-Side React Notes Application",
  category: "Productivity Web App",
  group: "Web Apps",
  status: "Complete",
  tagline:
    "Small, responsive notes app that saves in the browser, with add, read, edit and delete in keyboard-friendly dialogs.",
  description:
    "Responsive React and Tailwind CSS notes app with full CRUD operations, native dialogs and localStorage persistence.",
  role: "Built the interface, the dialogs, the notes hook with localStorage, and the GitHub Pages deployment.",
  highlights: [
    "Add, read, edit, delete and clear all notes",
    "Confirmation before anything is deleted",
    "Notes stay after a reload, with no account or server",
  ],
  stack: ["React", "Vite", "Tailwind CSS", "localStorage"],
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
      "Implement complete client-side CRUD and keep the notes in localStorage.",
      "Prevent accidental data loss by asking before a note is deleted.",
      "Deliver a clean, responsive card grid across mobile, tablet and desktop.",
    ],
    solution:
      "Notes appear as a responsive grid of cards. Dialogs handle writing, reading and editing, and a confirmation appears before a note is deleted or all notes are cleared. The dialogs use the browser's own <dialog> element, so keyboard focus and the Escape key work as expected. A single hook holds the notes and saves them.",
    features: [
      "Add notes with a title, text and an automatic DD-Mon-YYYY date.",
      "Open a note to read all of it, with edit and delete in the same dialog.",
      "Delete one note or clear them all, with a confirmation first.",
      "Cancelling an edit leaves the note as it was.",
      "Notes are saved in localStorage and stay after a reload.",
      "An empty state that invites you to write the first note.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 18", "Tailwind CSS", "JavaScript (JSX)", "HTML <dialog>"] },
      { label: "Libraries", items: ["react-icons"] },
      { label: "Storage", items: ["Browser localStorage"] },
      { label: "Tooling", items: ["Vite", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "The useNotes hook holds the notes and saves every change to localStorage.",
      "App only decides which dialog is open; NoteList, NoteCard, NoteViewer and NoteEditor display the notes.",
      "One Dialog component is shared by the viewer, the editor and the confirmation.",
    ],
    implementation: [
      "An edit replaces a note only when it is saved, so cancelling can't lose it.",
      "The redesign reads the same storage format, so notes from the first version still appear.",
      "Every note has its own id, which edits and deletions use.",
    ],
    contributions: [
      "Designed and built the interface and its dialogs.",
      "Wrote the useNotes hook and the localStorage saving.",
      "Configured Vite and gh-pages for static deployment.",
    ],
    challenges: [
      "Fixing a bug in the first version where cancelling an edit lost the note.",
      "Redesigning the app without losing notes that were already saved.",
    ],
    achievements: [
      "A complete client-side CRUD workflow that survives a reload.",
      "Accessible dialogs without a dialog library.",
      "Static deployment with Vite and GitHub Pages.",
    ],
    gallery: [
      {
        src: "/projects/notes-app/screenshots/notes-grid.webp",
        alt: "Notes grid with four cards showing titles, text, dates and edit and delete buttons",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/add-note-panel.webp",
        alt: "“New note” dialog with title and text fields and a Save note button",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/note-preview.webp",
        alt: "Dialog showing a full note with Delete, Edit and Close buttons",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/delete-confirmation.webp",
        alt: "Confirmation dialog shown before a note is deleted",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/notes-app/screenshots/empty-state.webp",
        alt: "Empty state with “No notes yet” and a button to write the first note",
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
        "Walkthrough of the Notes app: adding a note, opening it, editing it, and deleting another note through the confirmation dialog.",
      width: 1280,
      height: 720,
    },
  },
};

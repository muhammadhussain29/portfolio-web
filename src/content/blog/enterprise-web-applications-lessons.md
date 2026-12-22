---
title: "What Enterprise Web Applications Have Taught Me Early in My Career"
subtitle: "Lessons from building dashboards, permission modules, bilingual RTL interfaces and component libraries as a junior engineer — the habits I'd recommend to anyone starting out."
description: "Early-career lessons from enterprise web development: permission-aware UI, Arabic and English RTL layouts, component libraries, Storybook and documentation."
publishedAt: 2026-12-22
category: Engineering Practice
tags: [Career, Enterprise, RTL, Storybook, Frontend]
cover: enterprise
---

I'm early in my career. I started as a frontend intern, worked as a full-stack developer on SaaS dashboards, and now work as a Junior Software Engineer at Intrapreneur on enterprise web applications built with Next.js, React and TypeScript — dashboards, user management, RBAC and permission modules, SSO and MFA workflows, and Arabic/English localization.

This isn't a list of achievements. It's the set of habits that enterprise work has pushed me towards fastest, written down so other developers starting out can pick them up sooner. I'm deliberately keeping it general: no client details, just the lessons.

## 1. Every screen has more than one user

In a personal project, there is one kind of user: you. In enterprise software, the same page is seen by an administrator, a manager, a regular employee and sometimes an auditor — each with different permissions.

That changes how you design a component. A "user table" isn't one component; it's one component in several states:

- an admin who can invite, edit roles and disable accounts,
- a manager who can view and invite but not change roles,
- a viewer who can only read,
- and someone who shouldn't see the page at all.

The habit I've built is to ask "what does this look like for each role?" *before* building, and to drive visibility from permissions rather than role names. The server still enforces every rule — the UI's job is to never show someone a button that will only ever return 403.

## 2. Authentication is a product feature, not plumbing

SSO, MFA and identity providers such as Keycloak used to sound like infrastructure someone else configures. In practice, a lot of the work is user-facing: the redirect to the identity provider, what happens when a session expires mid-task, how a user is told they need a second factor, and what the logout button actually ends.

Small details matter here. A session that expires while someone is filling a long form, with no warning and no way to recover the data, is a bug — even if every token was handled "correctly". I've learned to treat these flows with the same care as any other screen.

## 3. Right-to-left is a layout system, not a mirror

Supporting Arabic alongside English taught me more about CSS than any tutorial. Flipping a page with `transform: scaleX(-1)` is not RTL support. Real support means:

- Setting `dir="rtl"` (and the matching `lang`) on the document, so the browser handles text direction, punctuation and scroll position.
- Using **logical properties** instead of physical ones: `margin-inline-start` instead of `margin-left`, `padding-inline-end` instead of `padding-right`, `inset-inline-start` instead of `left`. In Tailwind CSS that's `ms-4`, `pe-2` and `start-0`.
- Mirroring **directional icons** (back arrows, chevrons in breadcrumbs) but *not* icons with fixed meaning, like a play button or a checkmark.
- Formatting **numbers and dates** with `Intl` and the active locale rather than string concatenation.
- Testing with real translated text, which is often much longer or shorter than English.

Component libraries need configuration too — Material UI, for example, needs its theme direction set and an RTL-aware style setup. Once logical properties are the default habit, most components work in both directions without a single conditional.

## 4. Build the component, then its states, then the page

Enterprise UIs are assembled from a shared component library — buttons, inputs, tables, dialogs, layout shells — styled with Tailwind CSS or Material UI. The fastest way to get a component right is to build it in isolation and enumerate its states: default, hover, focus, disabled, loading, empty, error, overflowing text, right-to-left.

Storybook makes that concrete: each state becomes a story that designers, reviewers and future you can look at without clicking through the app to reproduce it. I've found that writing the stories first often exposes missing states before they become bugs.

## 5. Prototype before you build

Some of my work starts in Figma: wireframes and interactive prototypes of a workflow before any code exists. It is far cheaper to discover in a prototype that a permission screen needs a confirmation step, or that a table needs bulk actions, than to discover it after the API contract is fixed.

When designs come from a designer, the equivalent habit is to review them for the states they don't show — empty tables, long names, validation errors, small screens — and ask before building.

## 6. Write it down

Technical documentation felt like overhead when I started. In a team, it's what lets someone else use your component without reading its source, or lets you remember in three months why a permission check works the way it does. Short, specific documentation — how to run it, what the props mean, what the edge cases are — has saved me more time than it cost.

## 7. Performance and accessibility are part of "done"

A feature isn't finished when it works on my screen. It's finished when it works with a keyboard, with a screen reader announcing errors properly, on a small phone, on a slow connection, and in both languages. Building that in from the start is much cheaper than retrofitting it after a review.

## Advice if you're starting out

- Learn the **difference between authentication and authorization** early; it will come up constantly.
- Get comfortable with **TypeScript** — in large codebases, types are documentation that can't go stale.
- Use **logical CSS properties** by default, even if you only support one language today.
- Build **every state** of a component, not just the happy path.
- Read the **existing code and conventions** before adding your own.
- Ask questions early. In my experience, nobody minds a question; they mind a week spent building the wrong thing.

Enterprise work can sound intimidating from the outside. Up close, it's mostly a sequence of careful, well-understood decisions — and every one of them is learnable.

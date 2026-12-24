---
title: "A Scalable Design System with Tailwind CSS and TypeScript"
subtitle: "Semantic tokens, typed variants and one rule about class names that saves a lot of debugging."
description: "Build a small, scalable design system with Tailwind CSS v4 and TypeScript: semantic tokens, dark mode, typed component variants and predictable class overrides."
publishedAt: 2026-12-24
category: Engineering Practice
tags: [Tailwind CSS, TypeScript, Design Systems, React, UI]
cover: design-system
---

Most design systems don't start as one. They start as a second button that is slightly different from the first. By the tenth, nobody knows which is correct, and changing the brand colour means a project-wide search.

You don't need a large component library to avoid that. You need tokens with meaningful names, a few components whose options are typed, and agreement on what may be overridden.

## Name tokens by role, not by colour

`bg-indigo-600` says what a colour looks like. `bg-accent` says what it is for. Only the second one survives a rebrand or a dark theme.

In Tailwind CSS v4, the theme lives in CSS. Define raw values as custom properties, then expose them as utilities:

```css title="globals.css"
@import "tailwindcss";

:root {
  --surface: #ffffff;
  --foreground: #0c0a09;
  --muted: #6b6660;
  --border: #e7e5e4;
  --accent: #4f46e5;
  --accent-foreground: #ffffff;
}

[data-theme="dark"] {
  --surface: #0f0f12;
  --foreground: #f5f5f4;
  --muted: #9b9ba3;
  --border: #222227;
  --accent: #8b93ff;
  --accent-foreground: #0a0a1a;
}

@theme inline {
  --color-surface: var(--surface);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-border: var(--border);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
}
```

`inline` matters here. It makes each utility refer to your variable directly, so `bg-surface` follows the theme wherever `data-theme` is set.

Notice that `--accent-foreground` flips too. White text works on dark indigo and fails on the light lavender used in dark mode. Pairing every fill with a text colour means contrast is decided once, in one file. This portfolio uses these tokens, and its components rarely need a `dark:` class as a result.

## How many tokens?

Fewer than you'd think. A useful starting set:

| Group | Tokens |
| --- | --- |
| Surfaces | `background`, `surface`, `surface-muted` |
| Text | `foreground`, `muted` |
| Lines | `border`, `border-strong` |
| Emphasis | `accent`, `accent-foreground` |
| Status | `success`, `warning`, `danger`, each with a text pair |

Add one when an existing token would be misleading, not whenever a design file contains a new shade. Spacing, radius and type sizes can stay with Tailwind's defaults until you have a reason to change them.

## Let TypeScript hold the variants

A button with `primary`, `outline` and `large` boolean props allows `<Button primary outline>`, which means nothing. A union makes that state impossible to write.

```tsx title="Button.tsx"
import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-accent text-accent-foreground hover:opacity-90",
  outline: "border border-border bg-surface text-foreground hover:border-border-strong",
  ghost: "text-foreground hover:bg-surface-muted",
} as const;

const SIZES = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-base",
} as const;

interface ButtonProps extends Omit<ComponentProps<"button">, "className"> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function Button({ variant = "primary", size = "md", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]}`} {...props} />;
}
```

The props are derived from the objects, so adding a variant updates the type and the autocomplete together. Defaulting `type` to `"button"` also prevents a familiar bug, where a button inside a form submits it by accident.

Write full class names in those maps. Tailwind finds classes by scanning your source as text, so `` `bg-${color}-500` `` produces no CSS.

## The override trap

The `Omit<…, "className">` above is deliberate. Consider what happens without it:

```tsx
<Button className="h-8" />
// class="… h-11 … h-8"
```

Which height wins? Not the last one in the attribute. Both rules have equal specificity, so the one that comes later in the *stylesheet* wins, and that order belongs to Tailwind.

There are three reasonable answers:

1. **Don't accept `className`.** If a size is missing, add it to `SIZES`. This is the strictest option and keeps the system honest.
2. **Accept it for layout only.** Margins, grid placement and width, never anything the component already sets.
3. **Merge conflicts at runtime** with a library such as `tailwind-merge`, which removes the losing class.

The class helper in this portfolio only joins strings, so conflicts aren't resolved for me. When a control needs a different height, it gets its own named style rather than a patch on top of another one.

Whichever you choose, write it down. Mixed expectations cause more trouble than any of the three.

## Compose instead of adding props

A card with `title`, `subtitle`, `icon`, `footer`, `hasDivider` and `compactFooter` is a layout engine in disguise. Smaller parts age better:

```tsx
<Card>
  <CardHeader>
    <h3>Monthly usage</h3>
    <Badge tone="success">On track</Badge>
  </CardHeader>
  <UsageChart data={usage} />
</Card>
```

A rule that works: use props for *which* version, and children for *what is inside*.

## Build accessibility into the base

Shared components are the cheapest place to get this right, because every screen inherits it:

- a visible `:focus-visible` style, defined globally
- touch targets of about 44 pixels for primary controls
- inputs that require a label
- icon-only buttons that require an accessible name

The last one can be enforced by types:

```tsx
interface IconButtonProps extends Omit<ComponentProps<"button">, "aria-label" | "children"> {
  label: string; // required, becomes aria-label
  icon: ReactNode;
}
```

Forgetting the label is now a compile error. The article on [accessible multilingual interfaces](/blog/accessible-multilingual-interfaces) goes further into this.

## Document what people get wrong

Storybook is useful for showing every variant in both themes, with long text, empty content and disabled states. The written part can be short. For each component, note when to use it, when not to, and what to use instead. Those three sentences prevent more duplicates than a page of prop tables.

## Where to begin in an existing project

1. List the colours in use and map them to roles.
2. Add the tokens and replace raw colours in the shared components first.
3. Type the variants you already have. Resist inventing new ones.
4. Delete near-duplicates as you touch the screens that use them.

A design system works when the correct choice is also the easiest one to type. Everything above is in service of that.

## Related reading

- [Lessons from enterprise web applications](/blog/enterprise-web-applications-lessons)
- [Arabic and right-to-left support in Next.js](/blog/arabic-rtl-support-nextjs)

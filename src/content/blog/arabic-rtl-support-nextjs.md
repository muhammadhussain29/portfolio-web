---
title: "Arabic and Right-to-Left Support in Next.js"
subtitle: "Direction, logical CSS, mixed text, numbers and plurals: the parts of an Arabic interface that go beyond translation."
description: "Add Arabic and RTL support to a Next.js app: locale routing, dir and lang, logical Tailwind utilities, bidirectional text, fonts, numbers and Arabic plurals."
publishedAt: 2026-12-24
category: Next.js & React
tags: [Next.js, RTL, Arabic, Internationalization, Tailwind CSS]
cover: rtl
---

Translate a dashboard into Arabic, set `dir="rtl"`, and it looks almost right. Then you notice that the back arrow points forward, a phone number has its parts in the wrong order, and one card still has its padding on the wrong side.

The way out is to treat direction as a property of the layout system, not something to patch screen by screen.

My current role includes Arabic and English localisation with right-to-left support. The advice and examples below are general ones, written for this article, and don't describe that work.

## Put the locale in the URL

A locale segment gives each language its own address, which helps sharing, caching and search engines:

```tsx title="app/[locale]/layout.tsx"
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

const LOCALES = {
  en: { dir: "ltr" },
  ar: { dir: "rtl" },
} as const;

type Locale = keyof typeof LOCALES;

const isLocale = (value: string): value is Locale => Object.hasOwn(LOCALES, value);

export function generateStaticParams() {
  return Object.keys(LOCALES).map((locale) => ({ locale }));
}

interface Props {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale} dir={LOCALES[locale].dir}>
      <body>{children}</body>
    </html>
  );
}
```

Set both attributes. `dir` controls layout. `lang` tells screen readers which voice to use, and affects fonts and hyphenation. Because they are in the server's HTML, the page never flashes in the wrong direction.

## Think in start and end

With `dir="rtl"`, flexbox, grid and text alignment flip by themselves. Physical properties like `margin-left` don't. Tailwind has logical versions of nearly all of them:

| Instead of | Use | Meaning |
| --- | --- | --- |
| `ml-4`, `mr-4` | `ms-4`, `me-4` | Margin at the start, end |
| `pl-4`, `pr-4` | `ps-4`, `pe-4` | Padding at the start, end |
| `left-0`, `right-0` | `start-0`, `end-0` | Position |
| `text-left` | `text-start` | Alignment |
| `border-l` | `border-s` | Border |
| `rounded-l-lg` | `rounded-s-lg` | Corners |

```tsx
// Correct in both directions, no conditions
<li className="flex items-center gap-3 border-s-2 border-accent ps-4 text-start">
```

This is worth adopting in an English-only project too. It costs nothing today and removes most of the work later.

`translate-x` has no logical version. For a drawer or a toggle, use the variant: `translate-x-5 rtl:-translate-x-5`.

## Flip only what has a direction

| Mirror | Leave alone |
| --- | --- |
| Back and next arrows | Play and pause |
| Breadcrumb chevrons | Logos |
| Progress that follows reading order | Clocks |
| Undo and redo | Tick marks, search icon |

```tsx
<ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" />
```

Ask whether the icon means "forward in reading order". If so, mirror it.

## Text that mixes directions

Arabic interfaces are full of left-to-right fragments: names, emails, product codes, prices. The browser's bidirectional algorithm handles most of them, and stumbles on punctuation and numbers at the edges.

Isolate anything you didn't write yourself:

```tsx
<p>
  أضاف <bdi>{user.name}</bdi> تعليقًا
</p>
```

`<bdi>` prevents the name from affecting the text around it. For user-written content, let the first strong character decide:

```tsx
<textarea dir="auto" name="comment" />
```

Some values are always left-to-right, even on an Arabic page:

```tsx
<a href="tel:+15550100" dir="ltr">+1 555 0100</a>
<input type="email" dir="ltr" className="rtl:text-right" />
```

Without `dir="ltr"`, a phone number can display its groups in reverse order, which makes it wrong and not merely untidy.

## Numbers, dates and plurals

Don't assemble these by hand. `Intl` is built in:

```ts
new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP" }).format(1250);
new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" }).format(date);
```

Arabic locales differ in which digits they use by default. `ar-EG` gives ١٬٢٥٠ and `ar-AE` gives 1,250. Find out what your users expect, then be explicit with an extension such as `ar-u-nu-latn`, which requests Western digits.

Plurals are where shortcuts fail. English has two forms. Arabic has six:

```ts
const rules = new Intl.PluralRules("ar");
[0, 1, 2, 3, 11, 100].map((n) => rules.select(n));
// ["zero", "one", "two", "few", "many", "other"]
```

So `` `${count} files` `` can't be translated properly. Use a message format with plural categories. Libraries such as `next-intl` support ICU messages:

```json
{
  "files": "{count, plural, zero {لا توجد ملفات} one {ملف واحد} two {ملفان} few {# ملفات} many {# ملفًا} other {# ملف}}"
}
```

For the same reason, never build a sentence from translated pieces. Word order differs, so translators need the whole sentence.

## Type for Arabic script

Many Latin fonts have no Arabic characters, so the browser falls back to whatever the system offers. Load a font that was drawn for both:

```tsx
import { IBM_Plex_Sans_Arabic } from "next/font/google";

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600"],
  variable: "--font-arabic",
});
```

Then check these:

- **Letter spacing must be zero.** Arabic letters join, and tracking pulls them apart. Reset it with `rtl:tracking-normal`.
- **Uppercase does nothing.** Arabic has no capitals, so a label that relies on them for emphasis needs weight or colour as well.
- **Line height needs room.** Marks above and below the letters are clipped by tight headings.
- **Avoid italics.** Slanting is not a natural form of emphasis in Arabic script.

## Tell search engines

Link the versions to each other:

```ts title="app/[locale]/page.tsx"
export const metadata = {
  alternates: {
    languages: { en: "/en", ar: "/ar", "x-default": "/en" },
  },
};
```

## Test it properly

1. Switch the direction and walk through each main screen.
2. Search for leftover physical classes: `\b(ml|mr|pl|pr|left|right)-`.
3. Put an English name in an Arabic sentence, and the reverse.
4. Try counts of 0, 1, 2, 5 and 11.
5. Use the keyboard. In a right-to-left tab list, the left arrow should move to the *next* tab.
6. Ask someone who reads Arabic to use it. No checklist replaces that.

Most of this is a set of defaults you choose once: logical classes, isolated user text, `Intl` for formatting. With those in place, adding the second direction is mostly a matter of testing.

## Related reading

- [Accessible interfaces in more than one language](/blog/accessible-multilingual-interfaces)
- [A scalable design system with Tailwind CSS and TypeScript](/blog/scalable-design-system-tailwind-typescript)

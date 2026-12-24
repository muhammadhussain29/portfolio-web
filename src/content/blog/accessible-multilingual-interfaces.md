---
title: "Accessible Interfaces in More Than One Language"
subtitle: "Where accessibility, responsive layout and translation overlap, and how to build components that survive all three."
description: "Build accessible, responsive, multilingual interfaces: translated labels, language switchers, flexible layouts, form errors, focus handling and practical tests."
publishedAt: 2026-12-24
category: Engineering Practice
tags: [Accessibility, Internationalization, Responsive Design, React, UX]
cover: accessibility
---

A button reads "Save" in English and "Änderungen speichern" in German. If its width was fixed to suit the English, the German text is cut off. The same button fails for someone who has enlarged their browser's text, and for someone on a small phone.

That is three audiences and one mistake. Accessibility, responsive design and translation are often planned as separate work, but they mostly ask the same thing of a layout: don't assume you know how much space the content needs.

## Let content set the size

```css
/* Breaks with longer words or larger text */
.button { width: 88px; height: 32px; overflow: hidden; }

/* Adapts */
.button { min-height: 2.75rem; padding: 0.5rem 1.25rem; }
```

A few defaults cover most cases:

- Use `min-height` instead of `height` on anything containing text.
- Let button and tab labels wrap, or let the row wrap.
- Avoid truncating with an ellipsis if the hidden part carries meaning.
- Size text in `rem`, so it follows the reader's browser setting.

Short labels grow the most in translation. A one-word English button can easily double in length, while a paragraph changes far less.

WCAG asks for content to work at a width of 320 CSS pixels without scrolling in two directions. That is also what a 1280-pixel window becomes at 400% zoom, so testing a narrow layout tests zoom as well.

## Say which language it is

Screen readers choose pronunciation from `lang`. With the wrong value, Arabic or French is read with English rules, which can be unintelligible.

```html
<html lang="fr">
```

Mark passages in another language too:

```html
<p>The Urdu word <span lang="ur" dir="rtl">شکریہ</span> means "thank you".</p>
```

## Translate the invisible text

The visible page gets translated, and these get forgotten:

- `aria-label` on icon buttons
- `alt` text
- visually hidden hints and status messages
- the page `<title>`
- error messages, including those from the server

A blind user of the French site then hears "Close" on an otherwise French page. Keep these strings in the same message files as everything else, and don't hard-code them inside shared components:

```tsx title="Dialog.tsx"
interface DialogProps {
  title: string;
  closeLabel: string; // required, so each caller must provide a translation
  onClose: () => void;
  children: ReactNode;
}
```

Better still, use visible text where there is room. It gets translated, reviewed and noticed.

## A language switcher that works

```tsx title="LanguageSwitcher.tsx"
import Link from "next/link";

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "ar", name: "العربية" },
  { code: "fr", name: "Français" },
];

export function LanguageSwitcher({ current, label, path }: { current: string; label: string; path: string }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {LANGUAGES.map(({ code, name }) => (
          <li key={code}>
            <Link
              href={`/${code}${path}`}
              lang={code}
              hrefLang={code}
              aria-current={code === current ? "true" : undefined}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```

What makes it work:

- **Each language is written in its own language.** Someone looking for Arabic may not recognise the word "Arabic".
- **`lang` on each link** means each name is pronounced correctly.
- **No flags.** Flags represent countries. Arabic is spoken in more than twenty, and many countries have several languages.
- **It keeps the current page**, instead of sending people back to the home page.
- **They are links**, so they can be opened in a new tab and work before JavaScript loads.

Suggest a language based on the browser's settings if you like, but don't force it. Always let the person's choice win.

## Forms and errors

Forms are where all of this meets, because they carry labels, hints, errors and expectations about format.

```tsx title="Field.tsx"
import { useId, type ComponentProps } from "react";

interface FieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  hint?: string;
  error?: string;
}

export function Field({ label, hint, error, ...input }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id}>{label}</label>
      {hint ? <p id={`${id}-hint`}>{hint}</p> : null}
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy || undefined} {...input} />
      {error ? <p id={`${id}-error`}>{error}</p> : null}
    </div>
  );
}
```

The label is always visible. A placeholder disappears as soon as someone types, and it often has poor contrast. The error is connected to its input, so a screen reader announces both together.

Be careful with assumptions about people's data:

- A single "Full name" field suits more people than first and last. Many people don't have both.
- Postcodes aren't always numeric, and some places have none.
- 03/04/2026 is two different dates. Write the month as a word: 3 April 2026.

When a form fails, move focus to the first invalid field, or to a summary that links to each problem.

## Keyboard and focus

Three checks catch most problems, in any language:

1. **Can you see where you are?** Never remove the outline without replacing it. A `:focus-visible` style shows it to keyboard users.
2. **Does the order make sense?** Focus follows the HTML. If CSS puts things in a different visual order, the two disagree.
3. **Does focus go somewhere sensible?** Opening a dialog should move focus into it, and closing it should return focus to the button that opened it. The native `<dialog>` element does much of this when opened with `showModal()`.

In right-to-left layouts, arrow keys should follow what people see. The [article on Arabic and RTL support](/blog/arabic-rtl-support-nextjs) covers direction in more depth.

## Colour and meaning

Don't rely on colour alone. Red for errors is invisible to some people, and colours don't carry the same associations everywhere. Add an icon or, better, a word.

Text needs a contrast ratio of at least 4.5:1, or 3:1 when it is large. Check both themes, because a grey that works on white may fail on black. Doing this in your [design tokens](/blog/scalable-design-system-tailwind-typescript) means doing it once.

## Testing without a big budget

- **Fake translation.** Replace strings with longer, accented versions, such as "[Šàvé çhàñgéš ~~~~]". Anything still in plain English is hard-coded, and anything cut off is too rigid. No translator needed.
- **Zoom to 400%.** Everything should still be reachable.
- **Unplug the mouse** and complete your most important task.
- **Listen to it.** NVDA is free on Windows and VoiceOver is built into Apple devices. Ten minutes is enough to find the worst problems.
- **Run an automated checker** such as axe. It is quick and catches missing labels and low contrast, but it only finds part of what matters.

Finally, include people who use assistive technology and people who read the language. They will find things in minutes that none of the tools can.

## In short

Build components that make no assumptions about length, direction or input method. Do that in the shared pieces, and each new language and screen size becomes a matter of checking your work instead of redoing it.

## Related reading

- [Arabic and right-to-left support in Next.js](/blog/arabic-rtl-support-nextjs)
- [React Server vs Client Components](/blog/react-server-vs-client-components)

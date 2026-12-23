import type { CSSProperties } from "react";

type CustomProperties = Record<`--${string}`, string | number>;

/** Typed helper for inline CSS custom properties, e.g. `cssVars({ "--delay": "120ms" })`. */
export function cssVars(vars: CustomProperties): CSSProperties {
  return vars as CSSProperties;
}

/** Shorthand for the animation delay custom property used by `.motion-*` classes. */
export function delay(ms: number): CSSProperties {
  return cssVars({ "--delay": `${ms}ms` });
}

"use client";

import type { ComponentProps } from "react";
import { openAssistant } from "@/lib/ask/open";

/** A plain button that opens the floating assistant from anywhere on the site. */
export function OpenAssistantButton(props: Omit<ComponentProps<"button">, "type" | "onClick">) {
  return <button type="button" onClick={openAssistant} {...props} />;
}

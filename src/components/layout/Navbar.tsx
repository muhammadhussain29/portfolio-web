"use client";

import Link from "next/link";
import { ArrowDownToLine, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NAV_ITEMS } from "@/lib/config";
import type { NavKey } from "@/types";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { useScrollState } from "@/hooks/useScrollState";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { SocialIcon } from "@/components/ui/BrandIcons";
import { BrandMark } from "@/components/layout/BrandMark";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { cn } from "@/utils/cn";
import { delay } from "@/utils/style";

const SECTION_TO_KEY = new Map(
  NAV_ITEMS.flatMap((item) => (item.sectionId ? [[item.sectionId, item.key] as const] : [])),
);

/**
 * Landing-page scroll-spy: highlights the nav item whose section crosses the
 * middle of the viewport. Disabled on other pages, where ids such as article
 * headings must not be mistaken for landing sections.
 */
function useActiveSection(enabled: boolean): NavKey | null {
  const [active, setActive] = useState<NavKey | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const sections = [...SECTION_TO_KEY.keys()].map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = SECTION_TO_KEY.get(entry.target.id);
          if (entry.isIntersecting && key) setActive(key);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [enabled]);

  return active;
}

interface NavbarProps {
  /** Nav item for the current page. Omit on the landing page to use scroll-spy. */
  active?: NavKey;
}

export function Navbar({ active: pageActive }: NavbarProps = {}) {
  const [open, setOpen] = useState(false);
  const { scrolled, hidden } = useScrollState();
  const spyActive = useActiveSection(pageActive === undefined);
  const active = pageActive ?? spyActive;

  // Close the mobile menu on Escape or when the viewport grows to desktop.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (desktop.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isHidden = hidden && !open;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-5 sm:pt-4",
        isHidden && "-translate-y-[120%]",
      )}
    >
      <nav
        aria-label="Primary"
        className={cn(
          "relative flex w-full max-w-6xl items-center justify-between gap-3 rounded-2xl border px-3 py-2 transition-[background-color,border-color,box-shadow,max-width] duration-500 sm:px-4",
          scrolled || open
            ? "border-border bg-background/75 card-shadow backdrop-blur-xl backdrop-saturate-150 lg:max-w-[58rem]"
            : "border-transparent bg-transparent",
        )}
      >
        <Link
          href="/#home"
          className="group flex items-center gap-2.5 rounded-lg"
          onClick={() => setOpen(false)}
        >
          <BrandMark />
          {/* Name comes from content (no aria-label), so it always matches the visible text. */}
          <span className="sr-only text-sm font-semibold tracking-tight text-foreground xl:not-sr-only">
            {PROFILE.name}
          </span>
          <span className="sr-only">, home</span>
        </Link>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isActive ? (pageActive ? "page" : "true") : undefined}
                  className={cn(
                    "relative rounded-full px-3 py-1.5 text-[0.84rem] font-medium transition-colors duration-300",
                    isActive ? "text-foreground" : "text-muted hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 -z-10 rounded-full bg-surface-muted ring-1 ring-border transition-[opacity,transform] duration-300",
                      isActive ? "scale-100 opacity-100" : "scale-90 opacity-0",
                    )}
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="hidden sm:contents">
            <a
              href={PROFILE.resumePath}
              download={PROFILE.resumeFileName}
              className={buttonClasses("primary", "sm")}
            >
              <ArrowDownToLine aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-y-0.5" />
              Resume
            </a>
          </span>
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-surface/70 text-foreground transition-colors hover:bg-surface-muted lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden className="size-4" /> : <Menu aria-hidden className="size-4" />}
          </button>
        </div>

        {/* Mobile menu */}
        <div
          id="mobile-menu"
          hidden={!open}
          className="absolute inset-x-0 top-[calc(100%+0.5rem)] max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-border bg-background p-2 card-shadow lg:hidden"
        >
          <ul className="flex flex-col">
            {NAV_ITEMS.map((item, index) => {
              const isActive = active === item.key;
              return (
                <li key={item.key} className="motion-line" style={delay(index * 40)}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive ? (pageActive ? "page" : "true") : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors",
                      isActive ? "bg-surface-muted text-foreground" : "text-muted-foreground hover:bg-surface-muted",
                    )}
                  >
                    {item.label}
                    {isActive ? <span aria-hidden className="size-1.5 rounded-full bg-accent" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-border px-2 pt-3 pb-1">
            <div className="flex items-center gap-1">
              {SOCIAL_LINKS.map((link) => (
                <a
                  key={link.platform}
                  href={link.href}
                  aria-label={link.label}
                  {...(link.platform === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <SocialIcon platform={link.platform} className="size-[1.05rem]" />
                </a>
              ))}
            </div>
            <a
              href={PROFILE.resumePath}
              download={PROFILE.resumeFileName}
              onClick={() => setOpen(false)}
              className={buttonClasses("primary", "sm")}
            >
              <ArrowDownToLine aria-hidden className="size-4" />
              Resume
            </a>
          </div>
        </div>
      </nav>
    </header>
  );
}

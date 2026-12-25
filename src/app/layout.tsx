import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { ChatWidget } from "@/components/assistant/ChatWidget";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { GamesLauncher } from "@/components/games/GamesLauncher";
import { IS_SITE_URL_CONFIGURED, SITE_CONFIG, SITE_URL } from "@/lib/config";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_CONFIG.title,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  applicationName: SITE_CONFIG.name,
  keywords: SITE_CONFIG.keywords,
  authors: [{ name: PROFILE.name, url: SOCIAL_LINKS[0]?.href }],
  creator: PROFILE.name,
  // Canonical / og:url are only emitted once a real domain is configured.
  alternates: {
    ...(IS_SITE_URL_CONFIGURED ? { canonical: "/" } : {}),
    types: { "application/rss+xml": [{ url: "/rss.xml", title: `${SITE_CONFIG.name} — Blog` }] },
  },
  openGraph: {
    type: "profile",
    locale: SITE_CONFIG.locale,
    ...(IS_SITE_URL_CONFIGURED ? { url: "/" } : {}),
    siteName: SITE_CONFIG.name,
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    firstName: "Muhammad",
    lastName: "Hussain",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#08080a" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      // Lets the router switch smooth scrolling off while it changes pages. Without it
      // a new page opens at the old scroll position and then glides to the top.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <head>
        {/* Resolves the theme before first paint — see src/lib/theme.ts */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body id="top" className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main"
          className="sr-only z-[100] rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </a>
        {children}
        {/*
          Floating controls, mounted once so they survive navigation. Layers: buttons
          and games panel 40, navbar 50, chat panel 70, skip link 100.
        */}
        {/* All three read the pathname, which isn't known while prerendering unlisted slugs. */}
        <Suspense fallback={null}>
          <GamesLauncher />
          <ChatWidget />
          <VisitTracker />
        </Suspense>
      </body>
    </html>
  );
}

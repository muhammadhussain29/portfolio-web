import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Accent } from "@/components/ui/SectionHeading";
import { RbacPlayground } from "@/components/rbac/RbacPlayground";
import { RBAC_CONCEPTS } from "@/data/rbac";
import { pageMetadata } from "@/lib/seo";

const DESCRIPTION =
  "An interactive role-based access control demo: edit eight roles or create your own, and watch a mock admin console enforce every permission you change.";

export const metadata = pageMetadata({
  title: "RBAC Playground",
  description: DESCRIPTION,
  path: "/rbac-playground",
  keywords: ["RBAC", "role-based access control", "permission matrix", "custom roles", "IAM", "access control demo"],
});

export default function RbacPlaygroundPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        <PageHero
          titleId="rbac-title"
          breadcrumbs={[
            { name: "Home", path: "/" },
            { name: "RBAC Playground", path: "/rbac-playground" },
          ]}
          kicker={<Badge tone="accent">Interactive demo</Badge>}
          title={
            <>
              Access control you can <Accent>poke at.</Accent>
            </>
          }
          description="Pick a role, change what it can do, and use the console as that role. Every menu item, button and table action follows the policy you just edited. Turn off UI checks to see why the server must always have the final say."
          className="pb-10 sm:pb-12"
        />

        {/* Wider than the reading column: the editor and console sit side by side. */}
        <div className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
          <RbacPlayground />
          <p className="mt-4 text-xs text-muted">
            All people, companies and amounts are fictional. The demo runs entirely in your browser, sends nothing and starts fresh when you reload.
          </p>
        </div>

        <section aria-labelledby="rbac-concepts-title" className="border-t border-border bg-surface-muted/40 py-16 sm:py-20">
          <Container>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16">
              <div>
                <h2 id="rbac-concepts-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  What the demo shows
                </h2>
                <p className="mt-4 max-w-sm leading-relaxed text-muted">
                  Permission-aware dashboards, RBAC modules, SSO and MFA are what I build day to day as a Junior Software
                  Engineer. These are the rules I work by.
                </p>
                <div className="mt-6 flex flex-col items-start gap-2.5 text-sm">
                  <Link
                    href="/blog/rbac-roles-permissions-permission-matrices"
                    className="group inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
                  >
                    Read: designing roles and permission matrices
                    <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/blog/understanding-iam-rbac-sso-mfa"
                    className="group inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
                  >
                    Read: IAM, RBAC, SSO and MFA explained
                    <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/services#authentication-access-control"
                    className="group inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
                  >
                    Authentication and access control services
                    <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {RBAC_CONCEPTS.map((concept) => (
                  <li key={concept.title} className="rounded-2xl border border-border bg-surface p-5">
                    <h3 className="font-semibold text-foreground">{concept.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{concept.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}

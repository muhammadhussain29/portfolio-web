import Link from "next/link";
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Briefcase, Clock, MapPin } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/layout/PageHero";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { ContactForm } from "@/components/contact/ContactForm";
import { Container } from "@/components/ui/Container";
import { Accent } from "@/components/ui/SectionHeading";
import { AvailabilityBadge } from "@/components/ui/AvailabilityBadge";
import { CopyButton } from "@/components/ui/CopyButton";
import { SocialIcon } from "@/components/ui/BrandIcons";
import { JsonLd } from "@/components/seo/JsonLd";
import { AVAILABILITY } from "@/data/availability";
import { PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { PERSON_ID, absoluteUrl, jsonLdGraph, pageMetadata, personSchema } from "@/lib/seo";
import { delay } from "@/utils/style";

const DESCRIPTION =
  "Contact Muhammad Hussain, a software developer working with Next.js, React and TypeScript, about roles, collaborations or web application projects.";

export const metadata = pageMetadata({ title: "Contact", description: DESCRIPTION, path: "/contact" });

const NEXT_STEPS = [
  {
    title: "Your message reaches my inbox",
    description: "It arrives as an email with your address set as the reply-to, so I can answer you directly.",
  },
  {
    title: "I reply from my personal email",
    description: "With questions about scope or a suggestion for the next step, such as a short call.",
  },
  {
    title: "We decide together",
    description: "If it's a good fit, you get a written scope. If it isn't, I'll say so plainly.",
  },
];

export default function ContactPage() {
  const profiles = SOCIAL_LINKS.filter((link) => link.platform !== "email");

  return (
    <>
      <Navbar active="contact" />
      <main id="main" className="flex-1">
        <PageHero
          titleId="contact-title"
          breadcrumbs={[
            { name: "Home", path: "/" },
            { name: "Contact", path: "/contact" },
          ]}
          kicker={<AvailabilityBadge />}
          title={
            <>
              Tell me what you&apos;re <Accent>building.</Accent>
            </>
          }
          description="Hiring for a role, planning a product or looking for a collaborator? Send a message with the form, or reach me directly by email or LinkedIn."
          className="pb-10 sm:pb-12"
        />

        <Container className="pb-20 sm:pb-28">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)] lg:gap-8">
            {/* Direct channels */}
            <aside aria-label="Direct contact details" className="motion-rise flex flex-col gap-4 lg:order-1" style={delay(300)}>
              <div className="rounded-3xl border border-border bg-surface p-6 card-shadow">
                <h2 className="text-sm font-semibold text-foreground">Email</h2>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="mt-2 block [overflow-wrap:anywhere] text-lg font-semibold tracking-tight text-foreground underline-offset-4 transition-colors hover:text-accent hover:underline"
                >
                  {PROFILE.email}
                </a>
                <div className="mt-4 flex items-center gap-2">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    Write an email
                    <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                  <CopyButton value={PROFILE.email} label="Copy email address" />
                </div>
              </div>

              <ul className="flex flex-col gap-3" aria-label="Profiles">
                {profiles.map((link) => (
                  <li key={link.platform}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-4 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong"
                    >
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted text-foreground transition-colors duration-300 group-hover:bg-foreground group-hover:text-background">
                        <SocialIcon platform={link.platform} className="size-[1.1rem]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-foreground">{link.label}</span>
                        <span className="block truncate text-sm text-muted">{link.handle}</span>
                      </span>
                      <ArrowUpRight
                        aria-hidden
                        className="size-4 shrink-0 text-muted transition-[transform,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                      />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href={PROFILE.resumePath}
                    download={PROFILE.resumeFileName}
                    className="group flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-4 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong"
                  >
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted text-foreground transition-colors duration-300 group-hover:bg-foreground group-hover:text-background">
                      <ArrowDownToLine aria-hidden className="size-[1.1rem]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-foreground">Resume</span>
                      <span className="block truncate text-sm text-muted">PDF download</span>
                    </span>
                  </a>
                </li>
              </ul>

              <dl className="grid gap-4 rounded-3xl border border-border bg-surface-muted/50 p-6 text-sm">
                <div className="flex gap-3">
                  <dt className="sr-only">Current role</dt>
                  <Briefcase aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                  <dd className="text-muted-foreground">
                    {PROFILE.currentTitle} at {PROFILE.currentCompany}
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="sr-only">Location</dt>
                  <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                  <dd className="text-muted-foreground">
                    {PROFILE.location}. {PROFILE.relocation}.
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="sr-only">Time zone</dt>
                  <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                  <dd className="text-muted-foreground">{AVAILABILITY.timezone}</dd>
                </div>
              </dl>
            </aside>

            {/* Form */}
            <section
              aria-labelledby="contact-form-title"
              className="motion-rise rounded-3xl border border-border bg-surface p-6 card-shadow sm:p-8 lg:order-2 lg:p-10"
              style={delay(220)}
            >
              <h2 id="contact-form-title" className="text-2xl font-semibold tracking-tight text-foreground">
                Send a message
              </h2>
              <div className="mt-2">
                <ContactForm fallbackEmail={PROFILE.email} />
              </div>
            </section>
          </div>
        </Container>

        {/* After sending — a real sequence, so it is numbered */}
        <section aria-labelledby="next-steps-title" className="border-t border-border bg-surface-muted/40 py-20 sm:py-24">
          <Container>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16">
              <div>
                <h2 id="next-steps-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  What happens next
                </h2>
                <p className="mt-4 max-w-sm leading-relaxed text-muted">
                  Not sure what to write? Look through the{" "}
                  <Link href="/services" className="font-medium text-foreground underline underline-offset-4 hover:text-accent">
                    services
                  </Link>{" "}
                  or the{" "}
                  <Link href="/projects" className="font-medium text-foreground underline underline-offset-4 hover:text-accent">
                    projects
                  </Link>{" "}
                  for examples of the work I do.
                </p>
              </div>
              <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {NEXT_STEPS.map((step, index) => (
                  <li key={step.title} className="rounded-3xl border border-border bg-surface p-6">
                    <span className="font-mono text-sm text-accent">{index + 1}</span>
                    <h3 className="mt-3 font-semibold tracking-tight text-foreground">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-14 flex justify-center">
              <Link
                href="/services"
                className="group inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline"
              >
                See how I work on projects
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
      <ScrollAnimations />
      <JsonLd
        data={jsonLdGraph(
          {
            "@type": "ContactPage",
            "@id": absoluteUrl("/contact#page"),
            url: absoluteUrl("/contact"),
            name: "Contact Muhammad Hussain",
            description: DESCRIPTION,
            mainEntity: { "@id": PERSON_ID },
          },
          personSchema(),
        )}
      />
    </>
  );
}

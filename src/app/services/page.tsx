import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/layout/PageHero";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { Container } from "@/components/ui/Container";
import { Accent } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { AvailabilityBadge } from "@/components/ui/AvailabilityBadge";
import { ServiceIcon } from "@/components/services/ServiceIcon";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { EXPECTATIONS, SERVICE_FAQS, SERVICES, SERVICES_PRICING, WORKFLOW } from "@/data/services";
import { EXPERIENCE } from "@/data/experience";
import { PROFILE } from "@/data/profile";
import { FEATURED_PROJECTS, TOTAL_PROJECT_COUNT, getProject, toSummary } from "@/data/projects";
import { PERSON_ID, absoluteUrl, jsonLdGraph, pageMetadata, personSchema } from "@/lib/seo";

const DESCRIPTION =
  "Web development by Muhammad Hussain: Next.js and React frontends, full-stack apps, SaaS dashboards, authentication and RBAC, API integrations and UI from Figma.";

export const metadata = pageMetadata({
  title: "Services",
  description: DESCRIPTION,
  path: "/services",
  keywords: ["Next.js developer", "React developer", "SaaS dashboard development", "RBAC", "Keycloak", "Figma to code"],
});

/** Evidence-backed reasons — each line maps to the CV, LinkedIn or the projects archive. */
const REASONS = [
  {
    title: "Enterprise work, every day",
    description:
      "In my current role I build user management, RBAC and permission modules and work on SSO, MFA and Keycloak authentication workflows.",
  },
  {
    title: "Both sides of the stack",
    description:
      "At The Byte Pulse I built SaaS platforms, dashboards and REST APIs with Next.js, Node.js, Express and MongoDB, moving from intern to developer on performance.",
  },
  {
    title: "Design-aware development",
    description:
      "I prototype flows in Figma and translate designs into responsive, accessible components, documented in Storybook where teams use it.",
  },
  {
    title: "Work you can inspect",
    description: `${TOTAL_PROJECT_COUNT} documented projects with written case studies, including honest notes on what is and isn't finished.`,
  },
];

export default function ServicesPage() {
  const companies = new Set(EXPERIENCE.map((entry) => entry.company));

  return (
    <>
      <Navbar active="services" />
      <main id="main" className="flex-1">
        <PageHero
          titleId="services-title"
          breadcrumbs={[
            { name: "Home", path: "/" },
            { name: "Services", path: "/services" },
          ]}
          kicker={<AvailabilityBadge />}
          title={
            <>
              Web applications people can <Accent>rely on.</Accent>
            </>
          }
          description="I build Next.js and React applications for teams and founders: dashboards and SaaS products, authentication and access control, API integrations, and interfaces implemented faithfully from design."
        >
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/contact" size="lg">
              Discuss a project
              <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
            </ButtonLink>
            <ButtonLink href="/projects" size="lg" variant="secondary">
              See the projects
            </ButtonLink>
          </div>
        </PageHero>

        {/* Overview */}
        <section aria-labelledby="overview-title" className="pb-16 sm:pb-20">
          <Container>
            <h2 id="overview-title" className="sr-only">
              Services overview
            </h2>
            <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((service) => (
                <li key={service.slug} className="bg-surface">
                  <a
                    href={`#${service.slug}`}
                    className="group flex h-full flex-col gap-3 p-6 transition-colors duration-300 hover:bg-surface-muted/60"
                  >
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <ServiceIcon icon={service.icon} className="size-5" />
                    </span>
                    <span className="font-semibold tracking-tight text-foreground">{service.shortTitle}</span>
                    <span className="text-sm leading-relaxed text-muted">{service.summary}</span>
                    <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                      Details
                      <ArrowRight aria-hidden className="size-3.5 rotate-90 transition-transform duration-300 group-hover:translate-y-0.5" />
                    </span>
                  </a>
                </li>
              ))}
              <li className="flex flex-col justify-between gap-4 bg-foreground p-6 text-background">
                <p className="text-sm leading-relaxed opacity-80">
                  Something that doesn&apos;t fit a box? Describe it and I&apos;ll tell you honestly whether I&apos;m the right person.
                </p>
                <Link
                  href="/contact"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
                >
                  Ask about your project
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </li>
            </ul>
          </Container>
        </section>

        {/* Detailed services */}
        <section aria-labelledby="details-title" className="border-t border-border py-20 sm:py-28">
          <Container>
            <div className="max-w-2xl">
              <h2 id="details-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                What each service includes
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-muted">
                Every service below is backed by work you can check: projects with case studies and roles on my CV.
              </p>
            </div>

            <div className="mt-14 divide-y divide-border border-y border-border">
              {SERVICES.map((service) => {
                const projects = service.evidence.projects
                  .map((slug) => getProject(slug))
                  .filter((project) => project !== undefined);
                const roles = service.evidence.experience.filter((company) => companies.has(company));

                return (
                  <article
                    key={service.slug}
                    id={service.slug}
                    aria-labelledby={`${service.slug}-title`}
                    className="grid scroll-mt-28 grid-cols-1 gap-8 py-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] lg:gap-16"
                  >
                    <div>
                      <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-border bg-surface text-foreground">
                        <ServiceIcon icon={service.icon} className="size-5" />
                      </span>
                      <h3
                        id={`${service.slug}-title`}
                        className="mt-5 text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-[1.75rem]"
                      >
                        {service.title}
                      </h3>
                      <p className="mt-3 leading-relaxed text-muted">{service.description}</p>
                      <p className="mt-5 text-sm text-muted">
                        <span className="font-medium text-foreground">
                          {service.pricing?.label ?? SERVICES_PRICING.label}
                        </span>
                        {service.pricing?.note ? ` — ${service.pricing.note}` : null}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <h4 className="text-sm font-semibold text-foreground">What you get</h4>
                        <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {service.deliverables.map((item) => (
                            <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-2" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-foreground">Technologies</h4>
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {service.technologies.map((tech) => (
                            <li key={tech}>
                              <Badge>{tech}</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-foreground">Relevant work</h4>
                        <ul className="mt-3 space-y-2 text-sm">
                          {projects.map((project) => (
                            <li key={project.slug}>
                              <Link
                                href={`/projects/${project.slug}`}
                                className="group inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
                              >
                                {project.name} case study
                                <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                              </Link>
                            </li>
                          ))}
                          {service.evidence.demos?.map((demo) => (
                            <li key={demo.href}>
                              <Link
                                href={demo.href}
                                className="group inline-flex items-center gap-1.5 font-medium text-accent underline-offset-4 hover:underline"
                              >
                                {demo.label}
                                <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                              </Link>
                            </li>
                          ))}
                          {roles.length > 0 ? (
                            <li className="text-muted">
                              Professional experience at {roles.join(" and ")}
                            </li>
                          ) : null}
                        </ul>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </Container>
        </section>

        {/* Workflow — the page's one bold element */}
        <section aria-labelledby="workflow-title" className="relative overflow-hidden bg-surface-muted/40 py-20 sm:py-28">
          <Container>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)] lg:gap-20">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <h2 id="workflow-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  How a project runs
                </h2>
                <p className="mt-4 max-w-sm leading-relaxed text-muted">
                  Six steps, in order. Small, reviewable increments mean you see progress early and can change
                  direction cheaply.
                </p>
                <div className="mt-8 rounded-3xl border border-border bg-surface p-6">
                  <h3 className="text-sm font-semibold text-foreground">What you can expect throughout</h3>
                  <ul className="mt-4 space-y-3">
                    {EXPECTATIONS.map((item) => (
                      <li key={item.title} className="flex gap-2.5 text-sm leading-relaxed">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-2" />
                        <span>
                          <span className="font-medium text-foreground">{item.title}.</span>{" "}
                          <span className="text-muted">{item.description}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <ol className="relative">
                <span aria-hidden className="absolute top-3 bottom-3 left-[1.35rem] w-px bg-border sm:left-[1.85rem]" />
                <span
                  aria-hidden
                  data-draw
                  className="absolute top-3 bottom-3 left-[1.35rem] w-px origin-top bg-accent sm:left-[1.85rem]"
                />
                {WORKFLOW.map((step, index) => (
                  <li key={step.title} data-reveal className="relative flex gap-6 pb-12 last:pb-0 sm:gap-8">
                    <span
                      aria-hidden
                      className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-background font-display text-2xl text-accent italic sm:size-[3.75rem] sm:text-[2rem]"
                    >
                      {index + 1}
                    </span>
                    <div className="pt-1.5 sm:pt-3">
                      <h3 className="text-xl font-semibold tracking-tight text-foreground">
                        <span className="sr-only">Step {index + 1}: </span>
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-xl leading-relaxed text-muted">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Container>
        </section>

        {/* Why */}
        <section aria-labelledby="why-title" className="py-20 sm:py-28">
          <Container>
            <h2 id="why-title" className="max-w-xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Why work with me
            </h2>
            <div className="mt-12 grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
              {REASONS.map((reason) => (
                <div key={reason.title} className="border-t border-border pt-6">
                  <h3 className="text-lg font-semibold tracking-tight text-foreground">{reason.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{reason.description}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Selected work */}
        <section aria-labelledby="work-title" className="border-t border-border bg-surface-muted/40 py-20 sm:py-28">
          <Container>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <h2 id="work-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Project examples
                </h2>
                <p className="mt-4 leading-relaxed text-muted">
                  Three case studies that cover most of the services above.
                </p>
              </div>
              <ButtonLink href="/projects" variant="secondary">
                All {TOTAL_PROJECT_COUNT} projects
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
              </ButtonLink>
            </div>
            <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {FEATURED_PROJECTS.map((project) => (
                <li key={project.slug}>
                  <ProjectCard project={toSummary(project)} />
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-title" className="py-20 sm:py-28">
          <Container>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)] lg:gap-20">
              <div>
                <h2 id="faq-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Questions
                </h2>
                <p className="mt-4 max-w-sm leading-relaxed text-muted">
                  Something not covered here?{" "}
                  <Link href="/contact" className="font-medium text-foreground underline underline-offset-4 hover:text-accent">
                    Ask me directly
                  </Link>
                  .
                </p>
              </div>
              <div className="divide-y divide-border border-y border-border">
                {SERVICE_FAQS.map((faq) => (
                  <details key={faq.question} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left font-medium text-foreground transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
                      {faq.question}
                      <Plus
                        aria-hidden
                        className="size-5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-45"
                      />
                    </summary>
                    <p className="max-w-2xl pb-6 leading-relaxed text-muted">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </Container>
        </section>

        {/* CTA */}
        <section aria-labelledby="services-cta-title" className="pb-20 sm:pb-28">
          <Container>
            <div
              data-reveal
              className="relative overflow-hidden rounded-3xl border border-border bg-foreground px-6 py-12 text-background sm:px-12 sm:py-14"
            >
              <div aria-hidden className="glow absolute -right-20 -bottom-24 h-72 w-[30rem] opacity-70" />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <h2 id="services-cta-title" className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
                    Have a project in mind?
                  </h2>
                  <p className="mt-3 leading-relaxed opacity-70">
                    Share what you&apos;re building and your timeline. You&apos;ll get questions or a clear next step in
                    reply.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href="/contact" size="lg" variant="inverse">
                    Start a conversation
                    <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
                  </ButtonLink>
                  <ButtonLink
                    href={`mailto:${PROFILE.email}`}
                    size="lg"
                    variant="ghost"
                    className="text-background/80 hover:bg-background/10 hover:text-background"
                  >
                    Email me
                    <ArrowUpRight aria-hidden className="size-4" />
                  </ButtonLink>
                </div>
              </div>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
      <ScrollAnimations />
      <JsonLd
        data={jsonLdGraph(
          personSchema(),
          ...SERVICES.map((service) => ({
            "@type": "Service",
            "@id": absoluteUrl(`/services#${service.slug}`),
            name: service.title,
            description: service.description,
            serviceType: service.shortTitle,
            provider: { "@id": PERSON_ID },
            url: absoluteUrl(`/services#${service.slug}`),
          })),
          {
            "@type": "FAQPage",
            "@id": absoluteUrl("/services#faq"),
            mainEntity: SERVICE_FAQS.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          },
        )}
      />
    </>
  );
}

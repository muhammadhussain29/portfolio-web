"use client";

import { AlertCircle, ArrowRight, Check, Copy, LoaderCircle, Mail, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TurnstileWidget } from "@/components/contact/TurnstileWidget";
import { useMounted } from "@/hooks/useMounted";
import {
  BUDGET_OPTIONS,
  CONTACT_LIMITS,
  HONEYPOT_FIELD,
  INQUIRY_OPTIONS,
  TIMELINE_OPTIONS,
} from "@/data/contact";
import { validateField, type ContactField, type FieldErrors } from "@/lib/contact/validate";
import { cn } from "@/utils/cn";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Status = "idle" | "submitting" | "success" | "error";

interface Values {
  name: string;
  email: string;
  subject: string;
  message: string;
  inquiry: string;
  budget: string;
  timeline: string;
  trap: string;
}

const EMPTY: Values = {
  name: "",
  email: "",
  subject: "",
  message: "",
  inquiry: "",
  budget: "",
  timeline: "",
  trap: "",
};

const VALIDATED_FIELDS: ContactField[] = ["name", "email", "inquiry", "subject", "message"];

const FIELD_LABELS: Record<ContactField, string> = {
  name: "Name",
  email: "Email",
  inquiry: "What it's about",
  subject: "Subject",
  message: "Message",
};

interface ServerError {
  message: string;
  /** "not_configured" | "send_failed" | other — drives the fallback actions. */
  code?: string;
}

interface ContactFormProps {
  /** Recipient for the mailto fallback (public profile email). */
  fallbackEmail: string;
}

export function ContactForm({ fallbackEmail }: ContactFormProps) {
  const formId = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState<ServerError | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [sentTo, setSentTo] = useState<{ name: string; email: string } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  /** performance.now() when the form became interactive (monotonic, skew-free). */
  const startedAt = useRef(0);
  const hydrated = useMounted();
  const rootRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const fieldRefs = useRef<Partial<Record<ContactField, HTMLElement | null>>>({});

  // The time-trap clock starts when the form becomes interactive.
  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const isProject = INQUIRY_OPTIONS.find((option) => option.value === values.inquiry)?.project ?? false;

  const update = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (status === "error") setStatus("idle");
    if (field in FIELD_LABELS && touched[field as ContactField]) {
      setErrors((current) => ({ ...current, [field]: validateField(field as ContactField, value) }));
    }
  };

  const blur = (field: ContactField) => {
    setTouched((current) => ({ ...current, [field]: true }));
    setErrors((current) => ({ ...current, [field]: validateField(field, values[field]) }));
  };

  const validateAll = (): FieldErrors => {
    const next: FieldErrors = {};
    for (const field of VALIDATED_FIELDS) {
      const message = validateField(field, values[field]);
      if (message) next[field] = message;
    }
    return next;
  };

  const onTurnstileToken = useCallback((token: string | null) => {
    setTurnstileToken(token);
    if (token) setTurnstileFailed(false);
  }, []);
  const onTurnstileError = useCallback(() => setTurnstileFailed(true), []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "submitting") return;

    const nextErrors = validateAll();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setTouched(Object.fromEntries(VALIDATED_FIELDS.map((field) => [field, true])));
      setShowSummary(true);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setShowSummary(false);

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setStatus("error");
      setServerError({ message: "Complete the verification check below, then send again." });
      return;
    }

    setStatus("submitting");
    setServerError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          subject: values.subject,
          message: values.message,
          inquiry: values.inquiry,
          ...(isProject && values.budget ? { budget: values.budget } : {}),
          ...(isProject && values.timeline ? { timeline: values.timeline } : {}),
          elapsedMs: Math.max(0, Math.round(performance.now() - startedAt.current)),
          [HONEYPOT_FIELD]: values.trap,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
        signal: AbortSignal.timeout(20_000),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        code?: string;
        fieldErrors?: Record<string, string>;
      } | null;

      if (response.ok && data?.ok) {
        setSentTo({ name: values.name.trim().split(/\s+/)[0] ?? "", email: values.email.trim() });
        setValues(EMPTY);
        setErrors({});
        setTouched({});
        setTurnstileToken(null); // tokens are single-use
        setStatus("success");
        return;
      }

      if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
        setErrors(data.fieldErrors as FieldErrors);
        setShowSummary(true);
        setStatus("idle");
        requestAnimationFrame(() => summaryRef.current?.focus());
        return;
      }

      setStatus("error");
      setServerError({
        message: data?.error ?? "Your message couldn't be sent. Try again, or email me directly.",
        code: data?.code ?? (response.status === 429 ? "rate_limited" : undefined),
      });
    } catch {
      setStatus("error");
      setServerError({
        message: "The connection failed before your message was sent. Check your connection and try again.",
        code: "network",
      });
    } finally {
      if (TURNSTILE_SITE_KEY) setTurnstileReset((count) => count + 1);
    }
  };

  const resetForm = () => {
    startedAt.current = performance.now();
    setSentTo(null);
    setStatus("idle");
    setServerError(null);
    requestAnimationFrame(() => fieldRefs.current.name?.focus());
  };

  const mailtoHref = `mailto:${fallbackEmail}?subject=${encodeURIComponent(
    values.subject || "Hello Muhammad",
  )}&body=${encodeURIComponent(
    [values.message, "", values.name ? `— ${values.name}` : ""].join("\n").slice(0, 1800),
  )}`;

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(
        [`To: ${fallbackEmail}`, `Subject: ${values.subject}`, "", values.message].join("\n"),
      );
      setCopied(true);
    } catch {
      /* clipboard unavailable — the mailto link remains */
    }
  };

  // Success state: move focus to the heading, then one short reveal. GSAP is
  // loaded only here, so it never weighs on the contact page's first load.
  useEffect(() => {
    if (status !== "success") return;
    successHeadingRef.current?.focus();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let revert: (() => void) | undefined;
    void import("gsap").then(({ default: gsap }) => {
      if (cancelled || !rootRef.current) return;
      const ctx = gsap.context(() => {
        // Opacity (not autoAlpha) keeps the focused heading focusable while it animates.
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from("[data-success-icon]", { scale: 0.4, opacity: 0, duration: 0.6, ease: "back.out(2)" })
          .from("[data-success-line]", { y: 14, opacity: 0, duration: 0.55, stagger: 0.08 }, "-=0.25");
      }, rootRef);
      revert = () => ctx.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, [status]);

  const errorList = VALIDATED_FIELDS.filter((field) => errors[field]);

  return (
    <div ref={rootRef} className="relative">
      {status === "success" && sentTo ? (
        <div className="flex min-h-[32rem] flex-col items-start justify-center px-1 py-10 sm:px-4">
          <span
            data-success-icon
            className="inline-flex size-14 items-center justify-center rounded-2xl bg-accent-2/15 text-accent-2"
          >
            <Check aria-hidden className="size-7" strokeWidth={2.5} />
          </span>
          <h2
            ref={successHeadingRef}
            tabIndex={-1}
            data-success-line
            className="mt-6 text-3xl font-semibold tracking-tight text-foreground focus:outline-none sm:text-4xl"
          >
            Message sent
          </h2>
          <p data-success-line className="mt-3 max-w-md text-pretty leading-relaxed text-muted">
            Thanks{sentTo.name ? `, ${sentTo.name}` : ""}. Your message is in my inbox, and I&apos;ll reply to{" "}
            <span className="font-medium [overflow-wrap:anywhere] text-foreground">{sentTo.email}</span>.
          </p>
          <button
            type="button"
            data-success-line
            onClick={resetForm}
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-muted"
          >
            <RotateCcw aria-hidden className="size-4" />
            Send another message
          </button>
        </div>
      ) : (
        // method="post": without JS, a native submit must never put personal data in the URL.
        <form id={formId} method="post" noValidate onSubmit={handleSubmit} aria-describedby={`${formId}-required`}>
          <p id={`${formId}-required`} className="mb-6 text-sm text-muted">
            All fields are required unless marked optional.
          </p>

          {showSummary && errorList.length > 0 ? (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-400">
                <AlertCircle aria-hidden className="size-4" />
                Fix {errorList.length === 1 ? "this field" : `these ${errorList.length} fields`} to send your message
              </p>
              <ul className="mt-2 space-y-1 pl-6 text-sm">
                {errorList.map((field) => (
                  <li key={field}>
                    <a
                      href={`#${formId}-${field}`}
                      onClick={(event) => {
                        event.preventDefault();
                        fieldRefs.current[field]?.focus();
                      }}
                      className="text-red-700 underline underline-offset-2 hover:no-underline dark:text-red-400"
                    >
                      {FIELD_LABELS[field]}: {errors[field]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id={`${formId}-name`} label="Name" error={touched.name ? errors.name : undefined}>
              {(props) => (
                <input
                  {...props}
                  ref={(element) => {
                    fieldRefs.current.name = element;
                  }}
                  type="text"
                  name="name"
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.name.max}
                  value={values.name}
                  onChange={(event) => update("name", event.target.value)}
                  onBlur={() => blur("name")}
                  className={inputClass}
                />
              )}
            </Field>
            <Field id={`${formId}-email`} label="Email" error={touched.email ? errors.email : undefined}>
              {(props) => (
                <input
                  {...props}
                  ref={(element) => {
                    fieldRefs.current.email = element;
                  }}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  spellCheck={false}
                  maxLength={CONTACT_LIMITS.email.max}
                  value={values.email}
                  onChange={(event) => update("email", event.target.value)}
                  onBlur={() => blur("email")}
                  className={inputClass}
                />
              )}
            </Field>
          </div>

          <fieldset
            className="mt-6"
            aria-describedby={touched.inquiry && errors.inquiry ? `${formId}-inquiry-error` : undefined}
          >
            <legend className="text-sm font-medium text-foreground">What is this about?</legend>
            <div
              ref={(element) => {
                fieldRefs.current.inquiry = element?.querySelector<HTMLInputElement>("input") ?? null;
              }}
              id={`${formId}-inquiry`}
              className="mt-3 flex flex-wrap gap-2"
            >
              {INQUIRY_OPTIONS.map((option) => (
                <label key={option.value} className="relative">
                  <input
                    type="radio"
                    name="inquiry"
                    value={option.value}
                    checked={values.inquiry === option.value}
                    onChange={(event) => {
                      update("inquiry", event.target.value);
                      setTouched((current) => ({ ...current, inquiry: true }));
                      setErrors((current) => ({ ...current, inquiry: undefined }));
                    }}
                    className="peer sr-only"
                  />
                  <span className="inline-flex h-9 cursor-pointer items-center rounded-full border border-border bg-background px-3.5 text-sm font-medium text-muted-foreground transition-[background-color,color,border-color] duration-200 select-none peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-4 peer-focus-visible:ring-accent-soft hover:border-border-strong hover:text-foreground peer-checked:hover:text-background">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
            {touched.inquiry && errors.inquiry ? <ErrorText id={`${formId}-inquiry-error`}>{errors.inquiry}</ErrorText> : null}
          </fieldset>

          {/* Project details — only for project enquiries */}
          <div
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              isProject ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
            )}
            inert={!isProject}
          >
            <div className="overflow-hidden">
              <div className="grid gap-5 pt-6 sm:grid-cols-2">
                <Field id={`${formId}-budget`} label="Budget" optional>
                  {(props) => (
                    <SelectShell>
                      <select
                        {...props}
                        name="budget"
                        value={values.budget}
                        onChange={(event) => update("budget", event.target.value)}
                        className={selectClass}
                      >
                        <option value="">Select a range</option>
                        {BUDGET_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </SelectShell>
                  )}
                </Field>
                <Field id={`${formId}-timeline`} label="Timeline" optional>
                  {(props) => (
                    <SelectShell>
                      <select
                        {...props}
                        name="timeline"
                        value={values.timeline}
                        onChange={(event) => update("timeline", event.target.value)}
                        className={selectClass}
                      >
                        <option value="">Select a timeline</option>
                        {TIMELINE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </SelectShell>
                  )}
                </Field>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <Field id={`${formId}-subject`} label="Subject" error={touched.subject ? errors.subject : undefined}>
              {(props) => (
                <input
                  {...props}
                  ref={(element) => {
                    fieldRefs.current.subject = element;
                  }}
                  type="text"
                  name="subject"
                  maxLength={CONTACT_LIMITS.subject.max}
                  value={values.subject}
                  onChange={(event) => update("subject", event.target.value)}
                  onBlur={() => blur("subject")}
                  className={inputClass}
                />
              )}
            </Field>
          </div>

          <div className="mt-6">
            <Field
              id={`${formId}-message`}
              label="Message"
              hint="What you're building, where it stands and anything I should read first."
              error={touched.message ? errors.message : undefined}
              aside={
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    values.message.length > CONTACT_LIMITS.message.max ? "text-red-600 dark:text-red-400" : "text-muted",
                  )}
                  aria-hidden
                >
                  {values.message.length.toLocaleString("en-US")}/{CONTACT_LIMITS.message.max.toLocaleString("en-US")}
                </span>
              }
            >
              {(props) => (
                <textarea
                  {...props}
                  ref={(element) => {
                    fieldRefs.current.message = element;
                  }}
                  name="message"
                  rows={7}
                  maxLength={CONTACT_LIMITS.message.max + 200}
                  value={values.message}
                  onChange={(event) => update("message", event.target.value)}
                  onBlur={() => blur("message")}
                  className={cn(inputClass, "h-auto min-h-44 resize-y py-3 leading-relaxed")}
                />
              )}
            </Field>
          </div>

          {/* Honeypot: hidden from people, assistive tech and autofill; bots tend to fill it. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Leave this field empty
              <input
                type="text"
                name={HONEYPOT_FIELD}
                tabIndex={-1}
                autoComplete="off"
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
                value={values.trap}
                onChange={(event) => update("trap", event.target.value)}
              />
            </label>
          </div>

          {TURNSTILE_SITE_KEY ? (
            <div className="mt-6">
              <TurnstileWidget
                siteKey={TURNSTILE_SITE_KEY}
                resetKey={turnstileReset}
                onToken={onTurnstileToken}
                onError={onTurnstileError}
              />
              {turnstileFailed ? (
                <ErrorText>The verification check couldn&apos;t load. Refresh the page, or email me directly.</ErrorText>
              ) : null}
            </div>
          ) : null}

          {status === "error" && serverError ? (
            <div role="alert" className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 sm:p-5">
              <p className="flex items-start gap-2 text-sm font-medium text-red-700 dark:text-red-400">
                <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
                {serverError.message}
              </p>
              {serverError.code === "not_configured" || serverError.code === "send_failed" || serverError.code === "network" || serverError.code === "rate_limited" ? (
                <div className="mt-4 flex flex-wrap gap-2 pl-6">
                  <a
                    href={mailtoHref}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <Mail aria-hidden className="size-4" />
                    Open in email app
                  </a>
                  <button
                    type="button"
                    onClick={copyMessage}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:border-border-strong"
                  >
                    {copied ? <Check aria-hidden className="size-4 text-accent-2" /> : <Copy aria-hidden className="size-4" />}
                    {copied ? "Message copied" : "Copy message"}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="mt-8 flex flex-col-reverse items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xs text-xs leading-relaxed text-muted">
              Your details are used only to reply to your message.
            </p>
            <button
              type="submit"
              disabled={!hydrated}
              aria-disabled={status === "submitting"}
              className="group/button inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[0.95rem] font-medium text-background shadow-[0_8px_24px_-12px_rgb(var(--shadow-color)/0.5)] transition-[background-color,color,transform] duration-300 hover:bg-accent hover:text-accent-foreground active:scale-[0.97] aria-disabled:cursor-progress aria-disabled:opacity-80 disabled:cursor-wait disabled:opacity-60"
            >
              {status === "submitting" ? (
                <>
                  <LoaderCircle aria-hidden className="size-4 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  Send message
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/button:translate-x-1" />
                </>
              )}
            </button>
          </div>
          <p aria-live="polite" className="sr-only">
            {status === "submitting" ? "Sending your message…" : ""}
          </p>
        </form>
      )}
    </div>
  );
}

const inputClass =
  "block h-12 w-full rounded-xl border border-border bg-background px-4 text-[0.95rem] text-foreground placeholder:text-muted transition-[border-color,box-shadow] duration-200 hover:border-border-strong focus:border-accent/60 focus:ring-4 focus:ring-accent-soft focus:outline-none aria-[invalid=true]:border-red-500/60 aria-[invalid=true]:focus:ring-red-500/15";

const selectClass = cn(inputClass, "cursor-pointer appearance-none pr-10");

function SelectShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

interface ControlProps {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-required"?: boolean;
}

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  aside?: ReactNode;
  children: (props: ControlProps) => ReactNode;
}

function Field({ id, label, hint, error, optional, aside, children }: FieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
          {optional ? <span className="ml-1.5 font-normal text-muted">(optional)</span> : null}
        </label>
        {aside}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      <div className="mt-2">
        {children({
          id,
          ...(error ? { "aria-invalid": true } : {}),
          ...(describedBy ? { "aria-describedby": describedBy } : {}),
          ...(optional ? {} : { "aria-required": true }),
        })}
      </div>
      {error ? <ErrorText id={`${id}-error`}>{error}</ErrorText> : null}
    </div>
  );
}

function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm text-red-700 dark:text-red-400">
      <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      {children}
    </p>
  );
}

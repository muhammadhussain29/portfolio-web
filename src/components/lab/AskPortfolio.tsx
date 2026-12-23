"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUp, Cpu, RotateCcw } from "lucide-react";
import { createAnswerer, MAX_QUERY_LENGTH, SUGGESTED_QUESTIONS } from "@/lib/ask/engine";
import type { Answer, AnswerBlock, KbLink, KnowledgeBase } from "@/lib/ask/types";
import { cn } from "@/utils/cn";

type Message = { id: number; role: "user"; text: string } | { id: number; role: "assistant"; answer: Answer };

const CONFIDENCE_LABEL: Record<Answer["trace"]["confidence"], string> = {
  high: "Direct match",
  medium: "Partial match",
  low: "Weak match",
  none: "No match",
};

/** Internal links use client navigation; mailto and external links don't. */
function SmartLink({ link, className }: { link: KbLink; className?: string }) {
  const external = /^https?:/.test(link.href);
  if (link.href.startsWith("/") && !link.href.endsWith(".pdf")) {
    return (
      <Link href={link.href} className={className}>
        {link.label}
      </Link>
    );
  }
  return (
    <a
      href={link.href}
      className={className}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {link.label}
    </a>
  );
}

function Blocks({ blocks }: { blocks: AnswerBlock[] }) {
  return (
    <div className="grid gap-2.5">
      {blocks.map((block, index) => {
        if (block.type === "text") {
          return (
            <p key={index} className="leading-relaxed text-foreground">
              {block.text}
            </p>
          );
        }
        if (block.type === "note") {
          return (
            <p key={index} className="border-l-2 border-border-strong pl-3 text-xs leading-relaxed text-muted">
              {block.text}
            </p>
          );
        }
        return (
          <ul key={index} className="grid gap-1.5">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-2 leading-relaxed">
                <span aria-hidden className="mt-2.5 size-1 shrink-0 rounded-full bg-accent" />
                <span className="min-w-0">
                  {item.href ? (
                    <SmartLink
                      link={{ label: item.title, href: item.href }}
                      className="font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:text-accent hover:decoration-accent"
                    />
                  ) : (
                    <span className="font-medium text-foreground">{item.title}</span>
                  )}
                  {item.detail ? <span className="text-muted">: {item.detail}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

/** The visible reasoning: what matched and how strongly. */
function TraceView({ answer }: { answer: Answer }) {
  const { trace } = answer;
  const top = Math.max(1, ...trace.matches.map((m) => m.score));
  return (
    <details className="group mt-3 rounded-xl border border-border bg-surface-muted/40 text-xs">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-muted select-none hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Cpu aria-hidden className="size-3.5" />
        How it was matched
        <span
          className={cn(
            "ml-auto shrink-0 rounded-full px-2 py-0.5 font-mono text-[0.65rem] whitespace-nowrap",
            trace.confidence === "high" && "bg-accent-2/10 text-accent-2",
            trace.confidence === "medium" && "bg-accent-soft text-accent",
            (trace.confidence === "low" || trace.confidence === "none") && "bg-surface-muted text-muted",
          )}
        >
          {CONFIDENCE_LABEL[trace.confidence]}
        </span>
      </summary>
      <dl className="grid gap-2 border-t border-border px-3 py-3 font-mono text-[0.7rem] text-muted-foreground">
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted">handler</dt>
          <dd>{trace.intent}</dd>
        </div>
        {trace.corrections.length ? (
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
            <dt className="text-muted">typo fix</dt>
            <dd>{trace.corrections.join(", ")}</dd>
          </div>
        ) : null}
        {trace.terms.length ? (
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
            <dt className="text-muted">matched</dt>
            <dd className="flex flex-wrap gap-1">
              {trace.terms.map((term, index) => (
                <span key={index} className="rounded border border-border bg-surface px-1.5 break-all">
                  {term}
                </span>
              ))}
            </dd>
          </div>
        ) : null}
        {trace.matches.length ? (
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
            <dt className="text-muted">ranked</dt>
            <dd className="grid gap-1">
              {trace.matches.slice(0, 4).map((match, index) => (
                <span key={index} className="grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-2">
                  <span className="truncate">{match.label}</span>
                  <span className="h-1.5 rounded-full bg-surface-muted" aria-hidden>
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${Math.max(6, (match.score / top) * 100)}%` }}
                    />
                  </span>
                </span>
              ))}
            </dd>
          </div>
        ) : null}
      </dl>
      <p className="border-t border-border px-3 py-2 text-[0.7rem] text-muted">
        Rule-based matching over this site&apos;s data. No language model.
      </p>
    </details>
  );
}

export function AskPortfolio({ knowledge }: { knowledge: KnowledgeBase }) {
  const answer = useMemo(() => createAnswerer(knowledge), [knowledge]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the newest message in view, scrolling only the transcript.
  useEffect(() => {
    const log = logRef.current;
    if (!log || !messages.length) return;
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    log.scrollTo({ top: log.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, [messages]);

  const ask = (question: string) => {
    const text = question.trim().slice(0, MAX_QUERY_LENGTH);
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    const userId = nextId.current++;
    const botId = nextId.current++;
    setMessages((current) => [
      ...current,
      { id: userId, role: "user", text },
      { id: botId, role: "assistant", answer: answer(text) },
    ]);
    setDraft("");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  const last = messages[messages.length - 1];
  const followUps = last?.role === "assistant" ? last.answer.followUps : SUGGESTED_QUESTIONS;
  const remaining = MAX_QUERY_LENGTH - draft.length;

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-surface card-shadow">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Cpu className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Portfolio assistant</p>
          <p className="text-xs text-muted">AI-inspired simulation. Rule-based, runs in your browser.</p>
        </div>
        {messages.length ? (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              inputRef.current?.focus();
            }}
            className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Clear
          </button>
        ) : null}
      </div>

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        tabIndex={0}
        className="relative h-[26rem] overflow-y-auto overscroll-contain px-4 py-5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
      >
        {!messages.length ? (
          <div className="flex h-full flex-col justify-end gap-2 pb-1">
            <p className="max-w-md leading-relaxed text-foreground">
              Ask about Muhammad&apos;s projects, skills, experience, education or availability.
            </p>
            <p className="max-w-md text-xs leading-relaxed text-muted">
              Answers come from the same data this site renders, with links to the source pages. Open &ldquo;How it was
              matched&rdquo; under any reply to see the reasoning.
            </p>
          </div>
        ) : (
          <ol className="grid gap-5">
            {messages.map((message) =>
              message.role === "user" ? (
                <li key={message.id} className="lab-rise flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-3.5 py-2 leading-relaxed break-words text-background">
                    <span className="sr-only">You asked: </span>
                    {message.text}
                  </p>
                </li>
              ) : (
                <li key={message.id} className="lab-rise max-w-[92%]">
                  <span className="sr-only">Assistant: </span>
                  <Blocks blocks={message.answer.blocks} />
                  {message.answer.links.length ? (
                    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {message.answer.links.map((link) => (
                        <SmartLink
                          key={link.href}
                          link={link}
                          className="font-medium text-accent underline-offset-4 hover:underline"
                        />
                      ))}
                    </p>
                  ) : null}
                  <TraceView answer={message.answer} />
                </li>
              ),
            )}
          </ol>
        )}
      </div>

      <div className="border-t border-border p-3 sm:p-4">
        <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Suggested questions">
          {followUps.map((question) => (
            <li key={question}>
              <button
                type="button"
                onClick={() => ask(question)}
                className="min-h-8 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <label htmlFor="ask-input" className="sr-only">
            Ask a question about Muhammad&apos;s work
          </label>
          <input
            ref={inputRef}
            id="ask-input"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_QUERY_LENGTH}
            autoComplete="off"
            enterKeyHint="send"
            placeholder="Ask about a skill, project or availability"
            aria-describedby={remaining <= 50 ? "ask-count" : undefined}
            className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-surface-muted/50 px-4 text-sm text-foreground placeholder:text-muted focus-visible:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            aria-label="Ask"
            disabled={!draft.trim()}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-[opacity,transform] duration-200 hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <ArrowUp aria-hidden className="size-4" />
          </button>
        </form>
        {remaining <= 50 ? (
          <p id="ask-count" className="mt-1.5 px-4 text-[0.7rem] text-muted">
            {remaining} characters left
          </p>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { ArrowUp, Briefcase, FolderKanban, Mail, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createAnswerer, MAX_QUERY_LENGTH, SUGGESTED_QUESTIONS } from "@/lib/ask/engine";
import { loadQuestions, saveQuestions } from "@/lib/ask/history";
import type { Answer, AnswerBlock, KbLink, KnowledgeBase } from "@/lib/ask/types";
import { delay } from "@/utils/style";

export interface ConversationProps {
  knowledge: KnowledgeBase;
  open: boolean;
  /** Called when the visitor follows a link to another page. */
  onNavigate: () => void;
}

interface Turn {
  id: number;
  question: string;
  /** Null while the typing indicator is showing. */
  answer: Answer | null;
}

/** Long enough to read as a reply arriving, short enough not to be a wait. */
const TYPING_MS = 450;

const QUICK_ACTIONS = [
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Experience", href: "/#experience", icon: Briefcase },
  { label: "Contact", href: "/contact", icon: Mail },
];

/** Internal links use client navigation; mailto, files and external links don't. */
function SmartLink({ link, className, onNavigate }: { link: KbLink; className?: string; onNavigate: () => void }) {
  if (link.href.startsWith("/") && !link.href.endsWith(".pdf")) {
    return (
      <Link href={link.href} onClick={onNavigate} className={className}>
        {link.label}
      </Link>
    );
  }
  const external = /^https?:/.test(link.href);
  return (
    <a href={link.href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {link.label}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}

function Blocks({ blocks, onNavigate }: { blocks: AnswerBlock[]; onNavigate: () => void }) {
  return (
    <div className="grid gap-2.5">
      {blocks.map((block, index) => {
        if (block.type === "text") return <p key={index}>{block.text}</p>;
        if (block.type === "note") {
          return (
            <p key={index} className="text-xs leading-relaxed text-muted">
              {block.text}
            </p>
          );
        }
        return (
          <ul key={index} className="grid gap-2">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-2">
                <span aria-hidden className="mt-[0.55rem] size-1 shrink-0 rounded-full bg-accent" />
                <span className="min-w-0 break-words">
                  {item.href ? (
                    <SmartLink
                      link={{ label: item.title, href: item.href }}
                      onNavigate={onNavigate}
                      className="font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:text-accent hover:decoration-accent"
                    />
                  ) : (
                    <span className={item.detail ? "font-medium text-foreground" : undefined}>{item.title}</span>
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

function TypingIndicator() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-surface-muted px-3.5 py-3">
      <span className="sr-only">Assistant is replying</span>
      {[0, 150, 300].map((ms) => (
        <span key={ms} aria-hidden className="chat-dot size-1.5 rounded-full bg-muted" style={delay(ms)} />
      ))}
    </div>
  );
}

export function Conversation({ knowledge, open, onNavigate }: ConversationProps) {
  const answer = useMemo(() => createAnswerer(knowledge), [knowledge]);
  // Mounted in the browser only, after the first open, so reading storage here is safe.
  const [turns, setTurns] = useState<Turn[]>(() => loadQuestions().map((question, id) => ({ id, question, answer: answer(question) })));
  const [draft, setDraft] = useState("");
  const nextId = useRef(turns.length);
  const timers = useRef(new Set<number>());
  const logRef = useRef<HTMLDivElement>(null);
  const lastTurnRef = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    saveQuestions(turns.map((turn) => turn.question));
  }, [turns]);

  // Type straight away with a keyboard; on touch screens don't force the keyboard open.
  useEffect(() => {
    if (open && window.matchMedia("(hover: hover) and (pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Show each new turn from its question down, so long answers start at the top.
  useEffect(() => {
    const log = logRef.current;
    const turn = lastTurnRef.current;
    if (!open || !log || !turn) return;
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    log.scrollTo({ top: turn.offsetTop - 12, behavior: smooth ? "smooth" : "auto" });
  }, [turns, open]);

  const busy = turns.at(-1)?.answer === null;

  const ask = (raw: string) => {
    const question = raw.trim().slice(0, MAX_QUERY_LENGTH);
    if (!question || busy) return;
    const id = nextId.current++;
    setTurns((current) => [...current, { id, question, answer: null }]);
    setDraft("");
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      const reply = answer(question);
      setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, answer: reply } : turn)));
    }, TYPING_MS);
    timers.current.add(timer);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  const last = turns.at(-1)?.answer;
  const suggestions = turns.length ? (last?.followUps ?? []) : SUGGESTED_QUESTIONS;
  const remaining = MAX_QUERY_LENGTH - draft.length;

  return (
    <>
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        tabIndex={0}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-surface-muted px-3.5 py-3">
          <p>
            Hi, I&apos;m the assistant for {knowledge.profile.name}&apos;s portfolio. Ask about projects, skills, experience, identity and
            access work, or how to get in touch.
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {QUICK_ACTIONS.map((action) => (
              <li key={action.href}>
                <Link href={action.href} onClick={onNavigate} className="inline-flex items-center gap-1.5 py-1 font-medium text-accent underline-offset-4 hover:underline">
                  <action.icon aria-hidden className="size-3.5" />
                  {action.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <ol className="mt-4 grid grid-cols-1 gap-4">
          {turns.map((turn, index) => (
            <li key={turn.id} ref={index === turns.length - 1 ? lastTurnRef : undefined} className="grid grid-cols-1 gap-3">
              <p className="chat-message ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-accent px-3.5 py-2 break-words text-accent-foreground">
                <span className="sr-only">You asked: </span>
                {turn.question}
              </p>
              {turn.answer ? (
                <div className="chat-message max-w-[92%] rounded-2xl rounded-bl-md bg-surface-muted px-3.5 py-3 text-muted-foreground">
                  <Blocks blocks={turn.answer.blocks} onNavigate={onNavigate} />
                  {turn.answer.links.length ? (
                    <ul className="mt-3 grid gap-1.5 border-t border-border pt-2.5 text-xs">
                      {turn.answer.links.map((link) => (
                        <li key={link.href}>
                          <SmartLink link={link} onNavigate={onNavigate} className="font-medium text-accent underline-offset-4 hover:underline" />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : (
                <TypingIndicator />
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="shrink-0 border-t border-border p-3">
        {suggestions.length ? (
          <ul aria-label="Suggested questions" className={turns.length ? "no-scrollbar mb-2.5 flex gap-1.5 overflow-x-auto" : "mb-2.5 flex flex-wrap gap-1.5"}>
            {suggestions.map((question) => (
              <li key={question} className="shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => ask(question)}
                  className="min-h-8 rounded-full border border-border bg-surface px-3 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <label htmlFor="assistant-input" className="sr-only">
            Ask a question about Muhammad&apos;s work
          </label>
          <input
            ref={inputRef}
            id="assistant-input"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_QUERY_LENGTH}
            autoComplete="off"
            enterKeyHint="send"
            placeholder="Ask a question"
            aria-describedby={remaining <= 50 ? "assistant-count" : undefined}
            className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface-muted/60 px-4 text-base text-foreground placeholder:text-muted sm:text-sm"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!draft.trim() || busy}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-opacity disabled:opacity-40"
          >
            <ArrowUp aria-hidden className="size-4" />
          </button>
        </form>
        <div className="mt-1.5 flex min-h-5 items-center justify-between px-1 text-[0.7rem] text-muted">
          <span id="assistant-count">{remaining <= 50 ? `${remaining} characters left` : "Questions stay in your browser."}</span>
          {turns.length ? (
            <button
              type="button"
              onClick={() => {
                timers.current.forEach((timer) => window.clearTimeout(timer));
                timers.current.clear();
                setTurns([]);
                inputRef.current?.focus();
              }}
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground"
            >
              <RotateCcw aria-hidden className="size-3" />
              Clear chat
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}

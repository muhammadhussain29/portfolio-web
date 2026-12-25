"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUp, ArrowUpRight, Briefcase, FolderKanban, Gamepad2, Mail, Newspaper, RotateCcw, ShieldCheck, Shuffle } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { advance, createAnswerer, EMPTY_CONTEXT, MAX_QUERY_LENGTH, pageSuggestions, SUGGESTED_QUESTIONS } from "@/lib/ask/engine";
import { loadQuestions, saveQuestions } from "@/lib/ask/history";
import type { Answer, AnswerBlock, ChatContext, KbLink, KnowledgeBase } from "@/lib/ask/types";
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
const TYPING_MS = { short: 450, long: 750 };
const SUGGESTION_COUNT = 4;

const QUICK_ACTIONS = [
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Experience", href: "/#experience", icon: Briefcase },
  { label: "Blog", href: "/blog", icon: Newspaper },
  { label: "RBAC Playground", href: "/rbac-playground", icon: ShieldCheck },
  { label: "Games", href: "/games", icon: Gamepad2 },
  { label: "Contact", href: "/contact", icon: Mail },
];

const FAILED_ANSWER: Answer = {
  blocks: [{ type: "text", text: "Something went wrong while I was looking that up. Try asking it another way, or use the contact page to reach Muhammad." }],
  links: [{ label: "Contact page", href: "/contact" }],
  followUps: [],
  trace: { intent: "error", terms: [], corrections: [], matches: [], confidence: "none" },
};

type Reply = ReturnType<typeof createAnswerer>;

function safeReply(reply: Reply, question: string, context: ChatContext): Answer {
  try {
    return reply(question, context);
  } catch {
    return FAILED_ANSWER;
  }
}

/** Answers depend on what was said before, so a restored chat is replayed in order. */
function replay(reply: Reply, questions: string[]): Turn[] {
  let context = EMPTY_CONTEXT;
  return questions.map((question, id) => {
    const answer = safeReply(reply, question, context);
    context = advance(context, answer);
    return { id, question, answer };
  });
}

const contextOf = (turns: Turn[]): ChatContext => turns.reduce((context, turn) => (turn.answer ? advance(context, turn.answer) : context), EMPTY_CONTEXT);

const answerLength = (answer: Answer) => answer.blocks.reduce((sum, block) => sum + (block.type === "list" ? block.items.length * 60 : block.text.length), 0);

/** Internal links use client navigation; mailto, files and external links don't. */
function SmartLink({ link, className, arrow, onNavigate }: { link: KbLink; className?: string; arrow?: boolean; onNavigate: () => void }) {
  if (link.href.startsWith("/") && !link.href.endsWith(".pdf")) {
    return (
      <Link href={link.href} onClick={onNavigate} className={className}>
        {link.label}
        {arrow ? <ArrowRight aria-hidden className="size-3" /> : null}
      </Link>
    );
  }
  const external = /^https?:/.test(link.href);
  return (
    <a href={link.href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {link.label}
      {arrow ? <ArrowUpRight aria-hidden className="size-3" /> : null}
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
  const pathname = usePathname();
  const reply = useMemo(() => createAnswerer(knowledge), [knowledge]);
  // Mounted in the browser only, after the first open, so reading storage here is safe.
  const [turns, setTurns] = useState<Turn[]>(() => replay(reply, loadQuestions()));
  const [draft, setDraft] = useState("");
  const [shuffle, setShuffle] = useState(0);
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
    setShuffle(0);
    const answer = safeReply(reply, question, contextOf(turns));
    const timer = window.setTimeout(
      () => {
        timers.current.delete(timer);
        setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, answer } : turn)));
      },
      answerLength(answer) > 240 ? TYPING_MS.long : TYPING_MS.short,
    );
    timers.current.add(timer);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  /** Up arrow in an empty box brings back the last question, as in a terminal. */
  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const previous = turns.at(-1)?.question;
    if (event.key !== "ArrowUp" || draft || !previous) return;
    event.preventDefault();
    setDraft(previous);
  };

  const last = turns.at(-1)?.answer;
  const asked = new Set(turns.map((turn) => turn.question));
  // Follow-ups to the last answer come first, then questions about the page, then general ones.
  const general = SUGGESTED_QUESTIONS.map((_, index) => SUGGESTED_QUESTIONS[(index + shuffle * SUGGESTION_COUNT) % SUGGESTED_QUESTIONS.length]);
  const specific = shuffle ? [] : turns.length ? (last?.followUps ?? []) : pageSuggestions(knowledge, pathname);
  const suggestions = busy ? [] : [...new Set([...specific, ...general])].filter((question) => !asked.has(question)).slice(0, SUGGESTION_COUNT);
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
            Hi! I can show you around {knowledge.profile.name}&apos;s projects, skills and experience. Ask in English or Roman Urdu.
          </p>
        </div>
        {turns.length === 0 ? (
          <nav aria-label="Quick links" className="mt-5">
            <p className="text-xs text-muted">Or go straight to</p>
            <ul className="mt-2 grid grid-cols-2 gap-2">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.href}>
                  <Link
                    href={action.href}
                    onClick={onNavigate}
                    className="flex min-h-11 items-center gap-2.5 rounded-xl border border-border px-3 py-2 text-[0.8rem] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-muted"
                  >
                    <action.icon aria-hidden className="size-4 shrink-0 text-accent" />
                    {action.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <ol className="mt-5 grid grid-cols-1 gap-5">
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
                    <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
                      {turn.answer.links.map((link) => (
                        <li key={link.href} className="max-w-full">
                          <SmartLink
                            link={link}
                            arrow
                            onNavigate={onNavigate}
                            className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 font-medium text-accent transition-colors hover:border-accent/50"
                          />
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
          <ul aria-label="Suggested questions" className={turns.length ? "no-scrollbar -mx-3 mb-2.5 flex gap-1.5 overflow-x-auto px-3" : "mb-2.5 flex flex-wrap gap-1.5"}>
            {suggestions.map((question) => (
              <li key={question} className="shrink-0">
                <button
                  type="button"
                  onClick={() => ask(question)}
                  className="min-h-8 rounded-full border border-border bg-surface px-3 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  {question}
                </button>
              </li>
            ))}
            <li className="shrink-0">
              <button
                type="button"
                onClick={() => setShuffle((count) => count + 1)}
                aria-label="Show other suggestions"
                title="Show other suggestions"
                className="inline-flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <Shuffle aria-hidden className="size-3.5" />
              </button>
            </li>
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
            onKeyDown={onInputKeyDown}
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

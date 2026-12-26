"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/utils/cn";

interface FaqListProps {
  items: readonly { question: string; answer: string }[];
}

/** Questions that open one by one. Closed answers stay in the HTML but can't be reached or read out. */
export function FaqList({ items }: FaqListProps) {
  const id = useId();
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());

  const toggle = (index: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map((item, index) => {
        const isOpen = open.has(index);
        return (
          <div key={item.question}>
            <h3>
              <button
                type="button"
                id={`${id}-q${index}`}
                aria-expanded={isOpen}
                aria-controls={`${id}-a${index}`}
                onClick={() => toggle(index)}
                className={cn(
                  "flex w-full items-center justify-between gap-6 rounded-lg py-5 text-left font-medium transition-colors duration-200 hover:text-accent",
                  isOpen ? "text-accent" : "text-foreground",
                )}
              >
                {item.question}
                <Plus
                  aria-hidden
                  className={cn("size-5 shrink-0 transition-transform duration-300 ease-out motion-reduce:transition-none", isOpen && "rotate-45")}
                />
              </button>
            </h3>
            {/* Animating the row from 0fr to 1fr gives a smooth height without measuring anything. */}
            <div
              id={`${id}-a${index}`}
              role="region"
              aria-labelledby={`${id}-q${index}`}
              inert={!isOpen}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <p className="max-w-2xl pb-6 leading-relaxed text-muted">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

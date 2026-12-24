/**
 * Conversation history for the current tab. Only the visitor's questions are
 * stored: answers are deterministic, so they are recomputed on restore and
 * always match the current site content. Cleared when the tab closes.
 */

const KEY = "assistant:questions";
const MAX_QUESTIONS = 20;

export function loadQuestions(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(-MAX_QUESTIONS) : [];
  } catch {
    return [];
  }
}

export function saveQuestions(questions: string[]): void {
  try {
    if (questions.length) window.sessionStorage.setItem(KEY, JSON.stringify(questions.slice(-MAX_QUESTIONS)));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage unavailable: the conversation just won't survive a reload.
  }
}

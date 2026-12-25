/**
 * Blog search, shared by the build-time index and the browser. Matching is by word:
 * every term must appear, and results are ranked by where it appears.
 */

export interface SearchDoc {
  title: string;
  description: string;
  category: string;
  tags: string[];
}

/** Words from the article itself, served by /api/blog-index and loaded on first use. */
export interface ArticleText {
  headings: string[];
  /** Unique normalised words of the body, separated by spaces. */
  words: string;
}

export type ArticleIndex = Record<string, ArticleText>;

export interface SearchHit {
  score: number;
  /** Why it matched, when nothing visible on the card shows it. */
  note?: string;
}

/** Lowercase words without accents or punctuation: "Next.js" → "next js". */
export function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function searchTerms(query: string): string[] {
  return [...new Set(normalise(query).split(" ").filter(Boolean))].slice(0, 8);
}

/** Starts of words match; longer terms also match inside them ("socket" in "WebSocket"). */
function includesTerm(text: string, term: string): boolean {
  return ` ${text}`.includes(` ${term}`) || (term.length >= 4 && text.includes(term));
}

export function matchPost(doc: SearchDoc, article: ArticleText | undefined, terms: string[]): SearchHit | null {
  const title = normalise(doc.title);
  const tags = normalise(doc.tags.join(" "));
  const category = normalise(doc.category);
  const description = normalise(doc.description);
  let score = 0;
  let visible = true;
  let section: string | undefined;

  for (const term of terms) {
    if (includesTerm(title, term)) score += 8;
    else if (includesTerm(tags, term)) score += 5;
    else if (includesTerm(category, term) || includesTerm(description, term)) score += 3;
    else {
      const heading = article?.headings.find((text) => includesTerm(normalise(text), term));
      if (!heading && !(article && includesTerm(article.words, term))) return null;
      score += heading ? 2 : 1;
      section ??= heading;
      visible = false;
    }
  }
  if (visible) return { score };
  return { score, note: section ? `In the section “${section}”` : "Mentioned in the article" };
}

/** Splits text into plain and matching parts, for highlighting with <mark>. */
export function highlightParts(text: string, terms: string[]): { text: string; match: boolean }[] {
  if (terms.length === 0) return [{ text, match: false }];
  // Terms hold only letters and digits, so they are safe inside a pattern.
  const pattern = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((term) => (term.length >= 4 ? term : `(?<![\\p{L}\\p{N}])${term}`))
    .join("|");
  return text
    .split(new RegExp(`(${pattern})`, "giu"))
    .map((part, index) => ({ text: part, match: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

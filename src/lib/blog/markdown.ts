import { Marked, type Tokens } from "marked";
import { createHighlighter, createJavaScriptRegexEngine, type Highlighter } from "shiki";
import type { PostHeading } from "@/types";

/**
 * Markdown → HTML for blog articles. Runs on the server at build time only.
 *
 * Safety model (content lives in the repo, but rendering is hardened anyway):
 * - Raw HTML in Markdown is escaped, never passed through.
 * - Link/image URLs are restricted to relative paths, #anchors, http(s) and mailto.
 * - Every attribute value is escaped.
 * - Code is highlighted by Shiki, which escapes its input.
 */

const LIGHT_THEME = "github-light-high-contrast"; // every token meets WCAG AA on its background
const DARK_THEME = "github-dark-default";

const LANGUAGES = ["typescript", "tsx", "javascript", "jsx", "json", "bash", "http", "yaml", "diff", "ini", "python", "docker", "css", "html", "sql"] as const;

const LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript",
  js: "javascript",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  env: "ini",
  dotenv: "ini",
  yml: "yaml",
  py: "python",
  dockerfile: "docker",
};

const LANGUAGE_LABELS: Record<string, string> = {
  typescript: "TypeScript",
  tsx: "TSX",
  javascript: "JavaScript",
  jsx: "JSX",
  json: "JSON",
  bash: "Terminal",
  http: "HTTP",
  yaml: "YAML",
  diff: "Diff",
  ini: ".env",
  python: "Python",
  docker: "Dockerfile",
  css: "CSS",
  html: "HTML",
  sql: "SQL",
  text: "Text",
};

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  highlighterPromise ??= createHighlighter({
    themes: [LIGHT_THEME, DARK_THEME],
    langs: [...LANGUAGES],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighterPromise;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Allow-list URLs: site-relative, in-page anchors, http(s) and mailto. */
export function safeUrl(href: string): string | null {
  const value = href.trim();
  // Browsers treat "\\" like "/" in URLs, so "/\\evil.example" would be protocol-relative.
  if (value.includes("\\")) return null;
  if (value.startsWith("#")) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:") return url.href;
  } catch {
    /* not an absolute URL */
  }
  return null;
}

/** Plain text of a heading (strips inline Markdown) for slugs and the TOC. */
function plainText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/[\s-]+/g, "-") || "section"
  );
}

function parseInfoString(info: string | undefined): { lang: string; title?: string } {
  const value = (info ?? "").trim();
  const [first = ""] = value.split(/\s+/);
  const title = /title="([^"]+)"/.exec(value)?.[1];
  const requested = first.toLowerCase();
  const resolved = LANGUAGE_ALIASES[requested] ?? requested;
  const lang = (LANGUAGES as readonly string[]).includes(resolved) ? resolved : "text";
  return { lang, title };
}

export interface RenderedMarkdown {
  html: string;
  headings: PostHeading[];
}

export async function renderMarkdown(markdown: string, file: string): Promise<RenderedMarkdown> {
  const highlighter = await getHighlighter();
  const headings: PostHeading[] = [];
  const usedIds = new Map<string, number>();

  const uniqueId = (text: string) => {
    const base = slugify(text);
    const count = usedIds.get(base) ?? 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  const marked = new Marked({
    gfm: true,
    async: false,
    renderer: {
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(text);
      },

      heading({ tokens, depth, text }: Tokens.Heading) {
        if (depth === 1) {
          throw new Error(`[blog] ${file}: use "##" or deeper — the article title is the page's only <h1>.`);
        }
        const inner = this.parser.parseInline(tokens);
        const label = plainText(text);
        const id = uniqueId(label);
        if (depth === 2 || depth === 3) headings.push({ id, text: label, depth });
        return `<h${depth} id="${id}">${inner}<a class="heading-anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a></h${depth}>\n`;
      },

      code({ text, lang }: Tokens.Code) {
        const info = parseInfoString(lang);
        const highlighted = highlighter.codeToHtml(text.replace(/\n$/, ""), {
          lang: info.lang,
          themes: { light: LIGHT_THEME, dark: DARK_THEME },
          defaultColor: false,
        });
        const label = escapeHtml(info.title ?? LANGUAGE_LABELS[info.lang] ?? info.lang);
        return [
          `<figure class="code-block" data-lang="${escapeHtml(info.lang)}">`,
          `<figcaption><span class="code-block-label">${label}</span>`,
          `<button type="button" class="code-copy" data-code-copy hidden>Copy</button></figcaption>`,
          highlighted,
          `</figure>\n`,
        ].join("");
      },

      link({ href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        const url = safeUrl(href);
        if (!url) return inner;
        const external = /^https?:/.test(url);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
        const externalAttrs = external ? ` target="_blank" rel="noopener noreferrer"` : "";
        return `<a href="${escapeHtml(url)}"${titleAttr}${externalAttrs}>${inner}${
          external ? '<span class="sr-only"> (opens in a new tab)</span>' : ""
        }</a>`;
      },

      image({ href, title, text }: Tokens.Image) {
        const url = safeUrl(href);
        if (!url || url.startsWith("#") || url.startsWith("mailto:")) return escapeHtml(text);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
        return `<img src="${escapeHtml(url)}" alt="${escapeHtml(text)}"${titleAttr} loading="lazy" decoding="async" />`;
      },
    },
  });

  const rendered = marked.parse(markdown, { async: false });
  // Wide tables scroll inside their own container on small screens.
  const html = rendered
    .replace(/<table>/g, '<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table>')
    .replace(/<\/table>/g, "</table></div>");

  return { html, headings };
}

/** Prose words at ~230 wpm plus code at ~40 lines per minute. */
export function estimateReading(markdown: string): { minutes: number; words: number } {
  const codeBlocks = markdown.match(/```[\s\S]*?```/g) ?? [];
  const codeLines = codeBlocks.reduce((total, block) => total + block.split("\n").length - 2, 0);
  const prose = markdown.replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`[\]()-]/g, " ");
  const words = prose.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 230 + codeLines / 40));
  return { minutes, words };
}

import { z } from "zod";
import { BLOG_CATEGORIES, BLOG_COVERS } from "@/data/blog";

/**
 * Minimal, strict frontmatter parser for the blog's Markdown files.
 *
 * Supported value forms (one key per line):
 *   key: plain text
 *   key: "quoted text"
 *   key: [one, two, "three, with comma"]
 *   key: true | false
 *   key: 42
 *
 * Anything else is a build error — the schema below then validates types,
 * lengths and allowed values so a malformed post fails `next build` instead of
 * shipping broken metadata.
 */

type FrontmatterValue = string | number | boolean | string[];

const FENCE = "---";

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"');
  }
  return trimmed;
}

function parseArray(raw: string, file: string, key: string): string[] {
  const inner = raw.trim().slice(1, -1);
  const items: string[] = [];
  let current = "";
  let quote: string | null = null;

  for (const char of inner) {
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ",") {
      items.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (quote) throw new Error(`[blog] ${file}: unterminated quote in "${key}"`);
  if (current.trim()) items.push(current.trim());
  return items.filter(Boolean);
}

function parseValue(raw: string, file: string, key: string): FrontmatterValue {
  const value = raw.trim();
  if (value.startsWith("[")) {
    if (!value.endsWith("]")) throw new Error(`[blog] ${file}: "${key}" array must close on the same line`);
    return parseArray(value, file, key);
  }
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return unquote(value);
}

export function splitFrontmatter(source: string, file: string): { data: Record<string, FrontmatterValue>; body: string } {
  const normalised = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!normalised.startsWith(`${FENCE}\n`)) {
    throw new Error(`[blog] ${file}: missing frontmatter (the file must start with "---")`);
  }
  const end = normalised.indexOf(`\n${FENCE}\n`, FENCE.length);
  if (end === -1) throw new Error(`[blog] ${file}: frontmatter is not closed with "---"`);

  const data: Record<string, FrontmatterValue> = {};
  const lines = normalised.slice(FENCE.length + 1, end).split("\n");

  for (const [index, line] of lines.entries()) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!match) throw new Error(`[blog] ${file}: cannot parse frontmatter line ${index + 2}: "${line}"`);
    const [, key, raw] = match;
    if (key in data) throw new Error(`[blog] ${file}: duplicate frontmatter key "${key}"`);
    data[key] = parseValue(raw, file, key);
  }

  return { data, body: normalised.slice(end + FENCE.length + 2) };
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Invalid date");

export const frontmatterSchema = z
  .object({
    title: z.string().min(10).max(110),
    subtitle: z.string().min(20).max(220),
    description: z.string().min(70).max(170),
    publishedAt: isoDate,
    updatedAt: isoDate.optional(),
    category: z.enum(BLOG_CATEGORIES),
    tags: z.array(z.string().min(2).max(32)).min(1).max(6),
    cover: z.enum(BLOG_COVERS),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    coverImage: z
      .string()
      .regex(/^\/[\w./-]+\.(png|jpe?g|webp|avif)$/, "Use a local path under /public")
      .optional(),
    coverAlt: z.string().min(5).optional(),
    coverWidth: z.number().int().positive().optional(),
    coverHeight: z.number().int().positive().optional(),
  })
  .strict()
  .refine((data) => !data.updatedAt || data.updatedAt >= data.publishedAt, {
    message: "updatedAt must not be earlier than publishedAt",
    path: ["updatedAt"],
  })
  .refine((data) => !data.coverImage || (data.coverAlt && data.coverWidth && data.coverHeight), {
    message: "coverImage requires coverAlt, coverWidth and coverHeight",
    path: ["coverImage"],
  });

export type Frontmatter = z.infer<typeof frontmatterSchema>;

export function parseFrontmatter(source: string, file: string): { frontmatter: Frontmatter; body: string } {
  const { data, body } = splitFrontmatter(source, file);
  const result = frontmatterSchema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    throw new Error(`[blog] ${file}: invalid frontmatter\n${issues.join("\n")}`);
  }
  return { frontmatter: result.data, body };
}

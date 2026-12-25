import { getArticleIndex } from "@/lib/blog/posts";

/**
 * Words and headings of every article, prerendered at build time. The blog page
 * fetches it when a visitor starts searching; the search itself runs in the browser.
 */
export async function GET() {
  return Response.json(await getArticleIndex());
}

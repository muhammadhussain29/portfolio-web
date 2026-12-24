import { buildKnowledgeBase } from "@/lib/ask/knowledge";

/**
 * The assistant's knowledge base, prerendered at build time and fetched only
 * when a visitor first opens the chat. It is public site content; questions
 * are matched in the browser and never reach this endpoint.
 */
export async function GET() {
  return Response.json(await buildKnowledgeBase());
}

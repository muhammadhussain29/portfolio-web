import { JsonLd } from "@/components/seo/JsonLd";
import { jsonLdGraph, personSchema, websiteSchema } from "@/lib/seo";

/** schema.org Person + WebSite for the home page. */
export function PersonJsonLd() {
  return <JsonLd data={jsonLdGraph(personSchema(), websiteSchema())} />;
}

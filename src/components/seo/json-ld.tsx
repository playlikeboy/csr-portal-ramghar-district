import {serializeJsonLd, type JsonLd as JsonLdData} from '@/lib/seo';

/** Server-rendered schema.org JSON-LD. `<` is escaped, so data from the database cannot break out of the tag. */
export function JsonLd({data}: {data: JsonLdData | JsonLdData[]}) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(data)}} />;
}

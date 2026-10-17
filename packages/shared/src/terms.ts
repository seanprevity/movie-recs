import { z } from "zod";
import { filterOptionSchema } from "./filters.js";

export const termKindSchema = z.enum([
  "genre",
  "keyword",
  "company",
  "subgenre",
]);

export const termSearchQuerySchema = z.object({
  kind: termKindSchema,
  q: z.string().trim().max(100).default(""),
  limit: z.coerce.number().int().min(1).max(30).default(8),
});

// { value, label, count }
export const termSearchResultsSchema = z.array(filterOptionSchema);

export type TermKind = z.infer<typeof termKindSchema>;
export type TermSearchQuery = z.infer<typeof termSearchQuerySchema>;
export type TermSearchResults = z.infer<typeof termSearchResultsSchema>;

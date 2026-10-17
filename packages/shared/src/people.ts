import { z } from "zod";
import { movieSummarySchema } from "./movies.js";

export const personParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const personSearchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const personSummarySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  profilePath: z.string().nullable(),
});

// One film on a person's page: the usual card fields plus what they did on it
export const personCreditSchema = movieSummarySchema.extend({
  role: z.string(),
  characterName: z.string().nullable(),
});

export const personDetailSchema = personSummarySchema.extend({
  knownForDepartment: z.string().nullable(),
  credits: z.array(personCreditSchema),
});

export const personSearchResultsSchema = z.array(personSummarySchema);

export type PersonParams = z.infer<typeof personParamsSchema>;
export type PersonSearchQuery = z.infer<typeof personSearchQuerySchema>;
export type PersonSummary = z.infer<typeof personSummarySchema>;
export type PersonCredit = z.infer<typeof personCreditSchema>;
export type PersonDetail = z.infer<typeof personDetailSchema>;
export type PersonSearchResults = z.infer<typeof personSearchResultsSchema>;

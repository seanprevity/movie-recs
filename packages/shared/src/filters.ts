import { z } from "zod";

// GET /filters - no input, output is arrays of filterOptionsSchema objects
export const filterOptionSchema = z.object({
  value: z.string(), // what goes in the query string: "Horror", "ja", "FR", "1980"
  label: z.string(), // what the dropdown shows: "Horror", "Japanese", "France", "1980s"
  count: z.number().int(),
});

export const filtersSchema = z.object({
  genres: z.array(filterOptionSchema),
  decades: z.array(filterOptionSchema),
  languages: z.array(filterOptionSchema),
  countries: z.array(filterOptionSchema),
});

export type Filters = z.infer<typeof filtersSchema>;

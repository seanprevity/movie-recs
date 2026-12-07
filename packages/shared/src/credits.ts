import { z } from "zod";

export const creditSchema = z.object({
  personId: z.number().int(),
  name: z.string(),
  role: z.string(),
  characterName: z.string().nullable(),
  creditOrder: z.number().int().nullable(),
  profilePath: z.string().nullable(),
});

// One person on one film, for comparing the cast and crew of several films
export const moviePersonSchema = z.object({
  movieId: z.number().int(),
  personId: z.number().int(),
  name: z.string(),
  role: z.string(),
  creditOrder: z.number().int().nullable(),
});

export type CreditRow = z.infer<typeof creditSchema>;
export type MoviePerson = z.infer<typeof moviePersonSchema>;

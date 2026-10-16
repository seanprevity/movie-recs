import { z } from "zod";
import { movieSchema } from "../../db/schemas.js";
import { creditSchema } from "../credits/credits.schemas.js";

// These are the defined shapes that the routes accept/return

// GET /movies/:id - id must be positive int
export const movieParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// return shape for /movies/:id
export const movieDetailSchema = movieSchema
  .omit({
    movielensId: true,
    imdbTitleType: true,
    popularity: true,
    ratingPctInCohort: true,
    votesPctInCohort: true,
    source: true,
  })
  .extend({ credits: z.array(creditSchema) });

// GET /:id/recommendations
export const recommendationsQuerySchema = z.object({
  before: z.stringbool().default(false),
});

export const movieSummarySchema = movieSchema.pick({
  id: true,
  title: true,
  releaseYear: true,
  posterPath: true,
  genres: true,
  imdbRating: true,
});

export const recommendationsSchema = z.object({
  collection: z.object({
    name: z.string().nullable(),
    movies: z.array(movieSummarySchema),
  }),
  director: z.array(movieSummarySchema),
  similar: z.array(movieSummarySchema),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const searchSchema = z.array(movieSummarySchema);

export const errorSchema = z.object({ message: z.string() });

export type MovieParams = z.infer<typeof movieParamsSchema>;
export type MovieDetail = z.infer<typeof movieDetailSchema>;
export type MovieSummary = z.infer<typeof movieSummarySchema>;
export type Recommendations = z.infer<typeof recommendationsSchema>;
export type searchSchema = z.infer<typeof searchSchema>;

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
  weightedRating: true,
  isUnderrated: true,
  runtimeMinutes: true,
});

export const recommendationsSchema = z.object({
  collection: z.object({
    name: z.string().nullable(),
    movies: z.array(movieSummarySchema),
  }),
  director: z.array(movieSummarySchema),
  similar: z.array(movieSummarySchema),
});

// GET /movies/search?
export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const searchResultsSchema = z.array(movieSummarySchema);

// GET /movies? filter movie search
export const movieListQuerySchema = z
  .object({
    genre: z.string().optional(),
    decade: z.coerce.number().int().optional(),
    language: z.string().length(2).optional(),
    underrated: z.stringbool().optional(),
    sort: z.enum(["rating", "popular", "newest", "oldest"]).default("rating"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(24),
    country: z.string().length(2).toUpperCase().optional(),
    subgenre: z.string().optional(),
    minRuntime: z.coerce.number().int().min(1).optional(),
    maxRuntime: z.coerce.number().int().min(1).optional(),
    keyword: z.string().optional(),
    company: z.string().optional(),
    director: z.coerce.number().int().positive().optional(),
    actor: z.coerce.number().int().positive().optional(),
  })
  .refine(
    (q) =>
      q.minRuntime === undefined ||
      q.maxRuntime === undefined ||
      q.minRuntime <= q.maxRuntime,
    {
      message: "minRuntime can't be more than maxRuntime",
      path: ["minRuntime"],
    },
  );

export const movieListSchema = z.object({
  results: z.array(movieSummarySchema),
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
});

export const errorSchema = z.object({ message: z.string() });

export type MovieParams = z.infer<typeof movieParamsSchema>;
export type MovieDetail = z.infer<typeof movieDetailSchema>;
export type MovieSummary = z.infer<typeof movieSummarySchema>;
export type Recommendations = z.infer<typeof recommendationsSchema>;
export type SearchResults = z.infer<typeof searchResultsSchema>;
export type MovieListQuery = z.infer<typeof movieListQuerySchema>;
export type MovieList = z.infer<typeof movieListSchema>;

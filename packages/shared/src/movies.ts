import { z } from "zod";
import { creditSchema } from "./credits.js";

export const movieSchema = z.object({
  id: z.number().int(),
  imdbId: z.string().nullable(),
  movielensId: z.number().int().nullable(),
  title: z.string(),
  originalTitle: z.string().nullable(),
  originalLanguage: z.string().nullable(),
  overview: z.string().nullable(),
  tagline: z.string().nullable(),
  releaseDate: z.iso.date().nullable(),
  releaseYear: z.number().int().nullable(),
  decade: z.number().int().nullable(),
  runtimeMinutes: z.number().int().nullable(),
  posterPath: z.string().nullable(),
  backdropPath: z.string().nullable(),
  collectionId: z.number().int().nullable(),
  collectionName: z.string().nullable(),
  genres: z.array(z.string()),
  subgenres: z.array(z.string()),
  keywords: z.array(z.string()),
  companies: z.array(z.string()),
  imdbRating: z.number().nullable(),
  imdbVotes: z.number().int().nullable(),
  imdbTitleType: z.string().nullable(),
  voteAverage: z.number().nullable(),
  voteCount: z.number().int(),
  popularity: z.number().nullable(),
  ratingSource: z.enum(["imdb", "tmdb"]),
  weightedRating: z.number().nullable(),
  ratingPctInCohort: z.number().nullable(),
  votesPctInCohort: z.number().nullable(),
  isUnderrated: z.boolean(),
  source: z.enum(["imdb_top", "language_pick", "new_release", "manual"]),
});

export const movieParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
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

export const recommendationReasonsSchema = z.object({
  people: z.array(z.string()),
  subgenres: z.array(z.string()),
  keywords: z.array(z.string()),
  genres: z.array(z.string()),
});

export const similarMovieSchema = movieSummarySchema.extend({
  reasons: recommendationReasonsSchema,
});

// A similar film before its reasons are worked out: the summary plus the tags to compare
export const similarCandidateSchema = movieSummarySchema.extend({
  subgenres: z.array(z.string()),
  keywords: z.array(z.string()),
});

// How many films have a keyword (from tag_counts)
export const keywordCountSchema = z.object({
  name: z.string(),
  filmCount: z.number().int(),
});

export const recommendationsSchema = z.object({
  collection: z.object({
    name: z.string().nullable(),
    movies: z.array(movieSummarySchema),
  }),
  director: z.array(movieSummarySchema),
  similar: z.array(similarMovieSchema),
});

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

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const searchResultsSchema = z.array(movieSummarySchema);

// Search by description: "lonely robot in space"
export const discoverQuerySchema = z.object({
  q: z.string().trim().min(3).max(200),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

export const discoverResultsSchema = z.array(movieSummarySchema);

// A film found by embedding, with how close it is to the description (cosine similarity, 0-1)
export const embeddingMatchSchema = movieSummarySchema.extend({
  similarity: z.number(),
});

export type MovieParams = z.infer<typeof movieParamsSchema>;
export type MovieDetail = z.infer<typeof movieDetailSchema>;
export type MovieSummary = z.infer<typeof movieSummarySchema>;
export type Recommendations = z.infer<typeof recommendationsSchema>;
export type RecommendationReasons = z.infer<typeof recommendationReasonsSchema>;
export type SimilarMovie = z.infer<typeof similarMovieSchema>;
export type SimilarCandidate = z.infer<typeof similarCandidateSchema>;
export type KeywordCount = z.infer<typeof keywordCountSchema>;
export type SearchResults = z.infer<typeof searchResultsSchema>;
export type DiscoverQuery = z.infer<typeof discoverQuerySchema>;
export type DiscoverResults = z.infer<typeof discoverResultsSchema>;
export type EmbeddingMatch = z.infer<typeof embeddingMatchSchema>;
export type MovieListQuery = z.infer<typeof movieListQuerySchema>;
export type MovieList = z.infer<typeof movieListSchema>;

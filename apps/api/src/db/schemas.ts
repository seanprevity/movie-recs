import { z } from "zod";
/*
 * Left out on purpose: embedding (384 numbers, only used offline), embedding_source_hash,
 * last_synced_at, keywords_synced_at, created_at, updated_at (ingest bookkeeping) and
 * is_hidden (filter hidden films out in SQL instead).
*/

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

export type MovieRow = z.infer<typeof movieSchema>;

export const personSchema = z.object({
  id: z.number().int(),
  imdbId: z.string().nullable(),
  tmdbId: z.number().int().nullable(),
  name: z.string(),
  birthYear: z.number().int().nullable(),
  deathYear: z.number().int().nullable(),
  profilePath: z.string().nullable(),
  knownForDepartment: z.string().nullable(),
  popularity: z.number().nullable(),
});

export type PersonRow = z.infer<typeof personSchema>;

export const MovieSimilaritySchema = z.object({
  movieId: z.number().int(),
  similarMovieId: z.number().int(),
  signal: z.enum(["graph", "collab", "similar"]),
  score: z.number(),
});

export type MovieSimilarityRow = z.infer<typeof MovieSimilaritySchema>;

export const MovieCountrySchema = z.object({
  movieId: z.number().int(),
  countryId: z.string(),
});

export type MovieCountryRow = z.infer<typeof MovieCountrySchema>;

export const LanguageSchema = z.object({
  iso6391: z.string(),
  englishName: z.string(),
  cohortGroup: z.string(),
});

export type LanguageRow = z.infer<typeof LanguageSchema>;

export const creditsSchema = z.object({
  movieId: z.number().int(),
  personId: z.number().int(),
  role: z.string(),
  characterName: z.string().nullable(),
  creditOrder: z.number().int().nullable(),
  source: z.enum(["imdb", "tmdb"]),
});

export type CreditRow = z.infer<typeof creditsSchema>;

export const countrySchema = z.object({
  iso31661: z.string(),
  englishName: z.string(),
});

export type CountryRow = z.infer<typeof countrySchema>;

// --- How to use it ---

// // Example 1: Validating safe/trusted data (throws if invalid)
// const rawData = {
//   id: "123e4567-e89b-12d3-a456-426614174000",
//   username: "alice_dev",
//   email: "alice@example.com",
//   age: 28,
//   role: "admin",
// };

// try {
//   // .parse() validates and returns data typed as 'User'
//   const validatedUser: User = UserSchema.parse(rawData);
//   console.log("Success!", validatedUser.username);
// } catch (error) {
//   if (error instanceof z.ZodError) {
//     console.error("Validation failed:", error.errors);
//   }
// }

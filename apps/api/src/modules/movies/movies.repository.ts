import type { Sql } from "postgres";
import { movieSchema, type MovieRow } from "../../db/schemas.js";
import { movieSummarySchema, type MovieSummary } from "./movies.schemas.js";
import { z } from "zod";
import { escapeLike } from "../../db/like.js";

export function createMoviesRepository(sql: Sql) {
  const cols = sql`
    id, imdb_id, movielens_id, title, original_title, original_language, overview, tagline,
    release_date::text AS release_date, release_year, decade, runtime_minutes,
    poster_path, backdrop_path, collection_id, collection_name,
    genres, subgenres, keywords, companies,
    imdb_rating, imdb_votes, imdb_title_type, vote_average, vote_count, popularity,
    rating_source, weighted_rating, rating_pct_in_cohort, votes_pct_in_cohort, is_underrated,
    source
  `;

  const summaryCols = sql`
    movies.id, movies.title, movies.release_year, movies.poster_path,
    movies.genres, movies.imdb_rating, movies.weighted_rating, movies.is_underrated
  `;

  return {
    async findById(id: number): Promise<MovieRow | null> {
      const [row] = await sql`
                  SELECT ${cols} 
                  FROM movies 
                  WHERE id = ${id} AND NOT is_hidden`;
      return row ? movieSchema.parse(row) : null;
    },

    async findCollection(
      collectionId: number,
      movieId: number,
      beforeYear: number | null,
    ): Promise<MovieSummary[]> {
      const rows = await sql`
                  SELECT ${summaryCols} 
                    FROM movies 
                   WHERE movies.id <> ${movieId} 
                     AND movies.collection_id = ${collectionId}
                     AND NOT is_hidden
                     ${beforeYear !== null ? sql`AND movies.release_year < ${beforeYear}` : sql``} 
                   ORDER BY movies.release_year`;

      return z.array(movieSummarySchema).parse(rows);
    },

    async findByDirectors(
      id: number,
      beforeYear: number | null,
    ): Promise<MovieSummary[]> {
      const rows = await sql`
                  SELECT ${summaryCols} 
                    FROM movies 
                   WHERE movies.id <> ${id} 
                     AND NOT movies.is_hidden
                     ${beforeYear !== null ? sql`AND movies.release_year < ${beforeYear}` : sql``} 
                     AND movies.id IN (
                         SELECT directed.movie_id
                           FROM credits AS directed
                          WHERE directed.role = 'Director'
                            AND directed.person_id IN (
                                SELECT this_film.person_id
                                  FROM credits AS this_film
                                 WHERE this_film.movie_id = ${id} 
                                   AND this_film.role = 'Director'
                           )
                 )
                 ORDER BY movies.weighted_rating DESC NULLS LAST
                 LIMIT 20`;

      return z.array(movieSummarySchema).parse(rows);
    },

    async findSimilar(
      id: number,
      beforeYear: number | null,
    ): Promise<MovieSummary[]> {
      const rows = await sql`
               SELECT ${summaryCols}
                 FROM movie_similarities
                 JOIN movies on movies.id = movie_similarities.similar_movie_id
                WHERE movie_similarities.movie_id = ${id}
                  AND movie_similarities.signal = 'similar'
                  AND NOT movies.is_hidden
                  ${beforeYear !== null ? sql`AND movies.release_year < ${beforeYear}` : sql``} 
                ORDER BY movie_similarities.score DESC`;
      return z.array(movieSummarySchema).parse(rows);
    },

    async findSearch(q: string, limit: number): Promise<MovieSummary[]> {
      const escaped = escapeLike(q);
      const pattern = `%${escaped}%`;
      const prefix = `${escaped}%`;
      const rows = await sql`
                  SELECT ${summaryCols}
                    FROM movies
                   WHERE NOT movies.is_hidden
                     AND (movies.title ILIKE ${pattern} OR movies.original_title ILIKE ${pattern})
                   ORDER BY lower(movies.title) = lower(${q}) DESC,
                            movies.title ILIKE ${prefix} DESC,
                            movies.imdb_votes DESC NULLS LAST
                   LIMIT ${limit}`;
      return z.array(movieSummarySchema).parse(rows);
    },
  };
}

export type MoviesRepository = ReturnType<typeof createMoviesRepository>;

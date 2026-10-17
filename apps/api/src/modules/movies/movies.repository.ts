import type { Sql } from "postgres";
import { movieSchema, type MovieRow } from "../../db/schemas.js";
import {
  movieSummarySchema,
  type MovieList,
  type MovieListQuery,
  type MovieSummary,
} from "@movie-recs/shared";
import { z } from "zod";
import {
  escapeLike,
  CANDIDATE_THRESHOLD,
  KEEP_SIMILARITY,
  searchPattern,
} from "../../db/like.js";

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
    movies.genres, movies.imdb_rating, movies.weighted_rating, movies.is_underrated,
    movies.runtime_minutes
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
      const { pattern, prefix, fuzzy, oneWord, maxEdits } = searchPattern(q);
      return sql.begin(async (tx) => {
        if (fuzzy)
          await tx`SELECT set_config('pg_trgm.word_similarity_threshold', ${String(CANDIDATE_THRESHOLD)}, true)`;
        const rows = await tx`
          WITH candidates AS (
            SELECT movies.id
              FROM movies
             WHERE NOT movies.is_hidden
               AND (movies.title ILIKE ${pattern}
                    OR movies.original_title ILIKE ${pattern}
                    OR (${fuzzy} AND ${q} OPERATOR(extensions.<%) movies.title))
          )
          SELECT ${summaryCols}
            FROM candidates
            JOIN movies ON movies.id = candidates.id
            -- Fewest letters changed between the search and any word of the title
            LEFT JOIN LATERAL (
              SELECT min(extensions.levenshtein(word, lower(${q}))) AS edits
                FROM unnest(regexp_split_to_array(lower(movies.title), '[^[:alnum:]]+')) AS word
               WHERE ${oneWord} AND length(word) >= 3
            ) AS typo ON true
           WHERE movies.title ILIKE ${pattern}
              OR movies.original_title ILIKE ${pattern}
              OR extensions.word_similarity(${q}, movies.title) >= ${KEEP_SIMILARITY}
              OR typo.edits <= ${maxEdits}
           ORDER BY lower(movies.title) = lower(${q}) DESC,
                    movies.title ILIKE ${prefix} DESC,
                    movies.title ILIKE ${pattern} DESC,
                    typo.edits ASC NULLS LAST,
                    extensions.word_similarity(${q}, movies.title) DESC,
                    movies.imdb_votes DESC NULLS LAST
           LIMIT ${limit}`;
        return z.array(movieSummarySchema).parse(rows);
      });
    },

    async findByFilter(filter: MovieListQuery): Promise<MovieList> {
      let where = sql`NOT movies.is_hidden`;
      if (filter.genre !== undefined) {
        where = sql`${where} AND movies.genres @> ${[filter.genre]}`;
      }
      if (filter.decade !== undefined) {
        where = sql`${where} AND movies.decade = ${filter.decade}`;
      }
      if (filter.language !== undefined) {
        where = sql`${where} AND movies.original_language = ${filter.language}`;
      }
      if (filter.underrated !== undefined) {
        where = sql`${where} AND movies.is_underrated = ${filter.underrated}`;
      }
      if (filter.country !== undefined) {
        where = sql`${where} AND EXISTS (
                              SELECT 1 FROM movie_countries
                              WHERE movie_countries.movie_id = movies.id
                                 AND movie_countries.country_id = ${filter.country})`;
      }
      if (filter.director !== undefined) {
        where = sql`${where} AND EXISTS (
                              SELECT 1 FROM credits
                              WHERE credits.movie_id = movies.id
                                 AND credits.role = 'Director'
                                 AND credits.person_id = ${filter.director})`;
      }
      if (filter.actor !== undefined) {
        where = sql`${where} AND EXISTS (
                              SELECT 1 FROM credits
                              WHERE credits.movie_id = movies.id
                                 AND credits.role = 'Cast'
                                 AND credits.person_id = ${filter.actor})`;
      }
      if (filter.company !== undefined) {
        where = sql`${where} AND movies.companies @> ${[filter.company]}`;
      }
      if (filter.keyword !== undefined) {
        where = sql`${where} AND movies.keywords @> ${[filter.keyword]}`;
      }
      if (filter.maxRuntime !== undefined) {
        where = sql`${where} AND movies.runtime_minutes <= ${filter.maxRuntime}`;
      }
      if (filter.minRuntime !== undefined) {
        where = sql`${where} AND movies.runtime_minutes >= ${filter.minRuntime}`;
      }
      if (filter.subgenre !== undefined) {
        where = sql`${where} AND movies.subgenres @> ${[filter.subgenre]}`;
      }

      const orderBy = {
        rating: sql`movies.weighted_rating DESC NULLS LAST`,
        popular: sql`movies.imdb_votes DESC NULLS LAST`,
        newest: sql`movies.release_date DESC NULLS LAST`,
        oldest: sql`movies.release_date ASC NULLS LAST`,
      }[filter.sort];
      const limit = filter.limit;
      const page = filter.page;

      const rows = await sql`
                  SELECT ${summaryCols}, count(*) OVER ()::int AS total
                    FROM movies
                   WHERE ${where}
                   ORDER BY ${orderBy}, movies.id
                   LIMIT ${limit}
                  OFFSET ${(page - 1) * limit}`;

      let total: number | undefined = rows[0]?.total;
      if (total === undefined) {
        // Past the last page there are no rows to read the total from, so count separately
        const [row] = await sql<{ count: number }[]>`
                            SELECT count(*)::int AS count FROM movies WHERE ${where}`;
        total = row?.count ?? 0;
      }
      return {
        results: z.array(movieSummarySchema).parse(rows),
        page,
        limit,
        total,
      };
    },
  };
}

export type MoviesRepository = ReturnType<typeof createMoviesRepository>;

import type { Sql } from "postgres";
import { movieSchema, type MovieRow } from "../../db/schemas.js";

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

  return {
    async findById(id: number): Promise<MovieRow | null> {
      const [row] =
        await sql`SELECT ${cols} FROM movies WHERE id = ${id} AND NOT is_hidden`;
      return row ? movieSchema.parse(row) : null;
    },
  };
}

export type MoviesRepository = ReturnType<typeof createMoviesRepository>;

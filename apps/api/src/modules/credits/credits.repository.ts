import type { Sql } from "postgres";
import { z } from "zod";
import {
  creditSchema,
  moviePersonSchema,
  type CreditRow,
  type MoviePerson,
} from "@movie-recs/shared";

export function createCreditsRepository(sql: Sql) {
  const cols = sql`credits.person_id, people.name, credits.role, credits.character_name, 
                   credits.credit_order, people.profile_path`;

  return {
    async findByMovieId(id: number): Promise<CreditRow[]> {
      const rows = await sql`
                  SELECT ${cols} 
                  FROM credits 
                  JOIN people ON people.id = credits.person_id
                  WHERE credits.movie_id = ${id}
                  ORDER BY credits.credit_order
                  NULLS LAST, credits.role, people.name`;

      return z.array(creditSchema).parse(rows);
    },

    // Cast and crew of a film and of each of its similar films, in one query, to see who they share
    async findPeopleOfFilmAndSimilar(id: number): Promise<MoviePerson[]> {
      const rows = await sql`
                  SELECT credits.movie_id, credits.person_id, people.name,
                         credits.role, credits.credit_order
                  FROM credits
                  JOIN people ON people.id = credits.person_id
                  WHERE credits.movie_id IN (
                          SELECT ${id}::integer
                          UNION ALL
                          SELECT similar_movie_id
                            FROM movie_similarities
                           WHERE movie_id = ${id} AND signal = 'similar'
                        )`;

      return z.array(moviePersonSchema).parse(rows);
    },
  };
}

export type CreditsRepository = ReturnType<typeof createCreditsRepository>;

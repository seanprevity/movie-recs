import {
  personCreditSchema,
  personSummarySchema,
  type PersonDetail,
  type PersonSearchResults,
} from "@movie-recs/shared";
import type { Sql } from "postgres";
import { z } from "zod";
import { escapeLike } from "../../db/like.js";

export function createPeopleRepository(sql: Sql) {
  const movieSummaryCols = sql`
    m.id, m.title, m.release_year, m.poster_path,
    m.genres, m.imdb_rating, m.weighted_rating, m.is_underrated,
    m.runtime_minutes
  `;

  return {
    async search(q: string, limit: number): Promise<PersonSearchResults> {
      const escaped = escapeLike(q);
      const pattern = `%${escaped}%`;
      const prefix = `${escaped}%`;
      const rows = await sql`
        SELECT p.id, p.name, p.profile_path
          FROM people p
         WHERE p.name ILIKE ${pattern}
           AND EXISTS (
                 SELECT 1 FROM credits c JOIN movies m ON m.id = c.movie_id
                  WHERE c.person_id = p.id AND NOT m.is_hidden
               )
         ORDER BY (p.name ILIKE ${prefix}) DESC, p.popularity DESC NULLS LAST, p.name
         LIMIT ${limit}
      `;
      return z.array(personSummarySchema).parse(rows);
    },

    async findById(id: number): Promise<PersonDetail | null> {
      const [person] = await sql`
        SELECT id, name, profile_path, known_for_department
          FROM people
         WHERE id = ${id}
      `;
      if (!person) return null;

      const credits = await sql`
        SELECT ${movieSummaryCols}, c.role, c.character_name
          FROM credits c
          JOIN movies m ON m.id = c.movie_id
         WHERE c.person_id = ${id} AND NOT m.is_hidden
         ORDER BY m.release_year DESC NULLS LAST, m.title
      `;

      return {
        id: person.id,
        name: person.name,
        profilePath: person.profilePath,
        knownForDepartment: person.knownForDepartment,
        credits: z.array(personCreditSchema).parse(credits),
      };
    },
  };
}

export type PeopleRepository = ReturnType<typeof createPeopleRepository>;

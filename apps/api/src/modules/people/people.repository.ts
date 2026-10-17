import {
  personCreditSchema,
  personSummarySchema,
  type PersonDetail,
  type PersonSearchResults,
} from "@movie-recs/shared";
import type { Sql } from "postgres";
import { z } from "zod";
import {
  escapeLike,
  CANDIDATE_THRESHOLD,
  KEEP_SIMILARITY,
  searchPattern,
} from "../../db/like.js";

export function createPeopleRepository(sql: Sql) {
  const movieSummaryCols = sql`
    m.id, m.title, m.release_year, m.poster_path,
    m.genres, m.imdb_rating, m.weighted_rating, m.is_underrated,
    m.runtime_minutes, m.imdb_votes
  `;

  return {
    async search(q: string, limit: number): Promise<PersonSearchResults> {
      const { pattern, prefix, fuzzy, oneWord, maxEdits } = searchPattern(q);
      return sql.begin(async (tx) => {
        if (fuzzy)
          await tx`SELECT set_config('pg_trgm.word_similarity_threshold', ${String(CANDIDATE_THRESHOLD)}, true)`;
        const rows = await tx`
          WITH candidates AS (
            SELECT p.id
              FROM people p
             WHERE p.name ILIKE ${pattern}
                OR (${fuzzy} AND ${q} OPERATOR(extensions.<%) p.name)
          )
          SELECT p.id, p.name, p.profile_path
            FROM candidates
            JOIN people p ON p.id = candidates.id
            -- Fewest letters changed between the search and any word of the name
            LEFT JOIN LATERAL (
              SELECT min(extensions.levenshtein(word, lower(${q}))) AS edits
                FROM unnest(regexp_split_to_array(lower(p.name), '[^[:alnum:]]+')) AS word
               WHERE ${oneWord} AND length(word) >= 3
            ) AS typo ON true
           WHERE (p.name ILIKE ${pattern}
                  OR extensions.word_similarity(${q}, p.name) >= ${KEEP_SIMILARITY}
                  OR typo.edits <= ${maxEdits})
             AND EXISTS (
                   SELECT 1 FROM credits c JOIN movies m ON m.id = c.movie_id
                    WHERE c.person_id = p.id AND NOT m.is_hidden
                 )
           ORDER BY lower(p.name) = lower(${q}) DESC,
                    (p.name ILIKE ${prefix}) DESC,
                    (p.name ILIKE ${pattern}) DESC,
                    typo.edits ASC NULLS LAST,
                    extensions.word_similarity(${q}, p.name) DESC,
                    p.popularity DESC NULLS LAST,
                    p.name
           LIMIT ${limit}`;
        return z.array(personSummarySchema).parse(rows);
      });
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

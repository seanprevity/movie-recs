import {
  termSearchResultsSchema,
  type TermKind,
  type TermSearchResults,
} from "@movie-recs/shared";
import type { Sql } from "postgres";
import { escapeLike } from "../../db/like.js";

export function createTermsRepository(sql: Sql) {
  return {
    async search(
      kind: TermKind,
      q: string,
      limit: number,
    ): Promise<TermSearchResults> {
      const escaped = escapeLike(q);
      const pattern = `%${escaped}%`;
      const prefix = `${escaped}%`;
      const rows = await sql`
                        SELECT name AS value,
                               name AS label,
                               film_count AS count
                          FROM tag_counts
                         WHERE kind = ${kind} 
                           AND name ILIKE ${pattern}
                         ORDER BY (name ILIKE ${prefix}) DESC, film_count DESC, name
                         LIMIT ${limit}`;
      return termSearchResultsSchema.parse(rows);
    },
  };
}

export type TermsRepository = ReturnType<typeof createTermsRepository>;

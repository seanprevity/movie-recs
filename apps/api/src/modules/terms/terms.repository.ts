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
      const match = q === "" ? sql`` : sql`AND name ILIKE ${`%${escaped}%`}`;
      const startsWith =
        q === "" ? sql`` : sql`(name ILIKE ${`${escaped}%`}) DESC,`;
      const rows = await sql`
        SELECT name AS value,
               name AS label,
               film_count AS count
          FROM tag_counts
         WHERE kind = ${kind} ${match}
         ORDER BY ${startsWith} film_count DESC, name
         LIMIT ${limit}`;
      return termSearchResultsSchema.parse(rows);
    },
  };
}

export type TermsRepository = ReturnType<typeof createTermsRepository>;

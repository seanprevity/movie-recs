import type { Sql } from "postgres";
import { z } from "zod";
import { creditSchema, type CreditRow } from "./credits.schemas.js";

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
  };
}

export type CreditsRepository = ReturnType<typeof createCreditsRepository>;

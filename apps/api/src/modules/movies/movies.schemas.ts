import { z } from "zod";
import { movieSchema } from "../../db/schemas.js";
import { creditSchema } from "../credits/credits.schemas.js";

// These are the defined shapes that the routes accept/return

// GET /movies/:id - arrives as string, coerced into number, forced to be positive int
export const movieParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// return shape for /movies/:id
export const movieDetailSchema = movieSchema
  .omit({
    movielensId: true,
    imdbTitleType: true,
    popularity: true,
    ratingPctInCohort: true,
    votesPctInCohort: true,
    source: true,
  })
  .extend({ credits: z.array(creditSchema) });

export const errorSchema = z.object({ message: z.string() });

export type MovieParams = z.infer<typeof movieParamsSchema>;
export type MovieDetail = z.infer<typeof movieDetailSchema>;

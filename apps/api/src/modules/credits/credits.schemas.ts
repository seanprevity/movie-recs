import { z } from "zod";

export const creditSchema = z.object({
  personId: z.number().int(),
  name: z.string(),
  role: z.string(),
  characterName: z.string().nullable(),
  creditOrder: z.number().int().nullable(),
  profilePath: z.string().nullable(),
});

export type CreditRow = z.infer<typeof creditSchema>;

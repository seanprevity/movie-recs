import type { TermKind, TermSearchResults } from "@movie-recs/shared";
import type { TermsRepository } from "./terms.repository.js";

export function createTermsService(terms: TermsRepository) {
  return {
    async searchTerms(
      kind: TermKind,
      q: string,
      limit: number,
    ): Promise<TermSearchResults> {
      const res = await terms.search(kind, q, limit);
      return res;
    },
  };
}

export type TermsService = ReturnType<typeof createTermsService>;

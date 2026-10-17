/** Escapes LIKE/ILIKE wildcards so the text matches literally: "100%" finds "100%", not "100<anything>". */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/*
 * Settings shared by film and people search.
 *
 * Search matches in two ways:
 *   1. Substring: the name contains what was typed ("god" finds "The Godfather"). Works from 1 character.
 *   2. Typo-tolerant, from 4 characters: "godfahter" finds "The Godfather", "lodnon" finds "London".
 *      Trigram similarity (pg_trgm) picks look-alike candidates using the trigram index; edit
 *      distance (how many letters you'd change to turn one word into another) then keeps only close ones.
 */
export function searchPattern(q: string) {
  const escaped = escapeLike(q);
  return {
    pattern: `%${escaped}%`,
    prefix: `${escaped}%`,
    // Typo matching on 1-3 characters would match almost everything
    fuzzy: q.length >= 4,
    // Edit distance is compared word by word, so it only applies to one-word searches
    oneWord: !/\s/.test(q),
    // Up to 4 letters may have one wrong letter, longer words two ("lodnon" -> "london" is two)
    maxEdits: q.length <= 4 ? 1 : 2,
  };
}

// How alike (0 to 1) a name must be for the trigram index to return it as a candidate. Low on
// purpose: the edit-distance check is what filters out the noise.
export const CANDIDATE_THRESHOLD = 0.25;

// Candidates at least this alike are kept even without one close word, which covers multi-word
// typos like "pulp fictoin".
export const KEEP_SIMILARITY = 0.45;

import type { RecommendationReasons } from "@movie-recs/shared";
import { capitalizeWords } from "@/lib/names";

const MAX_ITEMS = 3;

/**
 * One short line for under a poster: "Heath Ledger · Heist · Organized Crime".
 * People first, then subgenres, then keywords. Shared genres only when nothing more specific
 * is shared, and "Similar themes" when not even a genre is (the match came from the synopsis).
 */
export function formatReasons(reasons: RecommendationReasons): string {
  const items = [...reasons.people, ...reasons.subgenres, ...reasons.keywords]
    .slice(0, MAX_ITEMS)
    .map(capitalizeWords);
  if (items.length > 0) return items.join(" · ");

  if (reasons.genres.length > 0) {
    return reasons.genres.slice(0, 2).map(capitalizeWords).join(" · ");
  }

  return "Similar themes";
}

import type { MoviePerson, RecommendationReasons } from "@movie-recs/shared";

// Roles that say the most about a film come first. Cast billed in the top 5 count as "Lead cast".
const ROLE_RANK = [
  "Director",
  "Writer",
  "Lead cast",
  "Original Music Composer",
  "Director of Photography",
  "Editor",
  "Cast",
];

const MAX_PEOPLE = 2;
const MAX_TAGS = 3;

type Tags = { genres: string[]; subgenres: string[]; keywords: string[] };

type MatchInput = {
  source: Tags; // source film
  film: Tags; // another film
  sourcePeople: MoviePerson[]; // cast/crew of the source film
  filmPeople: MoviePerson[]; // cast/crew of the similar film
  keywordCounts: Map<string, number>; // how many films have each keyword
};

/* What a similar film has in common with the film being viewed. */
export function explainMatch({
  source,
  film,
  sourcePeople,
  filmPeople,
  keywordCounts,
}: MatchInput): RecommendationReasons {
  // 1. People: everyone on both films, ranked by the most telling role they had on the source film
  const rankOf = new Map<number, number>();
  for (const person of sourcePeople) {
    const rank = roleRank(person);
    rankOf.set(
      person.personId,
      Math.min(rank, rankOf.get(person.personId) ?? rank),
    );
  }
  const shared = new Map<number, string>(); // personId -> name
  for (const person of filmPeople) {
    if (rankOf.has(person.personId)) shared.set(person.personId, person.name);
  }
  const people = [...shared]
    .sort(([a], [b]) => rankOf.get(a)! - rankOf.get(b)!)
    .map(([, name]) => name)
    .slice(0, MAX_PEOPLE);

  // 2. Subgenres both films have (neo-noir, heist...)
  const subgenres = intersect(film.subgenres, source.subgenres).slice(
    0,
    MAX_TAGS,
  );

  // 3. Keywords both films have, without repeating a subgenre, rarest first:
  //    "time loop" says more about a pair of films than "new york city"
  const subgenreSet = new Set(subgenres.map((s) => s.toLowerCase()));
  const keywords = intersect(film.keywords, source.keywords)
    .filter((k) => !subgenreSet.has(k.toLowerCase()))
    .sort((a, b) => count(keywordCounts, a) - count(keywordCounts, b))
    .slice(0, MAX_TAGS);

  // 4. Genres only as a fallback, when nothing more specific is shared
  const nothingSpecific =
    people.length === 0 && subgenres.length === 0 && keywords.length === 0;
  const genres = nothingSpecific ? intersect(film.genres, source.genres) : [];

  return { people, subgenres, keywords, genres };
}

function roleRank(person: MoviePerson): number {
  const role =
    person.role === "Cast" &&
    person.creditOrder !== null &&
    person.creditOrder <= 4
      ? "Lead cast"
      : person.role;
  const rank = ROLE_RANK.indexOf(role);
  return rank === -1 ? ROLE_RANK.length : rank;
}

/** Items in a that are also in b, in a's order. */
function intersect(a: string[], b: string[]): string[] {
  const inB = new Set(b);
  return a.filter((item) => inB.has(item));
}

/** Unknown keywords sort last. */
function count(counts: Map<string, number>, keyword: string): number {
  return counts.get(keyword) ?? Number.MAX_SAFE_INTEGER;
}

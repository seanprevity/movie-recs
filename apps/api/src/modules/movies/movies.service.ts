import type { CreditsRepository } from "../credits/credits.repository.js";
import type { MoviesRepository } from "./movies.repository.js";
import { explainMatch } from "./reasons.js";
import { embedQuery } from "../../lib/embedder.js";
import type {
  EmbeddingMatch,
  MovieDetail,
  MovieList,
  MovieListQuery,
  MovieSummary,
  Recommendations,
} from "@movie-recs/shared";

export function createMoviesService(
  movies: MoviesRepository,
  credits: CreditsRepository,
) {
  return {
    async getMovie(id: number): Promise<MovieDetail | null> {
      const [movie, creditList] = await Promise.all([
        movies.findById(id),
        credits.findByMovieId(id),
      ]);
      if (!movie) return null;
      return { ...movie, credits: creditList };
    },

    async getRecommendations(id: number): Promise<Recommendations | null> {
      const movie = await movies.findById(id);
      if (!movie) return null;

      const [collection, byDirector, bySimilar, people, keywordCounts] =
        await Promise.all([
          movie.collectionId !== null
            ? movies.findCollection(movie.collectionId, id)
            : Promise.resolve([]),
          movies.findByDirectors(id),
          movies.findSimilar(id),
          credits.findPeopleOfFilmAndSimilar(id),
          movies.findKeywordCounts(movie.keywords),
        ]);

      const seen = new Set(collection.map((m) => m.id));
      const director = byDirector.filter((m) => !seen.has(m.id));
      director.forEach((m) => seen.add(m.id));

      const candidates = bySimilar.filter((m) => !seen.has(m.id));
      const sourcePeople = people.filter((p) => p.movieId === id);

      const similar = candidates.map(({ subgenres, keywords, ...summary }) => ({
        ...summary,
        reasons: explainMatch({
          source: movie,
          film: { genres: summary.genres, subgenres, keywords },
          sourcePeople,
          filmPeople: people.filter((p) => p.movieId === summary.id),
          keywordCounts,
        }),
      }));

      return {
        collection: { name: movie.collectionName, movies: collection },
        director,
        similar,
      };
    },

    async getSearch(q: string, limit: number): Promise<MovieSummary[]> {
      const search = await movies.findSearch(q, limit);
      return search;
    },

    async getMovieList(filter: MovieListQuery): Promise<MovieList> {
      const movieList = await movies.findByFilter(filter);
      return movieList;
    },

    // Films that match a description ("lonely robot in space"), best first
    async getDiscover(q: string, limit: number): Promise<MovieSummary[]> {
      const vector = await embedQuery(q);
      // Twice as many as needed, so the re-rank below has room to reorder
      const matches = await movies.findByEmbedding(vector, limit * 2);

      return matches
        .map((match) => ({ match, score: discoverScore(match) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ match: { similarity: _, ...summary } }) => summary);
    },
  };
}

const DISCOVER_WEIGHTS = { similarity: 0.85, rating: 0.15 };
function discoverScore(match: EmbeddingMatch): number {
  const rating = (match.weightedRating ?? 0) / 10;
  return (
    DISCOVER_WEIGHTS.similarity * match.similarity +
    DISCOVER_WEIGHTS.rating * rating
  );
}

export type MoviesService = ReturnType<typeof createMoviesService>;

import type { CreditsRepository } from "../credits/credits.repository.js";
import type { MoviesRepository } from "./movies.repository.js";
import type {
  MovieDetail,
  MovieList,
  MovieListQuery,
  MovieSummary,
  Recommendations,
} from "./movies.schemas.js";

export function createMoviesService(
  movies: MoviesRepository,
  credits: CreditsRepository,
) {
  return {
    async getMovie(id: number): Promise<MovieDetail | null> {
      const movie = await movies.findById(id);
      if (!movie) return null;
      const creditList = await credits.findByMovieId(id);
      return { ...movie, credits: creditList };
    },

    async getRecommendations(
      id: number,
      before: boolean,
    ): Promise<Recommendations | null> {
      const movie = await movies.findById(id);
      if (!movie) return null;

      const beforeYear = before ? movie.releaseYear : null;
      let collection: MovieSummary[] = [];
      const seen = new Set<number>();
      if (movie.collectionId !== null) {
        collection = await movies.findCollection(
          movie.collectionId,
          id,
          beforeYear,
        );
        collection.forEach((m) => seen.add(m.id));
      }

      const byDirector = await movies.findByDirectors(id, beforeYear);
      const director = byDirector.filter((m) => !seen.has(m.id));
      director.forEach((m) => seen.add(m.id));

      const bySimilar = await movies.findSimilar(id, beforeYear);
      const similar = bySimilar.filter((m) => !seen.has(m.id));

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
  };
}

export type MoviesService = ReturnType<typeof createMoviesService>;

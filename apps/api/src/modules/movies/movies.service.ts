import type { CreditsRepository } from "../credits/credits.repository.js";
import type { MoviesRepository } from "./movies.repository.js";
import type {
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

    async getRecommendations(
      id: number,
      before: boolean,
    ): Promise<Recommendations | null> {
      const movie = await movies.findById(id);
      if (!movie) return null;

      const beforeYear = before ? movie.releaseYear : null;
      const [collection, byDirector, bySimilar] = await Promise.all([
        movie.collectionId !== null
          ? movies.findCollection(movie.collectionId, id, beforeYear)
          : Promise.resolve([]),
        movies.findByDirectors(id, beforeYear),
        movies.findSimilar(id, beforeYear),
      ]);
      const seen = new Set(collection.map((m) => m.id));
      const director = byDirector.filter((m) => !seen.has(m.id));
      director.forEach((m) => seen.add(m.id));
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

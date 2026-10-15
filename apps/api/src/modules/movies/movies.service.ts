import type { CreditsRepository } from "../credits/credits.repository.js";
import type { MoviesRepository } from "./movies.repository.js";
import type { MovieDetail } from "./movies.schemas.js";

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
  };
}

export type MoviesService = ReturnType<typeof createMoviesService>;

import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { MoviesService } from "./movies.service.js";
import {
  errorSchema,
  movieDetailSchema,
  movieListQuerySchema,
  movieListSchema,
  movieParamsSchema,
  recommendationsQuerySchema,
  recommendationsSchema,
  searchQuerySchema,
  searchResultsSchema,
} from "@movie-recs/shared";

type MoviesRoutesOptions = { service: MoviesService };

export const moviesRoutes: FastifyPluginAsyncZod<MoviesRoutesOptions> = async (
  app,
  { service },
) => {
  app.get(
    "/:id",
    {
      schema: {
        params: movieParamsSchema,
        response: {
          200: movieDetailSchema,
          404: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const film = await service.getMovie(request.params.id);
      if (!film) {
        return reply.code(404).send({ message: "Movie not found." });
      }
      return film;
    },
  );

  app.get(
    "/:id/recommendations",
    {
      schema: {
        params: movieParamsSchema,
        querystring: recommendationsQuerySchema,
        response: {
          200: recommendationsSchema,
          404: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const recs = await service.getRecommendations(
        request.params.id,
        request.query.before,
      );
      if (!recs) {
        return reply.code(404).send({ message: "Movie not found." });
      }
      return recs;
    },
  );

  app.get(
    "/search",
    {
      config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
      schema: {
        querystring: searchQuerySchema,
        response: {
          200: searchResultsSchema,
        },
      },
    },
    async (request) => {
      const search = await service.getSearch(
        request.query.q,
        request.query.limit,
      );
      return search;
    },
  );

  app.get(
    "/",
    {
      schema: {
        querystring: movieListQuerySchema,
        response: {
          200: movieListSchema,
        },
      },
    },
    async (request) => {
      const movieList = await service.getMovieList(request.query);
      return movieList;
    },
  );
};

import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { MoviesService } from "./movies.service.js";
import {
  errorSchema,
  movieDetailSchema,
  movieParamsSchema,
  recommendationsQuerySchema,
  recommendationsSchema,
  searchQuerySchema,
  searchSchema,
} from "./movies.schemas.js";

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
        return reply.code(404).send({ message: "Recommendations not found." });
      }
      return recs;
    },
  );

  app.get(
    "/search",
    {
      schema: {
        querystring: searchQuerySchema,
        response: {
          200: searchSchema,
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
};

import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { MoviesService } from "./movies.service.js";
import {
  errorSchema,
  movieDetailSchema,
  movieParamsSchema,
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
};

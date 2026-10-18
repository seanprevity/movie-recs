import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { PeopleService } from "./people.service.js";
import {
  errorSchema,
  personDetailSchema,
  personParamsSchema,
  personSearchQuerySchema,
  personSearchResultsSchema,
} from "@movie-recs/shared";

type PeopleRoutesOptions = { service: PeopleService };

export const peopleRoutes: FastifyPluginAsyncZod<PeopleRoutesOptions> = async (
  app,
  { service },
) => {
  app.get(
    "/search",
    {
      config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
      schema: {
        querystring: personSearchQuerySchema,
        response: {
          200: personSearchResultsSchema,
        },
      },
    },
    async (request) => {
      const res = await service.searchPeople(
        request.query.q,
        request.query.limit,
      );
      return res;
    },
  );

  app.get(
    "/:id",
    {
      schema: {
        params: personParamsSchema,
        response: {
          200: personDetailSchema,
          404: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const res = await service.getPerson(request.params.id);
      if (!res) return reply.code(404).send({ message: "Person not found." });
      return res;
    },
  );
};

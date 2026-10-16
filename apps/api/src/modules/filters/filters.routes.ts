import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { filtersSchema } from "./filters.schemas.js";
import type { FilterService } from "./filters.service.js";

type FilterRouteOptions = { service: FilterService };

export const filterRoutes: FastifyPluginAsyncZod<FilterRouteOptions> = async (
  app,
  { service },
) => {
  app.get(
    "/",
    {
      schema: {
        response: {
          200: filtersSchema,
        },
      },
    },
    async (_request, reply) => {
      const filters = await service.getFilters();
      reply.header("Cache-Control", "public, max-age=3600");
      return filters;
    },
  );
};

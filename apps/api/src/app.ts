import fastify, { type FastifyServerOptions } from "fastify";
import type { Sql } from "postgres";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import z from "zod";
import { createMoviesService } from "./modules/movies/movies.service.js";
import { createMoviesRepository } from "./modules/movies/movies.repository.js";
import { moviesRoutes } from "./modules/movies/movies.routes.js";
import { createCreditsRepository } from "./modules/credits/credits.repository.js";
import { createFilterService } from "./modules/filters/filters.service.js";
import { createFilterRepository } from "./modules/filters/filters.repository.js";
import { filterRoutes } from "./modules/filters/filters.routes.js";
import cors from "@fastify/cors";

type AppOptions = {
  sql: Sql;
  logger?: FastifyServerOptions["logger"];
  corsOrigin?: string;
};

export function buildApp({ sql, logger = false, corsOrigin }: AppOptions) {
  const app = fastify({ logger }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(cors, { origin: corsOrigin ?? false });

  // Routes
  app.get(
    "/health",
    {
      schema: {
        response: {
          200: z.object({ status: z.literal("ok") }),
          503: z.object({ status: z.literal("error"), message: z.string() }),
        },
      },
    },
    async (request, reply) => {
      try {
        await sql`SELECT 1`;
        return { status: "ok" as const };
      } catch (error) {
        request.log.error(error, "health check: database unreachable");
        return reply
          .code(503)
          .send({ status: "error", message: "database unreachable" });
      }
    },
  );

  const moviesService = createMoviesService(
    createMoviesRepository(sql),
    createCreditsRepository(sql),
  );
  app.register(moviesRoutes, { prefix: "/movies", service: moviesService });

  // register filterrs
  const filtersService = createFilterService(createFilterRepository(sql));
  app.register(filterRoutes, { prefix: "/filters", service: filtersService });

  return app;
}

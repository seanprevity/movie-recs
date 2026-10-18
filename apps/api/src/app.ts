import fastify, { type FastifyError, type FastifyServerOptions } from "fastify";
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
import { createPeopleService } from "./modules/people/people.service.js";
import { createPeopleRepository } from "./modules/people/people.repository.js";
import { peopleRoutes } from "./modules/people/people.routes.js";
import { createTermsService } from "./modules/terms/terms.service.js";
import { createTermsRepository } from "./modules/terms/terms.repository.js";
import { termsRoutes } from "./modules/terms/terms.routes.js";
import rateLimit from "@fastify/rate-limit";

type AppOptions = {
  sql: Sql;
  logger?: FastifyServerOptions["logger"];
  corsOrigin?: string;
  internalKey?: string | undefined;
};

export function buildApp({
  sql,
  logger = false,
  corsOrigin,
  internalKey,
}: AppOptions) {
  const app = fastify({
    logger,
    trustProxy: true,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(cors, { origin: corsOrigin ?? false });
  app.register(rateLimit, {
    max: 300,
    timeWindow: "1 minute",
    allowList: (request) =>
      !!internalKey && request.headers["x-internal-key"] === internalKey,
  });

  app.setErrorHandler<FastifyError>((error, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) {
      // Full details go to the log for you; the visitor gets a plain message
      request.log.error(error);
      return reply
        .code(500)
        .send({ message: "Something went wrong. Try again in a moment." });
    }
    // 400s (bad input) and 429s (rate limit) are safe to show as they are
    return reply.code(status).send({ message: error.message });
  });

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

  const filtersService = createFilterService(createFilterRepository(sql));
  app.register(filterRoutes, { prefix: "/filters", service: filtersService });

  const peopleService = createPeopleService(createPeopleRepository(sql));
  app.register(peopleRoutes, { prefix: "/people", service: peopleService });

  const termsService = createTermsService(createTermsRepository(sql));
  app.register(termsRoutes, { prefix: "/terms", service: termsService });

  return app;
}

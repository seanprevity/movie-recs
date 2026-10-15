import fastify, { type FastifyServerOptions } from "fastify";
import type { Sql } from "postgres";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import z from "zod";

type AppOptions = {
  sql: Sql;
  logger?: FastifyServerOptions["logger"];
};

export function buildApp({ sql, logger = false }: AppOptions) {
  const app = fastify({ logger }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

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

  // app.register(moviesRoutes, { prefix: "/movies", ... })

  return app;
}

import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { TermsService } from "./terms.service.js";
import {
  termSearchQuerySchema,
  termSearchResultsSchema,
} from "@movie-recs/shared";

type TermsRoutesOptions = { service: TermsService };

export const termsRoutes: FastifyPluginAsyncZod<TermsRoutesOptions> = async (
  app,
  { service },
) => {
  app.get(
    "/search",
    {
      schema: {
        querystring: termSearchQuerySchema,
        response: {
          200: termSearchResultsSchema,
        },
      },
    },
    async (request) => {
      const res = await service.searchTerms(
        request.query.kind,
        request.query.q,
        request.query.limit,
      );
      return res;
    },
  );
};

import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { sql } from "./db/client.js";
import { embedQuery } from "./lib/embedder.js";

const app = buildApp({
  sql,
  logger: {
    level: env.NODE_ENV === "production" ? "info" : "debug",
    ...(env.NODE_ENV === "development" && {
      transport: { target: "pino-pretty" },
    }),
  },
  corsOrigin: env.CORS_ORIGIN,
  internalKey: env.INTERNAL_API_KEY,
});

// close db when fastify stops
app.addHook("onClose", async () => {
  await sql.end();
});

// handle ctrl+c or server stopping - finish in-flight reqs then exit
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    app.log.info(`${signal} received, shutting down`);
    await app.close();
    process.exit(0);
  });
}

// Load the description-search model now, so the first visitor to use it doesn't wait for it.
// Not awaited: the server starts taking requests while it loads.
embedQuery("warm up").catch((error) =>
  app.log.error(error, "couldn't load the embedding model"),
);

try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

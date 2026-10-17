import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { sql } from "./db/client.js";

describe("GET /health", () => {
  const app = buildApp({ sql });

  afterAll(async () => {
    await app.close();
    await sql.end();
  });

  it("returns 200 when the database answers", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("returns 503 when the database is unreachable", async () => {
    // Port 1 has nothing listening, so every query fails fast
    const deadSql = postgres("postgres://postgres@localhost:1/none", {
      connect_timeout: 1,
    });
    const brokenApp = buildApp({ sql: deadSql });

    const response = await brokenApp.inject({ method: "GET", url: "/health" });

    try {
      expect(response.statusCode).toBe(503);
      expect(response.json()).toEqual({
        status: "error",
        message: "database unreachable",
      });
    } finally {
      await brokenApp.close();
      await deadSql.end({ timeout: 0 }); // don't wait for queries still retrying the dead connection
    }
  });
});

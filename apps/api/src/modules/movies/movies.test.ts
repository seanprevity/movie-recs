import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { sql } from "../../db/client.js";
import postgres from "postgres";
import { movieDetailSchema } from "./movies.schemas.js";

describe("GET /movies/:id", () => {
  const app = buildApp({ sql });

  afterAll(async () => {
    await app.close();
    await sql.end();
  });

  it("returns 200 and the film + cast when it exists", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/949",
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(() => movieDetailSchema.parse(body)).not.toThrow();
    expect(body).toMatchObject({ id: 949, title: "Heat" });
    expect(body.credits[0]).toMatchObject({ role: "Cast" });
    expect(body.credits).toContainEqual(
      expect.objectContaining({ role: "Director", name: "Michael Mann" }),
    );
    const roles = body.credits.map((c: { role: string }) => c.role);
    expect(roles.lastIndexOf("Cast")).toBeLessThan(roles.indexOf("Director"));
  });

  it("returns 404 when no film has that id", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/999999999",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Movie not found." });
  });

  it.each(["abc", "-1", "0", "1.5"])(
    "returns 400 for invalid id %s",
    async (id) => {
      const response = await app.inject({
        method: "GET",
        url: `/movies/${id}`,
      });

      expect(response.statusCode).toBe(400);
    },
  );

  it("returns 500 when the database fails", async () => {
    const deadSql = postgres("postgres://postgres@localhost:1/none", {
      connect_timeout: 1,
    });
    const brokenApp = buildApp({ sql: deadSql });
    const response = await brokenApp.inject({
      method: "GET",
      url: "/movies/949",
    });

    try {
      expect(response.statusCode).toBe(500);
    } finally {
      await brokenApp.close();
      await deadSql.end();
    }
  });
});

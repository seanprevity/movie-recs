import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { sql } from "../../db/client.js";
import postgres from "postgres";
import { movieDetailSchema, recommendationsSchema } from "./movies.schemas.js";

const app = buildApp({ sql });

afterAll(async () => {
  await app.close();
  await sql.end();
});

describe("GET /movies/:id", () => {
  it("returns 200 and the film + cast when it exists", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/949",
    });

    expect(response.statusCode).toBe(200);
    const body = movieDetailSchema.parse(response.json());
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

    try {
      const response = await brokenApp.inject({
        method: "GET",
        url: "/movies/949",
      });
      expect(response.statusCode).toBe(500);
    } finally {
      await brokenApp.close();
      await deadSql.end();
    }
  });
});

describe("GET /movies/:id/recommendations", () => {
  it("returns the three tiers for The Dark Knight", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/155/recommendations",
    });

    expect(response.statusCode).toBe(200);
    const body = recommendationsSchema.parse(response.json());

    expect(body.collection.movies.map((m) => m.title)).toContain(
      "Batman Begins",
    );
    expect(body.director.map((m) => m.id)).not.toContain(155);
    expect(body.similar.length).toBeGreaterThan(0);
  });

  it("when before is false and no before entered, results equal", async () => {
    const response1 = await app.inject({
      method: "GET",
      url: "/movies/155/recommendations",
    });
    const response2 = await app.inject({
      method: "GET",
      url: "/movies/155/recommendations?before=false",
    });

    expect(response1.statusCode).toBe(200);
    expect(response2.statusCode).toBe(200);
    const body1 = recommendationsSchema.parse(response1.json());
    const body2 = recommendationsSchema.parse(response2.json());
    expect(body1).toEqual(body2);
  });

  it("shows only films released earlier if before is true", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/155/recommendations?before=true",
    });

    expect(response.statusCode).toBe(200);
    const body = recommendationsSchema.parse(response.json());

    const titles = body.collection.movies.map((m) => m.title);
    expect(titles).toContain("Batman Begins");
    expect(titles).not.toContain("The Dark Knight Rises");

    const all = [...body.collection.movies, ...body.director, ...body.similar];
    expect(all.length).toBeGreaterThan(0);
    for (const m of all) {
      expect(m.releaseYear).not.toBeNull();
      expect(m.releaseYear!).toBeLessThan(2008);
    }
  });

  it("never shows the same film in two tiers", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/155/recommendations",
    });
    const body = recommendationsSchema.parse(response.json());

    const ids = [
      ...body.collection.movies,
      ...body.director,
      ...body.similar,
    ].map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("returns 400 when before is not boolean", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/155/recommendations?before=maybe",
    });

    expect(response.statusCode).toBe(400);
  });

  it("returns 404 when no film has that id", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/movies/999999999/recommendations`,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Recommendations not found." });
  });

  it.each(["abc", "-1", "0", "1.5"])(
    "returns 400 for invalid id %s",
    async (id) => {
      const response = await app.inject({
        method: "GET",
        url: `/movies/${id}/recommendations`,
      });

      expect(response.statusCode).toBe(400);
    },
  );

  it("returns 500 when the database fails", async () => {
    const deadSql = postgres("postgres://postgres@localhost:1/none", {
      connect_timeout: 1,
    });
    const brokenApp = buildApp({ sql: deadSql });

    try {
      const response = await brokenApp.inject({
        method: "GET",
        url: "/movies/949/recommendations",
      });
      expect(response.statusCode).toBe(500);
    } finally {
      await brokenApp.close();
      await deadSql.end();
    }
  });
});

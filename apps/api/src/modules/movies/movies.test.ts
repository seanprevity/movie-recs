import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { sql } from "../../db/client.js";
import postgres from "postgres";
import {
  movieDetailSchema,
  movieListSchema,
  recommendationsSchema,
  searchResultsSchema,
} from "@movie-recs/shared";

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
      await deadSql.end({ timeout: 0 });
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
    expect(response.json()).toEqual({ message: "Movie not found." });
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
      await deadSql.end({ timeout: 0 });
    }
  });
});

describe("GET /movies/search", () => {
  it("searching exact name returns exact match first", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=heat",
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    expect(body[0]?.title).equals("Heat");
  });

  it("case sensitivity doesn't matter", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=HEAT",
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    expect(body[0]?.title).toBe("Heat");
  });

  it("ilike matching works", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/movies/search?q=${encodeURIComponent("dark knight")}`,
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    const ids = body.map((m) => m.id);
    expect(ids).toContain(155);
  });

  it("alternate title matching works", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=fabuleux",
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    const ids = body.map((m) => m.id);
    expect(ids).contains(194);
  });

  it("returns 400 when query is too small", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=%20%20",
    });

    expect(response.statusCode).toBe(400);
  });

  it("limit query works", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=batman&limit=3",
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    expect(body.length).toBe(3);
  });

  it("wildcards are handled correctly", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=___", // 3 underscores to pass length check
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    expect(body.length).toBe(0);
  });

  it("returns 400 when no queries, :/id not called", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search",
    });

    expect(response.statusCode).toBe(400);
  });

  it("returns 200 when no matches", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies/search?q=zzqqxx",
    });

    expect(response.statusCode).toBe(200);
    const body = searchResultsSchema.parse(response.json());
    expect(body).toEqual([]);
  });
});

describe("GET /movies", () => {
  it("genre and decade combined filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?genre=Horror&decade=1980",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    expect(body.results.length).toBeGreaterThan(0);
    const genres = body.results.map((m) => m.genres);
    for (const genre of genres) {
      expect(genre).toContain("Horror");
    }
    const years = body.results.map((m) => m.releaseYear);
    for (const year of years) {
      expect(year).toBeGreaterThanOrEqual(1980);
      expect(year).toBeLessThanOrEqual(1989);
    }
  });

  it("underrated filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?underrated=true",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    expect(body.results.length).toBeGreaterThan(0);
    for (const m of body.results) {
      expect(m.isUnderrated).toBe(true);
    }
  });

  it("language filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?language=ja",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const ids = body.results.map((m) => m.id);
    expect(ids).toContain(129);
  });

  it("newest sort descending check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?sort=newest",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const years = body.results.map((m) => m.releaseYear!);
    for (let i = 1; i < years.length; i++) {
      expect(years[i]).toBeLessThanOrEqual(years[i - 1]!);
    }
  });

  it("pages don't overlap and share the same total", async () => {
    const page1 = movieListSchema.parse(
      (
        await app.inject({ method: "GET", url: "/movies?limit=5&page=1" })
      ).json(),
    );
    const page2 = movieListSchema.parse(
      (
        await app.inject({ method: "GET", url: "/movies?limit=5&page=2" })
      ).json(),
    );

    expect(page1.results).toHaveLength(5);
    expect(page2.results).toHaveLength(5);
    expect(page1.total).toBe(page2.total);
    expect(page1.total).toBeGreaterThan(10);

    const ids1 = page1.results.map((m) => m.id);
    for (const m of page2.results) {
      expect(ids1).not.toContain(m.id);
    }
  });

  it("returns 200 when no results match", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?genre=NotAGenre",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    expect(body.results).toEqual([]);
    expect(body.total).toBe(0);
  });

  it.each([
    "sort=sideways",
    "page=0",
    "limit=500",
    "country=France",
    "director=abc",
    "minRuntime=100&maxRuntime=90",
  ])("returns 400 for %s", async (q) => {
    const response = await app.inject({
      method: "GET",
      url: `/movies?${q}`,
    });

    expect(response.statusCode).toBe(400);
  });

  it("country filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?country=fr",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const ids = body.results.map((m) => m.id);
    expect(ids).toContain(194);
  });

  it("director id filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?director=9359&limit=50", // Michael Mann w/ heat check
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const ids = body.results.map((m) => m.id);
    expect(ids).toContain(949);
  });

  it("actor id filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?actor=7119&genre=Crime&limit=50", // Al Pacino Crime movies
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const ids = body.results.map((m) => m.id);
    expect(ids).toContain(949);
  });

  it("subgenre filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?subgenre=heist&limit=50",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const ids = body.results.map((m) => m.id);
    expect(ids).toContain(949);
  });

  it("min runtime filter check", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/movies?minRuntime=150",
    });

    expect(response.statusCode).toBe(200);
    const body = movieListSchema.parse(response.json());
    const runtimes = body.results.map((m) => m.runtimeMinutes);
    expect(body.results.length).toBeGreaterThan(0);
    for (const runtime of runtimes) {
      expect(runtime).toBeGreaterThanOrEqual(150);
    }
  });
});

import {
  personDetailSchema,
  personSearchResultsSchema,
} from "@movie-recs/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { sql } from "../../db/client.js";

const app = buildApp({ sql });

// A real person with at least one visible film, so the tests don't depend on fixed ids
let person: { id: number; name: string };

beforeAll(async () => {
  const [row] = await sql<{ id: number; name: string }[]>`
    SELECT p.id, p.name
      FROM people p
     WHERE EXISTS (
             SELECT 1 FROM credits c JOIN movies m ON m.id = c.movie_id
              WHERE c.person_id = p.id AND NOT m.is_hidden
           )
     ORDER BY p.popularity DESC NULLS LAST
     LIMIT 1
  `;
  if (!row) throw new Error("No people with visible films in the database");
  person = row;
});

afterAll(async () => {
  await app.close();
  await sql.end();
});

describe("GET /people/:id", () => {
  it("returns the person and their films", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/people/${person.id}`,
    });

    expect(response.statusCode).toBe(200);
    const body = personDetailSchema.parse(response.json());
    expect(body).toMatchObject({ id: person.id, name: person.name });
    expect(body.credits.length).toBeGreaterThan(0);
  });

  it("lists films newest first", async () => {
    const response = await app.inject({
      method: "GET",
      url: `/people/${person.id}`,
    });
    const years = personDetailSchema
      .parse(response.json())
      .credits.map((c) => c.releaseYear)
      .filter((y): y is number => y !== null);

    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  it("returns 404 when no person has that id", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/people/999999999",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Person not found." });
  });

  it.each(["abc", "-1", "0", "1.5"])(
    "returns 400 for the invalid id %s",
    async (id) => {
      const response = await app.inject({
        method: "GET",
        url: `/people/${id}`,
      });

      expect(response.statusCode).toBe(400);
    },
  );
});

describe("GET /people/search", () => {
  it("finds a person by part of their name", async () => {
    const q = person.name.split(" ").at(-1)!; // surname, e.g. "Mann"
    const response = await app.inject({
      method: "GET",
      url: `/people/search?q=${encodeURIComponent(q)}`,
    });

    expect(response.statusCode).toBe(200);
    const results = personSearchResultsSchema.parse(response.json());
    expect(results.map((r) => r.id)).toContain(person.id);
  });

  it("respects the limit", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/people/search?q=an&limit=3",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveLength(3);
  });

  it("treats % and _ as plain characters", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/people/search?q=%25%25",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it.each([
    ["too short", "q=m"],
    ["missing q", ""],
    ["limit over 50", "q=mann&limit=51"],
  ])("returns 400 when %s", async (_, query) => {
    const response = await app.inject({
      method: "GET",
      url: `/people/search?${query}`,
    });

    expect(response.statusCode).toBe(400);
  });
});

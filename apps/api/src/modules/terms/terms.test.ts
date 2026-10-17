import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { sql } from "../../db/client.js";
import { termSearchResultsSchema } from "@movie-recs/shared";

const app = buildApp({ sql });

afterAll(async () => {
  await app.close();
  await sql.end();
});

describe("GET /terms/search", () => {
  it("finds existing term and returns it", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/terms/search?kind=subgenre&q=noir",
    });
    expect(response.statusCode).toBe(200);
    const body = termSearchResultsSchema.parse(response.json());
    expect(body.map((t) => t.value)).toContain("neo-noir");
  });

  it("limit works", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/terms/search?kind=keyword&q=an&limit=2",
    });
    expect(response.statusCode).toBe(200);
    const body = termSearchResultsSchema.parse(response.json());
    expect(body.length).toBe(2);
  });

  it("%% returns empty array []", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/terms/search?kind=subgenre&q=%25%25",
    });

    expect(response.statusCode).toBe(200);
    const body = termSearchResultsSchema.parse(response.json());
    expect(body).toEqual([]);
  });

  it.each([
    ["bad kind", "kind=hbvi&q=Mann"],
    ["one letter q", "kind=subgenre&q=a"],
    ["limit over 20", "kind=keyword&q=an&limit=21"],
  ])("returns 400 when %s", async (_, query) => {
    const response = await app.inject({
      method: "GET",
      url: `/terms/search?${query}`,
    });

    expect(response.statusCode).toBe(400);
  });
});

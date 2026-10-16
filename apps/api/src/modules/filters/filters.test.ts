import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { sql } from "../../db/client.js";
import { filtersSchema } from "./filters.schemas.js";

const app = buildApp({ sql });

afterAll(async () => {
  await app.close();
  await sql.end();
});

describe("GET /filters", () => {
  it("return filter data", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/filters",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe("public, max-age=3600");
    const body = filtersSchema.parse(response.json());
    for (const list of [
      body.genres,
      body.decades,
      body.languages,
      body.countries,
    ]) {
      for (const option of list) expect(option.count).toBeGreaterThan(0);
    }

    const genres = body.genres;
    const genreTitles = genres.map((m) => m.label);
    expect(genreTitles).toContain("Horror");

    const languages = body.languages;
    expect(languages).toContainEqual(
      expect.objectContaining({ value: "ja", label: "Japanese" }),
    );

    const countries = body.countries;
    expect(countries).toContainEqual(
      expect.objectContaining({ value: "FR", label: "France" }),
    );

    const decades = body.decades;
    expect(decades).toContainEqual(
      expect.objectContaining({ value: "1980", label: "1980s" }),
    );
  });
});

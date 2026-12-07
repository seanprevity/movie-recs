import { afterAll, describe, expect, it } from "vitest";
import { sql } from "../db/client.js";
import { embedText } from "./embedder.js";

afterAll(async () => {
  await sql.end();
});

/*
 * Parity with the Python pipeline. If Node made different numbers than Python for the same text
 * (wrong model, pooling or normalizing), description search would quietly return poor results.
 * So: rebuild one film's text exactly like embedding_text() in ingest/db_ingest/embeddings.py,
 * embed it here, and compare with the embedding Python stored for it.
 */
describe("embedText", () => {
  it(
    "matches the embedding the Python pipeline stored for The Dark Knight",
    async () => {
      const [film] = await sql`
        SELECT m.overview, m.tagline, m.genres, m.embedding::text AS embedding,
               -- most common keywords first, as in the Python pipeline
               (SELECT array_agg(t.k ORDER BY tc.film_count DESC NULLS LAST, t.k)
                  FROM unnest(m.keywords) AS t(k)
                  LEFT JOIN tag_counts tc ON tc.kind = 'keyword' AND tc.name = t.k) AS keywords
          FROM movies m
         WHERE m.id = 155`;

      const parts: string[] = [];
      if (film!.genres.length) parts.push(`Genres: ${film!.genres.join(", ")}.`);
      if (film!.tagline) parts.push(film!.tagline.trim());
      if (film!.overview) parts.push(film!.overview.trim());
      if (film!.keywords?.length) {
        parts.push(`Keywords: ${film!.keywords.slice(0, 30).join(", ")}.`);
      }

      const fromNode = await embedText(parts.join(" "));
      const fromPython: number[] = JSON.parse(film!.embedding);

      // Both are normalized, so the dot product is the cosine similarity
      const cosine = fromNode.reduce((sum, x, i) => sum + x * fromPython[i]!, 0);
      expect(fromNode).toHaveLength(384);
      expect(cosine).toBeGreaterThan(0.99);
    },
    60_000, // the first run downloads the model
  );
});

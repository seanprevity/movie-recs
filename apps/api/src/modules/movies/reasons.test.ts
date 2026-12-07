import { describe, expect, it } from "vitest";
import type { MoviePerson } from "@movie-recs/shared";
import { explainMatch } from "./reasons.js";

const noTags = { genres: [], subgenres: [], keywords: [] };

function person(
  movieId: number,
  personId: number,
  name: string,
  role: string,
  creditOrder: number | null = null,
): MoviePerson {
  return { movieId, personId, name, role, creditOrder };
}

describe("explainMatch", () => {
  it("lists a shared director before shared cast", () => {
    const reasons = explainMatch({
      source: noTags,
      film: noTags,
      sourcePeople: [
        person(1, 10, "Lead Actor", "Cast", 0),
        person(1, 20, "The Director", "Director"),
      ],
      filmPeople: [
        person(2, 10, "Lead Actor", "Cast", 3),
        person(2, 20, "The Director", "Writer"),
      ],
      keywordCounts: new Map(),
    });

    expect(reasons.people).toEqual(["The Director", "Lead Actor"]);
  });

  it("ranks top-billed cast above minor cast", () => {
    const reasons = explainMatch({
      source: noTags,
      film: noTags,
      sourcePeople: [
        person(1, 10, "Extra", "Cast", 12),
        person(1, 11, "Star", "Cast", 1),
      ],
      filmPeople: [person(2, 10, "Extra", "Cast"), person(2, 11, "Star", "Cast")],
      keywordCounts: new Map(),
    });

    expect(reasons.people).toEqual(["Star", "Extra"]);
  });

  it("names each person once and at most 2 people", () => {
    const sourcePeople = [
      person(1, 1, "A", "Director"),
      person(1, 1, "A", "Writer"),
      person(1, 2, "B", "Editor"),
      person(1, 3, "C", "Cast", 0),
    ];
    const filmPeople = sourcePeople.map((p) => ({ ...p, movieId: 2 }));

    const reasons = explainMatch({
      source: noTags,
      film: noTags,
      sourcePeople,
      filmPeople,
      keywordCounts: new Map(),
    });

    expect(reasons.people).toEqual(["A", "C"]);
  });

  it("puts the rarest shared keyword first and keeps at most 3", () => {
    const keywords = ["new york city", "time loop", "murder", "diner", "robot"];
    const reasons = explainMatch({
      source: { ...noTags, keywords },
      film: { ...noTags, keywords },
      sourcePeople: [],
      filmPeople: [],
      keywordCounts: new Map([
        ["new york city", 900],
        ["time loop", 12],
        ["murder", 700],
        ["diner", 40],
        ["robot", 60],
      ]),
    });

    expect(reasons.keywords).toEqual(["time loop", "diner", "robot"]);
  });

  it("drops a keyword that repeats a shared subgenre", () => {
    const reasons = explainMatch({
      source: { ...noTags, subgenres: ["heist"], keywords: ["Heist", "bank"] },
      film: { ...noTags, subgenres: ["heist"], keywords: ["Heist", "bank"] },
      sourcePeople: [],
      filmPeople: [],
      keywordCounts: new Map(),
    });

    expect(reasons.subgenres).toEqual(["heist"]);
    expect(reasons.keywords).toEqual(["bank"]);
  });

  it("only falls back to genres when nothing more specific is shared", () => {
    const withKeyword = explainMatch({
      source: { genres: ["Drama"], subgenres: [], keywords: ["chess"] },
      film: { genres: ["Drama"], subgenres: [], keywords: ["chess"] },
      sourcePeople: [],
      filmPeople: [],
      keywordCounts: new Map(),
    });
    expect(withKeyword.genres).toEqual([]);

    const genresOnly = explainMatch({
      source: { genres: ["Drama", "Crime"], subgenres: [], keywords: [] },
      film: { genres: ["Crime", "Thriller"], subgenres: [], keywords: [] },
      sourcePeople: [],
      filmPeople: [],
      keywordCounts: new Map(),
    });
    expect(genresOnly).toEqual({
      people: [],
      subgenres: [],
      keywords: [],
      genres: ["Crime"],
    });
  });
});

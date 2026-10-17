import type { PersonDetail, PersonSearchResults } from "@movie-recs/shared";
import type { PeopleRepository } from "./people.repository.js";

export function createPeopleService(people: PeopleRepository) {
  return {
    async getPerson(id: number): Promise<PersonDetail | null> {
      return people.findById(id);
    },

    async searchPeople(q: string, limit: number): Promise<PersonSearchResults> {
      return people.search(q, limit);
    },
  };
}

export type PeopleService = ReturnType<typeof createPeopleService>;

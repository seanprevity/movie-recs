import type { FilterRepository } from "./filters.repository.js";
import type { Filters } from "@movie-recs/shared";

export function createFilterService(filters: FilterRepository) {
  return {
    async getFilters(): Promise<Filters> {
      const filterList = await filters.findOptions();
      return filterList;
    },
  };
}

export type FilterService = ReturnType<typeof createFilterService>;

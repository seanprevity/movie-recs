import type { FilterRepository } from "./filters.repository.js";
import type { Filters } from "@movie-recs/shared";

const ONE_HOUR = 60 * 60 * 1000;

export function createFilterService(filters: FilterRepository) {
  let cached: { filterList: Filters; expires: number } | null = null;

  return {
    async getFilters(): Promise<Filters> {
      if (cached && cached.expires > Date.now()) return cached.filterList;
      const filterList = await filters.findOptions();
      cached = { filterList, expires: Date.now() + ONE_HOUR };
      return filterList;
    },
  };
}

export type FilterService = ReturnType<typeof createFilterService>;

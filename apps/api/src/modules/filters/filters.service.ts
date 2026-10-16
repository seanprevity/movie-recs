import type { FilterRepository } from "./filters.repository.js";
import type { Filters } from "./filters.schemas.js";

export function createFilterService(filters: FilterRepository) {
  return {
    async getFilters(): Promise<Filters> {
      const filterList = await filters.findOptions();
      return filterList;
    },
  };
}

export type FilterService = ReturnType<typeof createFilterService>;

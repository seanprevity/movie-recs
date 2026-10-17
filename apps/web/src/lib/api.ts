import {
  filtersSchema,
  movieDetailSchema,
  type MovieListQuery,
  movieListSchema,
  personDetailSchema,
  personSearchResultsSchema,
  recommendationsSchema,
  searchResultsSchema,
  TermKind,
  termSearchResultsSchema,
} from "@movie-recs/shared";
import type { z } from "zod";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiGet<S extends z.ZodType>(
  path: string,
  schema: S,
): Promise<z.infer<S>> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      body?.message ?? `Request failed: ${response.status}`,
    );
  }
  return schema.parse(await response.json());
}

// gets movie details by its id
export function getMovie(id: number) {
  return apiGet(`/movies/${id}`, movieDetailSchema);
}

// returns recommendations for a movie given its id
export function getRecommendations(id: number, before: boolean) {
  return apiGet(
    `/movies/${id}/recommendations?before=${before}`,
    recommendationsSchema,
  );
}

// sends back a string "Hea", searches db for matching movies
export function searchMovies(q: string, limit = 10) {
  return apiGet(
    `/movies/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    searchResultsSchema,
  );
}

// returns a list of movies based on a set of filters
export function listMovies(filters: Partial<MovieListQuery>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null) {
      params.append(key, String(value));
    }
  }
  return apiGet(`/movies?${params}`, movieListSchema);
}

// returns list of filters and their choosable values
export function getFilters() {
  return apiGet(`/filters`, filtersSchema);
}

export function getPerson(id: number) {
  return apiGet(`/people/${id}`, personDetailSchema);
}

export function searchPeople(q: string, limit = 5) {
  return apiGet(
    `/people/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    personSearchResultsSchema,
  );
}

export function searchTerms(kind: TermKind, q: string) {
  return apiGet(
    `/terms/search?kind=${kind}&q=${encodeURIComponent(q)}`,
    termSearchResultsSchema,
  );
}

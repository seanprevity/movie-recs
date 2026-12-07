import {
  discoverResultsSchema,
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
import { notFound } from "next/navigation";
import { cache } from "react";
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

export async function orNotFound<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function apiGet<S extends z.ZodType>(
  path: string,
  schema: S,
): Promise<z.infer<S>> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: process.env.INTERNAL_API_KEY
      ? { "x-internal-key": process.env.INTERNAL_API_KEY }
      : undefined,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      body?.message ?? `Request failed: ${response.status}`,
    );
  }
  return schema.parse(await response.json());
}

// returns recommendations for a movie given its id
export function getRecommendations(id: number) {
  return apiGet(`/movies/${id}/recommendations`, recommendationsSchema);
}

// sends back a string "Hea", searches db for matching movies
export function searchMovies(q: string, limit = 10) {
  return apiGet(
    `/movies/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    searchResultsSchema,
  );
}

// films matching a description ("lonely robot in space"), best first
export function discoverMovies(q: string, limit = 24) {
  return apiGet(
    `/movies/discover?q=${encodeURIComponent(q)}&limit=${limit}`,
    discoverResultsSchema,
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

export function searchTerms(kind: TermKind, q: string, limit = 8) {
  return apiGet(
    `/terms/search?kind=${kind}&q=${encodeURIComponent(q)}&limit=${limit}`,
    termSearchResultsSchema,
  );
}

// cache(): the page and its generateMetadata both ask for the same film; this makes it one request per render
export const getMovie = cache((id: number) =>
  apiGet(`/movies/${id}`, movieDetailSchema),
);
export const getPerson = cache((id: number) =>
  apiGet(`/people/${id}`, personDetailSchema),
);
export function searchPeople(q: string, limit = 5) {
  return apiGet(
    `/people/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    personSearchResultsSchema,
  );
}

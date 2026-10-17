/*
 * TMDB stores image paths like "/abc123.jpg"; the full URL adds a base and a size.
 * Sizes TMDB serves: posters w185, w342, w500, w780; backdrops w780, w1280; profiles w185.
 */
const IMAGE_BASE =
  process.env.NEXT_PUBLIC_TMDB_IMAGE_BASE ?? "https://image.tmdb.org/t/p";

export type ImageSize =
  | "w185"
  | "h632"
  | "w342"
  | "w500"
  | "w780"
  | "w1280"
  | "original";

export function tmdbImage(path: string | null, size: ImageSize): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

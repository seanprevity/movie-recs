import type { MovieSummary } from "@movie-recs/shared";
import { MovieCard } from "@/components/movie-card";
import { ScrollRow } from "@/components/scroll-row";

/** A titled, sideways-scrolling row of film posters. */
export function MovieRow<T extends MovieSummary>({
  title,
  movies,
  href,
  caption,
}: {
  title: string;
  movies: T[];
  href?: string;
  /** An extra line under each poster, e.g. why the film was recommended */
  caption?: (movie: T) => string | undefined;
}) {
  return (
    <ScrollRow title={title} href={href}>
      {movies.map((movie) => (
        <li key={movie.id} className="w-36 shrink-0 snap-start sm:w-40">
          <MovieCard movie={movie} caption={caption?.(movie)} />
        </li>
      ))}
    </ScrollRow>
  );
}

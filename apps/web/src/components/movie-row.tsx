import type { MovieSummary } from "@movie-recs/shared";
import Link from "next/link";
import { MovieCard } from "@/components/movie-card";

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
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-lg font-semibold text-screen">{title}</h3>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-sm text-dim underline-offset-2 hover:text-tungsten hover:underline"
          >
            See all
          </Link>
        )}
      </div>
      <ul className="mt-4 -mx-4 flex snap-x gap-4 scroll-px-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {movies.map((movie) => (
          <li key={movie.id} className="w-36 shrink-0 snap-start sm:w-40">
            <MovieCard movie={movie} caption={caption?.(movie)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

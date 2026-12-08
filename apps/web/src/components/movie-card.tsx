import type { MovieSummary } from "@movie-recs/shared";
import Image from "next/image";
import Link from "next/link";
import { tmdbImage } from "@/lib/tmdb";

/**
 * A poster with title, year and rating, linking to the film's page. Used in rows and grids.
 * caption is an optional extra line, e.g. what a recommended film shares with the one being viewed.
 */
export function MovieCard({
  movie,
  caption,
}: {
  movie: MovieSummary;
  caption?: string;
}) {
  const poster = tmdbImage(movie.posterPath, "w342");

  return (
    <Link
      href={`/movies/${movie.id}`}
      className="group block rounded-md focus-visible:outline-none"
    >
      {/* Lifts with a gold ring on hover and on keyboard focus */}
      <div className="relative aspect-2/3 overflow-hidden rounded-md bg-panel shadow-black/50 ring-1 ring-line transition duration-200 ease-out group-hover:-translate-y-1 group-hover:shadow-xl group-hover:ring-2 group-hover:ring-tungsten/80 group-focus-visible:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-tungsten">
        {poster ? (
          <Image
            src={poster}
            alt=""
            fill
            sizes="(min-width: 1024px) 160px, 40vw"
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center p-3 text-center text-sm font-medium text-dim">
            {movie.title}
          </span>
        )}

        {/* Badges over the poster: rating top left, "Underrated" bottom left */}
        {movie.imdbRating !== null && (
          <span className="absolute top-2 left-2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold text-tungsten backdrop-blur-sm">
            <span aria-hidden>★ </span>
            {movie.imdbRating.toFixed(1)}
            <span className="sr-only"> out of 10</span>
          </span>
        )}
        {movie.isUnderrated && (
          <span className="absolute bottom-2 left-2 rounded-full bg-tungsten px-2 py-0.5 text-[10px] font-semibold tracking-wide text-ink uppercase">
            Underrated
          </span>
        )}
      </div>

      <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-medium text-screen transition-colors group-hover:text-tungsten">
        {movie.title}
      </p>
      <p className="mt-0.5 text-xs text-dim">
        {movie.releaseYear ?? "Year unknown"}
      </p>
      {caption && (
        <p title={caption} className="mt-1 line-clamp-2 text-xs text-dim">
          {caption}
        </p>
      )}
    </Link>
  );
}

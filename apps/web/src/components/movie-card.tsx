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
    <Link href={`/movies/${movie.id}`} className="group block rounded-md">
      <div className="relative aspect-2/3 overflow-hidden rounded-md bg-panel ring-1 ring-line">
        {poster ? (
          <Image
            src={poster}
            alt=""
            fill
            sizes="(min-width: 1024px) 160px, 40vw"
            className="object-cover transition-opacity group-hover:opacity-70"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center p-3 text-center text-sm font-medium text-dim">
            {movie.title}
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-snug text-screen group-hover:text-screen/60">
        {movie.title}
      </p>
      <p className="text-xs text-dim">
        {movie.releaseYear ?? "Year unknown"}
        {movie.imdbRating !== null && (
          <span className="text-tungsten">
            {" "}
            &nbsp;★ {movie.imdbRating.toFixed(1)}
          </span>
        )}
        {movie.isUnderrated && (
          <span className="text-screen"> &nbsp;Underrated</span>
        )}
      </p>
      {caption && (
        <p title={caption} className="mt-1 line-clamp-2 text-xs text-dim">
          {caption}
        </p>
      )}
    </Link>
  );
}

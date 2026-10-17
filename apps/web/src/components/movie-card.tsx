import type { MovieSummary } from "@movie-recs/shared";
import Image from "next/image";
import Link from "next/link";
import { tmdbImage } from "@/lib/tmdb";

/** A poster with title, year and rating, linking to the film's page. Used in rows and grids. */
export function MovieCard({ movie }: { movie: MovieSummary }) {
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
            className="object-cover transition-opacity group-hover:opacity-80"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center p-3 text-center font-display text-lg font-semibold text-dim">
            {movie.title}
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-snug text-screen group-hover:underline">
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
    </Link>
  );
}

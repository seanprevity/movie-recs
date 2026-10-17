import type { CreditRow, MovieDetail } from "@movie-recs/shared";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApiError, getMovie } from "@/lib/api";
import { tmdbImage } from "@/lib/tmdb";
import Recommendations from "./recommendations";

async function MovieDetails({ params }: { params: Promise<{ id: string }> }) {
  // read the id, load the film, split the credits
  const { id } = await params;
  const movieId = Number(id);
  if (!Number.isInteger(movieId) || movieId <= 0) notFound();
  try {
    const movie = await getMovie(movieId);
    const directors = movie.credits.filter((m) => m.role === "Director");
    const writers = movie.credits.filter((m) => m.role === "Writer");
    const cast = movie.credits.filter((m) => m.role === "Cast").slice(0, 12);

    const backdrop = tmdbImage(movie.backdropPath, "w1280");
    const poster = tmdbImage(movie.posterPath, "w500");
    const rating = ratingOf(movie);

    return (
      <article>
        {/* Hero: backdrop fading into the page, poster and title on top */}
        <header className="relative isolate overflow-hidden">
          {backdrop && (
            <Image
              src={backdrop}
              alt=""
              fill
              priority
              sizes="100vw"
              className="-z-20 object-cover object-top opacity-45"
            />
          )}
          <div className="absolute inset-0 -z-10 bg-linear-to-b from-ink/40 via-ink/70 to-ink" />

          <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 pt-28 pb-10 sm:grid-cols-[minmax(0,13rem)_1fr] sm:px-6 sm:pt-44 lg:grid-cols-[minmax(0,15rem)_1fr]">
            <div className="relative aspect-2/3 w-40 overflow-hidden rounded-md bg-panel shadow-2xl ring-1 ring-line sm:w-full">
              {poster && (
                <Image
                  src={poster}
                  alt={`${movie.title} poster`}
                  fill
                  priority
                  sizes="15rem"
                  className="object-cover"
                />
              )}
            </div>

            <div>
              <h1 className="font-display text-5xl leading-[0.95] font-extrabold text-balance sm:text-7xl lg:text-8xl">
                {movie.title}
              </h1>
              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="mt-2 text-lg text-dim">{movie.originalTitle}</p>
              )}

              <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-dim">
                {movie.releaseYear && <span>{movie.releaseYear}</span>}
                {movie.runtimeMinutes && (
                  <span>{formatRuntime(movie.runtimeMinutes)}</span>
                )}
                {movie.genres.length > 0 && (
                  <span>{movie.genres.join(", ")}</span>
                )}
              </p>

              {rating && (
                <p className="mt-5 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-extrabold text-tungsten">
                    {rating.value.toFixed(1)}
                  </span>
                  <span className="text-sm text-dim">
                    / 10 on {rating.source}
                    {rating.votes !== null &&
                      `, ${rating.votes.toLocaleString("en-US")} votes`}
                  </span>
                  {movie.isUnderrated && (
                    <span className="ml-2 rounded-full border border-tungsten/50 px-2.5 py-0.5 text-xs text-tungsten">
                      Underrated for its era
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </header>

        {/* Story and facts */}
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 sm:px-6 lg:grid-cols-[1fr_20rem]">
          <section>
            {movie.tagline && (
              <p className="font-display text-2xl font-semibold text-screen/90">
                {movie.tagline}
              </p>
            )}
            {movie.overview ? (
              <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-screen/85">
                {movie.overview}
              </p>
            ) : (
              <p className="mt-4 text-dim">No synopsis available.</p>
            )}
          </section>

          <dl className="grid content-start gap-5 text-sm">
            <Fact label="Directed by" people={directors} />
            <Fact label="Written by" people={writers} />
            {movie.subgenres.length > 0 && (
              <div>
                <dt className="text-dim">Also described as</dt>
                <dd className="mt-1 text-screen">
                  {movie.subgenres.join(", ")}
                </dd>
              </div>
            )}
            {movie.collectionName && (
              <div>
                <dt className="text-dim">Part of</dt>
                <dd className="mt-1 text-screen">{movie.collectionName}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Cast, set like a film's closing credits: character on the left, actor on the right */}
        {cast.length > 0 && (
          <section
            aria-labelledby="cast-heading"
            className="border-y border-line bg-panel/40 py-14"
          >
            <h2
              id="cast-heading"
              className="text-center font-display text-3xl font-extrabold"
            >
              Cast
            </h2>
            <dl className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-x-8 gap-y-3 px-4">
              {cast.map((person) => (
                <div key={person.personId} className="contents">
                  <dt className="text-right text-dim">
                    {person.characterName ?? ""}
                  </dt>
                  <dd className="text-screen">{person.name}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <Recommendations
          movieId={movie.id}
          releaseYear={movie.releaseYear}
          directorNames={directors.map((d) => d.name)}
        />
      </article>
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    else throw error;
  }
}

/** One labelled list of people in the facts column; hidden when there's nobody to show. */
function Fact({ label, people }: { label: string; people: CreditRow[] }) {
  if (people.length === 0) return null;
  return (
    <div>
      <dt className="text-dim">{label}</dt>
      <dd className="mt-1 text-screen">
        {people.map((p) => p.name).join(", ")}
      </dd>
    </div>
  );
}

/** The rating to show: IMDb's for most films, TMDB's for the languages ranked by TMDB. */
function ratingOf(movie: MovieDetail) {
  if (movie.ratingSource === "tmdb") {
    return movie.voteAverage === null
      ? null
      : { value: movie.voteAverage, votes: movie.voteCount, source: "TMDB" };
  }
  return movie.imdbRating === null
    ? null
    : { value: movie.imdbRating, votes: movie.imdbVotes, source: "IMDb" };
}

function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours === 0 ? `${rest} min` : `${hours} h ${rest} min`;
}

function MovieSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl animate-pulse px-4 pt-44 sm:px-6"
      aria-label="Loading film"
    >
      <div className="grid items-end gap-8 sm:grid-cols-[15rem_1fr]">
        <div className="aspect-2/3 w-40 rounded-md bg-panel sm:w-full" />
        <div className="space-y-4">
          <div className="h-16 w-3/4 rounded bg-panel" />
          <div className="h-5 w-1/3 rounded bg-panel" />
        </div>
      </div>
    </div>
  );
}

export default function MoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<MovieSkeleton />}>
      <MovieDetails params={params} />
    </Suspense>
  );
}

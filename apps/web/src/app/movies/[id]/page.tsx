// src/app/movies/[id]/page.tsx
import type { CreditRow, MovieDetail } from "@movie-recs/shared";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMovie, orNotFound } from "@/lib/api";
import { capitalizeWords, initials } from "@/lib/names";
import { tmdbImage } from "@/lib/tmdb";
import { ScrollRow } from "@/components/scroll-row";
import Recommendations from "./recommendations";

async function MovieDetails({ params }: { params: Promise<{ id: string }> }) {
  // read the id, load the film, split the credits
  const { id } = await params;
  const movieId = Number(id);
  if (!Number.isInteger(movieId) || movieId <= 0) notFound();
  const movie = await orNotFound(getMovie(movieId));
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
            className="-z-20 object-cover object-[center_25%] opacity-80"
          />
        )}
        {/* Darken the left, where the poster and title sit, and fade the bottom into the page */}
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/60 to-ink/10" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/40 to-ink/60" />

        <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 pt-32 pb-12 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-10 sm:px-6 sm:pt-56 lg:grid-cols-[minmax(0,15rem)_1fr]">
          <div className="relative aspect-2/3 w-40 overflow-hidden rounded-md bg-panel shadow-2xl shadow-black/60 ring-1 ring-white/10 sm:w-full">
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
            <h1 className="font-display text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl">
              {movie.title}
            </h1>
            {movie.originalTitle && movie.originalTitle !== movie.title && (
              <p className="mt-2 font-display text-xl text-dim italic">
                {movie.originalTitle}
              </p>
            )}

            {/* Year, runtime and director on one line, split by dots: "1995 · 2 h 50 min · Directed by Michael Mann" */}
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-screen/80">
              {[
                movie.releaseYear && (
                  <span key="year">
                    {movie.decade ? (
                      <BrowseLink
                        param="decade"
                        value={String(movie.decade)}
                        label={String(movie.releaseYear)}
                      />
                    ) : (
                      movie.releaseYear
                    )}
                  </span>
                ),
                movie.runtimeMinutes && (
                  <span key="runtime">
                    {formatRuntime(movie.runtimeMinutes)}
                  </span>
                ),
                movie.genres.length > 0 && (
                  <span key="genres">
                    <BrowseLinks
                      param="genre"
                      values={movie.genres.slice(0, 3)}
                    />
                  </span>
                ),
              ]
                .filter(Boolean)
                .map((part, i) => (
                  <span key={i} className="contents">
                    {i > 0 && (
                      <span aria-hidden className="text-dim">
                        /
                      </span>
                    )}
                    {part}
                  </span>
                ))}
            </p>

            {directors.length > 0 && (
              <p className="mt-1 text-sm text-dim">
                Directed by <PeopleLinks people={directors} />
              </p>
            )}

            {rating && (
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
                <p className="flex items-baseline gap-2">
                  <span className="font-display text-4xl font-semibold text-tungsten">
                    {rating.value.toFixed(1)}
                  </span>
                  <span className="text-sm leading-tight text-dim">
                    / 10 on {rating.source}
                    {rating.votes !== null && (
                      <>
                        <br />
                        {rating.votes.toLocaleString("en-US")} votes
                      </>
                    )}
                  </span>
                </p>
                {movie.isUnderrated && (
                  <Link
                    href="/movies?underrated=true"
                    className="rounded-full bg-tungsten px-3 py-1 text-[11px] font-semibold tracking-wide text-ink uppercase hover:bg-tungsten/90"
                  >
                    Underrated for its era
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Story and facts */}
      <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-4 pb-16 sm:px-6 lg:grid-cols-[1fr_20rem]">
        <section>
          {movie.tagline && (
            <p className="font-display text-2xl text-screen italic">
              {movie.tagline}
            </p>
          )}
          {movie.overview ? (
            <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-screen/95">
              {movie.overview}
            </p>
          ) : (
            <p className="mt-4 text-dim">No synopsis available.</p>
          )}
          {movie.keywords.length > 0 && (
            <>
              <h2 id="keywords-heading" className={`mt-10 ${labelClass}`}>
                Keywords
              </h2>
              <ul
                aria-labelledby="keywords-heading"
                className="mt-3 flex max-w-[65ch] flex-wrap gap-2"
              >
                {movie.keywords.slice(0, 12).map((keyword) => (
                  <li key={keyword}>
                    <Link
                      href={`/movies?keyword=${encodeURIComponent(keyword)}`}
                      className="inline-block rounded-full border border-line px-3 py-1 text-xs text-dim hover:border-tungsten hover:text-tungsten"
                    >
                      {keyword}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <dl className="grid content-start gap-5 self-start rounded-lg border border-line bg-panel/40 p-6 text-sm">
          <Fact label="Written by" people={writers} />
          {movie.subgenres.length > 0 && (
            <div>
              <dt className={labelClass}>Also described as</dt>
              <dd className="mt-1.5 text-screen">
                <BrowseLinks
                  param="subgenre"
                  values={movie.subgenres}
                  capitalize
                />
              </dd>
            </div>
          )}
          {movie.companies.length > 0 && (
            <div>
              <dt className={labelClass}>
                {movie.companies.length === 1 ? "Studio" : "Studios"}
              </dt>
              <dd className="mt-1.5 text-screen">
                <BrowseLinks
                  param="company"
                  values={movie.companies.slice(0, 3)}
                />
              </dd>
            </div>
          )}
          {movie.collectionName && (
            <div>
              <dt className={labelClass}>Part of</dt>
              <dd className="mt-1.5 text-screen">{movie.collectionName}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Cast: photo, actor and character for each of the top-billed actors */}
      {cast.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="border-t border-line pt-14">
            <ScrollRow title="Cast" heading="h2">
              {cast.map((person) => (
                <li
                  key={person.personId}
                  className="w-32 shrink-0 snap-start sm:w-36"
                >
                  <CastMember person={person} />
                </li>
              ))}
            </ScrollRow>
          </div>
        </section>
      )}

      <Recommendations
        movieId={movie.id}
        directorNames={directors.map((d) => d.name)}
      />
    </article>
  );
}

// Small letter-spaced labels: "KEYWORDS", "WRITTEN BY"
const labelClass =
  "text-[11px] font-semibold tracking-[0.18em] text-dim uppercase";

/** One labelled list of people in the facts column; hidden when there's nobody to show. */
function Fact({ label, people }: { label: string; people: CreditRow[] }) {
  if (people.length === 0) return null;
  return (
    <div>
      <dt className={labelClass}>{label}</dt>
      <dd className="mt-1.5 text-screen">
        <PeopleLinks people={people} />
      </dd>
    </div>
  );
}

/** Names separated by commas, each linking to the person's page. */
function PeopleLinks({ people }: { people: CreditRow[] }) {
  return people.map((p, i) => (
    <span key={p.personId}>
      {i > 0 && ", "}
      <PersonLink id={p.personId} name={p.name} />
    </span>
  ));
}

/** One actor: photo (or initials), name, and the character they played. Links to their page. */
function CastMember({ person }: { person: CreditRow }) {
  const photo = tmdbImage(person.profilePath, "h632");
  return (
    <Link
      href={`/people/${person.personId}`}
      className="group block rounded-md focus-visible:outline-none"
    >
      <div className="relative aspect-2/3 overflow-hidden rounded-md bg-panel shadow-black/50 ring-1 ring-line transition duration-200 ease-out group-hover:-translate-y-1 group-hover:shadow-xl group-hover:ring-2 group-hover:ring-tungsten/80 group-focus-visible:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-tungsten">
        {photo ? (
          <Image
            src={photo}
            alt=""
            fill
            sizes="144px"
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center font-display text-3xl font-semibold text-dim">
            {initials(person.name)}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-sm leading-snug font-medium text-screen transition-colors group-hover:text-tungsten">
        {person.name}
      </p>
      {person.characterName && (
        <p className="mt-0.5 line-clamp-2 text-xs text-dim">
          {person.characterName}
        </p>
      )}
    </Link>
  );
}

/** A link that opens browse with one filter set, styled to sit inside running text. */
function BrowseLink({
  param,
  value,
  label,
}: {
  param: string;
  value: string;
  label?: string;
}) {
  return (
    <Link
      href={`/movies?${param}=${encodeURIComponent(value)}`}
      className="underline decoration-line underline-offset-2 hover:text-tungsten hover:decoration-tungsten"
    >
      {label ?? value}
    </Link>
  );
}

/** Several BrowseLinks separated by commas: "Action, Crime, Drama". */
function BrowseLinks({
  param,
  values,
  capitalize = false,
}: {
  param: string;
  values: string[];
  /** Show "Neo-noir, Heist" for "neo-noir, heist"; the links keep the original values */
  capitalize?: boolean;
}) {
  return values.map((value, i) => (
    <span key={value}>
      {i > 0 && ", "}
      <BrowseLink
        param={param}
        value={value}
        label={capitalize ? capitalizeWords(value) : undefined}
      />
    </span>
  ));
}

function PersonLink({ id, name }: { id: number; name: string }) {
  return (
    <Link
      href={`/people/${id}`}
      className="underline-offset-2 hover:text-tungsten hover:underline"
    >
      {name}
    </Link>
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

/** Tab title, search snippet and link preview: "Heat (1995) · Movie Recs" with the synopsis and poster. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const movieId = Number(id);
  if (!Number.isInteger(movieId) || movieId <= 0)
    return { title: "Film not found" };
  try {
    const movie = await getMovie(movieId);
    const title = movie.releaseYear
      ? `${movie.title} (${movie.releaseYear})`
      : movie.title;
    const description = movie.overview
      ? shorten(movie.overview, 160)
      : undefined;
    const poster = tmdbImage(movie.posterPath, "w500");
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "video.movie",
        images: poster ? [poster] : undefined,
      },
    };
  } catch {
    return { title: "Film not found" };
  }
}

/** Cut text to at most `max` characters at a word boundary, adding an ellipsis when it was cut. */
function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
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

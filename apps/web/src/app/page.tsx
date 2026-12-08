import type { Filters, MovieDetail } from "@movie-recs/shared";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MovieRow } from "@/components/movie-row";
import { getFilters, getMovie, listMovies } from "@/lib/api";
import { tmdbImage } from "@/lib/tmdb";

async function HomeContent() {
  const [topRated, underrated, popular, filters] = await Promise.all([
    listMovies({ sort: "rating", limit: 12 }),
    listMovies({ underrated: true, sort: "rating", limit: 12 }),
    listMovies({ sort: "popular", limit: 12 }),
    getFilters(),
  ]);

  // One underrated film is featured each day, so the top of the page changes daily
  const picks = underrated.results.filter((m) => m.posterPath);
  const pick = pickOfTheDay(picks);
  const featured = pick ? await getMovie(pick.id) : null;

  return (
    <>
      {featured && <Featured movie={featured} />}
      <AboutStrip stats={catalogueStats(filters)} />

      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="space-y-12">
          <MovieRow
            title="Highest rated"
            movies={topRated.results}
            href="/movies"
          />
          <MovieRow
            title="Underrated for their era"
            movies={underrated.results}
            href="/movies?underrated=true"
          />
          <MovieRow
            title="Popular right now"
            movies={popular.results}
            href="/movies?sort=popular"
          />
        </div>

        {/* Decades, set large like a cinema marquee */}
        <section
          aria-labelledby="decades-heading"
          className="mt-20 border-t border-line pt-12"
        >
          <h2
            id="decades-heading"
            className="font-display text-xl font-semibold tracking-tight text-screen sm:text-2xl"
          >
            Browse by decade
          </h2>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 sm:gap-x-8">
            {filters.decades.map((d) => (
              <li key={d.value}>
                <Link
                  href={`/movies?decade=${d.value}`}
                  className="group flex items-baseline gap-2 font-display text-3xl font-semibold tracking-tight text-screen/80 transition-colors hover:text-tungsten sm:text-5xl"
                >
                  {d.label}
                  <span className="font-sans text-sm font-normal text-dim group-hover:text-tungsten">
                    {d.count.toLocaleString("en-US")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

/**
 * The top of the home page: one underrated film, shown like a cinema's feature of the day.
 * Its backdrop fills the width; title, details and the start of the synopsis sit bottom left.
 */
function Featured({ movie }: { movie: MovieDetail }) {
  const backdrop = tmdbImage(movie.backdropPath, "w1280");
  const rating = movie.imdbRating ?? movie.voteAverage;
  const directors = movie.credits
    .filter((c) => c.role === "Director")
    .map((c) => c.name);
  const details = [
    movie.releaseYear,
    movie.runtimeMinutes && `${movie.runtimeMinutes} min`,
    movie.genres.slice(0, 2).join(", "),
  ].filter(Boolean);

  return (
    <section
      aria-labelledby="featured-heading"
      className="relative isolate flex min-h-[560px] items-end overflow-hidden sm:min-h-[min(84vh,780px)]"
    >
      {backdrop && (
        <Image
          src={backdrop}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-[center_25%]"
        />
      )}
      {/* Darken the left, where the text sits, and fade the bottom into the page */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/70 to-ink/10"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/30 to-ink/50"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pt-32 pb-12 sm:px-6 sm:pb-16">
        <p className="text-xs font-semibold tracking-[0.2em] text-tungsten uppercase">
          Underrated movie of the day
        </p>
        <h1
          id="featured-heading"
          className="mt-4 max-w-[16ch] font-display text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl"
        >
          {movie.title}
        </h1>

        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-screen/80">
          {details.map((detail, i) => (
            <span key={i} className="flex items-center gap-3">
              {i > 0 && (
                <span aria-hidden className="text-dim">
                  /
                </span>
              )}
              {detail}
            </span>
          ))}
          {rating !== null && (
            <span className="flex items-center gap-3">
              <span aria-hidden className="text-dim">
                /
              </span>
              <span className="font-semibold text-tungsten">
                ★ {rating.toFixed(1)}
              </span>
            </span>
          )}
        </p>
        {directors.length > 0 && (
          <p className="mt-1 text-sm text-dim">
            Directed by {directors.join(" and ")}
          </p>
        )}

        {movie.overview && (
          <p className="mt-6 line-clamp-3 max-w-[56ch] leading-relaxed text-screen/85">
            {movie.overview}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href={`/movies/${movie.id}`}
            className="rounded-full bg-tungsten px-6 py-3 text-sm font-semibold text-ink hover:bg-tungsten/90"
          >
            View film
          </Link>
          <Link
            href="/movies?underrated=true"
            className="text-sm text-screen/80 underline-offset-4 hover:text-tungsten hover:underline"
          >
            More underrated films
          </Link>
        </div>
      </div>
    </section>
  );
}

/** What the site is, in one line, with the catalogue's size and the two ways in. */
function AboutStrip({ stats }: { stats: Stat[] }) {
  return (
    <div className="mb-14 border-y border-line bg-panel/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-baseline gap-2">
              <dt className="text-dim">{stat.label.toLowerCase()}</dt>
              <dd className="order-first font-display text-xl font-semibold text-screen">
                {stat.value.toLocaleString("en-US")}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link
            href="/movies"
            className="font-semibold text-screen underline-offset-4 hover:text-tungsten hover:underline"
          >
            Browse all films
          </Link>
          <Link
            href="/discover"
            className="font-semibold text-screen underline-offset-4 hover:text-tungsten hover:underline"
          >
            Describe a film
          </Link>
        </div>
      </div>
    </div>
  );
}

/** The same film all day, a different one the next (by days since 1970). */
function pickOfTheDay<T>(items: T[]): T | undefined {
  const day = Math.floor(Date.now() / 86_400_000);
  return items[day % items.length];
}

type Stat = { label: string; value: number };

function catalogueStats(filters: Filters): Stat[] {
  return [
    {
      label: "Films",
      value: filters.decades.reduce((sum, d) => sum + d.count, 0),
    },
    { label: "Genres", value: filters.genres.length },
    { label: "Languages", value: filters.languages.length },
    { label: "Countries", value: filters.countries.length },
  ];
}

function HomeSkeleton() {
  return (
    <>
      <div className="mb-14 h-[560px] animate-pulse bg-panel/40 sm:h-[min(84vh,780px)]" />
      <div
        className="mx-auto max-w-6xl animate-pulse space-y-12 px-4 sm:px-6"
        aria-label="Loading films"
      >
        {[0, 1, 2].map((row) => (
          <div key={row}>
            <div className="h-5 w-40 rounded bg-panel" />
            <div className="mt-4 flex gap-4 overflow-hidden">
              {Array.from({ length: 7 }, (_, i) => (
                <div
                  key={i}
                  className="aspect-2/3 w-36 shrink-0 rounded-md bg-panel sm:w-40"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

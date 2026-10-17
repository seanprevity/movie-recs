import type { MovieSummary } from "@movie-recs/shared";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MovieRow } from "@/components/movie-row";
import { getFilters, listMovies } from "@/lib/api";
import { tmdbImage } from "@/lib/tmdb";

async function HomeContent() {
  const [topRated, underrated, popular, filters] = await Promise.all([
    listMovies({ sort: "rating", limit: 12 }),
    listMovies({ underrated: true, sort: "rating", limit: 12 }),
    listMovies({ sort: "popular", limit: 12 }),
    getFilters(),
  ]);

  // The wall behind the intro: the most popular and highest-rated posters, without repeats
  const wall = [...popular.results, ...topRated.results].filter(
    (movie, i, all) =>
      movie.posterPath && all.findIndex((m) => m.id === movie.id) === i,
  );

  return (
    <>
      <Intro filmCount={topRated.total} posters={wall} />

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
            className="text-lg font-semibold text-screen"
          >
            Browse by decade
          </h2>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 sm:gap-x-8">
            {filters.decades.map((d) => (
              <li key={d.value}>
                <Link
                  href={`/movies?decade=${d.value}`}
                  className="group flex items-baseline gap-2 font-display text-4xl font-extrabold text-screen/80 transition-colors hover:text-tungsten sm:text-6xl"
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
 * The top of the home page: what the site is, over a dimmed, tilted wall of posters.
 * Without posters (while loading) it shows the same text on the plain background.
 */
function Intro({
  filmCount,
  posters = [],
}: {
  filmCount?: number;
  posters?: MovieSummary[];
}) {
  return (
    <section className="relative isolate mb-14 overflow-hidden border-b border-line">
      {posters.length > 0 && (
        <div aria-hidden className="absolute inset-0 -z-20">
          <div className="absolute -inset-x-24 -top-24 grid -rotate-6 grid-cols-4 gap-3 opacity-35 sm:grid-cols-6 lg:grid-cols-8">
            {[...posters, ...posters].slice(0, 24).map((movie, i) => (
              <div
                key={`${movie.id}-${i}`}
                className="relative aspect-2/3 overflow-hidden rounded-md bg-panel"
              >
                <Image
                  src={tmdbImage(movie.posterPath, "w185")!}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 12vw, (min-width: 640px) 16vw, 25vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Fade the wall: dark on the left where the text sits, and into the page at the bottom */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/85 to-ink/40"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-linear-to-b from-transparent to-ink"
      />

      <div className="mx-auto max-w-6xl px-4 pt-32 pb-20 sm:px-6 sm:pt-40 sm:pb-28">
        <h1 className="font-display text-7xl leading-[0.85] font-extrabold sm:text-9xl">
          Movie Recs
        </h1>
        <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-screen/90">
          {filmCount !== undefined
            ? `Browse ${filmCount.toLocaleString("en-US")} films`
            : "Browse films"}{" "}
          by genre, decade, language, country, style and studio, find the ones
          rated higher than their era usually gets, and see what to watch after
          each one.
        </p>
        <Link
          href="/movies"
          className="mt-8 inline-block rounded-full bg-tungsten px-6 py-3 text-sm font-semibold text-ink hover:bg-tungsten/90"
        >
          Browse all films
        </Link>
      </div>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <>
      <Intro />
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

import Link from "next/link";
import { Suspense } from "react";
import { MovieRow } from "@/components/movie-row";
import { getFilters, listMovies } from "@/lib/api";

async function HomeRows() {
  const [topRated, underrated, popular, filters] = await Promise.all([
    listMovies({ sort: "rating", limit: 12 }),
    listMovies({ underrated: true, sort: "rating", limit: 12 }),
    listMovies({ sort: "popular", limit: 12 }),
    getFilters(),
  ]);

  return (
    <>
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
        <h2 id="decades-heading" className="text-lg font-semibold text-screen">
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
    </>
  );
}

function HomeSkeleton() {
  return (
    <div className="animate-pulse space-y-12" aria-label="Loading films">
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
  );
}

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-32 pb-20 sm:px-6 sm:pt-40">
      <header className="mb-16 max-w-3xl">
        <h1 className="font-display text-6xl leading-[0.9] font-extrabold text-balance sm:text-8xl">
          What are we watching tonight?
        </h1>
        <p className="mt-6 max-w-[55ch] text-lg text-screen/85">
          Filter films by genre, decade, language and country, find the ones
          rated higher than their era usually gets, and see what to watch after
          each one.
        </p>
        <Link
          href="/movies"
          className="mt-8 inline-block rounded-full bg-tungsten px-6 py-3 text-sm font-semibold text-ink hover:bg-tungsten/90"
        >
          Browse all films
        </Link>
      </header>

      <Suspense fallback={<HomeSkeleton />}>
        <HomeRows />
      </Suspense>
    </div>
  );
}

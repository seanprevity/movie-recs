"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MovieRow } from "@/components/movie-row";
import { getRecommendations } from "@/lib/api";

type RecommendationsProps = {
  movieId: number;
  releaseYear: number | null;
  directorNames: string[];
};

const Recommendations = ({
  movieId,
  releaseYear,
  directorNames,
}: RecommendationsProps) => {
  // Kept in the URL (?before=true) so the switch is still on after going to a film and coming back
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const before = searchParams.get("before") === "true";
  const setBefore = (on: boolean) =>
    router.replace(on ? `${pathname}?before=true` : pathname, {
      scroll: false,
    });
  const { data, isPending, isError, isPlaceholderData } = useQuery({
    queryKey: ["recommendations", movieId, before],
    queryFn: () => getRecommendations(movieId, before),
    placeholderData: keepPreviousData,
  });

  return (
    <section
      aria-labelledby="recs-heading"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="recs-heading" className="font-display text-4xl font-extrabold">
          What to watch next
        </h2>

        {releaseYear !== null && (
          <label className="flex cursor-pointer items-center gap-3 text-sm text-dim select-none">
            <input
              type="checkbox"
              checked={before}
              onChange={(event) => setBefore(event.target.checked)}
              className="peer sr-only"
            />
            {/* the switch: a track with a knob that slides when checked */}
            <span
              aria-hidden
              className="relative h-6 w-11 rounded-full bg-panel ring-1 ring-line transition-colors peer-checked:bg-tungsten peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tungsten after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-screen after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-ink"
            />
            <span className="peer-checked:text-screen">
              Only films made before {releaseYear}
            </span>
          </label>
        )}
      </div>

      {isPending && <p className="mt-8 text-dim">Finding films…</p>}
      {isError && (
        <p className="mt-8 text-dim">
          Recommendations didn't load. Refresh the page to try again.
        </p>
      )}

      {data && (
        <div
          className={`mt-10 space-y-12 transition-opacity ${isPlaceholderData ? "opacity-50" : ""}`}
        >
          {data.collection.movies.length > 0 && (
            <MovieRow
              title={data.collection.name ?? "From the same series"}
              movies={data.collection.movies}
            />
          )}
          {data.director.length > 0 && (
            <MovieRow
              title={`More from ${formatNames(directorNames)}`}
              movies={data.director}
            />
          )}
          {data.similar.length > 0 && (
            <MovieRow title="Similar films" movies={data.similar} />
          )}

          {data.collection.movies.length +
            data.director.length +
            data.similar.length ===
            0 && (
            <p className="text-dim">
              {before
                ? `No recommended films were made before ${releaseYear}. Turn off the filter to see them all.`
                : "No recommendations for this film yet."}
            </p>
          )}
        </div>
      )}
    </section>
  );
};

/** "Joel Coen and Ethan Coen", or one name, or "this director" if credits are missing. */
function formatNames(names: string[]): string {
  if (names.length === 0) return "this director";
  if (names.length === 1) return names[0]!;
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export default Recommendations;

"use client";

import { useQuery } from "@tanstack/react-query";
import { MovieRow } from "@/components/movie-row";
import { getRecommendations } from "@/lib/api";
import { formatReasons } from "@/lib/reasons";

type RecommendationsProps = {
  movieId: number;
  directorNames: string[];
};

const Recommendations = ({ movieId, directorNames }: RecommendationsProps) => {
  const { data, isPending, isError } = useQuery({
    queryKey: ["recommendations", movieId],
    queryFn: () => getRecommendations(movieId),
  });

  return (
    <section
      aria-labelledby="recs-heading"
      className="mx-auto mt-16 max-w-6xl px-4 pb-16 sm:px-6"
    >
      <div className="border-t border-line pt-14">
        <h2
          id="recs-heading"
          className="font-display text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          What to watch next
        </h2>

        {isPending && <p className="mt-8 text-dim">Finding films…</p>}
        {isError && (
          <p className="mt-8 text-dim">
            Recommendations didn’t load. Refresh the page to try again.
          </p>
        )}

        {data && (
          <div className="mt-10 space-y-12">
            {data.collection.movies.length > 0 && (
              <MovieRow title="Related films" movies={data.collection.movies} />
            )}
            {data.similar.length > 0 && (
              <MovieRow
                title="Similar films"
                movies={data.similar}
                caption={(movie) => formatReasons(movie.reasons)}
              />
            )}
            {data.director.length > 0 && (
              <MovieRow
                title={`More from ${formatNames(directorNames)}`}
                movies={data.director}
              />
            )}

            {data.collection.movies.length +
              data.director.length +
              data.similar.length ===
              0 && (
              <p className="text-dim">No recommendations for this film yet.</p>
            )}
          </div>
        )}
      </div>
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

"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MovieCard } from "@/components/movie-card";
import { ApiError, discoverMovies } from "@/lib/api";
import { labelClass } from "@/lib/ui";

const EXAMPLES = [
  "Lonely robot in space",
  "A crew plans one last heist",
  "Samurai seeking revenge",
  "A family falls apart over one summer",
  "Small town hiding a dark secret",
];

// Shortest description the API accepts
const MIN_LENGTH = 3;

const Discover = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  // The description lives in the URL (?q=), so results can be shared and Back works
  const q = searchParams.get("q")?.trim() ?? "";
  const [text, setText] = useState(q);
  // When the URL's description changes (Back, an example), show it in the input too
  const [shownQ, setShownQ] = useState(q);
  if (shownQ !== q) {
    setShownQ(q);
    setText(q);
  }

  const { data, isFetching, isError, error } = useQuery({
    queryKey: ["discover", q],
    queryFn: () => discoverMovies(q),
    enabled: q.length >= MIN_LENGTH,
  });

  const search = (value: string) => {
    const trimmed = value.trim();
    if (trimmed.length < MIN_LENGTH) return;
    router.push(`/discover?q=${encodeURIComponent(trimmed)}`, {
      scroll: false,
    });
  };

  const tooMany = error instanceof ApiError && error.status === 429;

  const showResults = !isFetching && data && data.length > 0;

  return (
    <>
      <h1 className="font-display text-5xl font-semibold tracking-tight">
        Describe a film
      </h1>
      <p className="mt-3 max-w-[60ch] text-dim">
        Type a plot, a mood or a theme, and find films that match it in meaning
        rather than by title.
      </p>

      <div className="mt-8 rounded-lg border border-line bg-panel/40 p-5 sm:p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search(text);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <label className="grid min-w-0 flex-1 gap-2">
            <span className={labelClass}>Your description</span>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={200}
              placeholder="A lonely robot in space…"
              className={`h-12 rounded-md border bg-ink px-4 text-base text-screen placeholder:text-dim hover:border-dim focus:border-tungsten focus:outline-none ${q ? "border-tungsten/60" : "border-line"}`}
            />
          </label>
          <button
            type="submit"
            disabled={text.trim().length < MIN_LENGTH}
            className="h-12 shrink-0 self-end rounded-md bg-tungsten px-7 text-sm font-semibold text-ink transition-colors hover:cursor-pointer hover:bg-tungsten/90 disabled:cursor-not-allowed disabled:opacity-50 max-sm:w-full"
          >
            Find films
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className={`${labelClass} mr-1`}>Try</span>
          <ul className="contents" aria-label="Examples">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  onClick={() => search(example)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors hover:cursor-pointer hover:border-tungsten hover:text-tungsten ${example === q ? "border-tungsten/40 bg-tungsten/10 text-screen" : "border-line text-dim"}`}
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Results */}
      {q.length >= MIN_LENGTH && (data || isFetching) && (
        <h2 className="mt-14 font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {isFetching ? "Finding films for" : "Films for"}{" "}
          <span className="text-tungsten">“{q}”</span>
          {showResults && (
            <span className="ml-3 font-sans text-sm font-normal text-dim">
              {data.length}
            </span>
          )}
        </h2>
      )}

      {isFetching && (
        <ul
          aria-hidden
          className="mt-6 grid animate-pulse grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <li key={i}>
              <div className="aspect-2/3 rounded-md bg-panel" />
              <div className="mt-2 h-4 w-3/4 rounded bg-panel" />
            </li>
          ))}
        </ul>
      )}

      {isError && (
        <p className="mt-14 text-dim">
          {tooMany
            ? "Too many searches. Wait a minute and try again."
            : "Films didn’t load. Try again in a moment."}
        </p>
      )}

      {!isFetching && data && data.length === 0 && (
        <div className="mt-6">
          <p className="font-display text-3xl font-semibold tracking-tight">
            No films match that description
          </p>
          <p className="mt-2 text-dim">
            Try describing the story or the mood in a few more words.
          </p>
        </div>
      )}

      {showResults && (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {data.map((movie) => (
            <li key={movie.id}>
              <MovieCard movie={movie} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default Discover;

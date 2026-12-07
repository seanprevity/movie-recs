"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MovieCard } from "@/components/movie-card";
import { ApiError, discoverMovies } from "@/lib/api";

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

  return (
    <>
      <h1 className="text-4xl font-semibold tracking-tight">Describe a film</h1>
      <p className="mt-3 max-w-[60ch] text-dim">
        Type a plot, a mood or a theme, and find films that match it in meaning
        rather than by title.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(text);
        }}
        className="mt-8 flex max-w-2xl gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
          placeholder="A lonely robot in space…"
          aria-label="Describe a film"
          className="min-w-0 flex-1 rounded-full border border-line bg-panel px-5 py-3 text-screen placeholder:text-dim focus:border-dim focus:outline-none"
        />
        <button
          type="submit"
          disabled={text.trim().length < MIN_LENGTH}
          className="shrink-0 rounded-full bg-tungsten px-6 py-3 text-sm font-semibold text-ink hover:cursor-pointer hover:bg-tungsten/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Search
        </button>
      </form>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Examples">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={() => search(example)}
              className="rounded-full border border-line px-3 py-1 text-xs text-dim hover:cursor-pointer hover:border-tungsten hover:text-tungsten"
            >
              {example}
            </button>
          </li>
        ))}
      </ul>

      {/* Results */}
      {isFetching && <p className="mt-10 text-dim">Finding films…</p>}
      {isError && (
        <p className="mt-10 text-dim">
          {tooMany
            ? "Too many searches. Wait a minute and try again."
            : "Films didn’t load. Try again in a moment."}
        </p>
      )}

      {!isFetching && data && data.length === 0 && (
        <p className="mt-10 text-dim">No films match that description.</p>
      )}

      {!isFetching && data && data.length > 0 && (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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

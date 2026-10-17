"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { searchMovies } from "@/lib/api";

export function SearchBox() {
  const [text, setText] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    // 250 ms timer that copies text into debounced
    const handler = setTimeout(() => {
      setDebounced(text);
    }, 250);
    // cleanup function that clears the timer
    return () => {
      clearTimeout(handler);
    };
  }, [text]);

  const { data } = useQuery({
    queryKey: ["searches", debounced],
    queryFn: () => searchMovies(debounced),
    enabled: debounced.trim().length >= 2,
  });

  // only show the list while there's something typed, so it disappears as soon as the input is cleared
  const open = text.trim().length >= 2 && data !== undefined;

  function clear() {
    setText("");
    setDebounced("");
  }

  return (
    <div className="relative w-full max-w-xs">
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search films"
        aria-label="Search films"
        className="w-full rounded-full border border-line bg-ink/70 px-4 py-2 text-sm text-screen placeholder:text-dim backdrop-blur focus:border-tungsten focus:outline-none"
      />

      {open && (
        <ul className="absolute right-0 left-0 mt-2 max-h-96 overflow-y-auto rounded-lg border border-line bg-panel py-1 shadow-2xl">
          {data.length === 0 && (
            <li className="px-4 py-2 text-sm text-dim">
              No films match "{text.trim()}"
            </li>
          )}
          {data.map((movie) => (
            <li key={movie.id}>
              <Link
                href={`/movies/${movie.id}`}
                onClick={clear}
                className="flex items-baseline justify-between gap-3 px-4 py-2 text-sm hover:bg-line"
              >
                <span className="text-screen">{movie.title}</span>
                <span className="shrink-0 text-dim">
                  {movie.releaseYear ?? ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

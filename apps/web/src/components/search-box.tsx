"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { searchMovies, searchPeople } from "@/lib/api";
import { initials } from "@/lib/names";
import { tmdbImage } from "@/lib/tmdb";

type Mode = "films" | "people";

/** One row in the results list, whichever mode produced it. */
type Result = {
  key: string;
  href: string;
  title: string;
  detail: string;
  photo: string | null;
};

export function SearchBox() {
  const router = useRouter();
  const listId = useId();
  const [mode, setMode] = useState<Mode>("films");
  const [text, setText] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // highlighted row for arrow keys; -1 means none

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

  // One character is enough: some films have one-letter titles ("M", "Z")
  const ready = debounced.trim().length >= 1;

  // Only the query for the selected mode runs
  const { data: films } = useQuery({
    queryKey: ["searches", debounced],
    queryFn: () => searchMovies(debounced),
    enabled: ready && mode === "films",
  });

  const { data: people } = useQuery({
    queryKey: ["people-search", debounced],
    queryFn: () => searchPeople(debounced),
    enabled: ready && mode === "people",
  });

  const results: Result[] | undefined =
    mode === "films"
      ? films?.map((m) => ({
          key: `m${m.id}`,
          href: `/movies/${m.id}`,
          title: m.title,
          detail: m.releaseYear ? String(m.releaseYear) : "",
          photo: tmdbImage(m.posterPath, "w185"),
        }))
      : people?.map((p) => ({
          key: `p${p.id}`,
          href: `/people/${p.id}`,
          title: p.name,
          detail: "",
          photo: tmdbImage(p.profilePath, "w185"),
        }));

  // only show the list while there's something typed, so it disappears as soon as the input is cleared
  const showList = open && text.trim().length >= 1 && results !== undefined;

  function clear() {
    setText("");
    setDebounced("");
    setOpen(false);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setActive(-1);
    setOpen(true);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!results || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      // Enter opens the highlighted result, or the first one if none is highlighted
      const target = results[active >= 0 ? active : 0];
      if (target) {
        e.preventDefault();
        router.push(target.href);
        clear();
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative w-full max-w-sm min-w-0">
      <div className="flex items-center rounded-full border border-line bg-ink/70 backdrop-blur focus-within:border-dim">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          placeholder={mode === "films" ? "Search films" : "Search people"}
          aria-label={mode === "films" ? "Search films" : "Search people"}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={
            active >= 0 && results?.[active] ? `${listId}-${active}` : undefined
          }
          className="min-w-0 flex-1 bg-transparent py-2 pl-3 text-sm sm:pl-4 text-screen placeholder:text-dim focus:outline-none"
        />

        {/* Films / People switch. mousedown keeps focus in the input so the list stays open. */}
        <div
          role="group"
          aria-label="Search for"
          className="mr-1 flex shrink-0 rounded-full bg-panel p-0.5 text-xs"
        >
          {(["films", "people"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => switchMode(m)}
              className={`rounded-full px-2 py-1 capitalize sm:px-2.5 transition-colors ${
                mode === m
                  ? "bg-line text-screen"
                  : "text-dim hover:text-screen"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {showList && (
        <div className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-lg border border-line bg-panel shadow-2xl">
          <ul
            id={listId}
            role="listbox"
            className="max-h-96 overflow-y-auto py-1"
          >
            {results.length === 0 && (
              <li className="px-4 py-2 text-sm text-dim">
                No {mode} match “{text.trim()}”
              </li>
            )}
            {results.map((r, i) => (
              <li
                key={r.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
              >
                <Link
                  href={r.href}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={clear}
                  onMouseEnter={() => setActive(i)}
                  className={`flex items-center gap-3 px-3 py-1.5 text-sm ${i === active ? "bg-line" : ""}`}
                >
                  <Thumb
                    photo={r.photo}
                    title={r.title}
                    round={mode === "people"}
                  />
                  <span className="min-w-0 flex-1 truncate text-screen">
                    {r.title}
                  </span>
                  {r.detail && (
                    <span className="shrink-0 text-dim">{r.detail}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          {/* Not finding it by title? Search the same words as a description instead */}
          {mode === "films" && text.trim().length >= 3 && (
            <Link
              href={`/discover?q=${encodeURIComponent(text.trim())}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={clear}
              className="block border-t border-line px-4 py-2 text-sm text-dim hover:bg-line hover:text-screen"
            >
              Search by description: “{text.trim()}” →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/** Small poster or headshot beside each result; initials when there's no image. */
function Thumb({
  photo,
  title,
  round,
}: {
  photo: string | null;
  title: string;
  round: boolean;
}) {
  const shape = round ? "size-8 rounded-full" : "h-10 w-7 rounded-sm";
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden bg-ink text-[10px] font-semibold text-dim ${shape}`}
    >
      {photo ? (
        <Image src={photo} alt="" fill sizes="32px" className="object-cover" />
      ) : (
        initials(title)
      )}
    </span>
  );
}

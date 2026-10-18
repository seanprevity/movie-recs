"use client";

import type { MovieListQuery } from "@movie-recs/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { MovieCard } from "@/components/movie-card";
import { getFilters, listMovies } from "@/lib/api";
import TermFilter from "./term-filter";

const SORTS = [
  { value: "rating", label: "Highest rated" },
  { value: "popular", label: "Most popular" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const Browse = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const genre = searchParams.get("genre") ?? undefined;
  const language = searchParams.get("language") ?? undefined;
  const decade = searchParams.get("decade") ?? undefined;
  const country = searchParams.get("country") ?? undefined;
  const sort = searchParams.get("sort") ?? undefined;
  const page = searchParams.get("page") ?? undefined;
  const underrated = searchParams.get("underrated") ?? undefined;
  const keyword = searchParams.get("keyword") ?? undefined;
  const company = searchParams.get("company") ?? undefined;
  const subgenre = searchParams.get("subgenre") ?? undefined;
  const filters = {
    genre,
    decade: decade ? Number(decade) : undefined,
    language,
    country,
    sort: sort ? (sort as MovieListQuery["sort"]) : undefined,
    underrated: underrated ? true : undefined,
    page: page ? Number(page) : undefined,
    keyword,
    company,
    subgenre,
  };

  const { data: filterList } = useQuery({
    queryKey: ["filters"],
    queryFn: () => getFilters(),
  });

  const {
    data: movieList,
    isPending,
    isError,
    isPlaceholderData,
  } = useQuery({
    queryKey: ["movies", filters],
    queryFn: () => listMovies(filters),
    placeholderData: keepPreviousData,
  });

  const setFilter = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }
    if (name !== "page") params.delete("page");
    router.push(`/movies?${params}`, { scroll: false });
  };

  // From the bottom bar, jump back up to the top of the grid; the top bar is already in view
  const goToPage = (n: number, scrollUp = false) => {
    setFilter("page", n === 1 ? "" : String(n));
    if (scrollUp) window.scrollTo({ top: 0 });
  };

  const hasFilters = Boolean(
    genre ||
    decade ||
    language ||
    country ||
    underrated ||
    keyword ||
    company ||
    subgenre,
  );
  const currentPage = movieList?.page ?? 1;
  const lastPage = movieList
    ? Math.max(1, Math.ceil(movieList.total / movieList.limit))
    : 1;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Browse films
          </h1>
          <p className="mt-1 flex h-6 items-baseline gap-4 text-dim">
            {movieList &&
              `${movieList.total.toLocaleString("en-US")} ${movieList.total === 1 ? "film" : "films"}`}
            {hasFilters && (
              <button
                type="button"
                onClick={() =>
                  router.push(sort ? `/movies?sort=${sort}` : "/movies", {
                    scroll: false,
                  })
                }
                className="text-sm underline underline-offset-2 hover:text-screen hover:cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </p>
        </div>
        <Select
          label="Sort by"
          value={sort}
          options={SORTS}
          onChange={(v) => setFilter("sort", v === "rating" ? "" : v)}
          noAny
        />
      </div>

      {/* Filter bar: lists on the first row, type-to-search filters and the switch on the second */}
      <div className="mt-6 grid grid-cols-2 items-end gap-x-4 gap-y-5 border-y border-line py-5 md:grid-cols-4">
        <Select
          label="Genre"
          value={genre}
          options={alphabetical(filterList?.genres)}
          onChange={(v) => setFilter("genre", v)}
        />
        <Select
          label="Decade"
          value={decade}
          options={alphabetical(filterList?.decades)}
          onChange={(v) => setFilter("decade", v)}
        />
        <Select
          label="Language"
          value={language}
          options={alphabetical(filterList?.languages)}
          onChange={(v) => setFilter("language", v)}
        />
        <Select
          label="Country"
          value={country}
          options={alphabetical(filterList?.countries)}
          onChange={(v) => setFilter("country", v)}
        />

        <TermFilter
          kind="subgenre"
          label="Style"
          value={subgenre}
          onChange={(v) => setFilter("subgenre", v)}
        />
        <TermFilter
          kind="keyword"
          label="Keyword"
          value={keyword}
          onChange={(v) => setFilter("keyword", v)}
        />
        <TermFilter
          kind="company"
          label="Studio"
          value={company}
          onChange={(v) => setFilter("company", v)}
        />

        <label className="flex h-10 cursor-pointer items-center gap-3 text-sm text-dim select-none">
          <input
            type="checkbox"
            checked={Boolean(underrated)}
            onChange={(e) =>
              setFilter("underrated", e.target.checked ? "true" : "")
            }
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-6 w-11 shrink-0 rounded-full bg-panel ring-1 ring-line transition-colors peer-checked:bg-tungsten peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tungsten after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-screen after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-ink"
          />
          <span className="peer-checked:text-screen">Underrated only</span>
        </label>
      </div>

      {/* Results */}
      {isPending && <p className="mt-10 text-dim">Loading films…</p>}
      {isError && (
        <p className="mt-10 text-dim">
          Films didn’t load. Refresh the page to try again.
        </p>
      )}

      {movieList && movieList.results.length === 0 && (
        <div className="mt-16 text-center">
          <p className="text-2xl font-semibold tracking-tight">
            No films match these filters
          </p>
          <p className="mt-2 text-dim">
            Remove a filter or two to widen the search.
          </p>
        </div>
      )}

      {movieList && movieList.results.length > 0 && (
        <>
          {lastPage > 1 && (
            <Pagination
              current={currentPage}
              last={lastPage}
              onGo={(n) => goToPage(n)}
              className="mt-6"
            />
          )}

          <ul
            className={`mt-6 grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 ${isPlaceholderData ? "opacity-50" : ""}`}
          >
            {movieList.results.map((movie) => (
              <li key={movie.id}>
                <MovieCard movie={movie} />
              </li>
            ))}
          </ul>

          {lastPage > 1 && (
            <Pagination
              current={currentPage}
              last={lastPage}
              onGo={(n) => goToPage(n, true)}
              className="mt-14 border-t border-line pt-6"
            />
          )}
        </>
      )}
    </>
  );
};

/** A labelled dropdown. "Any" (empty value) removes the filter from the URL. */
function Select({
  label,
  value,
  options,
  onChange,
  noAny = false,
}: {
  label: string;
  value: string | undefined;
  options: { value: string; label: string; count?: number }[] | undefined;
  onChange: (value: string) => void;
  noAny?: boolean;
}) {
  // A div, not a <label>: a label passes its hover on to the box, so the outline showed over the text too
  const labelId = useId();
  return (
    <div className="grid gap-1.5 text-xs text-dim">
      <span id={labelId}>{label}</span>
      <span className="relative">
        <select
          aria-labelledby={labelId}
          value={value ?? (noAny ? options?.[0]?.value : "")}
          onChange={(e) => onChange(e.target.value)}
          onPointerDown={(e) => (e.currentTarget.dataset.pointer = "")}
          onKeyDown={(e) => delete e.currentTarget.dataset.pointer}
          onBlur={(e) => delete e.currentTarget.dataset.pointer}
          className={`h-10 w-full min-w-0 appearance-none rounded-md border bg-panel pr-9 pl-3 text-sm text-screen hover:border-dim focus:outline-none focus:not-data-pointer:border-screen/70 hover:cursor-pointer ${value ? "border-screen/40" : "border-line"}`}
        >
          {!noAny && <option value="">Any</option>}
          {options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
              {o.count !== undefined
                ? ` (${o.count.toLocaleString("en-US")})`
                : ""}
            </option>
          ))}
        </select>
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-dim"
        >
          ▾
        </span>
      </span>
    </div>
  );
}

/** Dropdown options A to Z by their label (decades come out in date order, "1920s" before "1930s"). */
function alphabetical<T extends { label: string }>(
  options: T[] | undefined,
): T[] | undefined {
  return (
    options && [...options].sort((a, b) => a.label.localeCompare(b.label, "en"))
  );
}

/** Previous and Next, with a box to type a page number and jump straight to it (Enter or leaving the box). */
function Pagination({
  current,
  last,
  onGo,
  className = "",
}: {
  current: number;
  last: number;
  onGo: (page: number) => void;
  className?: string;
}) {
  // What's being typed into the box; null when not editing, so the box shows the real page
  const [typed, setTyped] = useState<string | null>(null);

  function jump() {
    const n = Math.round(Number(typed));
    setTyped(null);
    if (typed === null || typed.trim() === "" || !Number.isFinite(n)) return;
    const page = Math.min(Math.max(n, 1), last);
    if (page !== current) onGo(page);
  }

  return (
    <nav
      aria-label="Pages"
      className={`flex items-center justify-between gap-4 ${className}`}
    >
      <PageButton disabled={current <= 1} onClick={() => onGo(current - 1)}>
        Previous
      </PageButton>
      <div className="flex items-center gap-2 text-sm text-dim">
        Page
        <input
          type="text"
          inputMode="numeric"
          value={typed ?? String(current)}
          onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && jump()}
          onBlur={jump}
          aria-label={`Page number, 1 to ${last}`}
          className="h-9 w-14 rounded-md border border-line bg-panel text-center text-screen hover:border-dim focus:border-screen/70 focus:outline-none"
        />
        of {last.toLocaleString("en-US")}
      </div>
      <PageButton disabled={current >= last} onClick={() => onGo(current + 1)}>
        Next
      </PageButton>
    </nav>
  );
}

function PageButton({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-full border border-line px-5 py-2 text-sm text-screen hover:border-tungsten hover:cursor-pointer hover:text-tungsten disabled:invisible"
    >
      {children}
    </button>
  );
}

export default Browse;

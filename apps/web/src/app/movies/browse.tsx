"use client";

import type { MovieListQuery } from "@movie-recs/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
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

  const goToPage = (n: number) => {
    setFilter("page", n === 1 ? "" : String(n));
    window.scrollTo({ top: 0 });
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
          <h1 className="font-display text-5xl font-extrabold sm:text-6xl">
            Browse films
          </h1>
          <p className="mt-1 h-6 text-dim">
            {movieList &&
              `${movieList.total.toLocaleString("en-US")} ${movieList.total === 1 ? "film" : "films"}`}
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

      {/* Filter bar: two columns on phones, one row on wider screens */}
      <div className="mt-6 grid grid-cols-2 items-end gap-x-4 gap-y-5 border-y border-line py-5 sm:flex sm:flex-wrap">
        <Select
          label="Genre"
          value={genre}
          options={filterList?.genres}
          onChange={(v) => setFilter("genre", v)}
        />
        <Select
          label="Decade"
          value={decade}
          options={filterList?.decades}
          onChange={(v) => setFilter("decade", v)}
        />
        <Select
          label="Language"
          value={language}
          options={filterList?.languages}
          onChange={(v) => setFilter("language", v)}
        />
        <Select
          label="Country"
          value={country}
          options={filterList?.countries}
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

        <label className="col-span-2 flex h-10 cursor-pointer items-center gap-3 text-sm text-dim select-none">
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

        {hasFilters && (
          <button
            type="button"
            onClick={() =>
              router.push(sort ? `/movies?sort=${sort}` : "/movies", {
                scroll: false,
              })
            }
            className="col-span-2 h-10 justify-self-start text-sm text-dim underline underline-offset-2 hover:text-screen sm:ml-auto"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Results */}
      {isPending && <p className="mt-10 text-dim">Loading films…</p>}
      {isError && (
        <p className="mt-10 text-dim">
          Films didn't load. Refresh the page to try again.
        </p>
      )}

      {movieList && movieList.results.length === 0 && (
        <div className="mt-16 text-center">
          <p className="font-display text-3xl font-extrabold">
            No films match these filters
          </p>
          <p className="mt-2 text-dim">
            Remove a filter or two to widen the search.
          </p>
        </div>
      )}

      {movieList && movieList.results.length > 0 && (
        <>
          <ul
            className={`mt-10 grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 ${isPlaceholderData ? "opacity-50" : ""}`}
          >
            {movieList.results.map((movie) => (
              <li key={movie.id}>
                <MovieCard movie={movie} />
              </li>
            ))}
          </ul>

          {lastPage > 1 && (
            <nav
              aria-label="Pages"
              className="mt-14 flex items-center justify-between gap-4 border-t border-line pt-6"
            >
              <PageButton
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                Previous
              </PageButton>
              <p className="text-sm text-dim">
                Page {currentPage} of {lastPage}
              </p>
              <PageButton
                disabled={currentPage >= lastPage}
                onClick={() => goToPage(currentPage + 1)}
              >
                Next
              </PageButton>
            </nav>
          )}
        </>
      )}
    </>
  );
};

// A labelled dropdown. "Any" (empty value) removes the filter from the URL.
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
  return (
    <label className="grid gap-1.5 text-xs text-dim">
      {label}
      <span className="relative">
        <select
          value={value ?? (noAny ? options?.[0]?.value : "")}
          onChange={(e) => onChange(e.target.value)}
          className={`h-10 w-full min-w-0 appearance-none sm:w-auto sm:min-w-36 rounded-md border bg-panel pr-9 pl-3 text-sm text-screen hover:border-dim focus:border-tungsten focus:outline-none ${value ? "border-tungsten/60" : "border-line"}`}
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
    </label>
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
      className="rounded-full border border-line px-5 py-2 text-sm text-screen hover:border-tungsten hover:text-tungsten disabled:invisible"
    >
      {children}
    </button>
  );
}

export default Browse;

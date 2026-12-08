"use client";

import type { PersonCredit } from "@movie-recs/shared";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MovieCard } from "@/components/movie-card";
import { labelClass } from "@/lib/ui";

const SORTS = {
  popular: {
    label: "Most popular",
    compare: (a: PersonCredit, b: PersonCredit) =>
      (b.imdbVotes ?? -1) - (a.imdbVotes ?? -1),
  },
  rating: {
    label: "Highest rated",
    compare: (a: PersonCredit, b: PersonCredit) =>
      (b.weightedRating ?? b.imdbRating ?? -1) -
      (a.weightedRating ?? a.imdbRating ?? -1),
  },
  newest: {
    label: "Newest first",
    compare: (a: PersonCredit, b: PersonCredit) =>
      (b.releaseYear ?? -1) - (a.releaseYear ?? -1),
  },
  oldest: {
    label: "Oldest first",
    compare: (a: PersonCredit, b: PersonCredit) =>
      (a.releaseYear ?? 9999) - (b.releaseYear ?? 9999),
  },
} as const;
type SortKey = keyof typeof SORTS;

// Section titles for the roles that get their own section; every other role goes under "Other work"
const SECTION_TITLES: Record<string, string> = {
  Cast: "Acted in",
  Director: "Directed",
  Writer: "Written",
};

/**
 * A person's films grouped by role, the role with the most films first, each group sorted by the
 * chosen order. The order is kept in the URL (?sort=rating), so it survives going back to the page.
 */
export function Filmography({ credits }: { credits: PersonCredit[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sortParam = searchParams.get("sort");
  const sort: SortKey =
    sortParam && sortParam in SORTS ? (sortParam as SortKey) : "popular";

  function setSort(next: SortKey) {
    // replace, not push: changing the order isn’t a new page to go back through
    router.replace(next === "popular" ? pathname : `${pathname}?sort=${next}`, {
      scroll: false,
    });
  }

  // Group by section, then put the biggest section first
  const groups = new Map<string, PersonCredit[]>();
  for (const credit of credits) {
    const title = SECTION_TITLES[credit.role] ?? "Other work";
    groups.set(title, [...(groups.get(title) ?? []), credit]);
  }
  const sections = [...groups.entries()]
    .map(([title, list]) => ({
      title,
      list: [...list].sort(SORTS[sort].compare),
    }))
    .sort(
      (a, b) =>
        b.list.length - a.list.length ||
        (a.title === "Other work" ? 1 : b.title === "Other work" ? -1 : 0),
    );

  if (sections.length === 0) return null;

  return (
    <div className="mt-4">
      {/* Jump to a section, and the order for all of them */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-line pb-6">
        {/* Only worth showing when there's more than one section to jump between */}
        <nav aria-label="Sections" className="flex flex-wrap gap-2">
          {sections.length > 1 &&
            sections.map(({ title, list }) => (
              <a
                key={title}
                href={`#${sectionId(title)}`}
                className="flex items-baseline gap-2 rounded-full border border-line px-3.5 py-1.5 text-sm text-screen transition-colors hover:border-tungsten hover:text-tungsten"
              >
                {title}
                <span className="text-xs text-dim">{list.length}</span>
              </a>
            ))}
        </nav>
        <label className="grid gap-2">
          <span className={labelClass}>Sort films by</span>
          <span className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-10 appearance-none rounded-md border border-line bg-panel pr-9 pl-3 text-sm text-screen hover:cursor-pointer hover:border-dim focus:border-tungsten focus:outline-none"
            >
              {(Object.keys(SORTS) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {SORTS[key].label}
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
      </div>

      <div className="mt-12 space-y-16">
        {sections.map(({ title, list }) => (
          // scroll-mt: room for the fixed header when jumping here
          <section key={title} id={sectionId(title)} className="scroll-mt-24">
            <h2 className="flex items-baseline gap-3">
              <span className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {title}
              </span>
              <span className="text-sm text-dim">{list.length}</span>
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {list.map((credit) => (
                <li key={`${credit.id}-${credit.role}`}>
                  <MovieCard movie={credit} />
                  <Caption credit={credit} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** "Acted in" -> "acted-in", for the section links */
function sectionId(title: string): string {
  return title.toLowerCase().replace(/\s+/g, "-");
}

/** Under each card: the character for acting roles, the job for "Other work". */
function Caption({ credit }: { credit: PersonCredit }) {
  const text =
    credit.role === "Cast"
      ? credit.characterName
      : SECTION_TITLES[credit.role]
        ? null
        : credit.role;
  if (!text) return null;
  return <p className="mt-0.5 line-clamp-2 text-xs text-dim">{text}</p>;
}

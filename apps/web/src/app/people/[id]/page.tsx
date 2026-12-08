import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMovie, getPerson, orNotFound } from "@/lib/api";
import { initials } from "@/lib/names";
import { tmdbImage } from "@/lib/tmdb";
import { Filmography } from "./filmography";

async function PersonDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const personId = Number(id);
  if (!Number.isInteger(personId) || personId <= 0) notFound();
  const person = await orNotFound(getPerson(personId));
  const directed = person.credits.filter((c) => c.role === "Director");
  const wrote = person.credits.filter((c) => c.role === "Writer");
  const actedIn = person.credits.filter((c) => c.role === "Cast");
  const other = person.credits.filter(
    (c) => c.role !== "Director" && c.role !== "Writer" && c.role !== "Cast",
  );

  const photo = tmdbImage(person.profilePath, "h632");
  const roles = mainRoles(directed.length, wrote.length, actedIn.length);
  const tally = [
    { n: directed.length, label: "directed" },
    { n: wrote.length, label: "written" },
    {
      n: actedIn.length,
      label: actedIn.length === 1 ? "acting role" : "acting roles",
    },
    {
      n: other.length,
      label: other.length === 1 ? "other credit" : "other credits",
    },
  ].filter((t) => t.n > 0);

  // Their best-known film (most IMDb votes) lends its backdrop to the top of the page
  const knownFor = [...person.credits].sort(
    (a, b) => (b.imdbVotes ?? -1) - (a.imdbVotes ?? -1),
  )[0];
  const knownForFilm = knownFor
    ? await getMovie(knownFor.id).catch(() => null)
    : null;
  const backdrop = tmdbImage(knownForFilm?.backdropPath ?? null, "w1280");

  return (
    <article className="pb-20">
      <header className="relative isolate overflow-hidden">
        {backdrop && (
          <Image
            src={backdrop}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover object-[center_25%] opacity-50"
          />
        )}
        {/* Darken the left, where the photo and name sit, and fade the bottom into the page */}
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/70 to-ink/20" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/40 to-ink/60" />

        <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 pt-32 pb-12 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-10 sm:px-6 sm:pt-48 lg:grid-cols-[minmax(0,13rem)_1fr]">
          <div className="relative aspect-2/3 w-32 overflow-hidden rounded-md bg-panel shadow-2xl shadow-black/60 ring-1 ring-white/10 sm:w-full">
            {photo ? (
              <Image
                src={photo}
                alt={person.name}
                fill
                priority
                sizes="13rem"
                className="object-cover"
              />
            ) : (
              <span className="absolute inset-0 grid place-items-center font-display text-4xl font-semibold text-dim">
                {initials(person.name)}
              </span>
            )}
          </div>

          <div>
            {roles && (
              <p className="text-xs font-semibold tracking-[0.2em] text-tungsten uppercase">
                {roles}
              </p>
            )}
            <h1 className="mt-3 font-display text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl">
              {person.name}
            </h1>

            {tally.length > 0 && (
              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                {tally.map((t) => (
                  <div key={t.label} className="flex items-baseline gap-2">
                    <dt className="text-dim">{t.label}</dt>
                    <dd className="order-first font-stat text-2xl font-bold text-screen">
                      {t.n}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {knownFor && (
              <p className="mt-3 text-sm text-dim">
                Best known for{" "}
                <Link
                  href={`/movies/${knownFor.id}`}
                  className="text-screen underline-offset-2 hover:text-tungsten hover:underline"
                >
                  {knownFor.title}
                </Link>
                {knownFor.releaseYear && ` (${knownFor.releaseYear})`}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Filmography credits={person.credits} />

        {person.credits.length === 0 && (
          <p className="mt-16 text-dim">
            None of this person’s films are in the catalogue yet.
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * What this person mostly does, from their credits: "Actor", "Director", or two or three joined
 * when they’re tied ("Director and writer"). Nothing when they only have other credits.
 */
function mainRoles(
  directed: number,
  wrote: number,
  acted: number,
): string | null {
  const counts = [
    { role: "actor", n: acted },
    { role: "director", n: directed },
    { role: "writer", n: wrote },
  ];
  const most = Math.max(...counts.map((c) => c.n));
  if (most === 0) return null;
  const top = counts.filter((c) => c.n === most).map((c) => c.role);
  const text =
    top.length === 1
      ? top[0]!
      : `${top.slice(0, -1).join(", ")} and ${top.at(-1)}`;
  return text[0]!.toUpperCase() + text.slice(1);
}

function PersonSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl animate-pulse px-4 pt-36 sm:px-6"
      aria-label="Loading person"
    >
      <div className="grid items-end gap-8 sm:grid-cols-[13rem_1fr]">
        <div className="aspect-2/3 w-32 rounded-md bg-panel sm:w-full" />
        <div className="space-y-4">
          <div className="h-16 w-2/3 rounded bg-panel" />
          <div className="h-5 w-1/4 rounded bg-panel" />
        </div>
      </div>
    </div>
  );
}

/** Tab title and link preview: "Michael Mann · Movie Recs", with what they’re credited for and their photo. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const personId = Number(id);
  if (!Number.isInteger(personId) || personId <= 0)
    return { title: "Person not found" };
  try {
    const person = await getPerson(personId);
    const count = (role: string) =>
      person.credits.filter((c) => c.role === role).length;
    const parts = [
      count("Director") > 0 && `${count("Director")} directed`,
      count("Writer") > 0 && `${count("Writer")} written`,
      count("Cast") > 0 && `${count("Cast")} as an actor`,
    ].filter(Boolean);
    const description =
      parts.length > 0
        ? `Films by ${person.name}: ${parts.join(", ")}.`
        : undefined;
    const photo = tmdbImage(person.profilePath, "h632");
    return {
      title: person.name,
      description,
      openGraph: {
        title: person.name,
        description,
        type: "profile",
        images: photo ? [photo] : undefined,
      },
    };
  } catch {
    return { title: "Person not found" };
  }
}

const Page = ({ params }: { params: Promise<{ id: string }> }) => {
  return (
    <Suspense fallback={<PersonSkeleton />}>
      <PersonDetails params={params} />
    </Suspense>
  );
};

export default Page;

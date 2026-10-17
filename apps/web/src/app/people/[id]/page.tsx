import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApiError, getPerson } from "@/lib/api";
import { initials } from "@/lib/names";
import { tmdbImage } from "@/lib/tmdb";
import { Filmography } from "./filmography";

async function PersonDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const personId = Number(id);
  if (!Number.isInteger(personId) || personId <= 0) notFound();
  try {
    const person = await getPerson(personId);
    const directed = person.credits.filter((c) => c.role === "Director");
    const wrote = person.credits.filter((c) => c.role === "Writer");
    const actedIn = person.credits.filter((c) => c.role === "Cast");
    const other = person.credits.filter(
      (c) => c.role !== "Director" && c.role !== "Writer" && c.role !== "Cast",
    );

    const photo = tmdbImage(person.profilePath, "h632");
    const roles = mainRoles(directed.length, wrote.length, actedIn.length);
    const tally = [
      directed.length > 0 && `${directed.length} directed`,
      wrote.length > 0 && `${wrote.length} written`,
      actedIn.length > 0 &&
        `${actedIn.length} ${actedIn.length === 1 ? "acting role" : "acting roles"}`,
      other.length > 0 &&
        `${other.length} other ${other.length === 1 ? "credit" : "credits"}`,
    ].filter(Boolean);

    return (
      <article className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6 sm:pt-36">
        <header className="grid items-end gap-8 sm:grid-cols-[minmax(0,11rem)_1fr] lg:grid-cols-[minmax(0,13rem)_1fr]">
          <div className="relative aspect-2/3 w-32 overflow-hidden rounded-md bg-panel ring-1 ring-line sm:w-full">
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
              <span className="absolute inset-0 grid place-items-center font-display text-5xl font-extrabold text-dim">
                {initials(person.name)}
              </span>
            )}
          </div>

          <div>
            <h1 className="font-display text-5xl leading-[0.95] font-extrabold text-balance sm:text-7xl lg:text-8xl">
              {person.name}
            </h1>
            {roles && <p className="mt-3 text-lg text-dim">{roles}</p>}
            {tally.length > 0 && (
              <p className="mt-1 text-dim">{tally.join(", ")}</p>
            )}
          </div>
        </header>

        <Filmography credits={person.credits} />

        {person.credits.length === 0 && (
          <p className="mt-16 text-dim">
            None of this person's films are in the catalogue yet.
          </p>
        )}
      </article>
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    else throw error;
  }
}

/**
 * What this person mostly does, from their credits: "Actor", "Director", or two or three joined
 * when they're tied ("Director and writer"). Nothing when they only have other credits.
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

/** Tab title and link preview: "Michael Mann · Movie Recs", with what they're credited for and their photo. */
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

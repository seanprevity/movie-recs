import type { PersonCredit } from "@movie-recs/shared";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MovieCard } from "@/components/movie-card";
import { ApiError, getPerson } from "@/lib/api";
import { tmdbImage } from "@/lib/tmdb";
import { initials } from "@/lib/names";
import { Metadata } from "next";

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
            {person.knownForDepartment && (
              <p className="mt-3 text-lg text-dim">
                Known for {person.knownForDepartment.toLowerCase()}
              </p>
            )}
            {tally.length > 0 && (
              <p className="mt-1 text-dim">{tally.join(", ")}</p>
            )}
          </div>
        </header>

        <div className="mt-16 space-y-16">
          <Filmography title="Directed" credits={directed} />
          <Filmography title="Written" credits={wrote} />
          <Filmography
            title="Acted in"
            credits={actedIn}
            caption={(c) => (c.characterName ? `as ${c.characterName}` : null)}
          />
          <Filmography
            title="Other work"
            credits={other}
            caption={(c) => c.role}
          />
        </div>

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

/** One role's films as a poster grid, newest first. Hidden when the list is empty. */
function Filmography({
  title,
  credits,
  caption,
}: {
  title: string;
  credits: PersonCredit[];
  caption?: (credit: PersonCredit) => string | null;
}) {
  if (credits.length === 0) return null;
  return (
    <section>
      <h2 className="flex items-baseline gap-3 border-b border-line pb-3">
        <span className="font-display text-3xl font-extrabold">{title}</span>
        <span className="text-sm text-dim">{credits.length}</span>
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {credits.map((credit) => (
          <li key={`${credit.id}-${credit.role}`}>
            <MovieCard movie={credit} />
            {caption?.(credit) && (
              <p className="mt-0.5 line-clamp-2 text-xs text-dim italic">
                {caption(credit)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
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

const Page = ({ params }: { params: Promise<{ id: string }> }) => {
  return (
    <Suspense fallback={<PersonSkeleton />}>
      <PersonDetails params={params} />
    </Suspense>
  );
};

export default Page;

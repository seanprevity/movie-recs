import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-44 pb-24 sm:px-6">
      <h1 className="font-display text-5xl leading-[0.95] font-extrabold sm:text-7xl">
        This page doesn't exist
      </h1>
      <p className="mt-6 max-w-[55ch] text-lg text-screen/85">
        The address may be mistyped, or the page was moved. Search for a film
        above, or start from one of these.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href="/movies"
          className="rounded-full bg-tungsten px-5 py-2.5 text-sm font-semibold text-ink hover:bg-tungsten/90"
        >
          Browse all films
        </Link>
        <Link
          href="/"
          className="text-sm text-dim underline underline-offset-2 hover:text-screen"
        >
          Go to the home page
        </Link>
      </div>
    </div>
  );
}

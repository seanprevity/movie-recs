"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function MovieError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-44 pb-24 sm:px-6">
      <h1 className="font-display text-5xl leading-[0.95] font-extrabold sm:text-7xl">
        This film didn’t load
      </h1>
      <p className="mt-6 max-w-[55ch] text-lg text-screen/85">
        The film server didn’t answer. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-tungsten px-5 py-2.5 text-sm font-semibold text-ink hover:bg-tungsten/90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="text-sm text-dim underline underline-offset-2 hover:text-screen"
        >
          Go to the home page
        </Link>
      </div>
      {error.digest && (
        <p className="mt-10 text-xs text-dim">
          Error reference: {error.digest}
        </p>
      )}
    </div>
  );
}

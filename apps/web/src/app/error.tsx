"use client";

import { useEffect } from "react";

export default function AppError({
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
        This page didn’t load
      </h1>
      <p className="mt-6 max-w-[55ch] text-lg text-screen/85">
        The film server didn’t answer. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 rounded-full bg-tungsten px-5 py-2.5 text-sm font-semibold text-ink hover:bg-tungsten/90"
      >
        Try again
      </button>
      {error.digest && (
        <p className="mt-10 text-xs text-dim">
          Error reference: {error.digest}
        </p>
      )}
    </div>
  );
}

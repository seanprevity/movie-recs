import Link from "next/link";

export default function MovieNotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-44 pb-24 sm:px-6">
      <h1 className="font-display text-5xl leading-[0.95] font-extrabold sm:text-7xl">
        We don’t have that film
      </h1>
      <p className="mt-6 max-w-[55ch] text-lg text-screen/85">
        The link may be mistyped, or the film was removed from the catalogue.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-full bg-tungsten px-5 py-2.5 text-sm font-semibold text-ink hover:bg-tungsten/90"
      >
        Go to the home page
      </Link>
    </div>
  );
}

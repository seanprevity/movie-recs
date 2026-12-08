"use client";

import type { MovieSummary } from "@movie-recs/shared";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MovieCard } from "@/components/movie-card";

export function MovieRow<T extends MovieSummary>({
  title,
  movies,
  href,
  caption,
}: {
  title: string;
  movies: T[];
  href?: string;
  /** An extra line under each poster, e.g. why the film was recommended */
  caption?: (movie: T) => string | undefined;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  // Which ends still have more films past them: shows the arrows and fades those edges
  const [more, setMore] = useState({ left: false, right: false });

  const update = () => {
    const list = listRef.current;
    if (!list) return;
    setMore({
      left: list.scrollLeft > 4,
      right: list.scrollLeft + list.clientWidth < list.scrollWidth - 4,
    });
  };

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [movies]);

  // Move about one screen of posters at a time
  const scroll = (direction: 1 | -1) => {
    const list = listRef.current;
    list?.scrollBy({
      left: direction * list.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  // Fade the edges that have more films past them, so it's clear the row scrolls
  const fade = (side: boolean) => (side ? "transparent" : "black");
  const mask = `linear-gradient(to right, ${fade(more.left)}, black 3rem, black calc(100% - 3rem), ${fade(more.right)})`;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-xl font-semibold tracking-tight text-screen sm:text-2xl">
          {title}
        </h3>
        <div className="flex shrink-0 items-center gap-3">
          {href && (
            <Link
              href={href}
              className="text-sm text-dim underline-offset-2 hover:text-tungsten hover:underline"
            >
              See all
            </Link>
          )}
          {/* Arrows for mouse users; touch screens swipe */}
          <div className="hidden gap-1.5 md:flex">
            <ArrowButton
              label={`Scroll ${title} left`}
              disabled={!more.left}
              onClick={() => scroll(-1)}
            >
              ‹
            </ArrowButton>
            <ArrowButton
              label={`Scroll ${title} right`}
              disabled={!more.right}
              onClick={() => scroll(1)}
            >
              ›
            </ArrowButton>
          </div>
        </div>
      </div>
      <ul
        ref={listRef}
        onScroll={update}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        className="-mx-4 mt-3 flex snap-x gap-4 scroll-px-4 overflow-x-auto px-4 pt-2 pb-3 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6"
      >
        {movies.map((movie) => (
          <li key={movie.id} className="w-36 shrink-0 snap-start sm:w-40">
            <MovieCard movie={movie} caption={caption?.(movie)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-full border border-line text-lg leading-none text-screen transition-colors hover:cursor-pointer hover:border-tungsten hover:text-tungsten disabled:cursor-default disabled:opacity-30 disabled:hover:border-line disabled:hover:text-screen"
    >
      <span aria-hidden className="-mt-0.5">
        {children}
      </span>
    </button>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * A titled row of items that scrolls sideways: ‹ › buttons on desktop, swiping on touch screens,
 * and faded edges where more items continue. Used for film rows and the cast list.
 * children are the <li> items.
 */
export function ScrollRow({
  title,
  heading: Heading = "h3",
  href,
  children,
}: {
  title: string;
  /** h2 when the row is a section of its own (Cast), h3 when it sits under one */
  heading?: "h2" | "h3";
  /** "See all" link */
  href?: string;
  children: React.ReactNode;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  // Which ends still have more items past them: enables the arrows and fades those edges
  const [more, setMore] = useState({ left: false, right: false });

  const update = () => {
    const list = listRef.current;
    if (!list) return;
    setMore({
      left: list.scrollLeft > 4,
      right: list.scrollLeft + list.clientWidth < list.scrollWidth - 4,
    });
  };

  // Measure again whenever the row changes size (window resize, items loading in)
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  // Move about one screen of items at a time
  const scroll = (direction: 1 | -1) => {
    const list = listRef.current;
    list?.scrollBy({
      left: direction * list.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  const fade = (side: boolean) => (side ? "transparent" : "black");
  const mask = `linear-gradient(to right, ${fade(more.left)}, black 3rem, black calc(100% - 3rem), ${fade(more.right)})`;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <Heading className="font-display text-xl font-semibold tracking-tight text-screen sm:text-2xl">
          {title}
        </Heading>
        <div className="flex shrink-0 items-center gap-3">
          {href && (
            <Link
              href={href}
              className="text-sm text-dim underline-offset-2 hover:text-tungsten hover:underline"
            >
              See all
            </Link>
          )}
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
        {children}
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

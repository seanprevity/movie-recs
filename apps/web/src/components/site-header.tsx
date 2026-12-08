"use client";

import { useEffect, useState } from "react";

/**
 * The bar across the top of every page. It stays in place while the page scrolls: see-through
 * over the hero at the top, then a blurred dark background once the page has scrolled.
 */
export function SiteHeader({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-20 border-b transition-colors duration-300 ${
        scrolled
          ? "border-line/80 bg-ink/80 backdrop-blur-md"
          : "border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:gap-6 sm:px-6">
        {children}
      </div>
    </header>
  );
}

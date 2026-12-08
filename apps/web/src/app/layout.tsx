import type { Metadata } from "next";
import { Fraunces, Inter, Montserrat } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
import icon from "./icon.svg";
import { Providers } from "./providers";
import { Suspense } from "react";
import { NavButton } from "@/components/nav-button";
import { SearchBox } from "@/components/search-box";
import { SiteHeader } from "@/components/site-header";

// To change, import one from next/font/google here
// and keep variable: "--font-main"
const sans = Inter({
  subsets: ["latin"],
  variable: "--font-main",
});

// Headings; used through the font-display class (see globals.css)
const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-heading",
});

// Stat numbers (counts, ratings); used through the font-stat class (see globals.css)
const stat = Montserrat({
  subsets: ["latin"],
  variable: "--font-numbers",
});

export const metadata: Metadata = {
  title: { default: "Movie Recs", template: "%s · Movie Recs" },
  description:
    "Find films by genre, decade and country, and see what to watch next.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} ${stat.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <SiteHeader>
            <div className="flex shrink-0 items-center gap-3 sm:gap-5">
              <Link
                href="/"
                aria-label="Movie Recs home"
                className="flex shrink-0 items-center gap-2 rounded-full"
              >
                <Image src={icon} alt="" width={28} height={28} />
                <span className="hidden font-display text-lg font-semibold tracking-tight md:inline">
                  Movie Recs
                </span>
              </Link>
              <Suspense fallback={<span />}>
                <NavButton />
              </Suspense>
            </div>
            <SearchBox />
          </SiteHeader>

          <main className="flex-1">{children}</main>

          <footer className="border-t border-line">
            <div className="mx-auto max-w-6xl space-y-1 px-4 py-8 text-sm text-dim sm:px-6">
              <p>
                This product uses the TMDB API but is not endorsed or certified
                by TMDB.
              </p>
              <p>
                Information courtesy of{" "}
                <a
                  href="https://www.imdb.com"
                  className="underline underline-offset-2 hover:text-screen"
                >
                  IMDb
                </a>
                . Used with permission.
              </p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}

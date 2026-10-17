import type { Metadata } from "next";
import { Big_Shoulders, Public_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { Providers } from "./providers";
import { SearchBox } from "@/components/search-box";

const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-big-shoulders",
});

const sans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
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
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <header className="absolute inset-x-0 top-0 z-20">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:gap-6 sm:px-6">
              <Link
                href="/"
                className="shrink-0 font-display text-xl font-extrabold tracking-wide whitespace-nowrap text-screen sm:text-2xl"
              >
                Movie Recs
              </Link>
              <SearchBox />
            </div>
          </header>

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

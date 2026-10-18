"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

/*
 * The pages visited in this tab, one entry per page, oldest first. Changing only the query of a
 * page (?page=3, ?sort=oldest) updates that page's entry instead of adding a new one, so Back
 * skips over those changes. Kept outside the component so it survives page changes.
 */
type Visit = { path: string; url: string; steps: number };
const visits: Visit[] = [];

function record(path: string, url: string) {
  const current = visits.at(-1);
  if (current?.path === path) {
    if (current.url !== url) {
      current.url = url;
      current.steps += 1;
    }
  } else if (visits.at(-2)?.path === path) {
    visits.pop(); // came back to the previous page
    visits.at(-1)!.url = url;
  } else {
    visits.push({ path, url, steps: 1 });
  }
}

/** Detail pages get Back; browse and anything else get Home; the home page gets nothing. */
function isDetailPage(path: string) {
  return /^\/(movies|people)\/[^/]+$/.test(path);
}

export function NavButton() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const url = query ? `${pathname}?${query}` : pathname;

  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [previous, setPrevious] = useState<Visit | null>(null);
  if (recordedUrl !== url) {
    setRecordedUrl(url);
    record(pathname, url);
    setPrevious(visits.at(-2) ?? null);
  }

  if (pathname === "/") return <span />;

  if (!isDetailPage(pathname) || !previous) {
    return (
      <Link href="/" className={buttonClass}>
        Home
      </Link>
    );
  }

  function goBack() {
    const steps = visits.at(-1)?.steps ?? 1;
    // One browser step back lands exactly on the previous page, and restores its scroll position.
    // If this page's query changed since arriving, step back would only undo that change,
    // so open the previous page directly instead.
    if (steps === 1) router.back();
    else router.push(previous!.url);
  }

  return (
    <button type="button" onClick={goBack} className={`group ${buttonClass}`}>
      <span
        aria-hidden
        className="-ml-1 transition-transform group-hover:-translate-x-0.5"
      >
        ←
      </span>
      Back
    </button>
  );
}

const buttonClass =
  "flex shrink-0 items-center gap-2 rounded-full border border-line bg-ink/70 px-4 py-1.5 text-sm text-screen backdrop-blur hover:border-screen/70 hover:text-screen/70 hover:cursor-pointer";

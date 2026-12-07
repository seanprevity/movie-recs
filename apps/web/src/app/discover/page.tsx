import type { Metadata } from "next";
import { Suspense } from "react";
import Discover from "./discover";

export const metadata: Metadata = { title: "Describe a film" };

const Page = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6">
      <Suspense fallback={<p className="text-dim">Loading…</p>}>
        <Discover />
      </Suspense>
    </div>
  );
};

export default Page;

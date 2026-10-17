import type { Metadata } from "next";
import { Suspense } from "react";
import Browse from "./browse";

export const metadata: Metadata = { title: "Browse films" };

const Page = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6">
      <Suspense fallback={<p className="text-dim">Loading films…</p>}>
        <Browse />
      </Suspense>
    </div>
  );
};

export default Page;

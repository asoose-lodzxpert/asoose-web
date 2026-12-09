import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { SearchView } from "@/components/shop/SearchView";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SearchView />
    </Suspense>
  );
}

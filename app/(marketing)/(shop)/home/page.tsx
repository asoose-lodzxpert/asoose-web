import type { Metadata } from "next";
import { HomeFeed } from "@/components/home/HomeFeed";
import { DownloadCTA } from "@/components/landing/DownloadCTA";

export const metadata: Metadata = {
  title: "Order food, groceries & more",
  description: "Order from restaurants, supermarkets and pharmacies near you, delivered fast.",
};

export default function ShopHomePage() {
  return (
    <>
      <HomeFeed />
      <div className="pt-24">
        <DownloadCTA />
      </div>
    </>
  );
}

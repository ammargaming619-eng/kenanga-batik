import productsData from "@/data/products.json";
import type { CatalogProduct } from "@/lib/types";
import LandingPageClient from "@/components/LandingPageClient";

export default function Home() {
  return (
    <LandingPageClient
      initialProducts={productsData as CatalogProduct[]}
    />
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { CatalogProduct } from "@/lib/types";
import type { CollectionFilter } from "./Navbar";
import SiteShell from "./SiteShell";
import CatalogSection from "./CatalogSection";
import MotifZoomModal from "./MotifZoomModal";

const VALID_FILTERS = new Set<CollectionFilter>([
  "Semua",
  "Tulis",
  "Cap",
  "Kombinasi",
  "Custom Ukuran",
]);

function KoleksiContent({
  initialProducts,
}: {
  initialProducts: CatalogProduct[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const kategoriParam = searchParams.get("kategori");
  const initialFilter: CollectionFilter =
    kategoriParam && VALID_FILTERS.has(kategoriParam as CollectionFilter)
      ? (kategoriParam as CollectionFilter)
      : "Semua";

  const [selectedFilter, setSelectedFilter] =
    useState<CollectionFilter>(initialFilter);
  const [activeZoomProduct, setActiveZoomProduct] =
    useState<CatalogProduct | null>(null);

  useEffect(() => {
    setSelectedFilter(initialFilter);
  }, [initialFilter]);

  function handleChangeFilter(filter: CollectionFilter) {
    setSelectedFilter(filter);
    if (filter === "Semua") {
      router.replace("/koleksi", { scroll: false });
    } else {
      router.replace(`/koleksi?kategori=${encodeURIComponent(filter)}`, {
        scroll: false,
      });
    }
  }

  function handleJumpToCalculator(product: CatalogProduct) {
    setActiveZoomProduct(null);
    const params = new URLSearchParams({
      motif: product.name,
      teknik: product.category,
    });
    router.push(`/custom?${params.toString()}`);
  }

  return (
    <>
      <CatalogSection
        products={initialProducts}
        selectedFilter={selectedFilter}
        onChangeFilter={handleChangeFilter}
        onSelectProduct={setActiveZoomProduct}
      />

      <MotifZoomModal
        product={activeZoomProduct}
        onClose={() => setActiveZoomProduct(null)}
        onJumpToCalculator={handleJumpToCalculator}
      />
    </>
  );
}

interface KoleksiPageClientProps {
  initialProducts: CatalogProduct[];
}

export default function KoleksiPageClient({
  initialProducts,
}: KoleksiPageClientProps) {
  return (
    <SiteShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[var(--text-muted)]">
            Memuat katalog motif Kenanga Batik&hellip;
          </div>
        }
      >
        <KoleksiContent initialProducts={initialProducts} />
      </Suspense>
    </SiteShell>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogProduct } from "@/lib/types";
import SiteShell from "./SiteShell";
import VirtualExhibition from "./VirtualExhibition";
import MotifZoomModal from "./MotifZoomModal";

interface PameranPageClientProps {
  initialProducts: CatalogProduct[];
}

export default function PameranPageClient({
  initialProducts,
}: PameranPageClientProps) {
  const router = useRouter();
  const [activeZoomProduct, setActiveZoomProduct] =
    useState<CatalogProduct | null>(null);

  function handleJumpToCalculator(product: CatalogProduct) {
    setActiveZoomProduct(null);
    const params = new URLSearchParams({
      motif: product.name,
      teknik: product.category,
    });
    router.push(`/custom?${params.toString()}`);
  }

  return (
    <SiteShell>
      <VirtualExhibition
        products={initialProducts}
        onInspectProduct={setActiveZoomProduct}
      />

      <MotifZoomModal
        product={activeZoomProduct}
        onClose={() => setActiveZoomProduct(null)}
        onJumpToCalculator={handleJumpToCalculator}
      />
    </SiteShell>
  );
}

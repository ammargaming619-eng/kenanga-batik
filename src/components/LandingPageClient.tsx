"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogProduct } from "@/lib/types";
import SiteShell from "./SiteShell";
import HeroSection from "./HeroSection";
import TrustBadges from "./TrustBadges";
import HomeEditorialSections from "./HomeEditorialSections";
import MotifZoomModal from "./MotifZoomModal";

interface LandingPageClientProps {
  initialProducts: CatalogProduct[];
}

export default function LandingPageClient({
  initialProducts,
}: LandingPageClientProps) {
  const router = useRouter();
  const [activeZoomProduct, setActiveZoomProduct] =
    useState<CatalogProduct | null>(null);

  function handleOpenZoomBySlug(slug: string) {
    const match = initialProducts.find((item) => item.slug === slug);
    if (match) {
      setActiveZoomProduct(match);
    } else if (initialProducts[0]) {
      setActiveZoomProduct(initialProducts[0]);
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
    <SiteShell>
      <div className="flex flex-col lg:min-h-[calc(100svh-4rem)]">
        <HeroSection onOpenZoom={handleOpenZoomBySlug} />
        <TrustBadges />
      </div>

      <HomeEditorialSections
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

"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import type { BatikTechnique } from "@/lib/pricing";
import SiteShell from "./SiteShell";
import BatikCustomStudio, {
  type CustomDesignState,
} from "./BatikCustomStudio";
import FabricCalculator from "./FabricCalculator";

const VALID_TECHNIQUES = new Set<BatikTechnique>(["Cap", "Kombinasi", "Tulis"]);

function CustomContent() {
  const searchParams = useSearchParams();
  const motif = searchParams.get("motif");
  const teknik = searchParams.get("teknik");
  const [customDesign, setCustomDesign] = useState<CustomDesignState | null>(
    null
  );

  const prefilledMotif = useMemo(() => {
    if (!motif || !teknik) return null;
    if (!VALID_TECHNIQUES.has(teknik as BatikTechnique)) return null;
    return { name: motif, technique: teknik as BatikTechnique };
  }, [motif, teknik]);

  return (
    <>
      <BatikCustomStudio onDesignChange={setCustomDesign} />
      <FabricCalculator
        prefilledMotif={prefilledMotif}
        customDesign={customDesign}
      />
    </>
  );
}

export default function CustomPageClient() {
  return (
    <SiteShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[var(--text-muted)]">
            Memuat Studio Motif &amp; Kalkulator Kain Custom&hellip;
          </div>
        }
      >
        <CustomContent />
      </Suspense>
    </SiteShell>
  );
}

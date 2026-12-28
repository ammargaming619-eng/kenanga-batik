import type { Metadata } from "next";
import SiteShell from "@/components/SiteShell";
import OriginMapSection from "@/components/OriginMapSection";

export const metadata: Metadata = {
  title: "Akar & Jejak Lokasi — Kenanga Batik Bantul",
  description:
    "Telusuri perjalanan Kenanga Batik dari pusat produksi Bakulan Wetan, kolaborasi ISI Yogyakarta (PISN 2026), hingga partisipasi Pameran Undagi 2026.",
};

export default function JejakPage() {
  return (
    <SiteShell>
      <OriginMapSection />
    </SiteShell>
  );
}

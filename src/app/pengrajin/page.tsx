import type { Metadata } from "next";
import SiteShell from "@/components/SiteShell";
import StorySection from "@/components/StorySection";

export const metadata: Metadata = {
  title: "Cerita & Dokumentasi Pengrajin — Kenanga Batik",
  description:
    "20+ arsip foto dan video asli proses membatik ibu-ibu desa RT 07 Bakulan Wetan, kolaborasi PISN 2026 ISI Yogyakarta, dan dokumentasi Pameran Undagi 2026.",
};

export default function PengrajinPage() {
  return (
    <SiteShell>
      <StorySection />
    </SiteShell>
  );
}

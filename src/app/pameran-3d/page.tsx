import type { Metadata } from "next";
import productsData from "@/data/products.json";
import type { CatalogProduct } from "@/lib/types";
import PameranPageClient from "@/components/PameranPageClient";

export const metadata: Metadata = {
  title: "Pameran 3D Undagi 2026 — Kenanga Batik",
  description:
    "Kunjungi replika booth 3D virtual Kenanga Batik dari Pameran Undagi (25–30 November 2026) lengkap dengan toggle Mode Galeri 2D ringan.",
};

export default function PameranPage() {
  return (
    <PameranPageClient initialProducts={productsData as CatalogProduct[]} />
  );
}

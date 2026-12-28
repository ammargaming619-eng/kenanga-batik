import type { Metadata } from "next";
import productsData from "@/data/products.json";
import type { CatalogProduct } from "@/lib/types";
import KoleksiPageClient from "@/components/KoleksiPageClient";

export const metadata: Metadata = {
  title: "Koleksi 26 Motif — Kenanga Batik Bantul",
  description:
    "Jelajahi seluruh 26 motif batik tulis, cap, dan kombinasi asli karya ibu-ibu pengrajin Bakulan Wetan, Bantul lengkap dengan Meja Inspeksi Zoom 2,5×–4×.",
};

export default function KoleksiPage() {
  return (
    <KoleksiPageClient initialProducts={productsData as CatalogProduct[]} />
  );
}

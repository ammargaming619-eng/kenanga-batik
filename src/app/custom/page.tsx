import type { Metadata } from "next";
import CustomPageClient from "@/components/CustomPageClient";

export const metadata: Metadata = {
  title: "Studio Desain Motif Custom & Kalkulator Harga — Kenanga Batik",
  description:
    "Gambar motif batik custom Anda di atas kain mori polos, ekspor PNG/JPG, hitung estimasi harga resmi (2 m, 2,25 m, 2,5 m & custom), lalu kirim ke WhatsApp 081310018877.",
};

export default function CustomPage() {
  return <CustomPageClient />;
}

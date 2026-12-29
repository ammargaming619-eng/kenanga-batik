import type { Metadata } from "next";
import { Archivo, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AssistantProvider from "@/components/AssistantProvider";
import LanguageProvider from "@/components/LanguageProvider";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000")
  ),
  title: "Kenanga Batik — Batik Tulis, Cap & Kombinasi Bakulan Wetan, Bantul",
  description:
    "Kain batik tulis, cap, dan kombinasi asli karya ibu-ibu pengrajin Bakulan Wetan, Bantul, Yogyakarta. Resmi terdaftar NIB & HKI, tersedia ukuran 2 m, 2,25 m, 2,5 m & custom.",
  icons: {
    icon: "/images/icon-canting.png",
  },
  openGraph: {
    title: "Kenanga Batik — Batik Tulis, Cap & Kombinasi Bakulan Wetan, Bantul",
    description:
      "Kain batik tulis, cap, dan kombinasi asli karya ibu-ibu pengrajin Bakulan Wetan, Bantul, Yogyakarta. Resmi terdaftar NIB & HKI, tersedia ukuran 2 m, 2,25 m, 2,5 m & custom.",
    type: "website",
    locale: "id_ID",
    images: [
      {
        url: "/images/produk/merak-kenanga.jpg",
        width: 1600,
        height: 1816,
        alt: "Kain Batik Merak Kenanga — Kenanga Batik Bantul",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-theme="soga"
      className={`${plusJakarta.variable} ${cormorant.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden">
        <LanguageProvider>
          <AssistantProvider>{children}</AssistantProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

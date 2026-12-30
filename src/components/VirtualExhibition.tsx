"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Box,
  Calendar,
  Camera,
  ImageIcon,
  MessageCircle,
  Move3D,
  ZoomIn,
} from "lucide-react";
import { formatRupiah } from "@/lib/pricing";
import type { CatalogProduct } from "@/lib/types";
import { buildProductOrderUrl } from "@/lib/whatsapp";
import { getLocalizedCategory, getLocalizedStockStatus } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import type { CameraPresetKey } from "./ExhibitionScene3D";
import ScrollReveal from "./ScrollReveal";

const ExhibitionScene3D = dynamic(() => import("./ExhibitionScene3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#23140f] px-6 text-center text-[#f6efe4]">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-[#fffbf4]" />
      <p className="mt-4 font-serif text-lg font-semibold text-[#fffbf4]">
        Menyiapkan Ruang Pameran 3D Undagi&hellip;
      </p>
      <p className="mt-1 text-xs text-[#f6efe4]/70">
        Memuat spanduk asli &amp; tekstur kain batik Kenanga Batik
      </p>
    </div>
  ),
});

const PAMERAN_PHOTOS = [
  {
    src: "/images/pameran/booth-utama-undagi.jpg",
    caption: "Booth Utama Kenanga Batik",
    captionEn: "Kenanga Batik Main Booth",
  },
  {
    src: "/images/pameran/display-motif-merak.jpg",
    caption: "Display Motif Merak & Koleksi",
    captionEn: "Merak Motif & Collection Display",
  },
  {
    src: "/images/pameran/suasana-booth-undagi.jpg",
    caption: "Suasana Pameran Undagi",
    captionEn: "Pameran Undagi Atmosphere",
  },
  {
    src: "/images/pameran/pengunjung-pameran.jpg",
    caption: "Antusiasme Pengunjung",
    captionEn: "Visitor Enthusiasm",
  },
  {
    src: "/images/pameran/interaksi-pengrajin.jpg",
    caption: "Cerita Langsung bersama Pengrajin",
    captionEn: "Stories Directly with Artisans",
  },
  {
    src: "/images/pameran/etalase-kain-undagi.jpg",
    caption: "Etalase Kain Bakulan Wetan",
    captionEn: "Bakulan Wetan Cloth Showcase",
  },
] as const;

const FEATURED_BOOTH_SLUGS = [
  "merak-kenanga",
  "parang",
  "sekar-jagad",
  "batik-edukasi-nusantara",
  "daun-kenanga-hijau",
  "kawung-emas-bantul",
  "indigo-lereng-bunga",
  "pelangi-kontemporer",
] as const;

const CAMERA_BUTTONS: Array<{
  key: CameraPresetKey;
  labelId: string;
  labelEn: string;
}> = [
  { key: "overview", labelId: "Tampak Depan Booth", labelEn: "Front of Booth" },
  { key: "rack", labelId: "Rak Kain Batik", labelEn: "Batik Cloth Rack" },
  { key: "table", labelId: "Meja & Dokumentasi", labelEn: "Table & Archive" },
];

interface VirtualExhibitionProps {
  products: CatalogProduct[];
  onInspectProduct: (product: CatalogProduct) => void;
}

export default function VirtualExhibition({
  products,
  onInspectProduct,
}: VirtualExhibitionProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const modeRef = useRef<"3d" | "2d">(mode);
  modeRef.current = mode;
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>("overview");
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [selectedSlug, setSelectedSlug] = useState<string>("merak-kenanga");
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const selectedProduct = useMemo(() => {
    return (
      products.find((item) => item.slug === selectedSlug) ??
      products.find((item) => item.slug === "merak-kenanga") ??
      products[0] ??
      null
    );
  }, [products, selectedSlug]);

  const boothRackProducts = useMemo(() => {
    return FEATURED_BOOTH_SLUGS.map((slug) =>
      products.find((item) => item.slug === slug)
    ).filter((item): item is CatalogProduct => Boolean(item));
  }, [products]);

  function handleCameraPreset(key: CameraPresetKey) {
    setCameraPreset(key);
    setPresetTrigger((n) => n + 1);
  }

  const handleWebGLError = useCallback(() => {
    // Ignore context-loss signals triggered when unmounting into 2D Gallery mode
    if (modeRef.current !== "3d") return;
    setWebglUnavailable(true);
    modeRef.current = "2d";
    setMode("2d");
  }, []);

  return (
    <section
      id="pameran-3d"
      className="scroll-mt-16 border-b border-white/15 bg-[var(--bg-dark-section)] py-14 text-[var(--text-on-dark)] sm:py-20"
      aria-labelledby="pameran-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header & Mode Switch */}
        <ScrollReveal className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#dfd2c0]">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.exhibitionHome.dateBadge}</span>
            </p>
            <h2
              id="pameran-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[#fffbf4] sm:text-4xl lg:text-[2.75rem]"
            >
              {dict.pameran.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-on-dark)]/80">
              {dict.pameran.desc}
            </p>
          </div>

          <div
            className="inline-flex w-fit items-center gap-1 rounded-full border border-white/20 bg-black/25 p-1"
            role="tablist"
            aria-label={isEn ? "Select exhibition display mode" : "Pilih mode galeri Pameran Undagi"}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "3d"}
              disabled={webglUnavailable}
              onClick={() => {
                modeRef.current = "3d";
                setMode("3d");
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                mode === "3d"
                  ? "bg-[#fffbf4] text-[#221410]"
                  : "text-[#f6efe4]/80 hover:text-[#fffbf4]"
              } disabled:cursor-not-allowed disabled:opacity-45`}
            >
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.pameran.mode3d}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "2d"}
              onClick={() => {
                modeRef.current = "2d";
                setMode("2d");
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                mode === "2d"
                  ? "bg-[#fffbf4] text-[#221410]"
                  : "text-[#f6efe4]/80 hover:text-[#fffbf4]"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.pameran.mode2d}</span>
            </button>
          </div>
        </ScrollReveal>

        {webglUnavailable && (
          <p className="mt-4 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs text-[#f6efe4]">
            {isEn ? (
              <>
                Your device or browser does not support WebGL acceleration. You have been
                automatically switched to <strong>2D Gallery Mode</strong> to comfortably
                browse authentic Pameran Undagi photos.
              </>
            ) : (
              <>
                Perangkat atau browser Anda belum mendukung akselerasi WebGL. Anda
                otomatis dialihkan ke <strong>Mode Galeri 2D</strong> agar tetap
                nyaman menjelajahi foto asli Pameran Undagi.
              </>
            )}
          </p>
        )}

        {mode === "3d" ? (
          <ScrollReveal delay={0.08} className="mt-8 space-y-4">
            {/* Camera preset bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {CAMERA_BUTTONS.map((btn) => {
                  const active = cameraPreset === btn.key;
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => handleCameraPreset(btn.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#fffbf4] bg-[#fffbf4] text-[#221410]"
                          : "border-white/20 bg-white/5 text-[#f6efe4]/80 hover:border-white/45 hover:text-[#fffbf4]"
                      }`}
                    >
                      <Camera
                        className={`h-3.5 w-3.5 ${active ? "text-[#7a0400]" : "text-[#dfd2c0]"}`}
                        aria-hidden="true"
                      />
                      <span>{isEn ? btn.labelEn : btn.labelId}</span>
                    </button>
                  );
                })}
              </div>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-[#f6efe4]/65">
                <Move3D className="h-3.5 w-3.5 text-[#dfd2c0]" aria-hidden="true" />
                <span>{dict.pameran.hint}</span>
              </p>
            </div>

            {/* 3D Canvas Container */}
            <div className="relative h-[430px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#23140f] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] sm:h-[520px] lg:h-[560px]">
              <ExhibitionScene3D
                cameraPreset={cameraPreset}
                presetTrigger={presetTrigger}
                selectedSlug={selectedSlug}
                onSelectProduct={setSelectedSlug}
                onHoverProduct={setHoveredLabel}
                onWebGLError={handleWebGLError}
              />

              {/* Subtle bottom-left badge */}
              <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/20 bg-[#221410]/80 px-3 py-1 text-[11px] font-semibold text-[#f6efe4] backdrop-blur-sm">
                {isEn ? "Real Booth Replica • Pameran Undagi 2026" : "Replika Booth Asli • Pameran Undagi 2026"}
              </div>

              {/* Hover motif pill */}
              {hoveredLabel && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/30 bg-[#221410]/90 px-4 py-1.5 text-xs font-semibold text-[#fffbf4] shadow-lg backdrop-blur-sm">
                  {isEn ? "Click for details:" : "Klik untuk detail:"}{" "}
                  <span className="font-bold text-[#e5d8c8]">{hoveredLabel}</span>
                </div>
              )}
            </div>

            {/* Selected Motif Summary Bar */}
            {selectedProduct && (
              <div className="flex flex-col gap-4 rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#1c100c]">
                    <Image
                      src={selectedProduct.imageUrl}
                      alt={selectedProduct.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#fffbf4]">
                        {getLocalizedCategory(selectedProduct.category, lang)}
                      </span>
                      <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#f6efe4]/85">
                        {getLocalizedStockStatus(selectedProduct.stockStatus, lang)}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate font-serif text-xl font-bold text-[#fffbf4]">
                      {selectedProduct.name}
                    </h3>
                    <p className="text-sm font-semibold text-[#e5d8c8]">
                      {isEn ? "From " : "Mulai "}
                      {formatRupiah(selectedProduct.price)}{" "}
                      <span className="text-xs font-normal text-[#f6efe4]/65">
                        {isEn ? "/ sheet" : "/ lembar kain"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onInspectProduct(selectedProduct)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#7a0400] px-5 py-2.5 text-xs font-semibold text-[#fffbf4] transition-colors hover:bg-[#930803]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{dict.lookbook.inspectMobile}</span>
                  </button>
                  <a
                    href={buildProductOrderUrl(selectedProduct, lang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/5 px-5 py-2.5 text-xs font-semibold text-[#fffbf4] transition-colors hover:bg-white/15"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#dfd2c0]" aria-hidden="true" />
                    <span>{dict.pameran.ctaWa}</span>
                  </a>
                </div>
              </div>
            )}

            {/* Quick motif selector strip matching the 8 rack cloths */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#f6efe4]/60">
                {isEn ? "On Booth Rack:" : "Di Rak Booth:"}
              </span>
              {boothRackProducts.map((item) => {
                const active = item.slug === selectedSlug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => {
                      setSelectedSlug(item.slug);
                      handleCameraPreset("rack");
                    }}
                    className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? "border-[#fffbf4] bg-[#fffbf4] text-[#221410]"
                        : "border-white/20 bg-white/5 text-[#f6efe4]/80 hover:border-white/45"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </ScrollReveal>
        ) : (
          /* Mode Galeri 2D Fallback */
          <ScrollReveal delay={0.08} className="mt-8 space-y-10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PAMERAN_PHOTOS.map((photo) => (
                <figure
                  key={photo.src}
                  className="group overflow-hidden rounded-2xl border border-white/15 bg-white/5"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <Image
                      src={photo.src}
                      alt={isEn ? photo.captionEn : photo.caption}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="px-4 py-3 text-xs font-semibold text-[var(--text-on-dark)]/90">
                    {isEn ? photo.captionEn : photo.caption}
                  </figcaption>
                </figure>
              ))}
            </div>

            <div>
              <h3 className="font-serif text-xl font-bold text-[#fffbf4]">
                {isEn
                  ? "8 Motifs Displayed on the Pameran Undagi Booth Rack"
                  : "8 Motif yang Dipajang di Rak Booth Pameran Undagi"}
              </h3>
              <p className="mt-1 text-xs text-[#f6efe4]/70">
                {isEn
                  ? "Click any motif to open the 2.5× Zoom Inspection Table."
                  : "Klik motif untuk langsung membuka Meja Inspeksi Zoom 2,5×."}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {boothRackProducts.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onInspectProduct(item)}
                    className="group overflow-hidden rounded-xl border border-white/15 bg-white/5 text-left transition-colors hover:border-white/50"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 46vw, 24vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <p className="truncate text-xs font-bold text-[#fffbf4]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#dfd2c0]">
                        {formatRupiah(item.price)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </ScrollReveal>
        )}
      </div>
    </section>
  );
}

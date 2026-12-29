"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Layers,
  MessageCircle,
  RotateCw,
  Ruler,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import {
  formatRupiah,
  getLengthOptions,
  getPriceDisclaimer,
  OFFICIAL_PRICE_MATRIX,
  type FabricLength,
} from "@/lib/pricing";
import type { CatalogProduct } from "@/lib/types";
import { buildCalculatorOrderUrl } from "@/lib/whatsapp";
import { getLocalizedCategory, getLocalizedProduct } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import ScrollReveal from "./ScrollReveal";

const GawanganScene3D = dynamic(() => import("./GawanganScene3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#6b5548]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#7a0400]/25 border-t-[#7a0400]" />
      <p className="text-xs font-semibold">Menyiapkan Gawangan Batik 3D...</p>
    </div>
  ),
});

const GAWANGAN_SLUGS = [
  "merak-kenanga",
  "parang",
  "sekar-jagad",
  "kawung-emas-bantul",
  "daun-kenanga-hijau",
  "ceplok-marun-keraton",
  "indigo-lereng-bunga",
  "gunungan-bambu-merah",
] as const;

const LOOKBOOK_PREVIEWS: Record<string, string> = {
  "merak-kenanga": "/images/lookbook/merak-kenanga-model.jpg",
  parang: "/images/lookbook/parang-model.jpg",
  "sekar-jagad": "/images/lookbook/sekar-jagad-model.jpg",
  "kawung-emas-bantul": "/images/lookbook/kawung-emas-model.jpg",
  "daun-kenanga-hijau": "/images/lookbook/daun-kenanga-model.jpg",
  "ceplok-marun-keraton": "/images/lookbook/ceplok-marun-model.jpg",
};

function TeakHangerSvg({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 112 36"
      aria-hidden="true"
      className="mx-auto block h-8 w-full shrink-0 drop-shadow-[0_2px_4px_rgba(34,20,16,0.28)]"
    >
      <path
        d="M56 12 C56 5, 62 3, 62 8 C62 11, 56 12, 56 16"
        fill="none"
        stroke={active ? "#c99f54" : "#b08a4e"}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="56" cy="16" r="2.6" fill={active ? "#c99f54" : "#b08a4e"} />
      <path
        d="M8 31 L50 18 Q56 16 62 18 L104 31"
        fill="none"
        stroke="#5b321d"
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 30.2 L51 18.2 Q56 16.6 61 18.2 L101 30.2"
        fill="none"
        stroke="#7a482c"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="6" y="30" width="100" height="4.5" rx="2.2" fill="#472515" />
      <rect x="3" y="30.2" width="4" height="4.1" rx="1.4" fill="#b08a4e" />
      <rect x="105" y="30.2" width="4" height="4.1" rx="1.4" fill="#b08a4e" />
    </svg>
  );
}

interface InspectPanelContentProps {
  product: CatalogProduct;
  lookbookUrl?: string;
  inspectSide: "front" | "back";
  onChangeSide: (side: "front" | "back") => void;
  showLookbookPreview: boolean;
  onToggleLookbook: (show: boolean) => void;
  inspectLength: FabricLength | "custom";
  onChangeLength: (length: FabricLength | "custom") => void;
  customMetersInput: string;
  onChangeCustomMeters: (value: string) => void;
  onInspectZoom: (product: CatalogProduct) => void;
  onClose: () => void;
  compact?: boolean;
}

function InspectPanelContent({
  product,
  lookbookUrl,
  inspectSide,
  onChangeSide,
  showLookbookPreview,
  onToggleLookbook,
  inspectLength,
  onChangeLength,
  customMetersInput,
  onChangeCustomMeters,
  onInspectZoom,
  onClose,
  compact = false,
}: InspectPanelContentProps) {
  const isCustom = inspectLength === "custom";
  const parsedCustom = Number(customMetersInput.replace(",", "."));
  const validCustomMeters =
    Number.isFinite(parsedCustom) && parsedCustom >= 0.5 && parsedCustom <= 50
      ? parsedCustom
      : 3;

  const livePrice = isCustom
    ? null
    : OFFICIAL_PRICE_MATRIX[inspectLength][product.category];

  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const lengthOptions = getLengthOptions(lang);
  const localizedActive = getLocalizedProduct(product, lang);

  const waUrl = buildCalculatorOrderUrl({
    length: isCustom ? "2m" : inspectLength,
    technique: product.category,
    quantity: 1,
    motifName: product.name,
    customMeters: isCustom ? validCustomMeters : undefined,
    lang,
  });

  return (
    <div className={`flex flex-col ${compact ? "gap-3.5" : "gap-3"}`}>
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7a0400]">
            {isEn ? "Lifted from Gawangan" : "Diangkat dari Gawangan"} &bull;{" "}
            {isEn && product.stockStatus === "Custom Ukuran"
              ? "Custom Length"
              : product.stockStatus}
          </p>
          <h3 className="mt-0.5 font-serif text-xl font-bold leading-tight text-[#221410] sm:text-2xl">
            {product.name}
          </h3>
          <p className="mt-0.5 text-[11px] font-semibold text-[#6b5548]">
            {getLocalizedCategory(product.category, lang)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? "Back to Gawangan" : "Kembali ke Gawangan"}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#2a1812]/16 bg-[#faf3e8] text-[#221410] transition-colors hover:border-[#7a0400]/50 hover:text-[#7a0400]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* View Mode Pills: Depan | Belakang | Model */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#2a1812]/14 bg-[#faf3e8] p-1">
        <button
          type="button"
          onClick={() => {
            onToggleLookbook(false);
            onChangeSide("front");
          }}
          className={`flex-1 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
            !showLookbookPreview && inspectSide === "front"
              ? "bg-[#221410] text-[#fffbf4] shadow-sm"
              : "text-[#5f4a3e] hover:text-[#221410]"
          }`}
        >
          {isEn ? "Front" : "Depan"}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleLookbook(false);
            onChangeSide("back");
          }}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
            !showLookbookPreview && inspectSide === "back"
              ? "bg-[#221410] text-[#fffbf4] shadow-sm"
              : "text-[#5f4a3e] hover:text-[#221410]"
          }`}
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" />
          <span>{isEn ? "Back" : "Belakang"}</span>
        </button>
        {lookbookUrl && (
          <button
            type="button"
            onClick={() => onToggleLookbook(true)}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
              showLookbookPreview
                ? "bg-[#7a0400] text-[#fffbf4] shadow-sm"
                : "text-[#5f4a3e] hover:text-[#221410]"
            }`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{isEn ? "Model" : "Model"}</span>
          </button>
        )}
      </div>

      {/* Optional Lookbook Preview */}
      {showLookbookPreview && lookbookUrl ? (
        <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-[#2a1812]/14 bg-[#f3e9d8] sm:h-48">
          <Image
            src={lookbookUrl}
            alt={isEn ? `Styling preview for ${product.name}` : `Ilustrasi pemakaian ${product.name}`}
            fill
            sizes="340px"
            className="object-cover object-top"
          />
          <span className="absolute bottom-2 left-2 rounded-full bg-[#221410]/85 px-2.5 py-0.5 text-[10px] font-bold text-[#fffbf4] backdrop-blur-sm">
            {isEn ? "Styling Preview" : "Ilustrasi Pemakaian"}
          </span>
        </div>
      ) : (
        <p className="line-clamp-2 text-xs leading-relaxed text-[#5f4a3e]">
          {localizedActive.description}
        </p>
      )}

      {/* Fabric Length Selector */}
      <div>
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7b6355]">
          {isEn ? "Select Fabric Length" : "Pilih Panjang Kain"}
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {lengthOptions.map((opt) => {
            const active = inspectLength === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeLength(opt.value)}
                className={`cursor-pointer rounded-xl border py-2 text-[11px] font-bold transition-all ${
                  active
                    ? "border-[#7a0400] bg-[#7a0400] text-[#fffbf4] shadow-sm"
                    : "border-[#2a1812]/15 bg-[#fffbf4] text-[#221410] hover:border-[#7a0400]/50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onChangeLength("custom")}
            className={`cursor-pointer rounded-xl border py-2 text-[11px] font-bold transition-all ${
              isCustom
                ? "border-[#7a0400] bg-[#7a0400] text-[#fffbf4] shadow-sm"
                : "border-[#2a1812]/15 bg-[#fffbf4] text-[#221410] hover:border-[#7a0400]/50"
            }`}
          >
            Custom
          </button>
        </div>

        {isCustom && (
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#2a1812]/14 bg-[#faf3e8] px-3 py-1.5">
            <label
              htmlFor={`gawangan-custom-m-${compact ? "m" : "d"}`}
              className="text-[11px] font-semibold text-[#5f4a3e]"
            >
              {isEn ? "Length (m)" : "Panjang (m)"}
            </label>
            <input
              id={`gawangan-custom-m-${compact ? "m" : "d"}`}
              type="number"
              min={0.5}
              max={50}
              step={0.25}
              value={customMetersInput}
              onChange={(e) => onChangeCustomMeters(e.target.value)}
              className="ml-auto w-20 rounded-lg border border-[#2a1812]/18 bg-[#fffbf4] px-2 py-1 text-right text-xs font-bold text-[#221410] outline-none focus:border-[#7a0400]"
            />
          </div>
        )}
      </div>

      {/* Live Official Price Box */}
      <div className="rounded-2xl border border-[#2a1812]/12 bg-[#faf3e8] px-3.5 py-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#6b5548]">
            {isCustom
              ? isEn
                ? "Price Estimate"
                : "Estimasi Harga"
              : isEn
                ? `Official Price (${inspectLength.replace("m", " m")})`
                : `Harga Resmi (${inspectLength.replace(".", ",").replace("m", " m")})`}
          </span>
          <span className="font-display text-lg font-black text-[#7a0400]">
            {livePrice !== null
              ? formatRupiah(livePrice)
              : isEn
                ? "Confirm via WhatsApp"
                : "Konfirmasi via WhatsApp"}
          </span>
        </div>
        <p className="mt-1 text-[10px] leading-snug text-[#7b6355]">
          {getPriceDisclaimer(lang)}
        </p>
      </div>

      {/* Primary & Secondary CTAs */}
      <div className="flex flex-col gap-2">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7a0400] px-4 py-2.5 text-xs font-bold text-[#fffbf4] shadow-sm transition-all hover:brightness-110 active:scale-[0.99]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>{dict.gawangan.orderWa}</span>
        </a>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onInspectZoom(product)}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#2a1812]/20 bg-[#fffbf4] px-3 py-2 text-[11px] font-bold text-[#221410] transition-colors hover:border-[#7a0400]/50 hover:text-[#7a0400]"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.gawangan.zoomBtn}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#2a1812]/20 bg-[#faf3e8] px-3 py-2 text-[11px] font-bold text-[#5f4a3e] transition-colors hover:border-[#2a1812]/40 hover:text-[#221410]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.gawangan.backBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function centerElementInHorizontalScroller(el: HTMLElement | null) {
  if (!el) return;
  let parent = el.parentElement;
  while (
    parent &&
    parent !== document.body &&
    parent !== document.documentElement
  ) {
    const style = window.getComputedStyle(parent);
    const isScrollableX =
      (style.overflowX === "auto" || style.overflowX === "scroll") &&
      parent.scrollWidth > parent.clientWidth + 1;
    if (isScrollableX) {
      const parentRect = parent.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const targetLeft =
        parent.scrollLeft +
        (elRect.left - parentRect.left) -
        (parent.clientWidth - elRect.width) / 2;
      parent.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
      return;
    }
    parent = parent.parentElement;
  }
}

interface GawanganBatikShowcaseProps {
  products: CatalogProduct[];
  onInspectProduct: (product: CatalogProduct) => void;
}

export default function GawanganBatikShowcase({
  products,
  onInspectProduct,
}: GawanganBatikShowcaseProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const sectionRef = useRef<HTMLElement>(null);
  const chipRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mode2dClothRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prevSyncKeyRef = useRef<string | null>(null);

  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [inView, setInView] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [swingingSlug, setSwingingSlug] = useState<string | null>(null);

  // "Take Off the Rail" interactive state
  const [inspectedSlug, setInspectedSlug] = useState<string | null>(null);
  const [inspectSide, setInspectSide] = useState<"front" | "back">("front");
  const [inspectLength, setInspectLength] = useState<FabricLength | "custom">("2m");
  const [customMetersInput, setCustomMetersInput] = useState<string>("3");
  const [showLookbookPreview, setShowLookbookPreview] = useState(false);

  const items = useMemo(() => {
    return GAWANGAN_SLUGS.map((slug) =>
      products.find((p) => p.slug === slug)
    ).filter((item): item is CatalogProduct => Boolean(item));
  }, [products]);

  const [selectedSlug, setSelectedSlug] = useState<string>(GAWANGAN_SLUGS[0]);

  const activeIndex = useMemo(() => {
    const idx = items.findIndex((item) => item.slug === selectedSlug);
    return idx >= 0 ? idx : 0;
  }, [items, selectedSlug]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "260px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll only the horizontal scroller container when selection actually changes (never hijack window.scrollY)
  useEffect(() => {
    const syncKey = `${activeIndex}:${viewMode}:${webglFailed}`;
    if (prevSyncKeyRef.current === null) {
      prevSyncKeyRef.current = syncKey;
      return;
    }
    if (prevSyncKeyRef.current === syncKey) {
      return;
    }
    prevSyncKeyRef.current = syncKey;

    centerElementInHorizontalScroller(chipRefs.current[activeIndex]);
    if (viewMode === "2d" || webglFailed) {
      centerElementInHorizontalScroller(mode2dClothRefs.current[activeIndex]);
    }
  }, [activeIndex, viewMode, webglFailed]);

  const handleWebGLFailure = useCallback(() => {
    setWebglFailed(true);
    setViewMode("2d");
  }, []);

  const handleSelectCloth = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setSwingingSlug(slug);
    window.setTimeout(() => {
      setSwingingSlug((curr) => (curr === slug ? null : curr));
    }, 650);
  }, []);

  const handleOpenInspect = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setInspectedSlug(slug);
    setInspectSide("front");
    setShowLookbookPreview(false);
  }, []);

  const handleCloseInspect = useCallback(() => {
    setInspectedSlug(null);
    setInspectSide("front");
    setShowLookbookPreview(false);
  }, []);

  const handleStep = useCallback(
    (delta: number) => {
      if (items.length === 0) return;
      const nextIdx = (activeIndex + delta + items.length) % items.length;
      const nextSlug = items[nextIdx].slug;
      handleSelectCloth(nextSlug);
      if (inspectedSlug !== null) {
        handleOpenInspect(nextSlug);
      }
    },
    [activeIndex, handleOpenInspect, handleSelectCloth, inspectedSlug, items]
  );

  if (items.length === 0) return null;

  const activeProduct = items[activeIndex] ?? items[0];
  const inspectedProduct = inspectedSlug
    ? items.find((item) => item.slug === inspectedSlug) ?? activeProduct
    : null;
  const activeLookbook = LOOKBOOK_PREVIEWS[activeProduct.slug];
  const inspectedLookbook = inspectedProduct
    ? LOOKBOOK_PREVIEWS[inspectedProduct.slug]
    : undefined;
  const show3D = viewMode === "3d" && !webglFailed;

  const customHref = `/custom?motif=${encodeURIComponent(
    activeProduct.name
  )}&teknik=${encodeURIComponent(activeProduct.category)}`;

  return (
    <section
      ref={sectionRef}
      className="bg-[var(--bg-surface)] py-16 sm:py-22"
      aria-labelledby="gawangan-heading"
    >
      <div className="mx-auto max-w-[1540px] px-5 sm:px-8 lg:px-10 xl:px-12">
        {/* Editorial Header */}
        <ScrollReveal className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {dict.gawangan.eyebrow}
            </p>
            <h2
              id="gawangan-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-[1.12] text-[var(--text-primary)] sm:text-4xl lg:text-[2.85rem]"
            >
              {dict.gawangan.titleLead}{" "}
              <em className="font-serif italic font-semibold text-[var(--brand-primary)]">
                {dict.gawangan.titleItalic}
              </em>
            </h2>
          </div>

          <div className="flex flex-col items-start gap-3.5 lg:max-w-md lg:items-end lg:text-right">
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              {dict.gawangan.desc}
            </p>

            {/* 3D / 2D Mode Toggle */}
            <div
              className="inline-flex items-center rounded-full border border-[var(--border-strong)]/18 bg-[var(--bg-canvas)] p-1 shadow-sm"
              role="group"
              aria-label={isEn ? "Select Gawangan display mode" : "Pilih mode tampilan Gawangan Batik"}
            >
              <button
                type="button"
                onClick={() => {
                  if (!webglFailed) setViewMode("3d");
                }}
                disabled={webglFailed}
                aria-pressed={show3D}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                  show3D
                    ? "bg-[#221410] text-[#fffbf4] shadow-sm"
                    : "text-[#5f4a3e] hover:text-[#221410]"
                }`}
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.gawangan.mode3d}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("2d")}
                aria-pressed={!show3D}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  !show3D
                    ? "bg-[#221410] text-[#fffbf4] shadow-sm"
                    : "text-[#5f4a3e] hover:text-[#221410]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.gawangan.mode2d}</span>
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Interactive Gawangan Stage */}
        <div className="relative mt-8 h-[370px] overflow-hidden rounded-[28px] border border-[var(--border-strong)]/16 bg-gradient-to-b from-[#fffbf4] via-[#f7efe2] to-[#ede0cc] shadow-[0_24px_60px_-28px_rgba(34,20,16,0.16)] sm:h-[450px] lg:h-[520px]">
          {show3D ? (
            inView ? (
              <GawanganScene3D
                items={items}
                selectedSlug={activeProduct.slug}
                activeIndex={activeIndex}
                inspectedSlug={inspectedSlug}
                inspectSide={inspectSide}
                onSelect={handleSelectCloth}
                onInspect={handleOpenInspect}
                onWebGLFailure={handleWebGLFailure}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#6b5548]">
                {isEn ? "Loading 3D Batik Gawangan..." : "Memuat Gawangan Batik 3D..."}
              </div>
            )
          ) : (
            /* Lightweight 2D Carved Teak Hanger Gawangan Fallback */
            <div className="relative flex h-full w-full flex-col justify-center overflow-x-auto px-4 pb-6 pt-8 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden">
              <div
                aria-hidden="true"
                className="relative mx-auto h-3.5 w-full min-w-[780px] max-w-[1180px] rounded-full bg-gradient-to-b from-[#6e3f27] via-[#56301d] to-[#341a0e] shadow-[0_8px_18px_-4px_rgba(34,20,16,0.42)]"
              >
                <span className="absolute -left-1.5 top-1/2 h-6 w-3.5 -translate-y-1/2 rounded-full bg-[#3b1f12] shadow-sm" />
                <span className="absolute -right-1.5 top-1/2 h-6 w-3.5 -translate-y-1/2 rounded-full bg-[#3b1f12] shadow-sm" />
              </div>

              <div className="mx-auto -mt-2 flex w-full min-w-[780px] max-w-[1180px] items-start justify-between gap-2.5 px-2 sm:gap-3.5 sm:px-5">
                {items.map((product, idx) => {
                  const isActive = product.slug === activeProduct.slug;
                  const isSwinging = swingingSlug === product.slug;
                  return (
                    <motion.button
                      key={product.slug}
                      ref={(el) => {
                        mode2dClothRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => {
                        handleSelectCloth(product.slug);
                        handleOpenInspect(product.slug);
                      }}
                      whileHover={{
                        rotate: idx % 2 === 0 ? 4.5 : -4.5,
                        y: 6,
                        scale: 1.03,
                      }}
                      animate={{
                        rotate: isSwinging
                          ? [0, idx % 2 === 0 ? 6 : -6, idx % 2 === 0 ? -3.5 : 3.5, 0]
                          : 0,
                        y: isActive ? 8 : 0,
                        scale: isActive ? 1.04 : 1,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 210,
                        damping: 14,
                      }}
                      style={{ transformOrigin: "top center" }}
                      className="group relative flex flex-1 cursor-pointer flex-col items-center text-left focus:outline-none"
                    >
                      <TeakHangerSvg active={isActive} />
                      <div
                        className={`relative -mt-0.5 h-[205px] w-full overflow-hidden rounded-b-lg border-[1.5px] bg-[#221410] shadow-[0_18px_30px_-14px_rgba(34,20,16,0.42)] sm:h-[250px] lg:h-[290px] ${
                          isActive
                            ? "border-[#7a0400] ring-2 ring-[#7a0400]/30"
                            : "border-[#fffbf4]/75 group-hover:border-[#7a0400]/55"
                        }`}
                      >
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          sizes="150px"
                          className="object-cover"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage:
                              "linear-gradient(to bottom, rgba(20,10,8,0.34) 0%, transparent 12%), repeating-linear-gradient(90deg, rgba(18,10,8,0.14) 0%, rgba(255,255,255,0.06) 25%, rgba(18,10,8,0.12) 50%)",
                          }}
                        />
                      </div>
                      <span className="sr-only">Angkat {product.name}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Desktop Floating "Take Off the Rail" Overlay Card */}
          <AnimatePresence>
            {inspectedProduct && (
              <motion.aside
                key="desktop-inspect-card"
                initial={{ opacity: 0, x: 32, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 28, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
                aria-label="Detail kain diangkat dari gawangan"
                className="absolute right-6 top-1/2 z-20 hidden max-h-[92%] w-[380px] -translate-y-1/2 overflow-y-auto rounded-[24px] border border-[#2a1812]/16 bg-[#fffbf4]/96 p-5 shadow-[0_28px_70px_-24px_rgba(34,20,16,0.36)] backdrop-blur-md lg:flex lg:flex-col"
              >
                <InspectPanelContent
                  product={inspectedProduct}
                  lookbookUrl={inspectedLookbook}
                  inspectSide={inspectSide}
                  onChangeSide={setInspectSide}
                  showLookbookPreview={showLookbookPreview}
                  onToggleLookbook={setShowLookbookPreview}
                  inspectLength={inspectLength}
                  onChangeLength={setInspectLength}
                  customMetersInput={customMetersInput}
                  onChangeCustomMeters={setCustomMetersInput}
                  onInspectZoom={onInspectProduct}
                  onClose={handleCloseInspect}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Subtle corner helper cue */}
          {!inspectedProduct && (
            <div className="pointer-events-none absolute bottom-3 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#2a1812]/12 bg-[#fffbf4]/90 px-3 py-1 text-[11px] font-semibold text-[#5f4a3e] shadow-sm backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7a0400]" />
              <span className="sm:hidden">
                {isEn
                  ? "Swipe left/right • Tap cloth to lift"
                  : "Geser kiri/kanan • Ketuk kain untuk angkat"}
              </span>
              <span className="hidden sm:inline">
                {show3D
                  ? isEn
                    ? "Move cursor to sway • Click cloth to lift"
                    : "Geser kursor untuk mengayunkan • Klik kain untuk mengangkat"
                  : isEn
                    ? "Hover or click a cloth to lift it"
                    : "Arahkan kursor atau klik kain untuk mengangkatnya"}
              </span>
            </div>
          )}

          {webglFailed && (
            <div className="pointer-events-none absolute right-3.5 top-3.5 z-10 rounded-full border border-[#2a1812]/12 bg-[#fffbf4]/92 px-3 py-1 text-[10px] font-semibold text-[#6b5548]">
              {isEn
                ? "WebGL unavailable — switched to lightweight 2D Mode"
                : "WebGL tidak tersedia — aktif Mode 2D ringan"}
            </div>
          )}
        </div>

        {/* Mobile/Tablet Responsive "Take Off the Rail" Drawer below the stage */}
        <AnimatePresence>
          {inspectedProduct && (
            <motion.div
              key="mobile-inspect-drawer"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.25 }}
              className="mt-4 rounded-2xl border border-[#2a1812]/16 bg-[#fffbf4] p-4 pb-6 shadow-[0_18px_40px_-20px_rgba(34,20,16,0.24)] sm:pb-5 lg:hidden"
            >
              <InspectPanelContent
                product={inspectedProduct}
                lookbookUrl={inspectedLookbook}
                inspectSide={inspectSide}
                onChangeSide={setInspectSide}
                showLookbookPreview={showLookbookPreview}
                onToggleLookbook={setShowLookbookPreview}
                inspectLength={inspectLength}
                onChangeLength={setInspectLength}
                customMetersInput={customMetersInput}
                onChangeCustomMeters={setCustomMetersInput}
                onInspectZoom={onInspectProduct}
                onClose={handleCloseInspect}
                compact
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Aruvi-Style Single-Row Pill Rail with < and > Stepper Buttons */}
        <div className="mt-5 flex items-center gap-2 lg:justify-center">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Motif sebelumnya"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#2a1812]/18 bg-[#fffbf4] text-[#221410] shadow-sm transition-colors hover:border-[#7a0400]/55 hover:text-[#7a0400] active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            className="flex flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto scroll-smooth py-1 [scrollbar-width:none] lg:flex-initial lg:justify-center [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Pilih kain di gawangan"
          >
            {items.map((product, idx) => {
              const isActive = product.slug === activeProduct.slug;
              return (
                <button
                  key={product.slug}
                  ref={(el) => {
                    chipRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    handleSelectCloth(product.slug);
                    if (inspectedSlug !== null) {
                      handleOpenInspect(product.slug);
                    }
                  }}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[11px] font-bold transition-all sm:text-xs ${
                    isActive
                      ? "border-[#7a0400] bg-[#7a0400] text-[#fffbf4] shadow-sm"
                      : "border-[#2a1812]/15 bg-[#fffbf4] text-[#221410] hover:border-[#7a0400]/45"
                  }`}
                >
                  <span className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full border border-white/40 bg-[#221410]">
                    <Image
                      src={product.imageUrl}
                      alt=""
                      fill
                      sizes="20px"
                      className="object-cover"
                    />
                  </span>
                  <span className="tabular-nums opacity-70">0{idx + 1}</span>
                  <span className="whitespace-nowrap">
                    {product.name.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Motif berikutnya"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#2a1812]/18 bg-[#fffbf4] text-[#221410] shadow-sm transition-colors hover:border-[#7a0400]/55 hover:text-[#7a0400] active:scale-95"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Cloth Spotlight Bar */}
        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-[var(--border-strong)]/15 bg-[#faf3e8] p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#2a1812]/15 bg-[#221410] shadow-sm sm:h-[72px] sm:w-[72px]">
              <Image
                src={activeProduct.imageUrl}
                alt={activeProduct.name}
                fill
                sizes="72px"
                className="object-cover"
              />
            </div>

            {activeLookbook && (
              <div className="relative hidden h-[72px] w-14 shrink-0 overflow-hidden rounded-xl border border-[#2a1812]/15 bg-[#f3e9d8] shadow-sm sm:block">
                <Image
                  src={activeLookbook}
                  alt={`Ilustrasi pemakaian ${activeProduct.name}`}
                  fill
                  sizes="56px"
                  className="object-cover object-top"
                />
              </div>
            )}

            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7b6355]">
                {isEn ? getLocalizedCategory(activeProduct.category, lang) : `Batik ${activeProduct.category}`}{" "}
                &bull;{" "}
                {isEn && activeProduct.stockStatus === "Custom Ukuran"
                  ? "Custom Length"
                  : activeProduct.stockStatus}
              </p>
              <h3 className="mt-0.5 truncate font-serif text-xl font-bold leading-tight text-[#221410] sm:text-2xl">
                {activeProduct.name}
              </h3>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#5f4a3e]">
                <span className="font-display text-sm font-black text-[#7a0400]">
                  {formatRupiah(activeProduct.price)}
                </span>
                <span>
                  {isEn
                    ? "/ fabric sheet (2 m – 2.5 m & custom)"
                    : "/ lembar kain (2 m – 2,5 m & custom)"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0">
            <button
              type="button"
              onClick={() => handleOpenInspect(activeProduct.slug)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#221410] px-4 py-2.5 text-xs font-bold text-[#fffbf4] shadow-sm transition-all hover:bg-[#3a241d] active:scale-95"
            >
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Lift Cloth" : "Angkat Kain"}</span>
            </button>

            <button
              type="button"
              onClick={() => onInspectProduct(activeProduct)}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7a0400] px-4 py-2.5 text-xs font-bold text-[#fffbf4] shadow-sm transition-all hover:brightness-110 active:scale-95"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Zoom Inspect 2.5×" : "Inspeksi Zoom 2,5×"}</span>
            </button>

            <Link
              href={customHref}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#2a1812]/22 bg-[#fffbf4] px-4 py-2.5 text-xs font-bold text-[#221410] transition-colors hover:border-[#7a0400]/55 hover:text-[#7a0400]"
            >
              <Ruler className="h-3.5 w-3.5 text-[#7a0400]" aria-hidden="true" />
              <span>{isEn ? "Custom Fabric Quote" : "Hitung Kain Custom"}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

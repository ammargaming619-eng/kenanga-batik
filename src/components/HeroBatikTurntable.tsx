"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RotateCcw, Search } from "lucide-react";
import { getLocalizedCategory } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

export const TURNTABLE_MOTIFS = [
  {
    slug: "merak-kenanga",
    name: "Merak Kenanga",
    technique: "Kombinasi",
    stockStatus: "Ready Stock",
    priceLabel: "Rp200rb",
    fullPrice: "Rp200.000",
    tagline: "Siluet merak marun & garis geometris halus",
    summary:
      "Motif khas Kenanga Batik yang memadukan siluet merak berwarna cerah di atas latar merah marun bergaris geometris halus.",
    imageUrl: "/images/produk/merak-kenanga.jpg",
    alt: "Kain Batik Merak Kenanga asli produksi Bakulan Wetan, Bantul",
  },
  {
    slug: "sekar-jagad",
    name: "Sekar Jagad",
    technique: "Tulis",
    stockStatus: "Ready Stock",
    priceLabel: "Rp250rb",
    fullPrice: "Rp250.000",
    tagline: "Flora isen-isen tulis tangan di latar malam",
    summary:
      "Batik tulis tangan bernuansa gelap dengan taburan motif flora berwarna lembut yang melambangkan keragaman dan keindahan.",
    imageUrl: "/images/produk/sekar-jagad.jpg",
    alt: "Kain Batik Sekar Jagad asli karya tulis tangan ibu-ibu Bakulan Wetan",
  },
  {
    slug: "kawung-emas-bantul",
    name: "Kawung Emas Bantul",
    technique: "Cap",
    stockStatus: "Ready Stock",
    priceLabel: "Rp200rb",
    fullPrice: "Rp200.000",
    tagline: "Pola kawung klasik bernuansa kuning kunyit",
    summary:
      "Pola geometris kawung klasik hasil cap tembaga maupun cap kertas buatan sendiri dalam nuansa kuning kunyit hangat yang rapi untuk busana harian maupun resmi.",
    imageUrl: "/images/produk/kawung-emas-bantul.jpg",
    alt: "Kain Batik Kawung Emas Bantul warna kuning keemasan klasik",
  },
  {
    slug: "parang",
    name: "Parang",
    technique: "Kombinasi",
    stockStatus: "Ready Stock",
    priceLabel: "Rp200rb",
    fullPrice: "Rp200.000",
    tagline: "Irama diagonal tegas marun, indigo & soga",
    summary:
      "Perpaduan garis diagonal parang klasik bernuansa merah marun, biru indigo, dan aksen soga yang tegas dan berwibawa.",
    imageUrl: "/images/produk/parang-klasik.jpg",
    alt: "Kain Batik Parang asli produksi Bakulan Wetan, Bantul",
  },
  {
    slug: "daun-kenanga-hijau",
    name: "Daun Kenanga Hijau",
    technique: "Kombinasi",
    stockStatus: "Ready Stock",
    priceLabel: "Rp200rb",
    fullPrice: "Rp200.000",
    tagline: "Hijau botani kenanga dengan tepi tumpal",
    summary:
      "Batik bernuansa hijau daun kenanga tua yang tenang dengan paduan tepi tumpal bergelombang putih-emas yang anggun.",
    imageUrl: "/images/produk/daun-kenanga-hijau.jpg",
    alt: "Kain Batik Daun Kenanga Hijau botani khas Bantul",
  },
  {
    slug: "ceplok-marun-keraton",
    name: "Ceplok Marun Keraton",
    technique: "Kombinasi",
    stockStatus: "Ready Stock",
    priceLabel: "Rp225rb",
    fullPrice: "Rp225.000",
    tagline: "Medali ceplok simetris merah marun keraton",
    summary:
      "Susunan medali ceplok simetris beraksen gading dan emas lembut di atas dasar merah marun khas busana formal Jawa.",
    imageUrl: "/images/produk/ceplok-marun-keraton.jpg",
    alt: "Kain Batik Ceplok Marun Keraton simetris merah marun",
  },
] as const;

export type TurntableMotif = (typeof TURNTABLE_MOTIFS)[number];

const TOTAL_MOTIFS = TURNTABLE_MOTIFS.length;
const SLOT_STEP_DEG = 360 / TOTAL_MOTIFS; // 60deg per swatch
export const AUTO_ROTATE_MS = 4000;
const DRAG_THRESHOLD_PX = 36;

const WHEEL_SPRING = {
  type: "spring" as const,
  stiffness: 90,
  damping: 20,
  mass: 1.05,
};

const TURNTABLE_SUMMARY_EN: Record<string, string> = {
  "merak-kenanga":
    "Kenanga Batik's signature motif pairing vibrant peacocks over a maroon geometric ground.",
  "sekar-jagad":
    "Hand-drawn dark-ground batik tulis celebrating global beauty through delicate floral isen-isen.",
  "kawung-emas-bantul":
    "Classic kawung geometry made with copper and handmade paper stamps in warm turmeric gold.",
  parang:
    "Bold diagonal parang rhythms in maroon, indigo blue, and soga brown symbolizing perseverance.",
  "daun-kenanga-hijau":
    "Deep kenanga-leaf green accented with scalloped white-gold tumpal borders.",
  "ceplok-marun-keraton":
    "Symmetrical ceplok medallions with ivory-gold accents over formal keraton maroon.",
};

function TurntableBaseDisc() {
  return (
    <svg
      viewBox="0 0 600 600"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {/* Outer dotted orbit */}
      <circle
        cx="300"
        cy="300"
        r="286"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="2.4"
        strokeOpacity="0.38"
        strokeDasharray="4 10"
        strokeLinecap="round"
      />
      {/* Main cloth orbit dotted track */}
      <circle
        cx="300"
        cy="300"
        r="242"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="1.9"
        strokeOpacity="0.24"
        strokeDasharray="3 8"
        strokeLinecap="round"
      />
      {/* Inner dotted ring */}
      <circle
        cx="300"
        cy="300"
        r="152"
        fill="none"
        stroke="var(--border-strong)"
        strokeWidth="1.6"
        strokeOpacity="0.18"
        strokeDasharray="3 11"
        strokeLinecap="round"
      />

      {/* 12 crisp radial dots so the wheel rotation remains visually legible */}
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={i} transform={`rotate(${i * 30} 300 300)`}>
          <circle
            cx="300"
            cy="58"
            r="3.2"
            fill="var(--border-strong)"
            opacity="0.42"
          />
        </g>
      ))}
    </svg>
  );
}

interface HeroBatikTurntableProps {
  variant: "desktop" | "mobile";
  step: number;
  onStepChange: (updater: (prev: number) => number) => void;
  onPauseChange: (paused: boolean) => void;
  onOpenZoom?: (slug: string) => void;
}

export default function HeroBatikTurntable({
  variant,
  step,
  onStepChange,
  onPauseChange,
  onOpenZoom,
}: HeroBatikTurntableProps) {
  const prefersReduced = useReducedMotion();
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const [isActiveHovered, setIsActiveHovered] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);

  const activeIndex = ((step % TOTAL_MOTIFS) + TOTAL_MOTIFS) % TOTAL_MOTIFS;
  const activeMotif = TURNTABLE_MOTIFS[activeIndex];
  const wheelAngle = -step * SLOT_STEP_DEG;

  function handleSwatchClick(idx: number) {
    if (didDragRef.current) return;
    const delta = ((idx - activeIndex + 9) % TOTAL_MOTIFS) - 3;
    if (delta === 0) {
      onOpenZoom?.(TURNTABLE_MOTIFS[idx].slug);
    } else {
      onStepChange((prev) => prev + delta);
    }
  }

  function handleDesktopPointerDown(event: PointerEvent<HTMLDivElement>) {
    onPauseChange(true);
    didDragRef.current = false;
    dragStartRef.current = { x: event.clientX, y: event.clientY };
  }

  function handleDesktopPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    const dy = event.clientY - start.y;
    if (Math.abs(dy) >= DRAG_THRESHOLD_PX) {
      didDragRef.current = true;
      // Drag down rotates top → left center → bottom (+1); drag up reverses (-1)
      onStepChange((prev) => prev + (dy > 0 ? 1 : -1));
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 60);
    }
  }

  function handleMobilePointerDown(event: PointerEvent<HTMLDivElement>) {
    onPauseChange(true);
    didDragRef.current = false;
    dragStartRef.current = { x: event.clientX, y: event.clientY };
  }

  function handleMobilePointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) >= DRAG_THRESHOLD_PX) {
      didDragRef.current = true;
      // Swipe left rotates right → center (+1); swipe right reverses (-1)
      onStepChange((prev) => prev + (dx < 0 ? 1 : -1));
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 60);
    }
  }

  if (variant === "desktop") {
    return (
      /* Desktop: Right-Edge Semicircle Turntable (3 visible circular swatches out of 6) */
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-[440px] select-none lg:block xl:w-[560px] 2xl:w-[680px]"
        aria-label="Meja Putar Motif Batik Kenanga"
      >
        <div
          className="pointer-events-auto absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 touch-none"
          onMouseEnter={() => onPauseChange(true)}
          onMouseLeave={() => {
            setIsActiveHovered(false);
            onPauseChange(false);
            dragStartRef.current = null;
          }}
          onPointerDown={handleDesktopPointerDown}
          onPointerUp={handleDesktopPointerUp}
          onPointerCancel={() => {
            dragStartRef.current = null;
            onPauseChange(false);
          }}
        >
          <div className="relative h-[540px] w-[540px] [--orbit-r:220px] [--swatch-size:174px] xl:h-[680px] xl:w-[680px] xl:[--orbit-r:276px] xl:[--swatch-size:214px] 2xl:h-[800px] 2xl:w-[800px] 2xl:[--orbit-r:325px] 2xl:[--swatch-size:244px]">
            <motion.div
              animate={{ rotate: wheelAngle }}
              transition={prefersReduced ? { duration: 0 } : WHEEL_SPRING}
              className="relative h-full w-full"
            >
              <TurntableBaseDisc />

              {TURNTABLE_MOTIFS.map((motif, idx) => {
                const slotDeg = 180 + idx * SLOT_STEP_DEG;
                const isActive = idx === activeIndex;
                return (
                  <div
                    key={motif.slug}
                    className="absolute left-1/2 top-1/2"
                    style={{
                      width: "var(--swatch-size)",
                      height: "var(--swatch-size)",
                      zIndex: isActive ? 20 : 10,
                      transform: `translate(-50%, -50%) rotate(${slotDeg}deg) translateX(var(--orbit-r)) rotate(${-slotDeg}deg)`,
                    }}
                  >
                    <motion.div
                      animate={{
                        rotate: -wheelAngle,
                        scale: isActive ? 1.24 : 0.84,
                        opacity: isActive ? 1 : 0.72,
                      }}
                      transition={prefersReduced ? { duration: 0 } : WHEEL_SPRING}
                      className="h-full w-full"
                    >
                      <button
                        type="button"
                        onClick={() => handleSwatchClick(idx)}
                        onMouseEnter={() => {
                          if (isActive) setIsActiveHovered(true);
                        }}
                        onMouseLeave={() => setIsActiveHovered(false)}
                        onFocus={() => {
                          if (isActive) setIsActiveHovered(true);
                        }}
                        onBlur={() => setIsActiveHovered(false)}
                        aria-label={
                          isActive
                            ? `Inspeksi detail motif ${motif.name}`
                            : `Putar motif ${motif.name} ke tengah`
                        }
                        className={`group relative h-full w-full cursor-pointer overflow-hidden rounded-full bg-[var(--bg-elevated)] transition-[box-shadow,border-color] duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] ${
                          isActive
                            ? "border-[5px] border-[#fffbf4] shadow-[0_32px_68px_-14px_rgba(34,20,16,0.46),0_12px_26px_-8px_rgba(34,20,16,0.24)] ring-1 ring-[var(--border-strong)]/25"
                            : "border-[3px] border-[#fffbf4] shadow-[0_10px_22px_-10px_rgba(42,24,18,0.16)] ring-1 ring-[var(--border-subtle)] hover:shadow-[0_16px_32px_-10px_rgba(42,24,18,0.24)]"
                        }`}
                      >
                        <Image
                          src={motif.imageUrl}
                          alt={motif.alt}
                          fill
                          priority={idx < 2 || idx === 5}
                          sizes="280px"
                          draggable={false}
                          className={`object-cover transition-[filter] duration-300 ${
                            isActive
                              ? "blur-0"
                              : "blur-[1.5px] group-hover:blur-0"
                          }`}
                        />

                        {isActive && (
                          <span className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[#fffbf4]/95 px-2.5 py-1 text-[11px] font-bold text-[#221410] shadow-md">
                              <Search className="h-3 w-3 text-[var(--brand-primary)]" />
                              <span>Inspeksi 2,5&times;</span>
                            </span>
                          </span>
                        )}
                      </button>
                    </motion.div>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>

        {/* Left-Side Hover Info Card (appears smoothly only while hovering/focusing active circle) */}
        <AnimatePresence>
          {isActiveHovered && (
            <motion.aside
              key={activeMotif.slug}
              role="tooltip"
              aria-label={`Informasi motif ${activeMotif.name}`}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 14, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 10, scale: 0.97 }}
              transition={{
                duration: prefersReduced ? 0 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="pointer-events-none absolute right-[348px] top-1/2 z-30 w-[264px] -translate-y-1/2 rounded-2xl border border-[#c88a3b]/60 bg-[#fffbf4]/96 p-4 text-[#221410] shadow-[0_22px_50px_-16px_rgba(34,20,16,0.32)] backdrop-blur-md xl:right-[428px] xl:w-[282px] 2xl:right-[498px]"
            >
              {/* Caret arrow pointing cleanly toward the hovered circular swatch */}
              <span
                aria-hidden="true"
                className="absolute -right-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-[#c88a3b]/60 bg-[#fffbf4]"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4a1812] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#fbf7f0]">
                  <span>{getLocalizedCategory(activeMotif.technique, lang)}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5f4a3e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  <span>{activeMotif.stockStatus}</span>
                  <span className="ml-0.5 tabular-nums text-[#8c7668]">
                    {activeIndex + 1}/{TOTAL_MOTIFS}
                  </span>
                </span>
              </div>

              <h3 className="mt-2 font-serif text-xl font-bold leading-tight text-[#221410]">
                {activeMotif.name}
              </h3>

              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#5f4a3e]">
                {isEn
                  ? TURNTABLE_SUMMARY_EN[activeMotif.slug] ?? activeMotif.summary
                  : activeMotif.summary}
              </p>

              <div className="mt-3 rounded-xl border border-[#e5d6be] bg-[#faf3e8] px-3 py-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-base font-black text-[#7a0400]">
                    {activeMotif.fullPrice}
                  </span>
                  <span className="text-[11px] font-medium text-[#6b5548]">
                    {dict.hero.perSheet}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#5f4a3e]">
                  {isEn
                    ? "Lengths: 2 m · 2.25 m · 2.5 m & Custom"
                    : "Ukuran: 2 m · 2,25 m · 2,5 m & Custom"}
                </p>
              </div>

              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#7a0400]">
                <Search className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{dict.hero.clickInspect}</span>
              </p>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Compact Floating HUD Pill for Desktop (lg+) */}
        <div
          className="pointer-events-auto absolute bottom-7 right-[155px] z-30 flex items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-2 text-[var(--text-primary)] shadow-[0_12px_28px_-12px_rgba(34,20,16,0.2)] backdrop-blur-sm xl:right-[210px] 2xl:right-[260px]"
          onMouseEnter={() => onPauseChange(true)}
          onMouseLeave={() => onPauseChange(false)}
        >
          <div className="leading-tight">
            <p className="whitespace-nowrap text-xs font-bold text-[var(--text-primary)]">
              {activeMotif.name}
            </p>
            <p className="whitespace-nowrap text-[11px] font-medium text-[var(--text-muted)]">
              {getLocalizedCategory(activeMotif.technique, lang)} &bull; {activeMotif.priceLabel}{" "}
              <span className="ml-1 font-semibold tabular-nums text-[var(--text-primary)]">
                {activeIndex + 1}/{TOTAL_MOTIFS}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStepChange((prev) => prev + 1)}
            aria-label={isEn ? "Rotate to next motif" : "Putar ke motif berikutnya"}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--bg-nav)] px-3 py-1.5 text-[11px] font-semibold text-[#fffbf4] transition-transform hover:brightness-110 active:scale-95"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{dict.hero.rotateBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    /* Mobile & Tablet: Clean Bottom-Anchored Semicircle Stage */
    <div
      className="pointer-events-auto w-full lg:hidden"
      aria-label="Meja Putar Motif Batik Kenanga"
    >
      <div
        className="relative mx-auto h-[225px] w-full max-w-[440px] touch-pan-y select-none overflow-hidden sm:h-[290px] sm:max-w-[500px]"
        onMouseEnter={() => onPauseChange(true)}
        onMouseLeave={() => onPauseChange(false)}
        onPointerDown={handleMobilePointerDown}
        onPointerUp={handleMobilePointerUp}
        onPointerCancel={() => {
          dragStartRef.current = null;
          onPauseChange(false);
        }}
      >
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
          <div className="relative h-[370px] w-[370px] [--orbit-r:152px] [--swatch-size:118px] sm:h-[480px] sm:w-[480px] sm:[--orbit-r:196px] sm:[--swatch-size:154px]">
            <motion.div
              animate={{ rotate: wheelAngle }}
              transition={prefersReduced ? { duration: 0 } : WHEEL_SPRING}
              className="relative h-full w-full"
            >
              <TurntableBaseDisc />

              {TURNTABLE_MOTIFS.map((motif, idx) => {
                const slotDeg = 270 + idx * SLOT_STEP_DEG;
                const isActive = idx === activeIndex;
                return (
                  <div
                    key={motif.slug}
                    className="absolute left-1/2 top-1/2"
                    style={{
                      width: "var(--swatch-size)",
                      height: "var(--swatch-size)",
                      zIndex: isActive ? 20 : 10,
                      transform: `translate(-50%, -50%) rotate(${slotDeg}deg) translateX(var(--orbit-r)) rotate(${-slotDeg}deg)`,
                    }}
                  >
                    <motion.div
                      animate={{
                        rotate: -wheelAngle,
                        scale: isActive ? 1.2 : 0.82,
                        opacity: isActive ? 1 : 0.72,
                      }}
                      transition={prefersReduced ? { duration: 0 } : WHEEL_SPRING}
                      className="h-full w-full"
                    >
                      <button
                        type="button"
                        onClick={() => handleSwatchClick(idx)}
                        aria-label={
                          isActive
                            ? `Inspeksi detail motif ${motif.name}`
                            : `Putar motif ${motif.name} ke tengah`
                        }
                        className={`group relative h-full w-full cursor-pointer overflow-hidden rounded-full bg-[var(--bg-elevated)] transition-[box-shadow,border-color] duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] ${
                          isActive
                            ? "border-[4px] border-[#fffbf4] shadow-[0_22px_46px_-12px_rgba(34,20,16,0.42),0_8px_18px_-8px_rgba(34,20,16,0.2)] ring-1 ring-[var(--border-strong)]/25"
                            : "border-[3px] border-[#fffbf4] shadow-[0_10px_22px_-10px_rgba(42,24,18,0.16)] ring-1 ring-[var(--border-subtle)]"
                        }`}
                      >
                        <Image
                          src={motif.imageUrl}
                          alt={motif.alt}
                          fill
                          priority={idx === 0 || idx === 1}
                          sizes="190px"
                          draggable={false}
                          className={`object-cover transition-[filter] duration-300 ${
                            isActive
                              ? "blur-0"
                              : "blur-[1.5px] group-hover:blur-0"
                          }`}
                        />
                      </button>
                    </motion.div>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Centered Mobile HUD Pill */}
      <div className="pointer-events-auto relative z-10 mx-auto -mt-1 flex w-full max-w-[356px] items-center justify-between gap-2.5 rounded-full border border-[var(--border-strong)]/20 bg-[var(--bg-surface)]/95 px-3.5 py-2 text-[var(--text-primary)] shadow-[0_10px_24px_-12px_rgba(34,20,16,0.22)] backdrop-blur-sm">
        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-extrabold text-[var(--text-primary)]">
            {activeMotif.name}
          </p>
          <p className="whitespace-nowrap text-[11px] font-medium text-[var(--text-muted)]">
            {getLocalizedCategory(activeMotif.technique, lang)} &bull; {activeMotif.priceLabel}{" "}
            <span className="ml-1 font-bold tabular-nums text-[var(--brand-primary)]">
              {activeIndex + 1}/{TOTAL_MOTIFS}
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenZoom?.(activeMotif.slug)}
            aria-label={`${dict.hero.clickInspect}: ${activeMotif.name}`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)]/20 bg-[var(--bg-canvas)] text-[var(--brand-primary)] transition-colors hover:bg-[var(--bg-elevated)] active:scale-95"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onStepChange((prev) => prev + 1)}
            aria-label={isEn ? "Rotate to next motif" : "Putar ke motif berikutnya"}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--bg-nav)] px-3 py-1.5 text-[11px] font-bold text-[#fffbf4] active:scale-95"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{dict.hero.rotateBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

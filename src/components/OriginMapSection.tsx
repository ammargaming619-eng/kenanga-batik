"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ExternalLink, MapPin } from "lucide-react";
import { DIY_PINS, DIY_REGIONS, DIY_VIEWBOX } from "@/data/diyMapPaths";
import { useLanguage } from "./LanguageProvider";
import ScrollReveal from "./ScrollReveal";

gsap.registerPlugin(ScrollTrigger);

const HISTORY_MILESTONES = [
  {
    period: "Awal 2024",
    badge: "Penyuluhan ISI Yogyakarta",
    title: "12 Pertemuan Awal di RT 07 Bakulan Wetan",
    description:
      "Program penyuluhan seni kriya batik dari ISI Yogyakarta berlangsung sekitar 2 bulan (12 kali pertemuan) di Dusun Bakulan Wetan, dibimbing Dr. Arif Suharson, M.Sn. Antusiasme tinggi warga RT 07 menjadi cikal bakal lahirnya Kenanga Batik.",
  },
  {
    period: "Mei – Nov 2026",
    badge: "Didanai Kemdiktisaintek",
    title: "Program Inovasi Seni Nusantara (PISN) 2026",
    description:
      "Proposal lanjutan disetujui Kementerian Pendidikan Tinggi, Sains, dan Teknologi untuk optimalisasi teknologi tepat guna batik cap–tie-dye & inovasi desain modern bersama tim dosen Dr. Sugeng Wardoyo, M.Sn, Dr. Arif Suharson, M.Sn, dan Riza Septriani Dewi, M.Des.",
  },
  {
    period: "25 – 30 Nov 2026",
    badge: "Panggung Pameran Fisik",
    title: "Partisipasi Pameran Undagi Yogyakarta",
    description:
      "Puncak capaian karya warga Bakulan Wetan ditampilkan langsung kepada publik di Pameran Undagi dan kini diabadikan sebagai Pameran 3D Virtual agar bisa dijelajahi kapan saja.",
  },
] as const;

const LOCATIONS = [
  {
    number: "01",
    title: "Bakulan Wetan",
    eyebrow: "RT 07 • Pusat Produksi Sejak 2024",
    description:
      "Jantung produksi Kenanga Batik di RT 07 Bakulan Wetan, Patalan, Jetis, Bantul. Bermula dari 12 pertemuan penyuluhan seni kriya batik ISI Yogyakarta pada awal 2024 hingga berkembang bersama ibu-ibu pengrajin desa.",
    imageUrl: "/images/produksi/gotong-royong-bakulan.jpg",
    imageAlt: "Ibu-ibu pengrajin membatik bersama di Bakulan Wetan",
    mapX: DIY_PINS.bakulanWetan.x,
    mapY: DIY_PINS.bakulanWetan.y,
    ctaLabel: "Buka di Google Maps",
    ctaType: "external" as const,
    ctaHref:
      "https://www.google.com/maps/search/?api=1&query=Bakulan+Wetan+Patalan+Jetis+Bantul+Yogyakarta",
  },
  {
    number: "02",
    title: "ISI Yogyakarta",
    eyebrow: "Sewon, Bantul • Mitra Penyuluhan & PISN 2026",
    description:
      "Mitra akademis di Sewon, Bantul yang mengawali 12 pertemuan penyuluhan seni kriya batik pada awal 2024 hingga program pendanaan PISN 2026 (Kemdiktisaintek) untuk optimalisasi batik cap–tie-dye & inovasi desain modern Kenanga Batik.",
    imageUrl: "/images/produksi/pisn-2026-banner.jpg",
    imageAlt:
      "Spanduk resmi Program Inovasi Seni Nusantara (PISN) 2026 kolaborasi ISI Yogyakarta dan UMKM Kenanga Batik",
    mapX: DIY_PINS.isiYogyakarta.x,
    mapY: DIY_PINS.isiYogyakarta.y,
    ctaLabel: "Lihat Perjalanan PISN 2026",
    ctaType: "scrollDown" as const,
    ctaHref: "#sejarah-pisn",
  },
  {
    number: "03",
    title: "Pameran Undagi",
    eyebrow: "Jejak Pameran • 25–30 Nov 2026",
    description:
      "Panggung pameran fisik tempat koleksi Kenanga Batik bertemu langsung dengan pengunjung di Yogyakarta pada 25–30 November 2026 — kini diabadikan agar bisa dijelajahi kapan saja melalui ruang 3D virtual.",
    imageUrl: "/images/pameran/booth-utama-undagi.jpg",
    imageAlt: "Booth pameran fisik Kenanga Batik pada Pameran Undagi 2026",
    mapX: DIY_PINS.pameranUndagi.x,
    mapY: DIY_PINS.pameranUndagi.y,
    ctaLabel: "Jelajahi Pameran 3D",
    ctaType: "scrollUp" as const,
    ctaHref: "/pameran-3d",
  },
] as const;

export default function OriginMapSection() {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const [activeIndex, setActiveIndex] = useState(0);
  const timelineRef = useRef<HTMLDivElement>(null);
  const activeLocation = LOCATIONS[activeIndex];

  useEffect(() => {
    const wrap = timelineRef.current;
    if (!wrap) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const bannerImg = wrap.querySelector<HTMLElement>("[data-jejak-parallax]");
        if (bannerImg) {
          gsap.fromTo(
            bannerImg,
            { yPercent: -6, scale: 1.08 },
            {
              yPercent: 6,
              scale: 1.0,
              ease: "none",
              scrollTrigger: {
                trigger: bannerImg.parentElement ?? bannerImg,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.65,
              },
            }
          );
        }

        const lineEl = wrap.querySelector<HTMLElement>("[data-timeline-line]");
        if (lineEl) {
          gsap.fromTo(
            lineEl,
            { scaleX: 0 },
            {
              scaleX: 1,
              transformOrigin: "left center",
              ease: "none",
              scrollTrigger: {
                trigger: wrap,
                start: "top 78%",
                end: "bottom 72%",
                scrub: 0.5,
              },
            }
          );
        }

        const cards = wrap.querySelectorAll<HTMLElement>("[data-milestone-card]");
        gsap.fromTo(
          cards,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.68,
            stagger: 0.12,
            ease: "power3.out",
            scrollTrigger: {
              trigger: wrap,
              start: "top 80%",
              once: true,
            },
          }
        );
      });
    }, timelineRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  // Subtle camera pan towards selected pin inside SVG
  const centerX = 270;
  const centerY = 190;
  const translateX = (centerX - activeLocation.mapX) * 0.22;
  const translateY = (centerY - activeLocation.mapY) * 0.22;

  return (
    <section
      id="jejak"
      className="scroll-mt-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20"
      aria-labelledby="jejak-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <ScrollReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {dict.jejak.eyebrow}
            </p>
            <h2
              id="jejak-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.75rem]"
            >
              {dict.jejak.title}
            </h2>
          </div>
          <p className="max-w-md border-l-2 border-[var(--brand-primary)] pl-4 text-sm leading-relaxed text-[var(--text-muted)]">
            {dict.jejak.desc}
          </p>
        </ScrollReveal>

        {/* Split 2-Column Unified Tactile Card */}
        <ScrollReveal
          delay={0.08}
          className="mt-8 grid grid-cols-1 overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-strong)] shadow-[0_6px_0_rgba(42,24,18,0.14)] lg:grid-cols-12"
        >
          {/* Left Column: Light Map & Selector Buttons */}
          <div className="flex flex-col justify-between bg-[var(--bg-surface)] p-5 sm:p-7 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                <MapPin
                  className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <span>
                  {isEn
                    ? "Map of Special Region of Yogyakarta & Bantul"
                    : "Peta Daerah Istimewa Yogyakarta & Bantul"}
                </span>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {isEn ? "03 Locations" : "03 Titik Lokasi"}
              </span>
            </div>

            {/* Geographically Accurate Interactive DIY SVG Map */}
            <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#f5ede0]">
              <svg
                viewBox={DIY_VIEWBOX}
                className="h-auto w-full"
                role="img"
                aria-label="Peta akurat Provinsi Daerah Istimewa Yogyakarta menampilkan tiga titik lokasi Kenanga Batik"
              >
                <defs>
                  <pattern
                    id="map-dot-grid"
                    width="22"
                    height="22"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle
                      cx="2"
                      cy="2"
                      r="0.9"
                      fill="#bfa98e"
                      opacity="0.38"
                    />
                  </pattern>
                </defs>

                <rect width="540" height="380" fill="url(#map-dot-grid)" />

                {/* Minimalist North Compass Mark */}
                <g transform="translate(486, 52)" opacity="0.65">
                  <circle
                    r="16"
                    fill="none"
                    stroke="#6e5849"
                    strokeWidth="1"
                  />
                  <polygon points="0,-11 3.5,2 0,-1 -3.5,2" fill="#7a0400" />
                  <polygon points="0,11 3.5,-2 0,1 -3.5,-2" fill="#9f8567" />
                  <text
                    y="-20"
                    textAnchor="middle"
                    fill="#5a4336"
                    fontSize="8"
                    fontWeight="800"
                    letterSpacing="1"
                  >
                    U
                  </text>
                </g>

                <motion.g
                  animate={{ x: translateX, y: translateY, scale: 1.03 }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                  style={{ transformOrigin: "270px 190px" }}
                >
                  {/* 5 Accurate DIY Regencies */}
                  {DIY_REGIONS.map((region) => {
                    const isBantul = region.variant === "bantul";
                    const isKota = region.variant === "kota";
                    const fill = isBantul
                      ? "#d8b8ae"
                      : isKota
                      ? "#dbc8b2"
                      : "#e7dccb";
                    const stroke = isBantul
                      ? "#7a0400"
                      : isKota
                      ? "#5a4336"
                      : "#6e5849";
                    const strokeWidth = isBantul ? 1.85 : isKota ? 1.35 : 1.25;

                    return (
                      <path
                        key={region.id}
                        d={region.path}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeLinejoin="round"
                        onClick={() => {
                          if (isBantul) setActiveIndex(0);
                          if (isKota) setActiveIndex(2);
                        }}
                        className={
                          isBantul || isKota
                            ? "cursor-pointer transition-[filter] duration-200 hover:brightness-95"
                            : "transition-[filter] duration-200 hover:brightness-95"
                        }
                      >
                        <title>{region.name}</title>
                      </path>
                    );
                  })}

                  {/* Clean Regional Labels (only 5 regencies) */}
                  {DIY_REGIONS.map((region) => {
                    const isBantul = region.variant === "bantul";
                    const isKota = region.variant === "kota";
                    return (
                      <text
                        key={`lbl-${region.id}`}
                        x={region.labelX}
                        y={region.labelY}
                        textAnchor="middle"
                        fill={isBantul ? "#5c1614" : "#5a4336"}
                        fontSize={isKota ? "7.2" : isBantul ? "10" : "8.6"}
                        fontWeight={isBantul ? "800" : "700"}
                        letterSpacing={isKota ? "0.9" : "1.5"}
                        className="pointer-events-none select-none"
                      >
                        {region.label}
                      </text>
                    );
                  })}

                  {/* Subtle Indian Ocean Label in Southwest */}
                  <text
                    x="132"
                    y="302"
                    textAnchor="middle"
                    transform="rotate(24 132 302)"
                    fill="#8f7964"
                    fontSize="9"
                    fontStyle="italic"
                    fontWeight="600"
                    letterSpacing="2.4"
                    opacity="0.72"
                    className="pointer-events-none select-none"
                  >
                    SAMUDERA HINDIA
                  </text>

                  {/* Dashed connecting trail 01 -> 02 (ISI Yogyakarta) -> 03 */}
                  <path
                    d={`M${DIY_PINS.bakulanWetan.x},${DIY_PINS.bakulanWetan.y} Q244,203 ${DIY_PINS.isiYogyakarta.x},${DIY_PINS.isiYogyakarta.y} Q240,168 ${DIY_PINS.pameranUndagi.x},${DIY_PINS.pameranUndagi.y}`}
                    fill="none"
                    stroke="#7a0400"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    opacity="0.82"
                  />

                  {/* Interactive Pins */}
                  {LOCATIONS.map((loc, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <g
                        key={loc.number}
                        transform={`translate(${loc.mapX}, ${loc.mapY})`}
                        onClick={() => setActiveIndex(idx)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`Pilih titik ${loc.number} ${loc.title}`}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setActiveIndex(idx);
                          }
                        }}
                      >
                        {isActive && (
                          <circle
                            r="16"
                            fill="#7a0400"
                            opacity="0.24"
                            className="animate-ping"
                          />
                        )}
                        <circle
                          r={isActive ? 11 : 8.5}
                          fill={isActive ? "#5c1614" : "#fffbf4"}
                          stroke={isActive ? "#fffbf4" : "#2a1812"}
                          strokeWidth="2.2"
                        />
                        <text
                          y="3.3"
                          textAnchor="middle"
                          fill={isActive ? "#fffbf4" : "#2a1812"}
                          fontSize={isActive ? "9" : "7.6"}
                          fontWeight="800"
                        >
                          {loc.number}
                        </text>
                      </g>
                    );
                  })}
                </motion.g>
              </svg>

              {/* Compact Minimal Map Legend */}
              <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] bg-[#fffbf4]/85 px-4 py-2 text-[10px] font-semibold text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#7a0400] bg-[#d8b8ae]" />
                  <span>
                    {isEn ? "Bantul Regency (Production Hub)" : "Kab. Bantul (Pusat Produksi)"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#5a4336] bg-[#dbc8b2]" />
                  <span>{isEn ? "Yogyakarta City" : "Kota Yogyakarta"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#6e5849] bg-[#e7dccb]" />
                  <span>{isEn ? "Other DIY Regencies" : "Kabupaten Lain di DIY"}</span>
                </span>
              </div>
            </div>

            {/* 3 Numbered Selector Buttons */}
            <div
              className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              role="tablist"
              aria-label="Pilih titik lokasi Kenanga Batik"
            >
              {LOCATIONS.map((loc, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={loc.number}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(idx)}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] px-3.5 py-2.5 text-left transition-all ${
                      isActive
                        ? "border-[var(--bg-origin-panel)] bg-[var(--bg-origin-panel)] text-[var(--text-on-dark)] shadow-sm"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <span
                      className={`text-[11px] font-extrabold ${
                        isActive ? "text-[#e5d8c8]" : "text-[var(--text-muted)]"
                      }`}
                    >
                      {loc.number}
                    </span>
                    <span className="truncate text-xs font-bold sm:text-[13px]">
                      {loc.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: High-Contrast Dark Maroon Story Panel */}
          <div className="flex flex-col justify-between bg-[var(--bg-origin-panel)] p-6 text-[var(--text-on-dark)] sm:p-8 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/15 pb-3 text-[11px] font-bold uppercase tracking-[0.16em]">
              <span className="text-[var(--text-on-dark)]/75">
                {isEn ? "Region Story" : "Cerita Wilayah"}
              </span>
              <span className="text-[#e5d8c8]">
                {activeLocation.number} / 03
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeLocation.number}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="my-6 flex flex-1 flex-col justify-between gap-5"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e5d8c8]">
                    {isEn
                      ? activeLocation.number === "01"
                        ? "RT 07 • Production Hub Since 2024"
                        : activeLocation.number === "02"
                          ? "Sewon, Bantul • Outreach & PISN 2026 Partner"
                          : "Exhibition Footprint • Nov 25–30, 2026"
                      : activeLocation.eyebrow}
                  </p>
                  <h3 className="mt-2 font-serif text-3xl font-bold leading-tight text-[#fffbf4] sm:text-4xl">
                    {activeLocation.title}
                  </h3>
                  <div
                    className="mt-3 h-0.5 w-12 bg-white/40"
                    aria-hidden="true"
                  />
                  <p className="mt-4 text-sm leading-relaxed text-[var(--text-on-dark)]/85">
                    {isEn
                      ? activeLocation.number === "01"
                        ? "The production heart of Kenanga Batik in RT 07 Bakulan Wetan, Patalan, Jetis, Bantul. Starting from 12 batik craft outreach sessions led by ISI Yogyakarta in early 2024 and growing with local women artisans."
                        : activeLocation.number === "02"
                          ? "Our academic partner in Sewon, Bantul that initiated the 12 batik craft outreach sessions in early 2024 through the PISN 2026 grant (Kemdiktisaintek) for batik cap–tie-dye innovation and modern design development."
                          : "The physical exhibition stage where Kenanga Batik collections met visitors in Yogyakarta on November 25–30, 2026 — now preserved so anyone can explore it anytime inside the 3D virtual space."
                      : activeLocation.description}
                  </p>
                </div>

                {/* Authentic Location Photo Preview */}
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/20">
                  <Image
                    src={activeLocation.imageUrl}
                    alt={activeLocation.imageAlt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 1024px) 90vw, 420px"
                    className="object-cover"
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Contextual Micro-CTA */}
            <div className="border-t border-white/15 pt-4">
              {activeLocation.ctaType === "external" ? (
                <a
                  href={activeLocation.ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <span>
                    {isEn ? "Open in Google Maps" : activeLocation.ctaLabel}
                  </span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href={activeLocation.ctaHref}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-bold text-[#fffbf4] transition-colors hover:bg-white/20"
                >
                  <span>
                    {isEn
                      ? activeLocation.ctaType === "scrollDown"
                        ? "View PISN 2026 Journey"
                        : "Explore 3D Exhibition"
                      : activeLocation.ctaLabel}
                  </span>
                  {activeLocation.ctaType === "scrollDown" ? (
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  )}
                </Link>
              )}
            </div>
          </div>
        </ScrollReveal>

        {/* Sejarah & Perjalanan PISN 2026 Timeline Block (GSAP Scroll-Scrubbed) */}
        <div id="sejarah-pisn" ref={timelineRef} className="mt-14 scroll-mt-20 space-y-8 sm:mt-20">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {isEn ? "Original Timeline • 2024 – 2026" : "Linimasa Asli • 2024 – 2026"}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold leading-tight text-[var(--text-primary)] sm:text-3xl lg:text-[2.25rem]">
                {isEn ? "History & PISN 2026 Journey" : "Sejarah & Perjalanan PISN 2026"}
              </h3>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
              {isEn
                ? "From community workshops in RT 07 Bakulan Wetan with ISI Yogyakarta to the Nusantara Art Innovation Program grant (Kemdiktisaintek)."
                : "Dari penyuluhan warga RT 07 Bakulan Wetan bersama ISI Yogyakarta hingga pendanaan Program Inovasi Seni Nusantara (Kemdiktisaintek)."}
            </p>
          </div>

          {/* Official PISN 2026 Banner Card with Parallax */}
          <div className="overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[#1e2c3a] shadow-[0_18px_46px_-22px_rgba(34,20,16,0.45)]">
            <div className="relative aspect-[16/8] w-full overflow-hidden">
              <Image
                data-jejak-parallax
                src="/images/produksi/pisn-2026-banner.jpg"
                alt="Spanduk resmi Program Inovasi Seni Nusantara (PISN) 2026 UMKM Kenanga Batik"
                fill
                sizes="(max-width: 1024px) 94vw, 1200px"
                className="object-cover will-change-transform"
              />
            </div>
            <div className="flex flex-col justify-between gap-2 border-t border-white/15 bg-[var(--bg-dark-section)] px-5 py-3.5 text-xs text-[#f6efe4] sm:flex-row sm:items-center">
              <span className="font-bold text-[#fffbf4]">
                Program Inovasi Seni Nusantara (PISN) &bull; Mei&ndash;November 2026
              </span>
              <span className="text-[11px] text-[#f6efe4]/80">
                Kemdiktisaintek &bull; ISI Yogyakarta &bull; Diktisaintek Berdampak &bull; Kab. Bantul
              </span>
            </div>
          </div>

          {/* Scroll-Scrubbed Progress Line */}
          <div className="hidden h-1 w-full overflow-hidden rounded-full bg-[var(--border-subtle)] md:block">
            <div
              data-timeline-line
              className="h-full w-full bg-[var(--brand-primary)] will-change-transform"
            />
          </div>

          {/* 3 Milestone Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {HISTORY_MILESTONES.map((item, idx) => (
              <article
                key={item.period}
                data-milestone-card
                className="flex flex-col rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[0_4px_0_rgba(42,24,18,0.1)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_24px_-12px_rgba(42,24,18,0.2)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-black text-[var(--brand-primary)]">
                    0{idx + 1}
                  </span>
                  <span className="rounded-full bg-[var(--bg-elevated)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    {isEn
                      ? idx === 0
                        ? "Early 2024"
                        : idx === 1
                          ? "May – Nov 2026"
                          : "Nov 25 – 30, 2026"
                      : item.period}
                  </span>
                </div>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brand-accent)]">
                  {isEn
                    ? idx === 0
                      ? "ISI Yogyakarta Outreach"
                      : idx === 1
                        ? "Funded by Kemdiktisaintek"
                        : "Physical Exhibition Stage"
                    : item.badge}
                </p>
                <h4 className="mt-1 font-serif text-xl font-bold leading-snug text-[var(--text-primary)]">
                  {isEn
                    ? idx === 0
                      ? "12 First Sessions in RT 07 Bakulan Wetan"
                      : idx === 1
                        ? "Nusantara Art Innovation Program (PISN) 2026"
                        : "Pameran Undagi Yogyakarta Showcase"
                    : item.title}
                </h4>
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-muted)] sm:text-[13px]">
                  {isEn
                    ? idx === 0
                      ? "A 2-month batik craft outreach program (12 sessions) from ISI Yogyakarta in Bakulan Wetan, mentored by Dr. Arif Suharson, M.Sn. Enthusiastic participation by RT 07 residents gave birth to Kenanga Batik."
                      : idx === 1
                        ? "A follow-up grant approved by the Ministry of Higher Education, Science, and Technology to optimize copper & handmade paper stamp batik, tie-dye, and modern design innovation with Dr. Sugeng Wardoyo, M.Sn, Dr. Arif Suharson, M.Sn, and Riza Septriani Dewi, M.Des."
                        : "The culmination of Bakulan Wetan artisans' work presented directly to the public at Pameran Undagi and now preserved as a Virtual 3D Exhibition to explore anytime."
                    : item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

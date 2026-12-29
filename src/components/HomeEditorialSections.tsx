"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Calendar,
  MapPin,
  Users,
} from "lucide-react";
import type { CatalogProduct } from "@/lib/types";
import BatikScrollRibbon from "./BatikScrollRibbon";
import GawanganBatikShowcase from "./GawanganBatikShowcase";
import HomeAccordionShowcase from "./HomeAccordionShowcase";
import HomeQuickEstimator from "./HomeQuickEstimator";

gsap.registerPlugin(ScrollTrigger);

const EXHIBITION_GALLERY = [
  {
    src: "/images/pameran/booth-utama-undagi.jpg",
    alt: "Booth utama asli Kenanga Batik di Pameran Undagi 2026",
    label: "Booth Utama",
    caption: "Tata letak booth asli Kenanga Batik pada Pameran Undagi 2026",
  },
  {
    src: "/images/pameran/display-motif-merak.jpg",
    alt: "Display motif Merak Kenanga, Naga, dan Parang di Pameran Undagi",
    label: "Rak Koleksi Kain",
    caption: "Deretan kain motif Merak Kenanga, Naga, dan Parang siap inspeksi",
  },
  {
    src: "/images/pameran/interaksi-pengrajin.jpg",
    alt: "Pengrajin Bakulan Wetan menyambut pengunjung pameran",
    label: "Pengrajin & Tamu",
    caption: "Kehangatan ibu-ibu pengrajin Bakulan Wetan menyambut pengunjung",
  },
] as const;

interface HomeEditorialSectionsProps {
  products: CatalogProduct[];
  onInspectProduct: (product: CatalogProduct) => void;
}

export default function HomeEditorialSections({
  products,
  onInspectProduct,
}: HomeEditorialSectionsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const exhibitSectionRef = useRef<HTMLElement>(null);
  const prefersReduced = Boolean(useReducedMotion());
  const [activeExhibitIdx, setActiveExhibitIdx] = useState(0);
  const activeExhibit = EXHIBITION_GALLERY[activeExhibitIdx];

  // Repeatable 3-layer scroll parallax for Pameran Undagi section
  const { scrollYProgress: exhibitProgress } = useScroll({
    target: exhibitSectionRef,
    offset: ["start end", "end start"],
  });
  const smoothExhibitProgress = useSpring(exhibitProgress, {
    stiffness: 75,
    damping: 22,
    mass: 0.65,
  });

  // Layer 2: Counter-parallax between left text & right folio frame
  const leftParallaxY = useTransform(smoothExhibitProgress, [0, 1], [-18, 18]);
  const rightParallaxY = useTransform(smoothExhibitProgress, [0, 1], [32, -32]);
  // Layer 3: Inner photo dolly-parallax + gentle thumbnail float
  const innerPhotoY = useTransform(smoothExhibitProgress, [0, 1], ["-6%", "6%"]);
  const innerPhotoScale = useTransform(smoothExhibitProgress, [0, 1], [1.12, 1.01]);
  const thumbsParallaxY = useTransform(smoothExhibitProgress, [0, 1], [10, -8]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Gentle inner media parallax for video & featured photos
        root.querySelectorAll<HTMLElement>("[data-parallax-media]").forEach((el) => {
          const shift = Number(el.dataset.parallaxShift ?? "8");
          gsap.fromTo(
            el,
            { yPercent: -shift, scale: 1.1 },
            {
              yPercent: shift,
              scale: 1.02,
              ease: "none",
              scrollTrigger: {
                trigger: el.parentElement ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.7,
              },
            }
          );
        });

        // Floating counter-parallax offset cards
        root.querySelectorAll<HTMLElement>("[data-parallax-float]").forEach((el) => {
          const dist = Number(el.dataset.parallaxDist ?? "28");
          gsap.fromTo(
            el,
            { y: dist },
            {
              y: -dist,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("section") ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.65,
              },
            }
          );
        });

        // Clean fade-up reveals
        root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.fromTo(
            el,
            { y: 26, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: el,
                start: "top 84%",
                once: true,
              },
            }
          );
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <div ref={rootRef}>
      {/* Band 2: Cerita Pengrajin & Video Proses Membatik (sebelum Koleksi) */}
      <section
        className="bg-[var(--bg-surface)] py-16 sm:py-24"
        aria-labelledby="cerita-beranda-heading"
      >
        <div className="mx-auto max-w-[1540px] px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left: Portrait Artisan Video + Counter-Parallax Photo */}
            <div
              data-reveal
              className="relative mx-auto w-full max-w-[460px] lg:col-span-5 lg:max-w-none"
            >
              <div className="relative aspect-[4/4.8] w-[86%] overflow-hidden rounded-3xl border-[1.5px] border-[var(--border-strong)]/25 bg-[#221410] shadow-[0_26px_60px_-20px_rgba(34,20,16,0.36)]">
                <video
                  data-parallax-media
                  data-parallax-shift="6"
                  src="/videos/proses-membatik.mp4"
                  poster="/images/produksi/nyanting-gunungan-bambu.jpg"
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-label="Video dokumentasi proses pewarnaan kain batik oleh ibu-ibu pengrajin Bakulan Wetan"
                  className="h-full w-full object-cover will-change-transform"
                />
                <div className="pointer-events-none absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#221410]/80 px-3 py-1 text-[11px] font-semibold text-[#fffbf4] backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#fffbf4]" />
                  <span>Dokumentasi Asli Bakulan Wetan</span>
                </div>
              </div>

              {/* Floating Secondary Authentic Photo with Counter-Parallax */}
              <div
                data-parallax-float
                data-parallax-dist="26"
                className="group absolute -bottom-6 right-0 w-[48%] overflow-hidden rounded-2xl border-[3px] border-[#fffbf4] bg-[#221410] shadow-[0_20px_42px_-12px_rgba(34,20,16,0.42)] will-change-transform sm:-bottom-8"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src="/images/produksi/gotong-royong-bakulan.jpg"
                    alt="Ibu-ibu pengrajin Kenanga Batik bekerja gotong royong"
                    fill
                    sizes="(max-width: 1024px) 42vw, 240px"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>
              </div>
            </div>

            {/* Right: Concise Brand Story */}
            <div data-reveal className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-accent)]">
                Tentang Kenanga Batik &bull; Bakulan Wetan, Bantul
              </p>
              <h2
                id="cerita-beranda-heading"
                className="mt-2 font-serif text-3xl font-bold leading-[1.12] text-[var(--text-primary)] sm:text-4xl lg:text-[3rem]"
              >
                Setiap Garis Malam, Lahir dari Tangan Ibu-Ibu Desa
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                Berawal awal <strong>2024</strong> dari program penyuluhan seni
                kriya batik <strong>ISI Yogyakarta</strong> selama 2 bulan (12
                pertemuan) bersama warga <strong>RT 07 Bakulan Wetan</strong>{" "}
                yang dibimbing <strong>Dr. Arif Suharson, M.Sn</strong>.
                Semangat ibu-ibu desa melahirkan <strong>Kenanga Batik</strong>{" "}
                yang menjual kain per ukuran panjang (2 m, 2,25 m, 2,5 m &amp;
                custom).
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
                Pada <strong>Mei&ndash;November 2026</strong>, program berlanjut
                melalui pendanaan{" "}
                <strong>PISN (Program Inovasi Seni Nusantara)</strong>{" "}
                Kemdiktisaintek bersama tim dosen{" "}
                <strong>Dr. Sugeng Wardoyo, M.Sn</strong>,{" "}
                <strong>Dr. Arif Suharson, M.Sn</strong>, dan{" "}
                <strong>Riza Septriani Dewi, M.Des</strong> &mdash; resmi
                terdaftar <strong>NIB</strong> &amp; <strong>HKI</strong>.
              </p>

              {/* 3 Compact Editorial Stats */}
              <div className="mt-7 grid max-w-xl grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-5">
                <div>
                  <p className="font-display text-2xl font-black text-[var(--brand-primary)] sm:text-3xl">
                    2024
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    Awal ISI Yogyakarta
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl font-black text-[var(--brand-primary)] sm:text-3xl">
                    12&times;
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    Pertemuan Awal
                  </p>
                </div>
                <div>
                  <p className="font-display text-2xl font-black text-[var(--brand-primary)] sm:text-3xl">
                    2026
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    Didanai PISN
                  </p>
                </div>
              </div>

              {/* Compact PISN 2026 Institutional Credibility Banner */}
              <div className="group mt-6 max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-strong)]/45 hover:shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center">
                  <div className="relative aspect-[16/8] w-full shrink-0 overflow-hidden bg-[#1e2d3d] sm:w-52">
                    <Image
                      src="/images/produksi/pisn-2026-banner.jpg"
                      alt="Spanduk Program Inovasi Seni Nusantara (PISN) 2026 UMKM Kenanga Batik"
                      fill
                      sizes="(max-width: 640px) 92vw, 210px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--brand-accent)]">
                      Kemdiktisaintek &bull; ISI Yogyakarta &bull; Kab. Bantul
                    </p>
                    <p className="mt-1 text-xs font-bold leading-snug text-[var(--text-primary)]">
                      Program Inovasi Seni Nusantara (PISN) 2026
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Optimalisasi teknologi tepat guna batik cap (tembaga &amp;
                      cap kertas buatan sendiri), tie-dye, dan inovasi desain
                      modern (Mei&ndash;November 2026).
                    </p>
                  </div>
                </div>
              </div>

              {/* Minimal Owner Attribution Strip */}
              <div className="mt-5 flex items-center gap-3">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)]/30 bg-[#e6dac8] shadow-sm">
                  <Image
                    src="/images/produksi/pemilik-kenanga-batik.jpg"
                    alt="Sigit Prasetyo Wibowo"
                    fill
                    sizes="44px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Sigit Prasetyo Wibowo
                  </p>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    Pemilik UMKM Kenanga Batik &bull; RT 07 Bakulan Wetan
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/pengrajin"
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--bg-nav)] px-5 py-2.5 text-sm font-bold text-[#fffbf4] transition-colors hover:bg-[#7a0400]"
                >
                  <Users className="h-4 w-4 text-[#fffbf4]" aria-hidden="true" />
                  <span>Baca Kisah Pengrajin</span>
                </Link>
                <Link
                  href="/jejak"
                  className="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <MapPin className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                  <span>Telusuri Jejak Lokasi</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kinetic Chevron Scroll Transition #1 (< < < moving LEFT on scroll) */}
      <BatikScrollRibbon
        direction="left"
        batikImage="/images/produk/sekar-jagad.jpg"
        ariaLabel="Transisi batik menuju koleksi pilihan"
        className="bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)]"
      />

      {/* Band 3: Upgraded Expanding Accordion Showcase (6 Standout Motifs + Lookbook Curtains) */}
      <HomeAccordionShowcase
        products={products}
        onInspectProduct={onInspectProduct}
      />

      {/* Band 3.5: Interactive 3D Javanese Wooden Gawangan (8 Authentic Draped Cloths + 2D Fallback) */}
      <GawanganBatikShowcase
        products={products}
        onInspectProduct={onInspectProduct}
      />

      {/* Kinetic Chevron Scroll Transition #2 (> > > moving RIGHT on scroll) */}
      <BatikScrollRibbon
        direction="right"
        batikImage="/images/produk/parang-klasik.jpg"
        ariaLabel="Transisi batik menuju Pameran Undagi"
        className="bg-[var(--bg-surface)]"
      />

      {/* Band 4: Minimalist Museum Exhibition Folio with 3-Layer Scroll Parallax */}
      <section
        ref={exhibitSectionRef}
        className="relative overflow-hidden border-b border-white/10 bg-[var(--bg-dark-section)] py-20 text-[var(--text-on-dark)] sm:py-28"
        aria-labelledby="pameran-teaser-heading"
      >
        {/* Layer 1: Faint Seamless Left-to-Right Marquee in Plain Espresso Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 select-none overflow-hidden"
        >
          <div className="undagi-backdrop-marquee">
            {[0, 1].map((half) => (
              <div key={half} className="flex shrink-0 items-center">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="pr-[10vw] whitespace-nowrap font-display text-[15vw] font-black uppercase leading-none tracking-[0.06em] text-[#d4a563]/[0.045]"
                  >
                    UNDAGI
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-10 xl:px-12">
          {/* Thin Editorial Curation Bar */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#d4a563]/20 pb-4">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#d4a563]">
              <span
                aria-hidden="true"
                className="h-[1.5px] w-6 bg-[#d4a563]"
              />
              <span>Arsip Pameran Fisik &rarr; Ruang 3D</span>
            </p>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#dfd2c0]/75">
              <Calendar className="h-3.5 w-3.5 text-[#d4a563]" aria-hidden="true" />
              <span>25&ndash;30 November 2026 &bull; Yogyakarta</span>
            </p>
          </div>

          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Layer 2A: Minimal Left Column with Gentle Counter-Parallax */}
            <motion.div
              style={prefersReduced ? undefined : { y: leftParallaxY }}
              className="will-change-transform lg:col-span-5"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d4a563]/85">
                Pameran Undagi 2026
              </p>
              <h2
                id="pameran-teaser-heading"
                className="mt-2.5 font-serif text-3xl font-bold leading-[1.1] tracking-tight text-[#fffbf4] sm:text-4xl lg:text-[3.15rem]"
              >
                Kunjungi Booth Kami dalam{" "}
                <span className="italic text-[#e2ba7c]">Ruang 3D Virtual</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#f4eadb]/80 sm:text-[15px]">
                Jelajahi replika 3D booth asli Kenanga Batik dan inspeksi detail
                kain langsung dari layar Anda.
              </p>

              {/* Single Minimal Meta Line */}
              <p className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#d4a563]/18 pt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4a563]/90">
                <span>360&deg; Interaktif</span>
                <span aria-hidden="true" className="text-[#d4a563]/45">&bull;</span>
                <span>Zoom 2,5&times;</span>
                <span aria-hidden="true" className="text-[#d4a563]/45">&bull;</span>
                <span>Mode 2D</span>
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/pameran-3d"
                  className="group inline-flex items-center gap-2 rounded-xl bg-[#d4a563] px-5 py-3 text-sm font-bold text-[#1c100c] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.6)] transition-colors hover:bg-[#e3bc7d]"
                >
                  <Box className="h-4 w-4 text-[#1c100c]" aria-hidden="true" />
                  <span>Masuk Pameran 3D Virtual</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/pengrajin#galeri-dokumentasi"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4a563]/35 px-4 py-3 text-sm font-semibold text-[#f4eadb] transition-colors hover:border-[#d4a563] hover:text-[#fffbf4]"
                >
                  <span>Arsip Foto</span>
                </Link>
              </div>
            </motion.div>

            {/* Layer 2B: Unified Museum Folio Frame with Opposite Counter-Parallax */}
            <motion.div
              style={prefersReduced ? undefined : { y: rightParallaxY }}
              className="will-change-transform lg:col-span-7"
            >
              <div className="rounded-2xl border border-[#d4a563]/25 bg-[#170c09] p-2.5 shadow-[0_24px_56px_-20px_rgba(0,0,0,0.55)] sm:p-3.5">
                {/* Layer 3A: Inner Photo Dolly-Parallax (Zero Overlays / Zero Color Filters) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#120906]">
                  <motion.div
                    style={
                      prefersReduced
                        ? undefined
                        : { y: innerPhotoY, scale: innerPhotoScale }
                    }
                    className="absolute inset-0 will-change-transform"
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeExhibit.src}
                        initial={{ opacity: 0.25 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0.25 }}
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="absolute inset-0"
                      >
                        <Image
                          src={activeExhibit.src}
                          alt={activeExhibit.alt}
                          fill
                          sizes="(max-width: 1024px) 92vw, 720px"
                          className="object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>
                  </motion.div>
                </div>

                {/* Caption & Quick Link Bar */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a563]/15 px-1 pb-3">
                  <div className="flex min-w-0 items-baseline gap-2.5">
                    <span className="shrink-0 font-display text-xs font-bold tracking-wider text-[#d4a563]">
                      {String(activeExhibitIdx + 1).padStart(2, "0")} /{" "}
                      {String(EXHIBITION_GALLERY.length).padStart(2, "0")}
                    </span>
                    <p className="truncate text-xs text-[#f4eadb]/85 sm:whitespace-normal">
                      {activeExhibit.caption}
                    </p>
                  </div>
                  <Link
                    href="/pameran-3d"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#d4a563] transition-colors hover:text-[#f3cfa0]"
                  >
                    <span>Buka Ruang 3D</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {/* Layer 3B: Gently Floating 3 Thumbnail Selectors */}
                <motion.div
                  style={prefersReduced ? undefined : { y: thumbsParallaxY }}
                  className="mt-3 grid grid-cols-3 gap-2 will-change-transform sm:gap-2.5"
                  role="group"
                  aria-label="Pilih dokumentasi Pameran Undagi"
                >
                  {EXHIBITION_GALLERY.map((item, idx) => {
                    const isActive = idx === activeExhibitIdx;
                    return (
                      <button
                        key={item.src}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setActiveExhibitIdx(idx)}
                        className={`group cursor-pointer overflow-hidden rounded-lg border text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a563] ${
                          isActive
                            ? "border-[#d4a563] bg-[#221410] ring-1 ring-[#d4a563]/60"
                            : "border-white/10 bg-[#1c0f0c] opacity-70 hover:border-[#d4a563]/40 hover:opacity-100"
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden">
                          <Image
                            src={item.src}
                            alt={item.label}
                            fill
                            sizes="(max-width: 1024px) 28vw, 210px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <p
                          className={`truncate px-2 py-1.5 text-[10px] font-semibold tracking-wide sm:px-2.5 sm:text-[11px] ${
                            isActive ? "text-[#f3cfa0]" : "text-[#dfd2c0]/80"
                          }`}
                        >
                          {item.label}
                        </p>
                      </button>
                    );
                  })}
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Band 5: Compact Quick Estimator → WhatsApp */}
      <HomeQuickEstimator />
    </div>
  );
}

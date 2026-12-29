"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Check, Search } from "lucide-react";
import HeroBatikTurntable, {
  AUTO_ROTATE_MS,
  TURNTABLE_MOTIFS,
} from "./HeroBatikTurntable";
import { computeCoverLoupeStyle } from "@/lib/loupe";
import { useLanguage } from "./LanguageProvider";

gsap.registerPlugin(ScrollTrigger);

const HERO_LOUPE_SIZE = 112;
const HERO_LOUPE_ZOOM = 2.5;

interface HeroSectionProps {
  onOpenZoom?: (slug: string) => void;
}

export default function HeroSection({ onOpenZoom }: HeroSectionProps) {
  const { lang, dict } = useLanguage();
  const sectionRef = useRef<HTMLElement>(null);
  const wheelLayerRef = useRef<HTMLDivElement>(null);
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const previewImgRef = useRef<HTMLImageElement>(null);
  const [step, setStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReduced = useReducedMotion();
  const [loupe, setLoupe] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 50,
    y: 50,
  });
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [imgNatural, setImgNatural] = useState({ width: 0, height: 0 });

  const activeIndex =
    ((step % TURNTABLE_MOTIFS.length) + TURNTABLE_MOTIFS.length) %
    TURNTABLE_MOTIFS.length;
  const activeMotif = TURNTABLE_MOTIFS[activeIndex];

  useEffect(() => {
    const box = previewBoxRef.current;
    if (!box) return;

    const updateBoxSize = () => {
      const rect = box.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPreviewSize({ width: rect.width, height: rect.height });
      }
    };

    updateBoxSize();
    const observer = new ResizeObserver(updateBoxSize);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const img = previewImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgNatural({ width: img.naturalWidth, height: img.naturalHeight });
    } else {
      setImgNatural({ width: 0, height: 0 });
    }
  }, [activeMotif.slug]);

  useEffect(() => {
    if (isPaused || prefersReduced) return;
    const timer = window.setInterval(() => {
      setStep((prev) => prev + 1);
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReduced]);

  useEffect(() => {
    const section = sectionRef.current;
    const wheelLayer = wheelLayerRef.current;
    if (!section || !wheelLayer) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.to(wheelLayer, {
            y: -36,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }
      );
    }, sectionRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  function handleLoupeMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setPreviewSize((prev) =>
        prev.width === rect.width && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height }
      );
    }
    const img = previewImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgNatural((prev) =>
        prev.width === img.naturalWidth && prev.height === img.naturalHeight
          ? prev
          : { width: img.naturalWidth, height: img.naturalHeight }
      );
    }
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setLoupe({
      active: true,
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  }

  const heroLoupeStyle = computeCoverLoupeStyle({
    containerWidth: previewSize.width,
    containerHeight: previewSize.height,
    naturalWidth: imgNatural.width,
    naturalHeight: imgNatural.height,
    cursorXPercent: loupe.x,
    cursorYPercent: loupe.y,
    lensSize: HERO_LOUPE_SIZE,
    zoom: HERO_LOUPE_ZOOM,
  });

  return (
    <section
      ref={sectionRef}
      id="top"
      className="hero-kraft-bg relative flex w-full flex-1 flex-col justify-center overflow-hidden lg:flex-row lg:items-center"
      aria-label="Beranda Kenanga Batik"
    >
      <div className="pointer-events-none relative z-20 mx-auto w-full max-w-[1720px] px-4 pb-8 pt-6 sm:px-8 lg:px-10 lg:py-10 xl:px-12 xl:py-12 2xl:px-14">
        <div className="pointer-events-auto lg:max-w-[560px] xl:max-w-[650px] 2xl:max-w-[730px]">
          <div className="text-center lg:text-left">
            <h1 className="font-display text-[2.85rem] font-black uppercase leading-[0.88] tracking-[-0.03em] text-[var(--text-primary)] sm:text-[4.5rem] lg:text-[5rem] xl:text-[5.85rem]">
              Kenanga
              <br />
              Batik
            </h1>

            <p className="mt-2.5 font-serif text-sm font-semibold tracking-[0.1em] text-[var(--text-primary)]/90 sm:text-xl lg:mt-3 lg:tracking-[0.06em] xl:text-[1.55rem]">
              {dict.hero.subtitle.toUpperCase()}
            </p>

            <p className="mx-auto mt-2 max-w-[340px] text-[13px] leading-relaxed text-[var(--text-muted)] sm:max-w-[520px] sm:text-sm lg:mx-0 lg:mt-2.5">
              {dict.hero.desc}{" "}
              <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]/85">
                <Check
                  className="h-3.5 w-3.5 text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                {dict.hero.descLegal}
              </span>
            </p>
          </div>

          {/* Primary CTA Row */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3 lg:mt-5 lg:justify-start">
            <Link
              href="/koleksi"
              className="group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--brand-primary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-on-dark)] shadow-[0_3px_0_rgba(42,24,18,0.28)] transition-all hover:brightness-110 active:translate-y-0.5 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <span>{dict.hero.ctaKoleksi}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 sm:h-4 sm:w-4"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/custom"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] shadow-[0_2px_0_rgba(42,24,18,0.14)] transition-colors hover:bg-[var(--bg-elevated)] sm:px-5 sm:text-sm"
            >
              <span className="sm:hidden">{lang === "en" ? "Custom Quote" : "Hitung Custom"}</span>
              <span className="hidden sm:inline">{dict.hero.ctaCustom}</span>
            </Link>
          </div>

          {/* Mobile & Tablet Rotating Semicircle Batik Stage (Above the Fold) */}
          <div className="mt-4 lg:hidden">
            <HeroBatikTurntable
              variant="mobile"
              step={step}
              onStepChange={setStep}
              onPauseChange={setIsPaused}
              onOpenZoom={onOpenZoom}
            />
          </div>

          {/* 2 Symmetrical Tactile Preview Cards */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:mt-7">
            {/* Card 1: Meja Inspeksi Motif synced live with turntable active motif */}
            <div className="flex min-w-0 flex-col rounded-xl border border-[#8e7d6b]/70 bg-[#fffbf4] p-2.5 shadow-[0_6px_18px_rgba(42,24,18,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_-10px_rgba(42,24,18,0.16)] sm:p-3.5">
              <div className="mb-2 sm:mb-2.5">
                <h2 className="truncate text-[11px] font-extrabold uppercase tracking-[0.03em] text-[var(--text-primary)] sm:text-sm">
                  <span className="sm:hidden">{lang === "en" ? "Motif Loupe" : "Meja Inspeksi"}</span>
                  <span className="hidden sm:inline">{dict.hero.loupeLabel}</span>
                </h2>
                <p className="truncate text-[11px] font-medium text-[var(--text-muted)] sm:text-xs">
                  {lang === "en" ? "2.5×" : "2,5×"} &bull; {activeMotif.name}
                </p>
              </div>

              <div
                ref={previewBoxRef}
                onMouseMove={handleLoupeMove}
                onMouseEnter={(event) => {
                  setIsPaused(true);
                  handleLoupeMove(event);
                }}
                onMouseLeave={() => {
                  setIsPaused(false);
                  setLoupe((prev) => ({ ...prev, active: false }));
                }}
                onClick={() => onOpenZoom?.(activeMotif.slug)}
                className="relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#221410] sm:aspect-[16/10] sm:rounded-xl"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMotif.slug}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                    className="absolute inset-0"
                  >
                    <Image
                      ref={previewImgRef}
                      src={activeMotif.imageUrl}
                      alt={activeMotif.alt}
                      fill
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 44vw, 340px"
                      className="object-cover object-center"
                      onLoad={(event) => {
                        const target = event.currentTarget;
                        if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                          setImgNatural({
                            width: target.naturalWidth,
                            height: target.naturalHeight,
                          });
                        }
                      }}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Touch cue on mobile */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-[#221410]/75 px-2 py-0.5 text-[10px] font-semibold text-[#fffbf4] backdrop-blur-sm lg:hidden"
                >
                  <Search className="h-2.5 w-2.5 text-[#fffbf4]" />
                  <span>{lang === "en" ? "Tap Zoom" : "Ketuk Zoom"}</span>
                </span>

                {/* Desktop hover cue (hides cleanly when glass loupe is active) */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-2.5 top-2.5 z-10 hidden items-center gap-1 rounded-full bg-[#221410]/75 px-2.5 py-1 text-[10px] font-semibold text-[#fffbf4] backdrop-blur-sm transition-opacity duration-200 lg:inline-flex ${
                    loupe.active ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <Search className="h-2.5 w-2.5 text-[#fffbf4]" />
                  <span>{dict.hero.loupeHint}</span>
                </span>

                {/* Refined optical glass loupe (desktop hover only — true 2.5x cover magnification) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute z-10 hidden -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-[#fffbf4]/95 shadow-[0_12px_28px_rgba(0,0,0,0.45)] ring-1 ring-[#221410]/35 transition-opacity duration-150 lg:block ${
                    loupe.active ? "opacity-100" : "opacity-0"
                  }`}
                  style={{
                    width: `${HERO_LOUPE_SIZE}px`,
                    height: `${HERO_LOUPE_SIZE}px`,
                    left: `${loupe.x}%`,
                    top: `${loupe.y}%`,
                    backgroundImage: `url('${activeMotif.imageUrl}')`,
                    backgroundRepeat: "no-repeat",
                    backgroundSize: heroLoupeStyle.backgroundSize,
                    backgroundPosition: heroLoupeStyle.backgroundPosition,
                  }}
                >
                  {/* Delicate optical glass reflection sheen */}
                  <span
                    className="absolute inset-0 rounded-full"
                    style={{
                      background:
                        "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 48%, rgba(20,10,8,0.18) 100%)",
                    }}
                  />
                  {/* Fine center precision crosshair */}
                  <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-[#fffbf4]/80" />
                  <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-[#fffbf4]/80" />
                  {/* Crisp magnification badge */}
                  <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#221410]/85 px-1.5 py-0.5 text-[9px] font-bold leading-none text-[#fffbf4]">
                    2,5&times;
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenZoom?.(activeMotif.slug);
                  }}
                  className="absolute bottom-2 left-2 z-10 inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition-colors hover:bg-[var(--bg-elevated)] sm:bottom-2.5 sm:left-2.5 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <span className="sm:hidden">{lang === "en" ? "Zoom 2.5×" : "Zoom 2,5×"}</span>
                  <span className="hidden sm:inline">{dict.hero.loupeBtn}</span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Card 2: Pameran 3D Undagi */}
            <div className="group/card flex min-w-0 flex-col rounded-xl border border-[#8e7d6b]/70 bg-[#fffbf4] p-2.5 shadow-[0_6px_18px_rgba(42,24,18,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_-10px_rgba(42,24,18,0.16)] sm:p-3.5">
              <div className="mb-2 sm:mb-2.5">
                <h2 className="truncate text-[11px] font-extrabold uppercase tracking-[0.03em] text-[var(--text-primary)] sm:text-sm">
                  <span className="sm:hidden">{lang === "en" ? "3D Exhibit" : "Pameran 3D"}</span>
                  <span className="hidden sm:inline">{dict.hero.exhibitLabel}</span>
                </h2>
                <p className="truncate text-[11px] font-medium text-[var(--text-muted)] sm:text-xs">
                  {dict.hero.exhibitSub}
                </p>
              </div>

              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] sm:aspect-[16/10] sm:rounded-xl">
                <Image
                  src="/images/pameran/booth-utama-undagi.jpg"
                  alt={dict.hero.exhibitLabel}
                  fill
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 44vw, 300px"
                  className="object-cover transition-transform duration-500 ease-out group-hover/card:scale-105"
                />

                <Link
                  href="/pameran-3d"
                  className="group absolute bottom-2 left-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition-colors hover:bg-[var(--bg-elevated)] sm:bottom-2.5 sm:left-2.5 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <span className="sm:hidden">{lang === "en" ? "3D Space" : "Ruang 3D"}</span>
                  <span className="hidden sm:inline">{dict.hero.exhibitBtn}</span>
                  <ArrowRight
                    className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Turntable wrapped for subtle scroll-exit parallax */}
      <div
        ref={wheelLayerRef}
        className="pointer-events-none absolute inset-0 z-30 hidden will-change-transform lg:block"
      >
        <HeroBatikTurntable
          variant="desktop"
          step={step}
          onStepChange={setStep}
          onPauseChange={setIsPaused}
          onOpenZoom={onOpenZoom}
        />
      </div>
    </section>
  );
}

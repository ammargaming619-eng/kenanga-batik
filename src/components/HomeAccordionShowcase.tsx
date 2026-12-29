"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, Layers, ZoomIn } from "lucide-react";
import { formatRupiah } from "@/lib/pricing";
import { getLocalizedCategory, getLocalizedProduct } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import type { CatalogProduct } from "@/lib/types";
import ScrollReveal from "./ScrollReveal";

const SHOWCASE_SLUGS = [
  "merak-kenanga",
  "parang",
  "sekar-jagad",
  "kawung-emas-bantul",
  "daun-kenanga-hijau",
  "ceplok-marun-keraton",
] as const;

const LOOKBOOK_MODELS: Record<
  string,
  { imageUrl: string; label: string; labelEn: string; objectPosition?: string }
> = {
  "merak-kenanga": {
    imageUrl: "/images/lookbook/merak-kenanga-model.jpg",
    label: "Inspirasi Kebaya / Dress",
    labelEn: "Kebaya / Dress Idea",
    objectPosition: "object-top",
  },
  parang: {
    imageUrl: "/images/lookbook/parang-model.jpg",
    label: "Inspirasi Kemeja Pria",
    labelEn: "Men's Shirt Idea",
    objectPosition: "object-top",
  },
  "sekar-jagad": {
    imageUrl: "/images/lookbook/sekar-jagad-tas.jpg",
    label: "Inspirasi Tas Tote Batik",
    labelEn: "Batik Tote Bag Idea",
    objectPosition: "object-center",
  },
  "kawung-emas-bantul": {
    imageUrl: "/images/lookbook/kawung-emas-taplak.jpg",
    label: "Inspirasi Taplak / Table Runner",
    labelEn: "Table Runner Idea",
    objectPosition: "object-center",
  },
  "daun-kenanga-hijau": {
    imageUrl: "/images/lookbook/daun-kenanga-bantal.jpg",
    label: "Inspirasi Sarung Bantal Sofa",
    labelEn: "Sofa Cushion Idea",
    objectPosition: "object-center",
  },
  "ceplok-marun-keraton": {
    imageUrl: "/images/lookbook/ceplok-marun-model.jpg",
    label: "Inspirasi Busana Formal",
    labelEn: "Formal Attire Idea",
    objectPosition: "object-top",
  },
};

const JOGLO_CLIP =
  "polygon(50% 0px, calc(50% + 26px) 18px, calc(100% - 14px) 28px, 100% 48px, 100% 100%, 0% 100%, 0% 48px, 14px 28px, calc(50% - 26px) 18px)";

function getCompactTitle(name: string): string {
  const words = name.split(" ");
  return words.length > 2 ? words.slice(0, 2).join(" ") : name;
}

const FAN_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

function MustakaFinial({ active }: { active: boolean }) {
  return (
    <svg
      width="22"
      height="16"
      viewBox="0 0 22 16"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none mx-auto transition-transform duration-300 group-hover:scale-110"
    >
      <path
        d="M11 0.8L15.4 6.6L11 11.4L6.6 6.6L11 0.8Z"
        fill={active ? "#7a0400" : "#8c7668"}
        className="transition-colors duration-300"
      />
      <path
        d="M4.5 13.8H17.5"
        stroke={active ? "#7a0400" : "#8c7668"}
        strokeWidth="1.4"
        strokeLinecap="round"
        className="transition-colors duration-300"
      />
      <circle cx="11" cy="6.4" r="1.35" fill="#faf3e8" />
    </svg>
  );
}

interface JogloCurtainLayersProps {
  product: CatalogProduct;
  lookbook?: { imageUrl: string; label: string; labelEn: string; objectPosition?: string };
  isActive: boolean;
  showRawFabric: boolean;
  openFraction: number;
  smoothScroll: MotionValue<number>;
  prefersReduced: boolean;
  priority?: boolean;
  sizes: string;
  curtainSizes: string;
  draggable?: boolean;
  shadowClassLeft: string;
  shadowClassRight: string;
  children?: ReactNode;
}

function JogloCurtainLayers({
  product,
  lookbook,
  isActive,
  showRawFabric,
  openFraction,
  smoothScroll,
  prefersReduced,
  priority = false,
  sizes,
  curtainSizes,
  draggable,
  shadowClassLeft,
  shadowClassRight,
  children,
}: JogloCurtainLayersProps) {
  const targetOpen = isActive ? openFraction : 0;
  const panelSpring = useSpring(targetOpen, {
    stiffness: 90,
    damping: 22,
    mass: 0.8,
  });

  useEffect(() => {
    if (prefersReduced) {
      panelSpring.jump(targetOpen);
    } else {
      panelSpring.set(targetOpen);
    }
  }, [panelSpring, prefersReduced, targetOpen]);

  const effectiveOpen = useTransform<number, number>(
    [panelSpring, smoothScroll],
    ([p, s]) => p * (prefersReduced ? 1 : s)
  );

  const leftX = useTransform(effectiveOpen, (v) => `${-v * 100}%`);
  const rightX = useTransform(effectiveOpen, (v) => `${v * 100}%`);
  const curtainOpacity = useTransform(effectiveOpen, [0.92, 1.04], [1, 0]);
  const modelScale = useTransform(effectiveOpen, [0, 1], [1.06, 1]);
  const overlayOpacity = useTransform(effectiveOpen, [0.22, 0.72], [0, 1]);
  const overlayPointerEvents = useTransform(effectiveOpen, (v) =>
    v > 0.35 ? "auto" : "none"
  );

  const showModelBehind = Boolean(lookbook) && isActive && !showRawFabric;

  return (
    <>
      {/* Back Stage Layer: Lookbook Model OR Full Unfiltered Batik Fabric */}
      <motion.div
        style={{ scale: showModelBehind ? modelScale : 1 }}
        className="relative h-full w-full will-change-transform"
      >
        {showModelBehind && lookbook ? (
          <Image
            src={lookbook.imageUrl}
            alt={`Inspirasi kreasi kain ${product.name} — ${lookbook.label}`}
            fill
            priority={priority}
            draggable={draggable}
            sizes={sizes}
            className={`object-cover ${
              lookbook.objectPosition ?? "object-top"
            } transition-transform duration-700 ease-out group-hover:scale-[1.02]`}
          />
        ) : (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            draggable={draggable}
            sizes={sizes}
            className="object-cover"
          />
        )}
      </motion.div>

      {/* Front Left Parting Authentic Batik Curtain (pixel-seamless object-center split) */}
      <motion.div
        aria-hidden="true"
        style={{ x: leftX, opacity: curtainOpacity }}
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 overflow-hidden will-change-transform ${
          isActive ? shadowClassLeft : ""
        }`}
      >
        <div className="relative h-full w-[200%]">
          <Image
            src={product.imageUrl}
            alt=""
            fill
            draggable={draggable}
            sizes={curtainSizes}
            className="object-cover object-center"
          />
        </div>
      </motion.div>

      {/* Front Right Parting Authentic Batik Curtain (pixel-seamless object-center split) */}
      <motion.div
        aria-hidden="true"
        style={{ x: rightX, opacity: curtainOpacity }}
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-1/2 overflow-hidden will-change-transform ${
          isActive ? shadowClassRight : ""
        }`}
      >
        <div className="relative -left-full h-full w-[200%]">
          <Image
            src={product.imageUrl}
            alt=""
            fill
            draggable={draggable}
            sizes={curtainSizes}
            className="object-cover object-center"
          />
        </div>
      </motion.div>

      {/* Active Overlay Controls (fade in cleanly as the curtains part) */}
      {isActive && children && (
        <motion.div
          style={{
            opacity: overlayOpacity,
            pointerEvents: overlayPointerEvents,
          }}
          className="absolute inset-0 z-20"
        >
          {children}
        </motion.div>
      )}
    </>
  );
}

interface HomeAccordionShowcaseProps {
  products: CatalogProduct[];
  onInspectProduct: (product: CatalogProduct) => void;
}

export default function HomeAccordionShowcase({
  products,
  onInspectProduct,
}: HomeAccordionShowcaseProps) {
  const { lang, dict } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showRawFabric, setShowRawFabric] = useState(false);
  const prefersReduced = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement>(null);
  const panelsStageRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: panelsStageRef,
    offset: ["start 88%", "start 42%"],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 68,
    damping: 20,
    mass: 0.85,
  });

  const manualOpenSpring = useSpring(0, {
    stiffness: 82,
    damping: 20,
    mass: 0.85,
  });

  const triggerManualOpen = () => {
    if (prefersReduced) {
      manualOpenSpring.jump(1);
    } else {
      manualOpenSpring.set(1);
    }
  };

  useEffect(() => {
    const el = panelsStageRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top <= window.innerHeight * 0.48) {
      manualOpenSpring.jump(1);
    }
  }, [manualOpenSpring]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (latest <= 0.01) {
      const el = panelsStageRef.current;
      if (el && el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        manualOpenSpring.set(0);
      }
    }
  });

  const curtainReveal = useTransform<number, number>(
    [smoothScroll, manualOpenSpring],
    ([s, m]) => (prefersReduced ? 1 : Math.min(1, Math.max(s, m)))
  );

  const items = useMemo(() => {
    return SHOWCASE_SLUGS.map((slug) =>
      products.find((item) => item.slug === slug)
    ).filter((item): item is CatalogProduct => Boolean(item));
  }, [products]);

  if (items.length === 0) return null;

  const activeItem = items[activeIndex] ?? items[0];
  const activeLookbook = LOOKBOOK_MODELS[activeItem.slug];

  const selectIndex = (idx: number) => {
    triggerManualOpen();
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      setShowRawFabric(false);
    }
  };

  const handlePrev = () => {
    triggerManualOpen();
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    setShowRawFabric(false);
  };

  const handleNext = () => {
    triggerManualOpen();
    setActiveIndex((prev) => (prev + 1) % items.length);
    setShowRawFabric(false);
  };

  const handleFanDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -36 || info.velocity.x < -300) {
      handleNext();
    } else if (info.offset.x > 36 || info.velocity.x > 300) {
      handlePrev();
    }
  };

  return (
    <section
      ref={sectionRef}
      className="border-y border-[var(--border-subtle)]/75 bg-[var(--bg-elevated)] bg-mori-weave py-16 sm:py-22"
      aria-labelledby="showcase-heading"
    >
      <div className="mx-auto max-w-[1540px] px-5 sm:px-8 lg:px-10 xl:px-12">
        {/* Editorial 2-Column Header */}
        <ScrollReveal className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {dict.lookbook.eyebrow}
            </p>
            <h2
              id="showcase-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-[1.12] text-[var(--text-primary)] sm:text-4xl lg:text-[2.9rem]"
            >
              {dict.lookbook.titleLead}{" "}
              <em className="font-serif italic font-semibold text-[var(--brand-primary)]">
                {dict.lookbook.titleItalic}
              </em>
            </h2>
          </div>

          <div className="flex flex-col items-start gap-3.5 lg:max-w-md lg:items-end lg:text-right">
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              <span className="lg:hidden">{dict.lookbook.descMobile}</span>
              <span className="hidden lg:inline">{dict.lookbook.descDesktop}</span>
            </p>
            <Link
              href="/koleksi"
              className="group inline-flex w-fit items-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-2.5 text-sm font-bold text-[#fffbf4] shadow-[0_6px_18px_-6px_rgba(122,4,0,0.45)] transition-all hover:brightness-110"
            >
              <span>
                {dict.lookbook.viewAllPrefix} {products.length} {dict.lookbook.viewAllSuffix}
              </span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </ScrollReveal>

        {/* Curtain Panels Wrapper — scroll trigger attached directly to the curtains */}
        <div ref={panelsStageRef}>
        {/* Desktop: 6-Panel Joglo Pendopo Theater Curtains → Lookbook Models */}
        <div
          className="mt-11 hidden h-[515px] items-stretch gap-3 lg:flex xl:h-[550px] xl:gap-3.5"
          role="list"
          aria-label="Galeri interaktif 6 motif pilihan dengan tirai gorden dan ilustrasi pemakaian"
        >
          {items.map((product, idx) => {
            const isActive = idx === activeIndex;
            const lookbook = LOOKBOOK_MODELS[product.slug];
            const showingModel = isActive && !showRawFabric && Boolean(lookbook);

            return (
              <article
                key={product.slug}
                role="listitem"
                tabIndex={0}
                onMouseEnter={() => selectIndex(idx)}
                onFocus={() => selectIndex(idx)}
                onClick={() => selectIndex(idx)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectIndex(idx);
                  }
                }}
                aria-current={isActive ? "true" : undefined}
                className={`group flex min-w-0 cursor-pointer flex-col outline-none transition-[flex-grow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive ? "flex-[3.55]" : "flex-[0.96]"
                }`}
              >
                {/* Top Finial & Double-Mat Joglo Frame */}
                <div
                  className={`relative flex min-h-0 flex-1 flex-col pt-3 transition-all duration-500 ${
                    isActive
                      ? "drop-shadow-[0_22px_36px_rgba(34,20,16,0.34)]"
                      : "drop-shadow-[0_14px_24px_rgba(34,20,16,0.22)] group-hover:-translate-y-1 group-hover:drop-shadow-[0_18px_28px_rgba(34,20,16,0.28)]"
                  }`}
                >
                  <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
                    <MustakaFinial active={isActive} />
                  </div>

                  {/* Outer Architectural Border */}
                  <div
                    style={{ clipPath: JOGLO_CLIP }}
                    className={`relative flex min-h-0 flex-1 flex-col transition-colors duration-300 ${
                      isActive
                        ? "bg-[#7a0400] p-[3px]"
                        : "bg-[#5c3926]/70 p-[2px] group-hover:bg-[#7a0400]/85"
                    }`}
                  >
                    {/* Bright Ivory Gallery Mat */}
                    <div
                      style={{ clipPath: JOGLO_CLIP }}
                      className="relative flex min-h-0 flex-1 flex-col bg-[#fffcf7] p-[4px]"
                    >
                      {/* Inner Hairline */}
                      <div
                        style={{ clipPath: JOGLO_CLIP }}
                        className={`relative flex min-h-0 flex-1 flex-col transition-colors duration-300 ${
                          isActive
                            ? "bg-[#7a0400]/45 p-[1.5px]"
                            : "bg-[#2a1812]/35 p-[1px]"
                        }`}
                      >
                        {/* Clipped Theater Stage */}
                        <div
                          style={{ clipPath: JOGLO_CLIP }}
                          className="relative h-full w-full overflow-hidden bg-[#f3e9d8]"
                        >
                          <JogloCurtainLayers
                            product={product}
                            lookbook={lookbook}
                            isActive={isActive}
                            showRawFabric={showRawFabric}
                            openFraction={1.08}
                            smoothScroll={curtainReveal}
                            prefersReduced={prefersReduced}
                            priority={idx === 0}
                            sizes="(max-width: 1280px) 48vw, 600px"
                            curtainSizes="(max-width: 1280px) 24vw, 320px"
                            shadowClassLeft="shadow-[10px_0_24px_rgba(22,11,8,0.42)]"
                            shadowClassRight="shadow-[-10px_0_24px_rgba(22,11,8,0.42)]"
                          >
                            <div className="flex h-full flex-col justify-between px-5 pb-4 pt-13">
                              {/* Top Action Bar */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-[#221410]/82 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.09em] text-[#fffbf4] shadow-sm backdrop-blur-sm">
                                  <span>0{idx + 1}</span>
                                  <span className="opacity-45">&bull;</span>
                                  <span>{getLocalizedCategory(product.category, lang)}</span>
                                  <span className="opacity-45">&bull;</span>
                                  <span className="text-[#dfd2c0]">
                                    {showingModel
                                      ? dict.lookbook.badgeLookbook
                                      : product.stockStatus}
                                  </span>
                                </div>

                                {lookbook && (
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setShowRawFabric((prev) => !prev);
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2a1812]/20 bg-[#fffbf4]/95 px-3 py-1 text-[11px] font-bold text-[#221410] shadow-md backdrop-blur-sm transition-colors hover:bg-[#f4e8d6]"
                                  >
                                    {showingModel ? (
                                      <>
                                        <Layers
                                          className="h-3 w-3 text-[#7a0400]"
                                          aria-hidden="true"
                                        />
                                        <span>{dict.lookbook.viewRaw}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Eye
                                          className="h-3 w-3 text-[#7a0400]"
                                          aria-hidden="true"
                                        />
                                        <span>{dict.lookbook.viewLookbook}</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>

                              {/* Compact dark espresso glass bar at bottom */}
                              <div className="mt-auto flex items-center justify-between gap-4 rounded-xl border border-white/15 bg-[#221410]/88 px-5 py-3.5 text-[#fffbf4] shadow-xl backdrop-blur-md">
                                <div className="min-w-0">
                                  <h3 className="truncate font-serif text-xl font-bold leading-tight text-[#fffbf4] xl:text-2xl">
                                    {product.name}
                                  </h3>
                                  <p className="mt-0.5 line-clamp-1 text-xs text-[#dfd2c0]">
                                    {showingModel && lookbook
                                      ? `${lang === "en" ? lookbook.labelEn : lookbook.label} — ${dict.lookbook.inspirationSuffix}`
                                      : getLocalizedProduct(product, lang).description}
                                  </p>
                                  <p className="mt-1 text-[11px] font-medium text-[#dfd2c0]/80">
                                    {dict.lookbook.sheetNote}
                                  </p>
                                </div>

                                <div className="flex shrink-0 flex-col items-end gap-2">
                                  <p className="whitespace-nowrap font-display text-xl font-black tracking-tight text-[#fffbf4] xl:text-2xl">
                                    {formatRupiah(product.price)}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      onInspectProduct(product);
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#fffbf4] px-3.5 py-1.5 text-xs font-bold text-[#221410] shadow-sm transition-colors hover:bg-[#f4e8d6]"
                                  >
                                    <ZoomIn
                                      className="h-3.5 w-3.5 text-[#7a0400]"
                                      aria-hidden="true"
                                    />
                                    <span>{dict.lookbook.inspectShort}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </JogloCurtainLayers>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clean Editorial Museum Label BELOW the Uniform Baseline */}
                <div
                  className={`mt-3.5 border-t-2 pt-2.5 transition-colors duration-300 ${
                    isActive
                      ? "border-[#7a0400]"
                      : "border-[#c4ad8f] group-hover:border-[#7a0400]/65"
                  }`}
                >
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span
                      className={`shrink-0 text-[11px] font-bold tabular-nums transition-colors duration-300 ${
                        isActive ? "text-[#7a0400]" : "text-[#8c7668]"
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <span className="truncate font-serif text-[15px] font-bold leading-snug text-[#221410]">
                      {isActive ? product.name : getCompactTitle(product.name)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate pl-5 text-[11px] font-medium text-[#6b5548]">
                    {getLocalizedCategory(product.category, lang)}{" "}
                    &middot; {Math.round(product.price / 1000)}{lang === "en" ? "k" : "rb"}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Mobile & Tablet: Kipas Kartu Joglo (Swipeable Fan + Scroll-Scrubbed Parting Batik Curtains) */}
        <div className="mt-7 lg:hidden">
          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={handleFanDragEnd}
            className="relative -mx-5 flex h-[400px] touch-pan-y select-none items-center justify-center overflow-hidden px-5 sm:-mx-8 sm:h-[455px] sm:px-8"
            aria-label="Kipas kartu motif pilihan Kenanga Batik — geser kiri atau kanan"
          >
            {items.map((product, idx) => {
              const total = items.length;
              let rel = idx - activeIndex;
              if (rel > Math.floor(total / 2)) rel -= total;
              if (rel < -Math.floor(total / 2)) rel += total;

              const isActive = rel === 0;
              const isNeighbor = Math.abs(rel) === 1;
              const lookbook = LOOKBOOK_MODELS[product.slug];
              const showingModel =
                isActive && !showRawFabric && Boolean(lookbook);

              const animateState = isActive
                ? {
                    x: "0%",
                    y: 0,
                    rotate: 0,
                    scale: 1,
                    opacity: 1,
                    zIndex: 30,
                  }
                : isNeighbor
                ? {
                    x: `${rel * 74}%`,
                    y: 22,
                    rotate: rel * 7.5,
                    scale: 0.87,
                    opacity: 0.92,
                    zIndex: 20,
                  }
                : {
                    x: rel > 0 ? "135%" : "-135%",
                    y: 44,
                    rotate: rel > 0 ? 14 : -14,
                    scale: 0.76,
                    opacity: 0,
                    zIndex: 10,
                  };

              return (
                <motion.article
                  key={product.slug}
                  initial={false}
                  animate={animateState}
                  transition={prefersReduced ? { duration: 0 } : FAN_SPRING}
                  onClick={() => {
                    if (isNeighbor) {
                      selectIndex(idx);
                    } else if (isActive) {
                      if (curtainReveal.get() < 0.85) {
                        triggerManualOpen();
                      } else {
                        onInspectProduct(product);
                      }
                    }
                  }}
                  style={{
                    pointerEvents: isActive || isNeighbor ? "auto" : "none",
                  }}
                  className={`group absolute h-[380px] w-[264px] sm:h-[430px] sm:w-[304px] ${
                    isActive
                      ? "cursor-zoom-in"
                      : isNeighbor
                      ? "cursor-pointer"
                      : ""
                  }`}
                >
                  <div
                    className={`relative flex h-full w-full flex-col pt-3 transition-shadow duration-300 ${
                      isActive
                        ? "drop-shadow-[0_22px_36px_rgba(34,20,16,0.34)]"
                        : "drop-shadow-[0_14px_24px_rgba(34,20,16,0.22)]"
                    }`}
                  >
                    <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
                      <MustakaFinial active={isActive} />
                    </div>

                    <div
                      style={{ clipPath: JOGLO_CLIP }}
                      className={`relative flex min-h-0 flex-1 flex-col transition-colors duration-300 ${
                        isActive
                          ? "bg-[#7a0400] p-[3px]"
                          : "bg-[#5c3926]/70 p-[2px]"
                      }`}
                    >
                      <div
                        style={{ clipPath: JOGLO_CLIP }}
                        className="relative flex min-h-0 flex-1 flex-col bg-[#fffcf7] p-[4px]"
                      >
                        <div
                          style={{ clipPath: JOGLO_CLIP }}
                          className={`relative flex min-h-0 flex-1 flex-col transition-colors duration-300 ${
                            isActive
                              ? "bg-[#7a0400]/45 p-[1.5px]"
                              : "bg-[#2a1812]/35 p-[1px]"
                          }`}
                        >
                          <div
                            style={{ clipPath: JOGLO_CLIP }}
                            className="relative h-full w-full overflow-hidden bg-[#f3e9d8]"
                          >
                            <JogloCurtainLayers
                              product={product}
                              lookbook={lookbook}
                              isActive={isActive}
                              showRawFabric={showRawFabric}
                              openFraction={1.08}
                              smoothScroll={curtainReveal}
                              prefersReduced={prefersReduced}
                              draggable={false}
                              sizes="(max-width: 640px) 264px, 304px"
                              curtainSizes="264px"
                              shadowClassLeft="shadow-[8px_0_18px_rgba(22,11,8,0.4)]"
                              shadowClassRight="shadow-[-8px_0_18px_rgba(22,11,8,0.4)]"
                            >
                              <div className="flex h-full flex-col items-center justify-end gap-2 px-3 pb-3.5 pt-8">
                                {/* Bottom-stacked Mode Pill: Model | Kain Asli (keeps model's face 100% unobstructed) */}
                                <div className="mx-auto inline-flex items-center rounded-full border border-white/25 bg-[#221410]/82 p-0.5 text-[10px] font-bold shadow-sm backdrop-blur-sm">
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      triggerManualOpen();
                                      setShowRawFabric(false);
                                    }}
                                    className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                                      showingModel
                                        ? "bg-[#fffbf4] text-[#221410]"
                                        : "text-[#dfd2c0]"
                                    }`}
                                  >
                                    {dict.lookbook.tabLookbook}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      triggerManualOpen();
                                      setShowRawFabric(true);
                                    }}
                                    className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                                      !showingModel
                                        ? "bg-[#fffbf4] text-[#221410]"
                                        : "text-[#dfd2c0]"
                                    }`}
                                  >
                                    {dict.lookbook.tabRaw}
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    onInspectProduct(product);
                                  }}
                                  className="mx-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2a1812]/15 bg-[#fffbf4]/96 px-4 py-2 text-xs font-bold text-[#221410] shadow-lg backdrop-blur-sm transition-transform active:scale-95"
                                >
                                  <ZoomIn
                                    className="h-3.5 w-3.5 text-[#7a0400]"
                                    aria-hidden="true"
                                  />
                                  <span>{dict.lookbook.inspectMobile}</span>
                                </button>
                              </div>
                            </JogloCurtainLayers>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>

          {/* Clean Editorial Caption Below the Fan Stage (Zero Truncated Titles) */}
          <div className="mt-4 min-h-[118px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeItem.slug}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{
                  duration: prefersReduced ? 0 : 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7a0400]">
                      0{activeIndex + 1} &bull; {getLocalizedCategory(activeItem.category, lang)} &bull;{" "}
                      {lang === "en" && activeItem.stockStatus === "Custom Ukuran"
                        ? "Custom Length"
                        : activeItem.stockStatus}
                    </p>
                    <h3 className="mt-0.5 font-serif text-[1.45rem] font-bold leading-snug text-[#221410] sm:text-2xl">
                      {activeItem.name}
                    </h3>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="whitespace-nowrap font-display text-xl font-black tracking-tight text-[#7a0400]">
                      {formatRupiah(activeItem.price)}
                    </p>
                    <p className="text-[11px] font-medium text-[#6b5548]">
                      {dict.lookbook.perSheet}
                    </p>
                  </div>
                </div>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5f4a3e]">
                  {activeLookbook && !showRawFabric
                    ? `${lang === "en" ? activeLookbook.labelEn : activeLookbook.label} — ${getLocalizedProduct(activeItem, lang).description}`
                    : getLocalizedProduct(activeItem, lang).description}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#6b5548]">
                  {dict.lookbook.badgeLookbook} &bull; {dict.lookbook.sheetNote}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Tactile Prev / Progress Pills / Next Controls */}
          <div className="mt-4 flex items-center justify-between border-t border-[#c4ad8f] pt-3.5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={dict.lookbook.prevAria}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#2a1812]/20 bg-[#fffbf4] text-[#221410] shadow-sm transition-colors hover:border-[#7a0400]/50 hover:text-[#7a0400] active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Pilih motif pilihan"
              >
                {items.map((product, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={product.slug}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Tampilkan motif ${product.name}`}
                      onClick={() => selectIndex(idx)}
                      className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-7 bg-[#7a0400]"
                          : "w-2 bg-[#2a1812]/25 hover:bg-[#7a0400]/55"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="ml-1 text-[11px] font-bold tabular-nums text-[#6b5548]">
                0{activeIndex + 1}/0{items.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Motif berikutnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#2a1812]/20 bg-[#fffbf4] text-[#221410] shadow-sm transition-colors hover:border-[#7a0400]/50 hover:text-[#7a0400] active:scale-95"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import { Layers, MapPin, ShieldCheck, Users } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface StoryDeckCard {
  id: string;
  step: string;
  title: string;
  caption: string;
  mediaUrl: string;
  batikTrimUrl: string;
  alt: string;
  isVideo?: boolean;
  posterUrl?: string;
}

const STORY_DECK_CARDS: readonly StoryDeckCard[] = [
  {
    id: "nyanting",
    step: "01",
    title: "Pola & Nyanting",
    caption:
      "Goresan malam panas menggunakan canting tembaga di sanggar RT 07 Bakulan Wetan.",
    mediaUrl: "/images/produksi/nyanting-gunungan-bambu.jpg",
    batikTrimUrl: "/images/produk/merak-kenanga.jpg",
    alt: "Pengrajin menorehkan malam panas pada motif gunungan dan bambu",
  },
  {
    id: "gotong-royong",
    step: "02",
    title: "Gotong Royong",
    caption:
      "100% dikerjakan bersama ibu-ibu warga Bakulan Wetan sejak penyuluhan ISI Yogyakarta 2024.",
    mediaUrl: "/images/produksi/gotong-royong-bakulan.jpg",
    batikTrimUrl: "/images/produk/sekar-jagad.jpg",
    alt: "Ibu-ibu pengrajin Kenanga Batik bekerja gotong royong",
  },
  {
    id: "pewarnaan",
    step: "03",
    title: "Pewarnaan Asli",
    caption:
      "Video asli proses pencelupan warna kain lembaran Kenanga Batik di Bakulan Wetan, Bantul.",
    mediaUrl: "/videos/proses-membatik.mp4",
    posterUrl: "/images/produksi/nyanting-gunungan-bambu.jpg",
    batikTrimUrl: "/images/produk/parang-klasik.jpg",
    alt: "Video dokumentasi proses pewarnaan kain batik oleh pengrajin Bakulan Wetan",
    isVideo: true,
  },
  {
    id: "cap",
    step: "04",
    title: "Cap Tembaga & Kertas",
    caption:
      "Memakai cap tembaga dan cap kertas buatan sendiri agar motif lebih variatif dan terjangkau.",
    mediaUrl: "/images/produksi/proses-batik-cap.jpg",
    batikTrimUrl: "/images/produk/kawung-emas-bantul.jpg",
    alt: "Persiapan wajan malam, cap tembaga, dan cap kertas buatan sendiri",
  },
  {
    id: "pisn",
    step: "05",
    title: "PISN 2026 • HKI",
    caption:
      "Pengembangan inovasi desain bersama ISI Yogyakarta & Kemdiktisaintek — resmi NIB & HKI.",
    mediaUrl: "/images/produksi/pisn-2026-banner.jpg",
    batikTrimUrl: "/images/produk/daun-kenanga-hijau.jpg",
    alt: "Spanduk Program Inovasi Seni Nusantara PISN 2026 Kenanga Batik",
  },
];

type ViewportTier = "mobile" | "tablet" | "desktop";

const FAN_CONFIG: Record<
  ViewportTier,
  { x: number[]; y: number[]; rotate: number[]; stackedRotate: number[] }
> = {
  desktop: {
    x: [-340, -174, 0, 174, 340],
    y: [28, 7, -4, 7, 28],
    rotate: [-11, -5.5, 0, 5.5, 11],
    stackedRotate: [-4, 2, 0, -2, 4],
  },
  tablet: {
    x: [-210, -108, 0, 108, 210],
    y: [22, 6, -3, 6, 22],
    rotate: [-10, -5, 0, 5, 10],
    stackedRotate: [-3, 2, 0, -2, 3],
  },
  mobile: {
    x: [-96, -50, 0, 50, 96],
    y: [18, 5, -4, 5, 18],
    rotate: [-11, -5.5, 0, 5.5, 11],
    stackedRotate: [-3, 1.5, 0, -1.5, 3],
  },
};

export default function HomeStoryCardDeck() {
  const { dict } = useLanguage();
  const stageRef = useRef<HTMLDivElement>(null);
  const prefersReduced = Boolean(useReducedMotion());
  const isInView = useInView(stageRef, { once: false, amount: 0.28 });

  const [tier, setTier] = useState<ViewportTier>("desktop");
  const [activeIdx, setActiveIdx] = useState(2);
  const [manualStack, setManualStack] = useState(false);
  const [isFanned, setIsFanned] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const desktopMql = window.matchMedia("(min-width: 1024px)");
    const tabletMql = window.matchMedia("(min-width: 640px)");

    const syncTier = () => {
      if (desktopMql.matches) {
        setTier("desktop");
      } else if (tabletMql.matches) {
        setTier("tablet");
      } else {
        setTier("mobile");
      }
    };

    syncTier();
    desktopMql.addEventListener("change", syncTier);
    tabletMql.addEventListener("change", syncTier);
    return () => {
      desktopMql.removeEventListener("change", syncTier);
      tabletMql.removeEventListener("change", syncTier);
    };
  }, []);

  useEffect(() => {
    if (prefersReduced) {
      setIsFanned(!manualStack);
      return;
    }

    if (manualStack) {
      setIsFanned(false);
      return;
    }

    if (!isInView) {
      setIsFanned(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setIsFanned(true);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [isInView, manualStack, prefersReduced]);

  const fan = FAN_CONFIG[tier];
  const localizedCards = STORY_DECK_CARDS.map((card, i) => ({
    ...card,
    title: dict.storyDeck.cards[i]?.title ?? card.title,
    caption: dict.storyDeck.cards[i]?.caption ?? card.caption,
  }));
  const activeCard = localizedCards[activeIdx] ?? localizedCards[2];

  return (
    <section
      className="relative overflow-x-clip bg-[var(--bg-surface)] py-16 sm:py-24"
      aria-labelledby="cerita-beranda-heading"
    >
      {/* Subtle warm ambient radial spotlight behind the fanned deck */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[420px] -translate-y-1/2"
        style={{
          background:
            "radial-gradient(ellipse 52% 65% at 50% 52%, rgba(200, 138, 59, 0.14) 0%, rgba(122, 4, 0, 0.04) 48%, transparent 74%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-10 xl:px-12">
        {/* Centered Editorial Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-accent)]">
            {dict.storyDeck.eyebrow}
          </p>
          <h2
            id="cerita-beranda-heading"
            className="mt-2 font-serif text-3xl font-bold leading-[1.1] text-[var(--text-primary)] sm:text-4xl lg:text-[3.1rem]"
          >
            {dict.storyDeck.titleLead}{" "}
            <em className="font-serif italic font-semibold text-[var(--brand-primary)]">
              {dict.storyDeck.titleItalic}
            </em>
          </h2>
        </div>

        {/* Interactive Stacked → Fanned 5-Card Arc Stage */}
        <div
          ref={stageRef}
          onMouseLeave={() => setActiveIdx(2)}
          className="relative mx-auto mt-10 flex h-[288px] w-full max-w-[1020px] items-center justify-center sm:mt-12 sm:h-[330px] lg:h-[372px]"
        >
          {/* Floating Brand Pill #1 (Left — like video @tag) */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={
              isFanned
                ? { opacity: 1, scale: 1, y: [0, -5, 0], x: 0 }
                : { opacity: 0, scale: 0.78, y: 18, x: 24 }
            }
            transition={{
              opacity: { duration: prefersReduced ? 0 : 0.35, delay: 0.14 },
              scale: {
                type: "spring",
                stiffness: 260,
                damping: 20,
                delay: 0.14,
              },
              x: { type: "spring", stiffness: 200, damping: 22, delay: 0.14 },
              y: prefersReduced
                ? { duration: 0 }
                : {
                    duration: 3.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.4,
                  },
            }}
            className="pointer-events-none absolute left-2 -top-2 z-50 inline-flex -rotate-[7deg] items-center gap-1.5 rounded-full border border-[#f6efe4]/45 bg-[#7a0400] px-3 py-1 text-[10px] font-bold tracking-wide text-[#fffcf7] shadow-[0_10px_22px_-8px_rgba(122,4,0,0.6)] sm:left-10 sm:top-4 sm:px-3.5 sm:py-1.5 sm:text-[11px] lg:left-[88px] lg:top-6"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#e8be76]" />
            <span>{dict.storyDeck.pillLeft}</span>
          </motion.div>

          {/* Floating Brand Pill #2 (Right — like video @tag) */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={
              isFanned
                ? { opacity: 1, scale: 1, y: [0, -6, 0], x: 0 }
                : { opacity: 0, scale: 0.78, y: 18, x: -24 }
            }
            transition={{
              opacity: { duration: prefersReduced ? 0 : 0.35, delay: 0.22 },
              scale: {
                type: "spring",
                stiffness: 260,
                damping: 20,
                delay: 0.22,
              },
              x: { type: "spring", stiffness: 200, damping: 22, delay: 0.22 },
              y: prefersReduced
                ? { duration: 0 }
                : {
                    duration: 3.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.65,
                  },
            }}
            className="pointer-events-none absolute right-2 -top-1 z-50 inline-flex rotate-[6deg] items-center gap-1.5 rounded-full border border-[#c88a3b]/75 bg-[#2a1812] px-3 py-1 text-[10px] font-bold tracking-wide text-[#f6efe4] shadow-[0_10px_24px_-8px_rgba(34,20,16,0.58)] sm:right-10 sm:top-5 sm:px-3.5 sm:py-1.5 sm:text-[11px] lg:right-[84px] lg:top-7"
          >
            <ShieldCheck
              className="h-3 w-3 text-[#e8be76]"
              aria-hidden="true"
            />
            <span>{dict.storyDeck.pillRight}</span>
          </motion.div>

          {/* 5 Crafted Batik Postcard Cards */}
          {localizedCards.map((card, idx) => {
            const isActive = idx === activeIdx;
            const targetX = isFanned ? fan.x[idx] : 0;
            const targetY = isFanned
              ? isActive
                ? fan.y[idx] - 18
                : fan.y[idx]
              : Math.abs(idx - 2) * 3;
            const targetRotate = isFanned
              ? isActive
                ? 0
                : fan.rotate[idx]
              : fan.stackedRotate[idx];
            const baseZ = idx === 2 ? 25 : 20 - Math.abs(idx - 2) * 4;
            const zIndex = isFanned && isActive ? 40 : baseZ;

            return (
              <motion.button
                key={card.id}
                type="button"
                aria-label={`${card.step} ${card.title}: ${card.caption}`}
                aria-pressed={isActive}
                onMouseEnter={() => {
                  if (isFanned) setActiveIdx(idx);
                }}
                onFocus={() => setActiveIdx(idx)}
                onClick={() => {
                  if (!isFanned) {
                    setManualStack(false);
                    setIsFanned(true);
                  }
                  setActiveIdx(idx);
                }}
                initial={false}
                animate={{
                  x: targetX,
                  y: targetY,
                  rotate: targetRotate,
                  scale: isFanned && isActive ? 1.07 : 1,
                }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : {
                        type: "spring",
                        stiffness: 185,
                        damping: 22,
                        mass: 0.9,
                        delay: isFanned ? Math.abs(idx - 2) * 0.04 : 0,
                      }
                }
                style={{ zIndex }}
                className={`group absolute w-[138px] cursor-pointer overflow-hidden rounded-[20px] bg-[#fffcf7] p-1.5 text-left transition-[border-color,box-shadow] duration-300 focus:outline-none sm:w-[172px] sm:rounded-[22px] lg:w-[214px] ${
                  isFanned && isActive
                    ? "border-2 border-[#7a0400] shadow-[0_24px_48px_-14px_rgba(34,20,16,0.42)] ring-4 ring-[#c88a3b]/20"
                    : "border-[1.5px] border-[#c88a3b]/70 shadow-[0_18px_36px_-14px_rgba(34,20,16,0.3)] hover:border-[#7a0400]/80"
                }`}
              >
                {/* Media Frame (zero CSS filters on authentic batik photography/video) */}
                <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[14px] bg-[#221410] sm:rounded-[15px]">
                  {card.isVideo ? (
                    <>
                      <video
                        src={card.mediaUrl}
                        poster={card.posterUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        aria-label={card.alt}
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#221410]/82 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#fffcf7] backdrop-blur-sm">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e8be76]" />
                        <span>{dict.storyDeck.liveBadge}</span>
                      </span>
                    </>
                  ) : (
                    <Image
                      src={card.mediaUrl}
                      alt={card.alt}
                      fill
                      sizes="(max-width: 640px) 138px, (max-width: 1024px) 172px, 214px"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  )}
                </div>

                {/* Authentic Batik Fabric Selvedge Strip */}
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-[5px] w-full rounded-full border border-[#2a1812]/15"
                  style={{
                    backgroundImage: `url("${card.batikTrimUrl}")`,
                    backgroundSize: "140px auto",
                    backgroundPosition: "center",
                    backgroundRepeat: "repeat-x",
                  }}
                />

                {/* Postcard Museum Caption Footer */}
                <div className="flex items-center justify-between gap-1 px-1.5 pb-1 pt-1.5 sm:px-2 sm:py-2">
                  <div className="flex min-w-0 items-baseline gap-1.5">
                    <span
                      className={`shrink-0 font-serif text-[11px] italic font-bold tabular-nums sm:text-xs ${
                        isFanned && isActive
                          ? "text-[#7a0400]"
                          : "text-[#8c6d56]"
                      }`}
                    >
                      {card.step}
                    </span>
                    <span className="truncate font-serif text-[11px] font-bold leading-tight text-[#221410] sm:text-[13px]">
                      {card.title}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`shrink-0 text-[9px] ${
                      isFanned && isActive
                        ? "text-[#7a0400]"
                        : "text-[#c88a3b]"
                    }`}
                  >
                    &#9670;
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Active Card 1-Line Caption */}
        <div className="mx-auto mt-3 flex min-h-[38px] max-w-xl items-center justify-center px-2 text-center sm:mt-4">
          <AnimatePresence mode="wait">
            <motion.p
              key={activeCard.id}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReduced ? 0 : 0.2 }}
              className="inline-flex flex-wrap items-center justify-center gap-x-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-4 py-1.5 text-[11.5px] leading-snug text-[var(--text-primary)] shadow-xs sm:text-xs"
            >
              <span className="font-bold text-[var(--brand-primary)]">
                {activeCard.step} &bull; {activeCard.title}
              </span>
              <span className="hidden text-[var(--brand-accent)] sm:inline">
                &mdash;
              </span>
              <span className="text-[var(--text-muted)]">
                {activeCard.caption}
              </span>
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Compact Horizontal Editorial Owner Card */}
        <div className="mx-auto mt-6 flex max-w-2xl flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-4 text-center shadow-[0_14px_34px_-22px_rgba(34,20,16,0.2)] sm:mt-7 sm:flex-row sm:items-center sm:gap-6 sm:p-5 sm:text-left">
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#e6dac8] shadow-sm sm:h-[124px] sm:w-[124px]">
            <Image
              src="/images/produksi/pemilik-kenanga-batik.jpg"
              alt={dict.storyDeck.ownerName}
              fill
              sizes="(max-width: 640px) 112px, 124px"
              className="object-cover object-top"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-base font-bold uppercase tracking-[0.06em] text-[var(--text-primary)] sm:text-lg">
              {dict.storyDeck.ownerName}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)] sm:text-[14.5px] sm:leading-relaxed">
              {dict.storyDeck.summary}
            </p>
          </div>
        </div>

        {/* Balanced Dual Pill CTAs + Subtle Replay Toggle */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <Link
            href="/pengrajin"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-nav)] px-5 py-2.5 text-xs font-bold text-[#fffcf7] shadow-[0_8px_20px_-10px_rgba(34,20,16,0.5)] transition-colors hover:bg-[#7a0400] sm:text-sm"
          >
            <Users className="h-4 w-4 text-[#e8be76]" aria-hidden="true" />
            <span>{dict.storyDeck.ctaArtisans}</span>
          </Link>
          <Link
            href="/jejak"
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[var(--border-strong)]/80 bg-[#fffcf7] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] sm:text-sm"
          >
            <MapPin
              className="h-4 w-4 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            <span>{dict.storyDeck.ctaMap}</span>
          </Link>
          <button
            type="button"
            onClick={() => setManualStack((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-transparent px-3.5 py-2 text-[11px] font-bold text-[var(--text-muted)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--text-primary)]"
            aria-label={
              manualStack ? dict.storyDeck.btnFan : dict.storyDeck.btnStack
            }
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {manualStack ? dict.storyDeck.btnFan : dict.storyDeck.btnStack}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

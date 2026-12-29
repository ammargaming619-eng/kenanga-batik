"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageProvider";

interface RibbonItem {
  labelIdx: number;
  href: string;
  swatch?: string;
  italic?: boolean;
}

const RIBBON_ITEMS: readonly RibbonItem[] = [
  {
    labelIdx: 0,
    href: "/koleksi?kategori=Tulis",
    swatch: "/images/produk/sekar-jagad.jpg",
    italic: true,
  },
  { labelIdx: 1, href: "/jejak" },
  {
    labelIdx: 2,
    href: "/koleksi?kategori=Cap",
    swatch: "/images/produk/kawung-emas-bantul.jpg",
    italic: true,
  },
  { labelIdx: 3, href: "/jejak" },
  {
    labelIdx: 4,
    href: "/koleksi?kategori=Kombinasi",
    swatch: "/images/produk/merak-kenanga.jpg",
    italic: true,
  },
  { labelIdx: 5, href: "/custom" },
  {
    labelIdx: 6,
    href: "/pameran-3d",
    swatch: "/images/produk/parang-klasik.jpg",
    italic: true,
  },
  {
    labelIdx: 7,
    href: "/koleksi",
    swatch: "/images/produk/daun-kenanga-hijau.jpg",
  },
  {
    labelIdx: 8,
    href: "/pengrajin#sejarah-pisn",
    swatch: "/images/produk/ceplok-marun-keraton.jpg",
    italic: true,
  },
];

function JavaneseDiamond() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      className="shrink-0 opacity-85"
    >
      <path d="M5 0.6L9.4 5L5 9.4L0.6 5L5 0.6Z" fill="#d4a563" />
      <circle cx="5" cy="5" r="1.3" fill="#2a1812" />
    </svg>
  );
}

function TumpalTopEdge() {
  return (
    <div
      className="-mb-px w-full overflow-hidden bg-[var(--bg-canvas)]"
      aria-hidden="true"
    >
      <svg className="block h-[10px] w-full" width="100%" height="10">
        <defs>
          <pattern
            id="trust-tumpal-top"
            width="22"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <polygon points="0,10 11,1 22,10" fill="var(--bg-dark-section)" />
            <polyline
              points="0,9.5 11,1 22,9.5"
              fill="none"
              stroke="#d4a563"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="10" fill="url(#trust-tumpal-top)" />
      </svg>
    </div>
  );
}

function RibbonSequence({
  suffix,
  interactive,
  labels,
}: {
  suffix: string;
  interactive: boolean;
  labels: readonly string[];
}) {
  return (
    <div className="flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8">
      {RIBBON_ITEMS.map((item) => {
        const label = labels[item.labelIdx] ?? "";
        return (
          <div
            key={`${item.labelIdx}-${suffix}`}
            className="flex items-center gap-6 sm:gap-8"
          >
            <Link
              href={item.href}
              tabIndex={interactive ? undefined : -1}
              className="group inline-flex items-center gap-2.5 whitespace-nowrap text-[var(--text-on-dark)] transition-colors hover:text-[#f3cfa0] focus:outline-none focus-visible:underline"
            >
              {item.swatch && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.swatch}
                  alt=""
                  loading="lazy"
                  className="h-[22px] w-[22px] shrink-0 rounded-full object-cover ring-1 ring-[#d4a563]/70 transition-transform duration-200 group-hover:scale-110"
                />
              )}
              <span
                className={
                  item.italic
                    ? "font-serif text-[16px] font-semibold italic tracking-[0.02em] text-[#fffbf4] transition-colors group-hover:text-[#f3cfa0] sm:text-[17px]"
                    : "text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-on-dark)]/90 transition-colors group-hover:text-[#f3cfa0] sm:text-xs"
                }
              >
                {label}
              </span>
            </Link>
            <JavaneseDiamond />
          </div>
        );
      })}
    </div>
  );
}

export default function TrustBadges() {
  const { dict } = useLanguage();

  return (
    <div
      role="region"
      aria-label={dict.trustBadges.ariaLabel}
      className="relative w-full overflow-hidden text-[var(--text-on-dark)]"
    >
      {/* Zigzag Tumpal Top Edge (seamless transition from Hero canvas) */}
      <TumpalTopEdge />

      {/* Single-Row Opsi 1 Heritage Ribbon with Authentic Swatches */}
      <div className="relative overflow-hidden border-b border-[#d4a563]/25 bg-[var(--bg-dark-section)] py-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--bg-dark-section)] to-transparent sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--bg-dark-section)] to-transparent sm:w-24"
        />
        <div className="animate-marquee">
          <div className="flex shrink-0 items-center">
            <RibbonSequence suffix="a1" interactive labels={dict.trustBadges.items} />
            <RibbonSequence suffix="a2" interactive={false} labels={dict.trustBadges.items} />
            <RibbonSequence suffix="a3" interactive={false} labels={dict.trustBadges.items} />
          </div>
          <div aria-hidden="true" className="flex shrink-0 items-center">
            <RibbonSequence suffix="b1" interactive={false} labels={dict.trustBadges.items} />
            <RibbonSequence suffix="b2" interactive={false} labels={dict.trustBadges.items} />
            <RibbonSequence suffix="b3" interactive={false} labels={dict.trustBadges.items} />
          </div>
        </div>
      </div>
    </div>
  );
}

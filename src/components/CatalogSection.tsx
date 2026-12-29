"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { formatRupiah, getPriceDisclaimer } from "@/lib/pricing";
import type { CatalogProduct } from "@/lib/types";
import { buildProductOrderUrl } from "@/lib/whatsapp";
import {
  getLocalizedCategory,
  getLocalizedProduct,
  getLocalizedStockStatus,
} from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import type { CollectionFilter } from "./Navbar";
import ScrollReveal from "./ScrollReveal";

const FILTER_TABS: Array<{ value: CollectionFilter; label: string }> = [
  { value: "Semua", label: "Semua" },
  { value: "Tulis", label: "Batik Tulis" },
  { value: "Cap", label: "Batik Cap" },
  { value: "Kombinasi", label: "Kombinasi" },
  { value: "Custom Ukuran", label: "Custom Ukuran" },
];

interface CatalogSectionProps {
  products: CatalogProduct[];
  selectedFilter: CollectionFilter;
  onChangeFilter: (filter: CollectionFilter) => void;
  onSelectProduct: (product: CatalogProduct) => void;
}

export default function CatalogSection({
  products,
  selectedFilter,
  onChangeFilter,
  onSelectProduct,
}: CatalogSectionProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const [searchQuery, setSearchQuery] = useState("");
  const [readyOnly, setReadyOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const filterTabs: Array<{ value: CollectionFilter; label: string }> = [
    { value: "Semua", label: dict.koleksi.allTab },
    { value: "Tulis", label: "Batik Tulis" },
    { value: "Cap", label: "Batik Cap" },
    { value: "Kombinasi", label: isEn ? "Combination" : "Kombinasi" },
    { value: "Custom Ukuran", label: isEn ? "Custom Length" : "Custom Ukuran" },
  ];

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((item) => {
      if (selectedFilter === "Custom Ukuran") {
        if (item.stockStatus !== "Custom Ukuran") return false;
      } else if (selectedFilter !== "Semua" && item.category !== selectedFilter) {
        return false;
      }

      if (readyOnly && item.stockStatus !== "Ready Stock") {
        return false;
      }

      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });
  }, [products, selectedFilter, readyOnly, searchQuery]);

  const isDefaultView =
    selectedFilter === "Semua" && !readyOnly && searchQuery.trim() === "";
  const visibleProducts =
    isDefaultView && !showAll ? filteredProducts.slice(0, 8) : filteredProducts;

  return (
    <section
      id="katalog"
      className="scroll-mt-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20"
      aria-labelledby="katalog-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <ScrollReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {dict.koleksi.eyebrow}
            </p>
            <h2
              id="katalog-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.75rem]"
            >
              {dict.koleksi.title}
            </h2>
          </div>
          <p className="max-w-md border-l-2 border-[var(--brand-primary)] pl-4 text-sm leading-relaxed text-[var(--text-muted)]">
            {dict.koleksi.desc}
          </p>
        </ScrollReveal>

        {/* Filter & Search Bar */}
        <ScrollReveal
          delay={0.06}
          className="mt-8 flex flex-col gap-3 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-[0_3px_0_rgba(42,24,18,0.1)] lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Category Pills */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label={isEn ? "Filter batik motif categories" : "Filter kategori motif batik"}
          >
            {filterTabs.map((tab) => {
              const isActive = selectedFilter === tab.value;
              const count =
                tab.value === "Semua"
                  ? products.length
                  : tab.value === "Custom Ukuran"
                    ? products.filter((p) => p.stockStatus === "Custom Ukuran")
                        .length
                    : products.filter((p) => p.category === tab.value).length;

              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    onChangeFilter(tab.value);
                    if (tab.value === "Custom Ukuran") setReadyOnly(false);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    isActive
                      ? "border-[var(--border-strong)] bg-[var(--bg-nav)] text-[var(--text-on-dark)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? "bg-white/15 text-[#f6efe4]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Ready Stock Toggle */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setReadyOnly((prev) => !prev)}
              aria-pressed={readyOnly}
              className={`inline-flex cursor-pointer items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                readyOnly
                  ? "border-emerald-800 bg-emerald-800 text-[#fffbf4]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {readyOnly
                ? isEn
                  ? "✓ Ready Stock Only"
                  : "✓ Ready Stock Saja"
                : isEn
                  ? "Ready Stock Only"
                  : "Hanya Ready Stock"}
            </button>

            <div className="relative flex-1 sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={dict.koleksi.searchPlaceholder}
                aria-label={dict.koleksi.searchPlaceholder}
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pl-9 pr-8 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 focus:border-[var(--border-strong)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={isEn ? "Clear search" : "Hapus pencarian"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </ScrollReveal>

        {/* Result Grid */}
        {visibleProducts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[var(--border-strong)]/40 bg-[var(--bg-surface)] px-6 py-12 text-center">
            <p className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
              {dict.koleksi.emptyTitle}
            </p>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              {dict.koleksi.emptyDesc}
            </p>
            <button
              type="button"
              onClick={() => {
                onChangeFilter("Semua");
                setReadyOnly(false);
                setSearchQuery("");
              }}
              className="mt-4 inline-flex cursor-pointer items-center rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-[var(--text-on-dark)] hover:brightness-110"
            >
              {dict.koleksi.resetFilter}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((product) => {
              const loc = getLocalizedProduct(product, lang);
              return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_4px_0_rgba(42,24,18,0.1)] transition-transform duration-200 hover:-translate-y-1"
              >
                {/* Square Authentic HD Cloth Image (zero CSS color filters) */}
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  aria-label={`${dict.koleksi.inspectBtn} ${product.name}`}
                  className="relative aspect-square w-full cursor-zoom-in overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-left"
                >
                  <Image
                    src={product.imageUrl}
                    alt={`${product.name} (${product.category})`}
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 290px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {product.isFeatured && (
                    <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#fffbf4] shadow-sm">
                      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>{isEn ? "Featured" : "Andalan"}</span>
                    </span>
                  )}

                  <span className="absolute right-2.5 top-2.5 rounded-full border border-[var(--border-strong)]/40 bg-[var(--bg-surface)]/95 px-2.5 py-0.5 text-[10px] font-bold text-[var(--text-primary)] backdrop-blur-sm">
                    {getLocalizedCategory(product.category, lang)}
                  </span>

                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
                    <Search className="h-3 w-3 text-[var(--brand-primary)]" />
                    <span>{dict.lookbook.inspectShort}</span>
                  </span>
                </button>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-xl font-bold leading-snug text-[var(--text-primary)]">
                        {product.name}
                      </h3>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <p className="font-display text-base font-black text-[var(--brand-primary)]">
                        {formatRupiah(product.price)}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          product.stockStatus === "Ready Stock"
                            ? "bg-emerald-50 text-emerald-900"
                            : "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                        }`}
                      >
                        {getLocalizedStockStatus(product.stockStatus, lang)}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                      {loc.detailNote || loc.description}
                    </p>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.koleksi.inspectBtn}</span>
                    </button>

                    <a
                      href={buildProductOrderUrl(product, lang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-2.5 py-2 text-xs font-bold text-[var(--text-on-dark)] transition-all hover:brightness-110"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.koleksi.orderWaBtn}</span>
                    </a>
                  </div>
                </div>
              </article>
              );
            })}
          </div>
        )}

        {/* Show All / Collapse Button */}
        {isDefaultView && filteredProducts.length > 8 && (
          <div className="mt-10 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-nav)] px-6 py-3 text-sm font-bold text-[var(--text-on-dark)] shadow-[0_4px_0_rgba(42,24,18,0.25)] transition-all hover:brightness-110 active:translate-y-0.5"
            >
              {showAll ? (
                <>
                  <span>{isEn ? "Show Less" : "Tampilkan Lebih Ringkas"}</span>
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>
                    {dict.lookbook.viewAllPrefix} {filteredProducts.length} {dict.lookbook.viewAllSuffix}
                  </span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
            <p className="text-center text-xs text-[var(--text-muted)]">
              {isEn ? "Note:" : "NB:"} {getPriceDisclaimer(lang)}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

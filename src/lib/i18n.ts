import idDict from "@/locales/id.json";
import enDict from "@/locales/en.json";
import productsEn from "@/locales/products-en.json";
import type { CatalogProduct } from "./types";

export type Locale = "id" | "en";
export type Dictionary = typeof idDict;

const DICTIONARIES: Record<Locale, Dictionary> = {
  id: idDict,
  en: enDict,
};

const PRODUCT_TRANSLATIONS = productsEn as Record<
  string,
  { detailNote: string; description: string }
>;

export function getDictionary(lang: Locale): Dictionary {
  return DICTIONARIES[lang] ?? idDict;
}

export function getLocalizedProduct(
  product: CatalogProduct,
  lang: Locale
): CatalogProduct {
  if (lang !== "en") return product;
  const translation = PRODUCT_TRANSLATIONS[product.slug];
  if (!translation) return product;
  return {
    ...product,
    detailNote: translation.detailNote,
    description: translation.description,
  };
}

export function getLocalizedCategory(
  category: string,
  lang: Locale
): string {
  if (lang !== "en") return category;
  if (category === "Kombinasi") return "Combination";
  if (category === "Tulis") return "Batik Tulis";
  if (category === "Cap") return "Batik Cap";
  if (category === "Custom Ukuran") return "Custom Length";
  return category;
}

export function getLocalizedStockStatus(
  status: string,
  lang: Locale
): string {
  if (lang !== "en") return status;
  if (status === "Custom Ukuran") return "Custom Length";
  return status;
}

export function getRouteTitle(pathname: string, lang: Locale): string {
  const dict = getDictionary(lang);
  if (pathname.startsWith("/koleksi")) return dict.meta.koleksi;
  if (pathname.startsWith("/pameran-3d")) return dict.meta.pameran;
  if (pathname.startsWith("/jejak")) return dict.meta.jejak;
  if (pathname.startsWith("/pengrajin")) return dict.meta.pengrajin;
  if (pathname.startsWith("/custom")) return dict.meta.custom;
  return dict.meta.home;
}

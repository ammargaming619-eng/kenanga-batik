import type { BatikTechnique } from "./pricing";

export type StockStatus = "Ready Stock" | "Custom Ukuran" | "Habis";

export interface CatalogProduct {
  id: number;
  name: string;
  slug: string;
  category: BatikTechnique;
  price: number;
  stockStatus: StockStatus;
  imageUrl: string;
  detailNote?: string | null;
  description: string;
  isFeatured: boolean;
}

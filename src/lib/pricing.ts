export type BatikTechnique = "Cap" | "Kombinasi" | "Tulis";
export type FabricLength = "2m" | "2.25m" | "2.5m";

export const FABRIC_LENGTH_OPTIONS: Array<{
  value: FabricLength;
  label: string;
  meters: number;
}> = [
  { value: "2m", label: "2 m", meters: 2 },
  { value: "2.25m", label: "2,25 m", meters: 2.25 },
  { value: "2.5m", label: "2,5 m", meters: 2.5 },
];

export const BATIK_TECHNIQUE_OPTIONS: Array<{
  value: BatikTechnique;
  label: string;
}> = [
  { value: "Cap", label: "Batik Cap" },
  { value: "Kombinasi", label: "Kombinasi (Cap & Tulis)" },
  { value: "Tulis", label: "Batik Tulis" },
];

export const OFFICIAL_PRICE_MATRIX: Record<
  FabricLength,
  Record<BatikTechnique, number>
> = {
  "2m": {
    Cap: 175_000,
    Kombinasi: 200_000,
    Tulis: 250_000,
  },
  "2.25m": {
    Cap: 200_000,
    Kombinasi: 225_000,
    Tulis: 300_000,
  },
  "2.5m": {
    Cap: 225_000,
    Kombinasi: 250_000,
    Tulis: 400_000,
  },
};

export const PRICE_DISCLAIMER =
  "Harga sewaktu-waktu bisa berubah tergantung desain dan perbandingan antara cap dan tulis.";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateFabricEstimate(
  length: FabricLength,
  technique: BatikTechnique,
  quantity: number
): {
  unitPrice: number;
  totalPrice: number;
  totalMeters: number;
  quantity: number;
  disclaimer: string;
} {
  const safeQuantity = Math.max(1, Math.floor(Number.isFinite(quantity) ? quantity : 1));
  const unitPrice = OFFICIAL_PRICE_MATRIX[length][technique];
  const lengthMeta = FABRIC_LENGTH_OPTIONS.find((item) => item.value === length);
  const metersPerPiece = lengthMeta ? lengthMeta.meters : 2;

  return {
    unitPrice,
    totalPrice: unitPrice * safeQuantity,
    totalMeters: Number((metersPerPiece * safeQuantity).toFixed(2)),
    quantity: safeQuantity,
    disclaimer: PRICE_DISCLAIMER,
  };
}

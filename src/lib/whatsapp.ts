import {
  calculateFabricEstimate,
  formatRupiah,
  getPriceDisclaimer,
  type BatikTechnique,
  type FabricLength,
} from "./pricing";

export const WHATSAPP_NUMBER = "6281310018877";
export const WHATSAPP_DISPLAY = "081310018877";

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message.trim());
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}

export function buildProductOrderUrl(
  product: {
    name: string;
    category: string;
    price: number;
    stockStatus: string;
  },
  lang: "id" | "en" = "id"
): string {
  const message =
    lang === "en"
      ? [
          "Hello Kenanga Batik, I would like to inquire about ordering this batik fabric:",
          `- Motif: ${product.name}`,
          `- Category: Batik ${product.category}`,
          `- Reference price: ${formatRupiah(product.price)}`,
          `- Status: ${product.stockStatus}`,
          "",
          "Please confirm availability and fabric length options (2 m / 2.25 m / 2.5 m / custom). Thank you!",
        ].join("\n")
      : [
          "Halo Kenanga Batik, saya ingin memesan kain batik berikut:",
          `- Motif: ${product.name}`,
          `- Kategori: Batik ${product.category}`,
          `- Harga referensi: ${formatRupiah(product.price)}`,
          `- Status: ${product.stockStatus}`,
          "",
          "Mohon info ketersediaan stok dan pilihan ukuran kain (2 m / 2,25 m / 2,5 m / custom). Terima kasih!",
        ].join("\n");

  return buildWhatsAppUrl(message);
}

export function buildCalculatorOrderUrl(params: {
  length: FabricLength;
  technique: BatikTechnique;
  quantity: number;
  occasion?: string;
  motifName?: string;
  customLengthNote?: string;
  customMeters?: number;
  hasCustomDesign?: boolean;
  customDesignTitle?: string;
  fabricColorName?: string;
  lang?: "id" | "en";
}): string {
  const lang = params.lang === "en" ? "en" : "id";
  const isEn = lang === "en";
  const disclaimer = getPriceDisclaimer(lang);
  const decimalSep = (val: string) => (isEn ? val : val.replace(".", ","));

  const isCustomMeters =
    typeof params.customMeters === "number" &&
    Number.isFinite(params.customMeters) &&
    params.customMeters > 0;

  if (isCustomMeters) {
    const safeQty = Math.max(
      1,
      Math.floor(Number.isFinite(params.quantity) ? params.quantity : 1)
    );
    const metersPerPiece = params.customMeters as number;
    const metersLabel = decimalSep(Number(metersPerPiece.toFixed(2)).toString());
    const totalCustomMeters = decimalSep(
      Number((metersPerPiece * safeQty).toFixed(2)).toString()
    );

    const lines = isEn
      ? [
          "Hello Kenanga Batik, I would like a quote for this custom batik fabric order:",
          params.motifName ? `- Selected motif: ${params.motifName}` : null,
          params.hasCustomDesign
            ? `- Custom Studio Design: Yes${params.customDesignTitle ? ` (${params.customDesignTitle})` : ""}`
            : null,
          params.hasCustomDesign && params.fabricColorName
            ? `- Base fabric color: ${params.fabricColorName}`
            : null,
          `- Technique: Batik ${params.technique}`,
          `- Fabric length: Custom (${metersLabel} m / sheet)`,
          `- Quantity: ${safeQty} sheet(s) (total ${totalCustomMeters} m)`,
          params.occasion ? `- Occasion: ${params.occasion}` : null,
          params.customLengthNote
            ? `- Custom length note: ${params.customLengthNote}`
            : null,
          `- Estimated price: Depends on custom length & motif complexity (please share final quote)`,
          "",
          params.hasCustomDesign
            ? "I have downloaded my motif design from the Custom Studio and will attach it in this chat."
            : null,
          `Note: ${disclaimer}`,
          "Please confirm availability and final pricing. Thank you!",
        ]
      : [
          "Halo Kenanga Batik, saya ingin menanyakan estimasi pesanan kain batik:",
          params.motifName ? `- Motif pilihan: ${params.motifName}` : null,
          params.hasCustomDesign
            ? `- Desain Custom Studio: Ya${params.customDesignTitle ? ` (${params.customDesignTitle})` : ""}`
            : null,
          params.hasCustomDesign && params.fabricColorName
            ? `- Warna dasar kain: ${params.fabricColorName}`
            : null,
          `- Teknik: Batik ${params.technique}`,
          `- Ukuran kain: Custom (${metersLabel} m / lembar)`,
          `- Jumlah: ${safeQty} lembar (total ${totalCustomMeters} m)`,
          params.occasion ? `- Keperluan acara: ${params.occasion}` : null,
          params.customLengthNote
            ? `- Catatan custom panjang: ${params.customLengthNote}`
            : null,
          `- Estimasi harga: Menyesuaikan panjang custom & tingkat kerumitan motif (mohon info harga final)`,
          "",
          params.hasCustomDesign
            ? "Saya telah mengunduh gambar desain motif dari Studio Custom dan akan melampirkannya di chat ini."
            : null,
          `Catatan: ${disclaimer}`,
          "Mohon konfirmasi ketersediaan & harga final. Terima kasih!",
        ];

    return buildWhatsAppUrl(lines.filter((l): l is string => l !== null).join("\n"));
  }

  const estimate = calculateFabricEstimate(
    params.length,
    params.technique,
    params.quantity
  );
  const lengthLabel = decimalSep(params.length).replace("m", " m");
  const totalMetersLabel = decimalSep(estimate.totalMeters.toString());

  const lines = isEn
    ? [
        "Hello Kenanga Batik, I would like a quote for this batik fabric order:",
        params.motifName ? `- Selected motif: ${params.motifName}` : null,
        params.hasCustomDesign
          ? `- Custom Studio Design: Yes${params.customDesignTitle ? ` (${params.customDesignTitle})` : ""}`
          : null,
        params.hasCustomDesign && params.fabricColorName
          ? `- Base fabric color: ${params.fabricColorName}`
          : null,
        `- Technique: Batik ${params.technique}`,
        `- Fabric length: ${lengthLabel} / sheet`,
        `- Quantity: ${estimate.quantity} sheet(s) (total ${totalMetersLabel} m)`,
        params.occasion ? `- Occasion: ${params.occasion}` : null,
        params.customLengthNote
          ? `- Custom length note: ${params.customLengthNote}`
          : null,
        `- Estimated total: ${formatRupiah(estimate.totalPrice)} (${formatRupiah(estimate.unitPrice)}/sheet)`,
        "",
        params.hasCustomDesign
          ? "I have downloaded my motif design from the Custom Studio and will attach it in this chat."
          : null,
        `Note: ${disclaimer}`,
        "Please confirm availability and final pricing. Thank you!",
      ]
    : [
        "Halo Kenanga Batik, saya ingin menanyakan estimasi pesanan kain batik:",
        params.motifName ? `- Motif pilihan: ${params.motifName}` : null,
        params.hasCustomDesign
          ? `- Desain Custom Studio: Ya${params.customDesignTitle ? ` (${params.customDesignTitle})` : ""}`
          : null,
        params.hasCustomDesign && params.fabricColorName
          ? `- Warna dasar kain: ${params.fabricColorName}`
          : null,
        `- Teknik: Batik ${params.technique}`,
        `- Ukuran kain: ${lengthLabel} / lembar`,
        `- Jumlah: ${estimate.quantity} lembar (total ${totalMetersLabel} m)`,
        params.occasion ? `- Keperluan acara: ${params.occasion}` : null,
        params.customLengthNote
          ? `- Catatan custom panjang: ${params.customLengthNote}`
          : null,
        `- Estimasi total: ${formatRupiah(estimate.totalPrice)} (${formatRupiah(estimate.unitPrice)}/lembar)`,
        "",
        params.hasCustomDesign
          ? "Saya telah mengunduh gambar desain motif dari Studio Custom dan akan melampirkannya di chat ini."
          : null,
        `Catatan: ${disclaimer}`,
        "Mohon konfirmasi ketersediaan & harga final. Terima kasih!",
      ];

  return buildWhatsAppUrl(lines.filter((l): l is string => l !== null).join("\n"));
}

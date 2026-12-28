import {
  calculateFabricEstimate,
  formatRupiah,
  PRICE_DISCLAIMER,
  type BatikTechnique,
  type FabricLength,
} from "./pricing";

export const WHATSAPP_NUMBER = "6281310018877";
export const WHATSAPP_DISPLAY = "081310018877";

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message.trim());
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}

export function buildProductOrderUrl(product: {
  name: string;
  category: string;
  price: number;
  stockStatus: string;
}): string {
  const message = [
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
}): string {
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
    const metersLabel = Number(metersPerPiece.toFixed(2))
      .toString()
      .replace(".", ",");
    const totalCustomMeters = Number((metersPerPiece * safeQty).toFixed(2))
      .toString()
      .replace(".", ",");

    const lines = [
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
      `Catatan: ${PRICE_DISCLAIMER}`,
      "Mohon konfirmasi ketersediaan & harga final. Terima kasih!",
    ].filter((line): line is string => line !== null);

    return buildWhatsAppUrl(lines.join("\n"));
  }

  const estimate = calculateFabricEstimate(
    params.length,
    params.technique,
    params.quantity
  );
  const lengthLabel = params.length.replace(".", ",").replace("m", " m");
  const lines = [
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
    `- Jumlah: ${estimate.quantity} lembar (total ${estimate.totalMeters.toString().replace(".", ",")} m)`,
    params.occasion ? `- Keperluan acara: ${params.occasion}` : null,
    params.customLengthNote ? `- Catatan custom panjang: ${params.customLengthNote}` : null,
    `- Estimasi total: ${formatRupiah(estimate.totalPrice)} (${formatRupiah(estimate.unitPrice)}/lembar)`,
    "",
    params.hasCustomDesign
      ? "Saya telah mengunduh gambar desain motif dari Studio Custom dan akan melampirkannya di chat ini."
      : null,
    `Catatan: ${PRICE_DISCLAIMER}`,
    "Mohon konfirmasi ketersediaan & harga final. Terima kasih!",
  ].filter((line): line is string => line !== null);

  return buildWhatsAppUrl(lines.join("\n"));
}

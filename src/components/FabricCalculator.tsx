"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Share2,
} from "lucide-react";
import {
  calculateFabricEstimate,
  formatRupiah,
  getLengthOptions,
  getPriceDisclaimer,
  getTechniqueOptions,
  OFFICIAL_PRICE_MATRIX,
  type BatikTechnique,
  type FabricLength,
} from "@/lib/pricing";
import { buildCalculatorOrderUrl } from "@/lib/whatsapp";
import { useLanguage } from "./LanguageProvider";
import type { CustomDesignState } from "./BatikCustomStudio";
import ScrollReveal from "./ScrollReveal";

const LENGTH_GUIDES: Record<FabricLength, string> = {
  "2m": "Standar 1 potong kemeja / atasan",
  "2.25m": "Lengan panjang / potongan longgar",
  "2.5m": "Gamis / tunik panjang / bawahan lebar",
};

const OCCASION_OPTIONS = [
  { id: "formal", labelId: "Acara Formal / Kondangan", labelEn: "Formal Event / Wedding" },
  { id: "casual", labelId: "Ngampus / Santai / Harian", labelEn: "Campus / Casual / Daily" },
] as const;

interface FabricCalculatorProps {
  prefilledMotif?: { name: string; technique: BatikTechnique } | null;
  customDesign?: CustomDesignState | null;
}

export default function FabricCalculator({
  prefilledMotif,
  customDesign,
}: FabricCalculatorProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const lengthOptions = getLengthOptions(lang);
  const techniqueOptions = getTechniqueOptions(lang);
  const lengthGuides: Record<FabricLength, string> = isEn
    ? {
        "2m": "Standard 1 shirt / top piece",
        "2.25m": "Long sleeves / relaxed cut",
        "2.5m": "Dress / long tunic / wide skirt",
      }
    : LENGTH_GUIDES;
  const [length, setLength] = useState<FabricLength>("2m");
  const [technique, setTechnique] = useState<BatikTechnique>("Kombinasi");
  const [quantity, setQuantity] = useState(1);
  const [occasion, setOccasion] = useState<string>(OCCASION_OPTIONS[0].id);
  const [motifName, setMotifName] = useState("");
  const [customLengthNote, setCustomLengthNote] = useState("");
  const [sendNotice, setSendNotice] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);

  useEffect(() => {
    if (!prefilledMotif) return;
    setMotifName(prefilledMotif.name);
    setTechnique(prefilledMotif.technique);
  }, [prefilledMotif]);

  useEffect(() => {
    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        typeof File !== "undefined"
      ) {
        const testFile = new File(["x"], "t.png", { type: "image/png" });
        setCanShareFile(navigator.canShare({ files: [testFile] }));
      }
    } catch {
      setCanShareFile(false);
    }
  }, []);

  const hasCustomDesign = Boolean(customDesign?.hasStrokes);
  const estimate = calculateFabricEstimate(length, technique, quantity);
  const occasionLabel =
    OCCASION_OPTIONS.find((o) => o.id === occasion)?.[isEn ? "labelEn" : "labelId"] ??
    (isEn ? OCCASION_OPTIONS[0].labelEn : OCCASION_OPTIONS[0].labelId);
  const waHref = buildCalculatorOrderUrl({
    length,
    technique,
    quantity: estimate.quantity,
    occasion: occasionLabel,
    motifName: motifName.trim() || undefined,
    customLengthNote: customLengthNote.trim() || undefined,
    hasCustomDesign,
    customDesignTitle: customDesign?.title || undefined,
    fabricColorName: hasCustomDesign ? customDesign?.fabricColorName : undefined,
    lang,
  });

  const handleSaveAndSendWA = async () => {
    if (!customDesign?.hasStrokes) {
      window.open(waHref, "_blank", "noopener,noreferrer");
      return;
    }

    setIsExporting(true);
    try {
      const lengthLabel = length.replace(".", ",").replace("m", " m");
      const totalMetersLabel = `${estimate.totalMeters
        .toString()
        .replace(".", ",")} m`;

      const blob = await customDesign.exportSpecCard(
        {
          lengthLabel,
          techniqueLabel: technique,
          quantity: estimate.quantity,
          totalMetersLabel,
          estimateLabel: formatRupiah(estimate.totalPrice),
          occasion: occasionLabel,
        },
        "png"
      );

      let copied = false;
      if (blob) {
        // Trigger PNG download automatically
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "desain-custom-kenanga-batik.png";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);

        // Attempt Clipboard copy for instant Ctrl+V inside WhatsApp Web
        try {
          if (
            typeof ClipboardItem !== "undefined" &&
            navigator.clipboard?.write
          ) {
            await navigator.clipboard.write([
              new ClipboardItem({ "image/png": blob }),
            ]);
            copied = true;
          }
        } catch {
          copied = false;
        }
      }

      setSendNotice(
        copied
          ? isEn
            ? "PNG design downloaded & copied! On WhatsApp Web simply press Ctrl+V or attach the saved PNG file."
            : "Desain PNG otomatis diunduh & disalin! Di WhatsApp Web cukup tekan Ctrl+V atau lampirkan file PNG yang tersimpan."
          : isEn
            ? "PNG design downloaded! Attach the saved file inside the WhatsApp chat that just opened."
            : "Desain PNG otomatis diunduh! Lampirkan file tersebut di chat WhatsApp yang baru dibuka."
      );
      window.open(waHref, "_blank", "noopener,noreferrer");
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareDesignMobile = async () => {
    if (!customDesign?.hasStrokes) return;
    try {
      const lengthLabel = length.replace(".", ",").replace("m", " m");
      const totalMetersLabel = `${estimate.totalMeters
        .toString()
        .replace(".", ",")} m`;

      const blob = await customDesign.exportSpecCard(
        {
          lengthLabel,
          techniqueLabel: technique,
          quantity: estimate.quantity,
          totalMetersLabel,
          estimateLabel: formatRupiah(estimate.totalPrice),
          occasion,
        },
        "png"
      );
      if (!blob) return;
      const file = new File([blob], "desain-custom-kenanga-batik.png", {
        type: "image/png",
      });
      await navigator.share({
        title: isEn
          ? "Custom Motif Design — Kenanga Batik"
          : "Desain Motif Custom — Kenanga Batik",
        text: isEn
          ? `Hello Kenanga Batik, here is my custom motif design (${lengthLabel}, ${technique}, ${estimate.quantity} ${estimate.quantity === 1 ? "sheet" : "sheets"}, estimate ${formatRupiah(estimate.totalPrice)}).`
          : `Halo Kenanga Batik, ini desain motif custom saya (${lengthLabel}, Batik ${technique}, ${estimate.quantity} lembar, estimasi ${formatRupiah(estimate.totalPrice)}).`,
        files: [file],
      });
    } catch {
      // User cancelled share sheet or browser rejected; ignore safely
    }
  };

  return (
    <section
      id="kalkulator"
      className="scroll-mt-16 bg-[var(--bg-canvas)] py-14 sm:py-20"
      aria-labelledby="kalkulator-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <ScrollReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {isEn ? "Official Rate Calculator" : "Kalkulator Harga Resmi"}
            </p>
            <h2
              id="kalkulator-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.75rem]"
            >
              {dict.custom.calcTitle}
            </h2>
          </div>
          <p className="max-w-md border-l-2 border-[var(--brand-primary)] pl-4 text-sm leading-relaxed text-[var(--text-muted)]">
            {dict.custom.calcDesc}
          </p>
        </ScrollReveal>

        {/* Main Split Card */}
        <ScrollReveal
          delay={0.08}
          className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Left: Interactive Controls */}
          <div className="rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[0_5px_0_rgba(42,24,18,0.12)] sm:p-7 lg:col-span-7">
            {/* Step 1: Length */}
            <div>
              <div className="flex items-center gap-2">
                <Ruler
                  className="h-4 w-4 text-[var(--brand-primary)]"
                  aria-hidden="true"
                />
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                  1. {dict.calculator.lengthLabel}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {lengthOptions.map((opt) => {
                  const isActive = length === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLength(opt.value)}
                      aria-pressed={isActive}
                      className={`flex cursor-pointer flex-col items-start rounded-xl border-[1.5px] p-3.5 text-left transition-all ${
                        isActive
                          ? "border-[var(--bg-nav)] bg-[var(--bg-nav)] text-[var(--text-on-dark)] shadow-sm"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <span className="font-display text-xl font-black">
                        {opt.label}
                      </span>
                      <span
                        className={`mt-1 text-[11px] leading-snug ${
                          isActive
                            ? "text-[var(--text-on-dark)]/80"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {lengthGuides[opt.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Technique */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                2. {dict.calculator.techLabel}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {techniqueOptions.map((opt) => {
                  const isActive = technique === opt.value;
                  const unitPrice = OFFICIAL_PRICE_MATRIX[length][opt.value];
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTechnique(opt.value)}
                      aria-pressed={isActive}
                      className={`flex cursor-pointer flex-col items-start rounded-xl border-[1.5px] p-3.5 text-left transition-all ${
                        isActive
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#fffbf4] shadow-sm"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span
                        className={`mt-1 text-xs font-semibold ${
                          isActive
                            ? "text-[#f6efe4]/85"
                            : "text-[var(--brand-primary)]"
                        }`}
                      >
                        {formatRupiah(unitPrice)} / {isEn ? "sheet" : "lembar"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Quantity & Occasion */}
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                  3. {isEn ? "Quantity (Sheets)" : "Jumlah Lembar"}
                </p>
                <div className="mt-2.5 inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label={isEn ? "Decrease sheet quantity" : "Kurangi jumlah lembar"}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[3rem] text-center font-display text-lg font-black text-[var(--text-primary)]">
                    {estimate.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label={isEn ? "Increase sheet quantity" : "Tambah jumlah lembar"}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                  4. {isEn ? "Occasion" : "Keperluan Acara"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {OCCASION_OPTIONS.map((opt) => {
                    const isActive = occasion === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOccasion(opt.id)}
                        aria-pressed={isActive}
                        className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isActive
                            ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {isEn ? opt.labelEn : opt.labelId}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Optional Motif & Custom Length Notes */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="calc-motif"
                  className="block text-xs font-bold text-[var(--text-primary)]"
                >
                  {isEn ? "Preferred Motif" : "Motif Pilihan"}{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    ({isEn ? "optional" : "opsional"})
                  </span>
                </label>
                <input
                  id="calc-motif"
                  type="text"
                  value={motifName}
                  onChange={(event) => setMotifName(event.target.value)}
                  placeholder={
                    isEn
                      ? "Example: Merak Kenanga, Parang..."
                      : "Contoh: Merak Kenanga, Parang..."
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-custom-note"
                  className="block text-xs font-bold text-[var(--text-primary)]"
                >
                  {isEn ? "Custom Length Notes" : "Catatan Custom Panjang"}{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    ({isEn ? "optional" : "opsional"})
                  </span>
                </label>
                <input
                  id="calc-custom-note"
                  type="text"
                  value={customLengthNote}
                  onChange={(event) => setCustomLengthNote(event.target.value)}
                  placeholder={
                    isEn
                      ? "Example: need 3 m / family uniform"
                      : "Contoh: butuh 3 m / seragam keluarga"
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right: Live Estimate & Official 3x3 Price Matrix */}
          <div className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-origin-panel)] p-5 text-[var(--text-on-dark)] shadow-[0_5px_0_rgba(42,24,18,0.22)] sm:p-7 lg:col-span-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e5d8c8]">
                {isEn ? "Estimate Summary" : "Ringkasan Estimasi"}
              </p>

              <p className="mt-2 font-display text-4xl font-black text-[#fffbf4] sm:text-5xl">
                {formatRupiah(estimate.totalPrice)}
              </p>

              <p className="mt-1.5 text-sm text-[var(--text-on-dark)]/80">
                {estimate.quantity}{" "}
                {isEn ? (estimate.quantity === 1 ? "sheet" : "sheets") : "lembar"}{" "}
                &times;{" "}
                {isEn
                  ? length.replace("m", " m")
                  : length.replace(".", ",").replace("m", " m")}{" "}
                (total{" "}
                <strong className="text-[#fffbf4]">
                  {isEn
                    ? `${estimate.totalMeters} m`
                    : `${estimate.totalMeters.toString().replace(".", ",")} m`}
                </strong>
                ) &bull; {formatRupiah(estimate.unitPrice)}/{isEn ? "sheet" : "lembar"}
              </p>

              {/* Official 3x3 Price Reference Table */}
              <div className="mt-6 overflow-hidden rounded-xl border border-white/20 bg-black/20">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/15 bg-black/20 text-[10px] uppercase tracking-[0.1em] text-[#e5d8c8]">
                      <th className="px-3 py-2 font-bold">{isEn ? "Length" : "Ukuran"}</th>
                      <th className="px-2 py-2 font-bold">Cap</th>
                      <th className="px-2 py-2 font-bold">{isEn ? "Combo" : "Kombinasi"}</th>
                      <th className="px-2 py-2 font-bold">Tulis</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lengthOptions.map((row) => (
                      <tr
                        key={row.value}
                        className="border-b border-white/10 last:border-b-0"
                      >
                        <td className="px-3 py-2 font-bold text-[#fffbf4]">
                          {row.label}
                        </td>
                        {(["Cap", "Kombinasi", "Tulis"] as BatikTechnique[]).map(
                          (tech) => {
                            const selected =
                              row.value === length && tech === technique;
                            return (
                              <td
                                key={tech}
                                onClick={() => {
                                  setLength(row.value);
                                  setTechnique(tech);
                                }}
                                className={`cursor-pointer px-2 py-2 font-medium transition-colors ${
                                  selected
                                    ? "bg-[#fffbf4] font-extrabold text-[#221410]"
                                    : "text-[var(--text-on-dark)]/80 hover:bg-white/10"
                                }`}
                              >
                                {OFFICIAL_PRICE_MATRIX[row.value][tech] / 1000}
                                {isEn ? "k" : "rb"}
                              </td>
                            );
                          }
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Live Thumbnail when User Drew a Custom Design in Studio */}
              {hasCustomDesign && customDesign?.previewDataUrl && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#d4a563]/45 bg-black/25 p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customDesign.previewDataUrl}
                    alt={isEn ? "Preview of your custom motif design" : "Pratinjau desain motif custom Anda"}
                    className="h-14 w-20 shrink-0 rounded-lg border border-white/20 object-cover"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="inline-flex items-center gap-1 font-bold text-[#f3cfa0]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {isEn
                          ? "Custom Studio Design Ready to Send"
                          : "Desain Custom Studio Siap Dikirim"}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#efe5d7]/80">
                      {customDesign.title ||
                        `${isEn ? "Fabric" : "Kain"} ${customDesign.fabricColorName}`}
                    </p>
                  </div>
                </div>
              )}

              {/* Official Disclaimer (NB) */}
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/20 bg-black/20 p-3 text-xs leading-relaxed text-[var(--text-on-dark)]/85">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#e5d8c8]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-[#fffbf4]">{dict.calculator.disclaimerPrefix}</strong>{" "}
                  {getPriceDisclaimer(lang)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {hasCustomDesign ? (
                <>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleSaveAndSendWA}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--bg-surface)] px-4 py-3.5 text-sm font-bold text-[var(--text-primary)] shadow-md transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-60"
                  >
                    {isExporting ? (
                      <Download className="h-4 w-4 animate-bounce text-[var(--brand-primary)]" aria-hidden="true" />
                    ) : (
                      <MessageCircle
                        className="h-4 w-4 text-[var(--brand-primary)]"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isExporting
                        ? isEn
                          ? "Preparing PNG Design..."
                          : "Menyiapkan Desain PNG..."
                        : isEn
                        ? "Save PNG Design & Send to WhatsApp"
                        : "Simpan Desain PNG & Kirim ke WhatsApp"}
                    </span>
                  </button>

                  {canShareFile && (
                    <button
                      type="button"
                      onClick={handleShareDesignMobile}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-[#fffbf4] transition-colors hover:bg-white/20"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isEn
                          ? "Share Design File Directly to WA (Mobile)"
                          : "Bagikan File Desain Langsung ke WA (HP)"}
                      </span>
                    </button>
                  )}

                  {sendNotice && (
                    <p
                      role="status"
                      className="rounded-lg border border-[#d4a563]/40 bg-black/30 px-3 py-2 text-[11px] leading-relaxed text-[#f5e7cf]"
                    >
                      {sendNotice}
                    </p>
                  )}
                </>
              ) : (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-surface)] px-4 py-3.5 text-sm font-bold text-[var(--text-primary)] shadow-md transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <MessageCircle
                    className="h-4 w-4 text-[var(--brand-primary)]"
                    aria-hidden="true"
                  />
                  <span>
                    {isEn ? "Send Estimate to WhatsApp" : "Kirim Estimasi ke WhatsApp"}
                  </span>
                </a>
              )}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

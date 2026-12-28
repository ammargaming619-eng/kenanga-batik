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
  BATIK_TECHNIQUE_OPTIONS,
  calculateFabricEstimate,
  FABRIC_LENGTH_OPTIONS,
  formatRupiah,
  OFFICIAL_PRICE_MATRIX,
  PRICE_DISCLAIMER,
  type BatikTechnique,
  type FabricLength,
} from "@/lib/pricing";
import { buildCalculatorOrderUrl } from "@/lib/whatsapp";
import type { CustomDesignState } from "./BatikCustomStudio";
import ScrollReveal from "./ScrollReveal";

const LENGTH_GUIDES: Record<FabricLength, string> = {
  "2m": "Standar 1 potong kemeja / atasan",
  "2.25m": "Lengan panjang / potongan longgar",
  "2.5m": "Gamis / tunik panjang / bawahan lebar",
};

const OCCASION_OPTIONS = [
  "Acara Formal / Kondangan",
  "Ngampus / Santai / Harian",
] as const;

interface FabricCalculatorProps {
  prefilledMotif?: { name: string; technique: BatikTechnique } | null;
  customDesign?: CustomDesignState | null;
}

export default function FabricCalculator({
  prefilledMotif,
  customDesign,
}: FabricCalculatorProps) {
  const [length, setLength] = useState<FabricLength>("2m");
  const [technique, setTechnique] = useState<BatikTechnique>("Kombinasi");
  const [quantity, setQuantity] = useState(1);
  const [occasion, setOccasion] = useState<string>(OCCASION_OPTIONS[0]);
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
  const waHref = buildCalculatorOrderUrl({
    length,
    technique,
    quantity: estimate.quantity,
    occasion,
    motifName: motifName.trim() || undefined,
    customLengthNote: customLengthNote.trim() || undefined,
    hasCustomDesign,
    customDesignTitle: customDesign?.title || undefined,
    fabricColorName: hasCustomDesign ? customDesign?.fabricColorName : undefined,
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
          occasion,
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
          ? "Desain PNG otomatis diunduh & disalin! Di WhatsApp Web cukup tekan Ctrl+V atau lampirkan file PNG yang tersimpan."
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
        title: "Desain Motif Custom — Kenanga Batik",
        text: `Halo Kenanga Batik, ini desain motif custom saya (${lengthLabel}, Batik ${technique}, ${estimate.quantity} lembar, estimasi ${formatRupiah(estimate.totalPrice)}).`,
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
              Kalkulator Harga Resmi
            </p>
            <h2
              id="kalkulator-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.75rem]"
            >
              Kalkulator Kain Custom
            </h2>
          </div>
          <p className="max-w-md border-l-2 border-[var(--brand-primary)] pl-4 text-sm leading-relaxed text-[var(--text-muted)]">
            Kenanga Batik menjual <strong>kain batik per ukuran panjang</strong>{" "}
            (bukan baju jadi S&ndash;XL). Hitung estimasi kebutuhan &amp; kirim
            langsung ke WhatsApp.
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
                  1. Pilih Ukuran Panjang Kain
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {FABRIC_LENGTH_OPTIONS.map((opt) => {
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
                        {LENGTH_GUIDES[opt.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Technique */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                2. Pilih Teknik Batik
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {BATIK_TECHNIQUE_OPTIONS.map((opt) => {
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
                        {formatRupiah(unitPrice)} / lembar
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
                  3. Jumlah Lembar
                </p>
                <div className="mt-2.5 inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Kurangi jumlah lembar"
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
                    aria-label="Tambah jumlah lembar"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                  4. Keperluan Acara
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {OCCASION_OPTIONS.map((opt) => {
                    const isActive = occasion === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setOccasion(opt)}
                        aria-pressed={isActive}
                        className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isActive
                            ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {opt}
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
                  Motif Pilihan{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    (opsional)
                  </span>
                </label>
                <input
                  id="calc-motif"
                  type="text"
                  value={motifName}
                  onChange={(event) => setMotifName(event.target.value)}
                  placeholder="Contoh: Merak Kenanga, Parang..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-custom-note"
                  className="block text-xs font-bold text-[var(--text-primary)]"
                >
                  Catatan Custom Panjang{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    (opsional)
                  </span>
                </label>
                <input
                  id="calc-custom-note"
                  type="text"
                  value={customLengthNote}
                  onChange={(event) => setCustomLengthNote(event.target.value)}
                  placeholder="Contoh: butuh 3 m / seragam keluarga"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right: Live Estimate & Official 3x3 Price Matrix */}
          <div className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-origin-panel)] p-5 text-[var(--text-on-dark)] shadow-[0_5px_0_rgba(42,24,18,0.22)] sm:p-7 lg:col-span-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e5d8c8]">
                Ringkasan Estimasi
              </p>

              <p className="mt-2 font-display text-4xl font-black text-[#fffbf4] sm:text-5xl">
                {formatRupiah(estimate.totalPrice)}
              </p>

              <p className="mt-1.5 text-sm text-[var(--text-on-dark)]/80">
                {estimate.quantity} lembar &times;{" "}
                {length.replace(".", ",").replace("m", " m")} (total{" "}
                <strong className="text-[#fffbf4]">
                  {estimate.totalMeters.toString().replace(".", ",")} m
                </strong>
                ) &bull; {formatRupiah(estimate.unitPrice)}/lembar
              </p>

              {/* Official 3x3 Price Reference Table */}
              <div className="mt-6 overflow-hidden rounded-xl border border-white/20 bg-black/20">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/15 bg-black/20 text-[10px] uppercase tracking-[0.1em] text-[#e5d8c8]">
                      <th className="px-3 py-2 font-bold">Ukuran</th>
                      <th className="px-2 py-2 font-bold">Cap</th>
                      <th className="px-2 py-2 font-bold">Kombinasi</th>
                      <th className="px-2 py-2 font-bold">Tulis</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FABRIC_LENGTH_OPTIONS.map((row) => (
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
                                {OFFICIAL_PRICE_MATRIX[row.value][tech] / 1000}rb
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
                    alt="Pratinjau desain motif custom Anda"
                    className="h-14 w-20 shrink-0 rounded-lg border border-white/20 object-cover"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="inline-flex items-center gap-1 font-bold text-[#f3cfa0]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Desain Custom Studio Siap Dikirim</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#efe5d7]/80">
                      {customDesign.title || `Kain ${customDesign.fabricColorName}`}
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
                  <strong className="text-[#fffbf4]">NB:</strong>{" "}
                  {PRICE_DISCLAIMER}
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
                        ? "Menyiapkan Desain PNG..."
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
                      <span>Bagikan File Desain Langsung ke WA (HP)</span>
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
                  <span>Kirim Estimasi ke WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

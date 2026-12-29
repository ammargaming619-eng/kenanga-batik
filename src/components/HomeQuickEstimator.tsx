"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, MessageCircle, Minus, Plus, Ruler } from "lucide-react";
import {
  BATIK_TECHNIQUE_OPTIONS,
  calculateFabricEstimate,
  formatRupiah,
  getLengthOptions,
  getPriceDisclaimer,
  OFFICIAL_PRICE_MATRIX,
  type BatikTechnique,
  type FabricLength,
} from "@/lib/pricing";
import { buildCalculatorOrderUrl } from "@/lib/whatsapp";
import { getLocalizedCategory } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";
import ScrollReveal from "./ScrollReveal";

const CUSTOM_QUICK_PICKS = [1.5, 3, 3.5, 4] as const;

function parseCustomMeters(raw: string): number {
  const normalized = raw.replace(",", ".").trim();
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return 3;
  return Math.min(50, Math.max(0.5, parsed));
}

function formatMeters(value: number): string {
  return Number(value.toFixed(2)).toString().replace(".", ",");
}

export default function HomeQuickEstimator() {
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const lengthOptions = getLengthOptions(lang);
  const [lengthMode, setLengthMode] = useState<FabricLength | "custom">("2m");
  const [customMetersInput, setCustomMetersInput] = useState("3");
  const [customNote, setCustomNote] = useState("");
  const [technique, setTechnique] = useState<BatikTechnique>("Kombinasi");
  const [quantity, setQuantity] = useState(1);

  const isCustom = lengthMode === "custom";
  const safeLength: FabricLength = isCustom ? "2.5m" : lengthMode;
  const customMeters = parseCustomMeters(customMetersInput);
  const estimate = calculateFabricEstimate(safeLength, technique, quantity);
  const fmtMeters = (v: number) =>
    isEn ? Number(v.toFixed(2)).toString() : formatMeters(v);
  const unitLabel = isEn ? (quantity === 1 ? "sheet" : "sheets") : "lembar";

  const totalMetersDisplay = isCustom
    ? fmtMeters(customMeters * estimate.quantity)
    : fmtMeters(estimate.totalMeters);

  const unitSizeDisplay = isCustom
    ? `Custom ${fmtMeters(customMeters)} m / ${isEn ? "sheet" : "lembar"}`
    : `${isEn ? safeLength.replace("m", " m") : safeLength.replace(".", ",").replace("m", " m")} / ${isEn ? "sheet" : "lembar"}`;

  const waHref = buildCalculatorOrderUrl({
    length: safeLength,
    technique,
    quantity: estimate.quantity,
    customMeters: isCustom ? customMeters : undefined,
    customLengthNote:
      isCustom && customNote.trim() ? customNote.trim() : undefined,
    lang,
  });

  return (
    <section
      className="bg-[var(--bg-canvas)] py-14 sm:py-20"
      aria-labelledby="quick-estimator-heading"
    >
      <div className="mx-auto max-w-[1540px] px-5 sm:px-8 lg:px-10 xl:px-12">
        <ScrollReveal className="overflow-hidden rounded-[28px] border border-[var(--border-strong)]/18 bg-[#fffbf4] shadow-[0_24px_60px_-28px_rgba(34,20,16,0.16)]">
          {/* Delicate top hairline accent */}
          <div
            aria-hidden="true"
            className="h-[3px] w-full bg-gradient-to-r from-[#7a0400] via-[#7a0400]/55 to-transparent"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Calm Ivory Atelier Order Sheet */}
            <div className="p-6 sm:p-9 lg:col-span-7 lg:p-11">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#7b6355]">
                {isEn ? "Quick Quote • Fabric by Length" : "Estimasi Cepat • Kain Per Ukuran Panjang"}
              </p>
              <h2
                id="quick-estimator-heading"
                className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[#221410] sm:text-4xl"
              >
                {isEn ? "Quick Order " : "Pesan Cepat "}
                <em className="font-serif italic font-semibold text-[#7a0400]">
                  {isEn ? "via WhatsApp" : "via WhatsApp"}
                </em>
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5e493d]">
                {isEn ? (
                  <>
                    Pick a standard length (2 m, 2.25 m, 2.5 m) or set a{" "}
                    <strong className="font-semibold text-[#221410]">Custom</strong>{" "}
                    length, then send your quote directly to Kenanga Batik&apos;s official WhatsApp.
                  </>
                ) : (
                  <>
                    Pilih ukuran standar (2 m, 2,25 m, 2,5 m) atau atur panjang{" "}
                    <strong className="font-semibold text-[#221410]">Custom</strong>
                    , lalu kirim estimasi otomatis ke WhatsApp resmi Kenanga Batik.
                  </>
                )}
              </p>

              {/* Row 1: Panjang Kain (4 options including Custom) */}
              <div className="mt-7">
                <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#7b6355]">
                  {isEn ? "Fabric Length per Sheet" : "Panjang Kain per Lembar"}
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {lengthOptions.map((opt) => {
                    const active = lengthMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setLengthMode(opt.value)}
                        aria-pressed={active}
                        className={`cursor-pointer whitespace-nowrap rounded-xl border px-3 py-2.5 text-sm font-bold transition-all ${
                          active
                            ? "border-[#221410] bg-[#221410] text-[#fffbf4] shadow-sm"
                            : "border-[#2a1812]/14 bg-[#faf3e8] text-[#221410] hover:border-[#7a0400]/45"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setLengthMode("custom")}
                    aria-pressed={isCustom}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2.5 text-sm font-bold transition-all ${
                      isCustom
                        ? "border-[#221410] bg-[#221410] text-[#fffbf4] shadow-sm"
                        : "border-[#2a1812]/14 bg-[#faf3e8] text-[#221410] hover:border-[#7a0400]/45"
                    }`}
                  >
                    <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Custom</span>
                  </button>
                </div>

                {/* Conditional Custom Length Input Panel */}
                {isCustom && (
                  <div className="mt-3 rounded-xl border border-[#2a1812]/14 bg-[#faf3e8] p-3.5 sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <label
                        htmlFor="quick-custom-meters"
                        className="text-xs font-bold text-[#221410]"
                      >
                        {isEn ? "Custom Length per Sheet" : "Panjang Custom per Lembar"}
                      </label>

                      <div className="flex items-center gap-2">
                        <div className="relative flex items-center">
                          <input
                            id="quick-custom-meters"
                            type="number"
                            min={0.5}
                            max={50}
                            step={0.25}
                            value={customMetersInput}
                            onChange={(event) =>
                              setCustomMetersInput(event.target.value)
                            }
                            className="w-28 rounded-lg border border-[#2a1812]/20 bg-[#fffbf4] py-1.5 pl-3 pr-12 text-sm font-bold text-[#221410] tabular-nums outline-none transition-colors focus:border-[#7a0400]"
                          />
                          <span className="pointer-events-none absolute right-2.5 text-[11px] font-semibold text-[#7b6355]">
                            {isEn ? "m" : "meter"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick-pick length chips */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] font-medium text-[#7b6355]">
                        {isEn ? "Quick picks:" : "Pilihan cepat:"}
                      </span>
                      {CUSTOM_QUICK_PICKS.map((val) => {
                        const isPicked =
                          Math.abs(customMeters - val) < 0.001 &&
                          customMetersInput.trim() !== "";
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setCustomMetersInput(String(val))}
                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              isPicked
                                ? "border-[#7a0400] bg-[#7a0400] text-[#fffbf4]"
                                : "border-[#2a1812]/14 bg-[#fffbf4] text-[#5e493d] hover:border-[#7a0400]/45 hover:text-[#221410]"
                            }`}
                          >
                            {fmtMeters(val)} m
                          </button>
                        );
                      })}
                    </div>

                    {/* Optional Note */}
                    <input
                      type="text"
                      value={customNote}
                      onChange={(event) => setCustomNote(event.target.value)}
                      placeholder={
                        isEn
                          ? "Optional note, e.g., for dress or family uniforms"
                          : "Catatan opsional, mis. untuk gamis / seragam keluarga"
                      }
                      aria-label={
                        isEn
                          ? "Optional custom length note"
                          : "Catatan kebutuhan custom panjang kain"
                      }
                      className="mt-3 w-full rounded-lg border border-[#2a1812]/15 bg-[#fffbf4] px-3 py-2 text-xs text-[#221410] placeholder:text-[#9a8475] outline-none transition-colors focus:border-[#7a0400]"
                    />
                  </div>
                )}
              </div>

              {/* Row 2: Teknik Batik & Jumlah Lembar */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1.35fr_0.85fr]">
                {/* Teknik Batik */}
                <div>
                  <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#7b6355]">
                    {isEn ? "Batik Technique" : "Teknik Batik"}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {BATIK_TECHNIQUE_OPTIONS.map((opt) => {
                      const active = technique === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTechnique(opt.value)}
                          aria-pressed={active}
                          className={`cursor-pointer whitespace-nowrap rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-all sm:text-[13px] ${
                            active
                              ? "border-[#221410] bg-[#221410] text-[#fffbf4] shadow-sm"
                              : "border-[#2a1812]/14 bg-[#faf3e8] text-[#221410] hover:border-[#7a0400]/45"
                          }`}
                        >
                          {isEn && opt.value === "Kombinasi" ? "Combo" : opt.value}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Jumlah Lembar */}
                <div>
                  <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#7b6355]">
                    {isEn ? "Quantity" : "Jumlah Lembar"}
                  </span>
                  <div className="inline-flex h-[44px] w-full items-center justify-between rounded-xl border border-[#2a1812]/14 bg-[#faf3e8] px-1.5">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label={isEn ? "Decrease quantity" : "Kurangi jumlah"}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#2a1812]/12 bg-[#fffbf4] text-[#221410] transition-colors hover:border-[#7a0400]/45 hover:text-[#7a0400]"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-sm font-extrabold tabular-nums text-[#221410]">
                      {quantity} {unitLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                      aria-label={isEn ? "Increase quantity" : "Tambah jumlah"}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#2a1812]/12 bg-[#fffbf4] text-[#221410] transition-colors hover:border-[#7a0400]/45 hover:text-[#7a0400]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Warm Parchment Nota Atelier */}
            <div className="flex flex-col justify-between border-t border-[#2a1812]/12 bg-[#f4ebdc] p-6 sm:p-9 lg:col-span-5 lg:border-l lg:border-t-0 lg:p-10">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7b6355]">
                    {isEn ? "Quote Summary" : "Ringkasan Estimasi"}
                  </p>
                  <span className="rounded-full border border-[#2a1812]/12 bg-[#fffbf4] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5e493d]">
                    Ready &amp; Custom
                  </span>
                </div>

                {/* Itemized Summary */}
                <dl className="mt-4 space-y-2.5 border-y border-dashed border-[#2a1812]/18 py-4 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[#6b5548]">{isEn ? "Fabric Size" : "Ukuran Kain"}</dt>
                    <dd className="text-right font-semibold text-[#221410]">
                      {unitSizeDisplay}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[#6b5548]">{isEn ? "Technique" : "Teknik Batik"}</dt>
                    <dd className="font-semibold text-[#221410]">
                      {getLocalizedCategory(technique, lang)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[#6b5548]">{isEn ? "Total Fabric" : "Total Kain"}</dt>
                    <dd className="font-semibold tabular-nums text-[#221410]">
                      {estimate.quantity} {unitLabel} ({totalMetersDisplay} m)
                    </dd>
                  </div>
                </dl>

                {/* Price / Custom Confirmation */}
                <div className="mt-5">
                  {isCustom ? (
                    <>
                      <p className="font-serif text-2xl font-bold leading-snug text-[#7a0400] sm:text-[1.75rem]">
                        {isEn ? "Confirm via WhatsApp" : "Konfirmasi via WhatsApp"}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#5e493d]">
                        {isEn ? `Official 2.5 m ${getLocalizedCategory(technique, lang)} ref: ` : `Acuan resmi 2,5 m Batik ${technique}: `}
                        <strong className="font-bold text-[#221410]">
                          {formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"][technique])}
                          /{isEn ? "sheet" : "lembar"}
                        </strong>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-3xl font-black tracking-tight tabular-nums text-[#221410] sm:text-4xl">
                        {formatRupiah(estimate.totalPrice)}
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#5e493d]">
                        {formatRupiah(estimate.unitPrice)} / {isEn ? "sheet" : "lembar"}
                      </p>
                    </>
                  )}

                  <p className="mt-2.5 text-[11px] leading-relaxed text-[#6b5548]">
                    * {getPriceDisclaimer(lang)}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7a0400] px-5 py-3.5 text-sm font-bold text-[#fffbf4] shadow-[0_10px_24px_-10px_rgba(122,4,0,0.5)] transition-all hover:brightness-110 active:scale-[0.99]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isCustom
                      ? isEn
                        ? "Ask Custom Price on WhatsApp"
                        : "Tanya Harga Custom di WhatsApp"
                      : isEn
                      ? "Send Quote to WhatsApp"
                      : "Kirim Estimasi ke WhatsApp"}
                  </span>
                </a>

                <Link
                  href="/custom"
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#5e493d] transition-colors hover:text-[#7a0400]"
                >
                  <span>
                    {isEn
                      ? "Open Full Calculator & Official Price Table"
                      : "Buka Kalkulator Lengkap & Tabel Harga Resmi"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

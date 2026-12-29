"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calculator,
  MessageCircle,
  Move,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { formatRupiah, getPriceDisclaimer } from "@/lib/pricing";
import { computeCoverLoupeStyle } from "@/lib/loupe";
import type { CatalogProduct } from "@/lib/types";
import { buildProductOrderUrl } from "@/lib/whatsapp";
import {
  getLocalizedCategory,
  getLocalizedProduct,
  getLocalizedStockStatus,
} from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

type InspectMode = "loupe25" | "loupe40" | "pan";

const HOTSPOTS = [
  {
    id: 1,
    x: 34,
    y: 36,
    label: "Detail Isen-Isen",
    labelEn: "Isen-Isen Detail",
    note: "Titik dan garis halus pengisi motif dikerjakan telaten agar kain tampak hidup dari dekat.",
    noteEn: "Delicate filler dots and fine lines are drawn carefully so the motif feels alive up close.",
  },
  {
    id: 2,
    x: 68,
    y: 44,
    label: "Garis Malam",
    labelEn: "Beeswax Lines",
    note: "Batas warna tegas hasil goresan malam canting/cap menjaga presisi tepi ornamen utama.",
    noteEn: "Crisp borders formed by canting or stamp wax keep every main ornament edge precise.",
  },
  {
    id: 3,
    x: 48,
    y: 72,
    label: "Serat & Pewarnaan",
    labelEn: "Weave & Dyeing",
    note: "Warna meresap rata ke serat kain mori asli — foto ditampilkan tanpa filter warna.",
    noteEn: "Dye absorbs evenly into authentic cotton mori weave — photo shown with zero color filters.",
  },
] as const;

interface MotifZoomModalProps {
  product: CatalogProduct | null;
  onClose: () => void;
  onJumpToCalculator: (product: CatalogProduct) => void;
}

export default function MotifZoomModal({
  product,
  onClose,
  onJumpToCalculator,
}: MotifZoomModalProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const localizedProduct = product ? getLocalizedProduct(product, lang) : null;
  const [mode, setMode] = useState<InspectMode>("loupe25");
  const [loupe, setLoupe] = useState({
    x: 50,
    y: 50,
    visible: true,
    isTouch: false,
  });
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasImgRef = useRef<HTMLImageElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [imgNatural, setImgNatural] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!product) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [product, onClose]);

  useEffect(() => {
    if (!product) return;
    setMode("loupe25");
    setLoupe({ x: 50, y: 50, visible: true, isTouch: false });
    setActiveHotspot(null);
    setPan({ x: 0, y: 0 });
    const img = canvasImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgNatural({ width: img.naturalWidth, height: img.naturalHeight });
    } else {
      setImgNatural({ width: 0, height: 0 });
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [product]);

  function updateCoordsFromClient(
    clientX: number,
    clientY: number,
    isTouch: boolean
  ) {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCanvasSize((prev) =>
        prev.width === rect.width && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height }
      );
    }
    const img = canvasImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgNatural((prev) =>
        prev.width === img.naturalWidth && prev.height === img.naturalHeight
          ? prev
          : { width: img.naturalWidth, height: img.naturalHeight }
      );
    }
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    setLoupe({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
      visible: true,
      isTouch,
    });
  }

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    if (mode === "pan") return;
    updateCoordsFromClient(event.clientX, event.clientY, false);
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (mode === "pan") return;
    const touch = event.touches[0];
    if (!touch) return;
    updateCoordsFromClient(touch.clientX, touch.clientY, true);
  }

  function handlePointerDownPan(event: PointerEvent<HTMLDivElement>) {
    if (mode !== "pan") return;
    dragStartRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMovePan(event: PointerEvent<HTMLDivElement>) {
    if (mode !== "pan" || !dragStartRef.current) return;
    const dx = event.clientX - dragStartRef.current.clientX;
    const dy = event.clientY - dragStartRef.current.clientY;
    setPan({
      x: Math.max(-220, Math.min(220, dragStartRef.current.panX + dx)),
      y: Math.max(-220, Math.min(220, dragStartRef.current.panY + dy)),
    });
  }

  function handlePointerUpPan() {
    dragStartRef.current = null;
  }

  function focusHotspot(spot: (typeof HOTSPOTS)[number]) {
    setActiveHotspot(spot.id);
    if (mode === "pan") {
      setMode("loupe25");
    }
    setLoupe({ x: spot.x, y: spot.y, visible: true, isTouch: false });
  }

  const zoomFactor = mode === "loupe40" ? 4 : 2.5;
  const zoomBadge = mode === "loupe40" ? "4×" : isEn ? "2.5×" : "2,5×";
  const lensSize = canvasSize.width >= 400 ? 160 : 128;
  const loupeStyle = computeCoverLoupeStyle({
    containerWidth: canvasSize.width,
    containerHeight: canvasSize.height,
    naturalWidth: imgNatural.width,
    naturalHeight: imgNatural.height,
    cursorXPercent: loupe.x,
    cursorYPercent: loupe.y,
    lensSize,
    zoom: zoomFactor,
  });
  const currentSpot = HOTSPOTS.find((spot) => spot.id === activeHotspot);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="motif-zoom-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#180d0b]/80 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="motif-zoom-title"
        >
          <motion.div
            key={product.slug}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl lg:grid lg:grid-cols-12"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? "Close motif inspection table" : "Tutup meja inspeksi motif"}
              className="absolute right-3 top-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] shadow-md transition-colors hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Left Panel: Interactive Fabric Inspection Canvas */}
            <div className="flex flex-col bg-[var(--bg-elevated)] p-3.5 sm:p-5 lg:col-span-7">
              {/* Mode Toggle Bar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pr-10 lg:pr-0">
                <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("loupe25");
                      setLoupe((prev) => ({ ...prev, visible: true }));
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                      mode === "loupe25"
                        ? "bg-[var(--bg-nav)] text-[var(--text-on-dark)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <Search className="h-3 w-3" aria-hidden="true" />
                    <span>{isEn ? "2.5× Loupe" : "Lensa 2,5×"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("loupe40");
                      setLoupe((prev) => ({ ...prev, visible: true }));
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                      mode === "loupe40"
                        ? "bg-[var(--bg-nav)] text-[var(--text-on-dark)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <Search className="h-3 w-3" aria-hidden="true" />
                    <span>{isEn ? "4× Loupe" : "Lensa 4×"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("pan")}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                      mode === "pan"
                        ? "bg-[var(--bg-nav)] text-[var(--text-on-dark)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <Move className="h-3 w-3" aria-hidden="true" />
                    <span>{isEn ? "Full Pan" : "Geser Penuh"}</span>
                  </button>
                </div>

                {mode === "pan" && (
                  <button
                    type="button"
                    onClick={() => setPan({ x: 0, y: 0 })}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Inspection Canvas */}
              <div
                ref={canvasRef}
                onMouseMove={handleMouseMove}
                onMouseEnter={handleMouseMove}
                onTouchStart={handleTouchMove}
                onTouchMove={handleTouchMove}
                onPointerDown={handlePointerDownPan}
                onPointerMove={handlePointerMovePan}
                onPointerUp={handlePointerUpPan}
                onPointerCancel={handlePointerUpPan}
                className={`relative aspect-square w-full max-h-[54vh] select-none overflow-hidden rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[#1f1613] sm:max-h-[60vh] lg:max-h-[64vh] ${
                  mode === "pan"
                    ? "cursor-grab touch-none active:cursor-grabbing"
                    : "cursor-crosshair touch-none"
                }`}
              >
                <div
                  className="relative h-full w-full transition-transform duration-100 ease-out"
                  style={
                    mode === "pan"
                      ? {
                          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(2.2)`,
                        }
                      : undefined
                  }
                >
                  <Image
                    ref={canvasImgRef}
                    src={product.imageUrl}
                    alt={`Detail motif kain ${product.name} tanpa filter warna`}
                    fill
                    sizes="(max-width: 1024px) 92vw, 560px"
                    className="pointer-events-none object-cover object-center"
                    priority
                    onLoad={(event) => {
                      const target = event.currentTarget;
                      if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                        setImgNatural({
                          width: target.naturalWidth,
                          height: target.naturalHeight,
                        });
                      }
                    }}
                  />
                </div>

                {/* Interactive Craft Hotspots */}
                {mode !== "pan" &&
                  HOTSPOTS.map((spot) => {
                    const isActive = activeHotspot === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          focusHotspot(spot);
                        }}
                        aria-label={
                          isEn
                            ? `Focus on point ${spot.id}: ${spot.labelEn}`
                            : `Fokus ke titik ${spot.id}: ${spot.label}`
                        }
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                        className={`absolute z-20 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 text-xs font-extrabold shadow-lg transition-transform hover:scale-110 ${
                          isActive
                            ? "border-[#fffbf4] bg-[var(--brand-primary)] text-[#fffbf4] scale-110"
                            : "border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)]"
                        }`}
                      >
                        {spot.id}
                      </button>
                    );
                  })}

                {/* Craftsman Loupe (true 2.5x or 4x relative to rendered cover image) */}
                {mode !== "pan" && loupe.visible && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-full border-[3px] border-[#fffbf4] shadow-[0_10px_28px_rgba(0,0,0,0.55)] ring-2 ring-[var(--border-strong)]"
                    style={{
                      width: `${lensSize}px`,
                      height: `${lensSize}px`,
                      left: `${loupe.x}%`,
                      top: loupe.isTouch
                        ? `calc(${loupe.y}% - 72px)`
                        : `${loupe.y}%`,
                      transform: "translate(-50%, -50%)",
                      backgroundImage: `url('${product.imageUrl}')`,
                      backgroundRepeat: "no-repeat",
                      backgroundSize: loupeStyle.backgroundSize,
                      backgroundPosition: loupeStyle.backgroundPosition,
                    }}
                  >
                    {/* Subtle crosshair */}
                    <span className="absolute left-1/2 top-1/2 h-4 w-[1px] -translate-x-1/2 -translate-y-1/2 bg-white/70" />
                    <span className="absolute left-1/2 top-1/2 h-[1px] w-4 -translate-x-1/2 -translate-y-1/2 bg-white/70" />
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[var(--bg-nav)]/90 px-2 py-0.5 text-[10px] font-bold text-[#fffbf4]">
                      {zoomBadge}
                    </span>
                  </div>
                )}

                {/* Hint bar at bottom of canvas */}
                <div className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-[#1a100e]/80 px-3 py-1 text-[10px] font-medium text-[#f6efe4] backdrop-blur-sm">
                  {mode === "pan"
                    ? isEn
                      ? "Drag to inspect fabric weave"
                      : "Seret untuk menjelajahi serat kain"
                    : dict.zoomModal.hint}
                </div>
              </div>

              {/* Active Hotspot Note */}
              {currentSpot && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[var(--border-strong)]/30 bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[10px] font-bold text-[#fffbf4]">
                    {currentSpot.id}
                  </span>
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      {isEn ? currentSpot.labelEn : currentSpot.label}
                    </p>
                    <p className="mt-0.5 text-[var(--text-muted)]">
                      {isEn ? currentSpot.noteEn : currentSpot.note}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Panel: Info & Actions */}
            <div className="flex flex-col justify-between overflow-y-auto p-5 sm:p-6 lg:col-span-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <span className="rounded-full bg-[var(--bg-nav)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-on-dark)]">
                    {getLocalizedCategory(product.category, lang)}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                      product.stockStatus === "Ready Stock"
                        ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                        : "border-[var(--brand-accent)]/50 bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    }`}
                  >
                    {getLocalizedStockStatus(product.stockStatus, lang)}
                  </span>
                </div>

                <h3
                  id="motif-zoom-title"
                  className="mt-4 font-serif text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-4xl"
                >
                  {product.name}
                </h3>

                <p className="mt-2 font-display text-2xl font-black text-[var(--brand-primary)]">
                  {formatRupiah(product.price)}
                </p>

                {localizedProduct?.detailNote && (
                  <p className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]">
                    {localizedProduct.detailNote}
                  </p>
                )}

                <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
                  {localizedProduct?.description ?? product.description}
                </p>

                <div className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--bg-elevated)]/80 px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
                  <Sparkles
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-accent)]"
                    aria-hidden="true"
                  />
                  <span>
                    {isEn
                      ? "Authentic unretouched fabric photo — slight shade variance depends on your screen. "
                      : "Foto kain asli tanpa filter warna — warna dapat sedikit berbeda tergantung layar perangkat. "}
                    {getPriceDisclaimer(lang)}
                  </span>
                </div>

                {/* Hotspot shortcut chips */}
                <div className="mt-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    {isEn ? "Inspection Focus Points" : "Titik Fokus Inspeksi"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {HOTSPOTS.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => focusHotspot(spot)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          activeHotspot === spot.id
                            ? "border-[var(--border-strong)] bg-[var(--bg-nav)] text-[var(--text-on-dark)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <span className="font-bold">{spot.id}.</span>
                        <span>{isEn ? spot.labelEn : spot.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                <a
                  href={buildProductOrderUrl(product, lang)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-3 text-sm font-bold text-[var(--text-on-dark)] shadow-[0_3px_0_rgba(42,24,18,0.28)] transition-all hover:brightness-110"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.zoomModal.waBtn}</span>
                </a>

                <button
                  type="button"
                  onClick={() => onJumpToCalculator(product)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.zoomModal.calcBtn}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

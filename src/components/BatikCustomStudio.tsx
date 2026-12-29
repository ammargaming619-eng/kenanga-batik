"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowDown,
  Brush,
  Check,
  Copy,
  Download,
  Eraser,
  Eye,
  FlipHorizontal2,
  Grid2X2,
  PenTool,
  Redo2,
  RotateCcw,
  Sparkles,
  Stamp,
  Undo2,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import ScrollReveal from "./ScrollReveal";

const CANVAS_W = 720;
const CANVAS_H = 520;
const MAX_HISTORY = 20;

export type DrawTool = "canting" | "colet" | "stamp" | "eraser";
export type PatternMode = "free" | "mirror" | "tile";
export type StampId =
  | "kenanga"
  | "kawung"
  | "parang"
  | "daun"
  | "ceplok"
  | "cecek";

export interface ExportSpecSummary {
  lengthLabel: string;
  techniqueLabel: string;
  quantity: number;
  totalMetersLabel: string;
  estimateLabel: string;
  occasion?: string;
}

export interface CustomDesignState {
  hasStrokes: boolean;
  previewDataUrl: string | null;
  title: string;
  fabricColorName: string;
  fabricColorHex: string;
  exportSpecCard: (
    spec: ExportSpecSummary,
    format?: "png" | "jpg"
  ) => Promise<Blob | null>;
}

const FABRIC_COLORS = [
  { id: "mori", name: "Mori Krem", nameEn: "Cream Mori", hex: "#F8F1E3", isDark: false },
  { id: "soga", name: "Soga Cokelat", nameEn: "Soga Brown", hex: "#7C4B27", isDark: true },
  { id: "marun", name: "Marun Kenanga", nameEn: "Kenanga Maroon", hex: "#6E1412", isDark: true },
  { id: "indigo", name: "Indigo Malam", nameEn: "Night Indigo", hex: "#1E2D3B", isDark: true },
  { id: "hijau", name: "Hijau Kenanga", nameEn: "Kenanga Green", hex: "#29432F", isDark: true },
  { id: "hitam", name: "Hitam Malam", nameEn: "Charcoal Black", hex: "#1D1A18", isDark: true },
] as const;

const INK_SWATCHES = [
  { name: "Malam Krem", nameEn: "Cream Wax", hex: "#F5E6C4" },
  { name: "Emas Soga", nameEn: "Soga Gold", hex: "#C88A3B" },
  { name: "Marun Tua", nameEn: "Deep Maroon", hex: "#7A0400" },
  { name: "Cokelat Soga", nameEn: "Soga Brown", hex: "#5C351B" },
  { name: "Indigo Biru", nameEn: "Indigo Blue", hex: "#214668" },
  { name: "Hijau Daun", nameEn: "Leaf Green", hex: "#2E6A44" },
  { name: "Terakota", nameEn: "Terracotta", hex: "#B8472A" },
  { name: "Hitam Tinta", nameEn: "Ink Black", hex: "#1C1614" },
] as const;

const STAMPS: readonly { id: StampId; label: string }[] = [
  { id: "kenanga", label: "Kenanga" },
  { id: "kawung", label: "Kawung" },
  { id: "parang", label: "Parang" },
  { id: "daun", label: "Daun" },
  { id: "ceplok", label: "Ceplok" },
  { id: "cecek", label: "Cecek" },
];

function drawMoriWeave(
  ctx: CanvasRenderingContext2D,
  hex: string,
  w: number,
  h: number
) {
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, w, h);

  // Subtle woven cotton mori grain
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.fillStyle = "rgba(0,0,0,0.035)";
  for (let x = 0; x < w; x += 6) {
    ctx.fillRect(x, 0, 1, h);
  }
  // Delicate corner vignette so fabric feels tangible
  const vig = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.25,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72
  );
  vig.addColorStop(0, "rgba(255,255,255,0.04)");
  vig.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawBatikStamp(
  ctx: CanvasRenderingContext2D,
  stamp: StampId,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const r = size;

  switch (stamp) {
    case "kenanga": {
      // 5 curved ylang-ylang / kenanga petals + delicate inner dots
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5 - Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 0.42, -r * 0.42, r * 0.08, -r * 1.02);
        ctx.quadraticCurveTo(-r * 0.32, -r * 0.56, 0, 0);
        ctx.closePath();
        ctx.lineWidth = Math.max(1.8, r * 0.09);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -r * 0.16);
        ctx.lineTo(r * 0.03, -r * 0.68);
        ctx.lineWidth = Math.max(1.2, r * 0.055);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "kawung": {
      // Classic 4-lobe symmetrical Javanese Kawung motif
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.48, r * 0.28, r * 0.46, 0, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(1.8, r * 0.085);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, -r * 0.64, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "parang": {
      // Diagonal S-scroll wave bar + twin mlinjon diamonds
      ctx.rotate(-Math.PI / 4);
      ctx.lineWidth = Math.max(2.2, r * 0.13);
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, 0);
      ctx.bezierCurveTo(-r * 0.45, -r * 0.65, r * 0.45, r * 0.65, r * 0.95, 0);
      ctx.stroke();

      ctx.lineWidth = Math.max(1.4, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.28);
      ctx.bezierCurveTo(-r * 0.45, -r * 0.92, r * 0.45, r * 0.35, r * 0.95, -r * 0.28);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 0.28);
      ctx.bezierCurveTo(-r * 0.45, -r * 0.35, r * 0.45, r * 0.92, r * 0.95, r * 0.28);
      ctx.stroke();

      [-r * 0.42, r * 0.42].forEach((mx) => {
        ctx.beginPath();
        ctx.moveTo(mx, -r * 0.14);
        ctx.lineTo(mx + r * 0.1, 0);
        ctx.lineTo(mx, r * 0.14);
        ctx.lineTo(mx - r * 0.1, 0);
        ctx.closePath();
        ctx.fill();
      });
      break;
    }

    case "daun": {
      // Botanical batik leaf with central vein & side ribs
      ctx.rotate(-Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.9);
      ctx.quadraticCurveTo(r * 0.68, r * 0.15, 0, -r * 0.92);
      ctx.quadraticCurveTo(-r * 0.68, r * 0.15, 0, r * 0.9);
      ctx.closePath();
      ctx.lineWidth = Math.max(1.8, r * 0.09);
      ctx.stroke();

      ctx.lineWidth = Math.max(1.3, r * 0.055);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.lineTo(0, -r * 0.82);
      ctx.stroke();

      [-0.25, 0.08, 0.4].forEach((vy) => {
        ctx.beginPath();
        ctx.moveTo(0, r * vy);
        ctx.lineTo(r * 0.28, r * (vy - 0.2));
        ctx.moveTo(0, r * vy);
        ctx.lineTo(-r * 0.28, r * (vy - 0.2));
        ctx.stroke();
      });
      break;
    }

    case "ceplok": {
      // 8-point Javanese rosette geometric star
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const rad = i % 2 === 0 ? r * 0.92 : r * 0.42;
        const angle = (i * Math.PI) / 8 - Math.PI / 2;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineWidth = Math.max(1.8, r * 0.08);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.arc(
          Math.cos(angle) * r * 0.65,
          Math.sin(angle) * r * 0.65,
          r * 0.065,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      break;
    }

    case "cecek": {
      // Cluster of classic batik isen-isen dots
      const offsets: [number, number][] = [
        [0, 0],
        [0, -0.45],
        [0, 0.45],
        [-0.45, 0],
        [0.45, 0],
        [-0.35, -0.35],
        [0.35, -0.35],
        [-0.35, 0.35],
        [0.35, 0.35],
        [-0.78, -0.18],
        [0.78, 0.18],
        [-0.18, -0.78],
        [0.18, 0.78],
      ];
      offsets.forEach(([ox, oy], idx) => {
        ctx.beginPath();
        ctx.arc(
          ox * r,
          oy * r,
          idx === 0 ? r * 0.13 : r * 0.085,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
      break;
    }
  }

  ctx.restore();
}

function getPatternPoints(
  x: number,
  y: number,
  mode: PatternMode
): Array<{ x: number; y: number }> {
  if (mode === "mirror") {
    return [
      { x, y },
      { x: CANVAS_W - x, y },
    ];
  }
  if (mode === "tile") {
    const hw = CANVAS_W / 2;
    const hh = CANVAS_H / 2;
    const rx = ((x % hw) + hw) % hw;
    const ry = ((y % hh) + hh) % hh;
    return [
      { x: rx, y: ry },
      { x: rx + hw, y: ry },
      { x: rx, y: ry + hh },
      { x: rx + hw, y: ry + hh },
    ];
  }
  return [{ x, y }];
}

function canvasHasInk(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 16) {
    if (data[i] > 10) return true;
  }
  return false;
}

interface BatikCustomStudioProps {
  onDesignChange: (state: CustomDesignState) => void;
}

export default function BatikCustomStudio({
  onDesignChange,
}: BatikCustomStudioProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef(-1);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<DrawTool>("stamp");
  const [patternMode, setPatternMode] = useState<PatternMode>("tile");
  const [activeStamp, setActiveStamp] = useState<StampId>("kenanga");
  const [fabricColor, setFabricColor] = useState<(typeof FABRIC_COLORS)[number]>(
    FABRIC_COLORS[2]
  ); // Default Marun Kenanga so cream malam ink looks rich right away!
  const [inkColor, setInkColor] = useState<string>("#F5E6C4");
  const [brushSize, setBrushSize] = useState<number>(8);
  const [designTitle, setDesignTitle] = useState<string>("");
  const [hasStrokes, setHasStrokes] = useState<boolean>(false);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [previewTiled, setPreviewTiled] = useState<boolean>(false);
  const [tiledUrl, setTiledUrl] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Build crisp composited image (WITHOUT editor guide lines)
  const renderExportCanvas = useCallback(
    (width = CANVAS_W, height = CANVAS_H): HTMLCanvasElement | null => {
      const drawCanvas = drawCanvasRef.current;
      if (!drawCanvas) return null;
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const ctx = out.getContext("2d");
      if (!ctx) return null;
      drawMoriWeave(ctx, fabricColor.hex, width, height);
      ctx.drawImage(drawCanvas, 0, 0, width, height);
      return out;
    },
    [fabricColor.hex]
  );

  // Redraw visible canvas = fabric texture + transparent strokes + optional guide lines
  const redrawDisplay = useCallback(() => {
    const display = displayCanvasRef.current;
    const drawCanvas = drawCanvasRef.current;
    if (!display || !drawCanvas) return;
    const ctx = display.getContext("2d");
    if (!ctx) return;

    drawMoriWeave(ctx, fabricColor.hex, CANVAS_W, CANVAS_H);
    ctx.drawImage(drawCanvas, 0, 0);

    // Editor-only guide lines (never included in exported PNG/JPG)
    if (patternMode !== "free") {
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = fabricColor.isDark
        ? "rgba(245, 230, 196, 0.34)"
        : "rgba(42, 24, 18, 0.28)";

      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2, 0);
      ctx.lineTo(CANVAS_W / 2, CANVAS_H);
      if (patternMode === "tile") {
        ctx.moveTo(0, CANVAS_H / 2);
        ctx.lineTo(CANVAS_W, CANVAS_H / 2);
      }
      ctx.stroke();
      ctx.restore();
    }
  }, [fabricColor.hex, fabricColor.isDark, patternMode]);

  // Export high-res specification card (artwork + order summary strip)
  const exportSpecCard = useCallback(
    async (
      spec: ExportSpecSummary,
      format: "png" | "jpg" = "png"
    ): Promise<Blob | null> => {
      const drawCanvas = drawCanvasRef.current;
      if (!drawCanvas) return null;

      const cardW = 1080;
      const artH = 780;
      const footerH = 172;
      const cardH = artH + footerH;

      const out = document.createElement("canvas");
      out.width = cardW;
      out.height = cardH;
      const ctx = out.getContext("2d");
      if (!ctx) return null;

      // Top: Artwork with clean mori weave
      drawMoriWeave(ctx, fabricColor.hex, cardW, artH);
      ctx.drawImage(drawCanvas, 0, 0, cardW, artH);

      // Subtle hairline gold divider
      ctx.fillStyle = "#c88a3b";
      ctx.fillRect(0, artH, cardW, 5);

      // Bottom: Heritage espresso specification strip
      ctx.fillStyle = "#221410";
      ctx.fillRect(0, artH + 5, cardW, footerH - 5);

      ctx.fillStyle = "#d4a563";
      ctx.font = "700 18px sans-serif";
      ctx.fillText(
        "DESAIN MOTIF CUSTOM  •  KENANGA BATIK BAKULAN WETAN",
        44,
        artH + 46
      );

      ctx.fillStyle = "#fffbf4";
      ctx.font = "700 34px Georgia, serif";
      const safeTitle =
        designTitle.trim() || `Sketsa Motif ${fabricColor.name}`;
      ctx.fillText(safeTitle.slice(0, 42), 44, artH + 92);

      ctx.fillStyle = "#efe5d7";
      ctx.font = "500 20px sans-serif";
      ctx.fillText(
        `Ukuran: ${spec.lengthLabel}  •  Teknik: Batik ${spec.techniqueLabel}  •  ${spec.quantity} lembar (${spec.totalMetersLabel})`,
        44,
        artH + 132
      );

      // Right-aligned price & WA
      ctx.textAlign = "right";
      ctx.fillStyle = "#d4a563";
      ctx.font = "700 30px sans-serif";
      ctx.fillText(spec.estimateLabel, cardW - 44, artH + 90);

      ctx.fillStyle = "#dfd2c0";
      ctx.font = "500 18px sans-serif";
      ctx.fillText("WA Resmi: 0813-1001-8877", cardW - 44, artH + 132);
      ctx.textAlign = "left";

      return await new Promise<Blob | null>((resolve) => {
        const mime = format === "jpg" ? "image/jpeg" : "image/png";
        out.toBlob((blob) => resolve(blob), mime, 0.94);
      });
    },
    [designTitle, fabricColor.hex, fabricColor.name]
  );

  // Sync preview & state up to parent FabricCalculator
  const syncParentState = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    const strokesPresent = drawCanvas ? canvasHasInk(drawCanvas) : false;
    setHasStrokes(strokesPresent);

    let previewUrl: string | null = null;
    if (strokesPresent) {
      const thumb = renderExportCanvas(360, 260);
      previewUrl = thumb ? thumb.toDataURL("image/jpeg", 0.86) : null;
    }

    onDesignChange({
      hasStrokes: strokesPresent,
      previewDataUrl: previewUrl,
      title: designTitle.trim(),
      fabricColorName: fabricColor.name,
      fabricColorHex: fabricColor.hex,
      exportSpecCard,
    });
  }, [
    designTitle,
    exportSpecCard,
    fabricColor.hex,
    fabricColor.name,
    onDesignChange,
    renderExportCanvas,
  ]);

  // Initialize offscreen transparent drawing canvas + first blank history snapshot
  useEffect(() => {
    if (!drawCanvasRef.current) {
      const off = document.createElement("canvas");
      off.width = CANVAS_W;
      off.height = CANVAS_H;
      drawCanvasRef.current = off;
      const ctx = off.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        const initial = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
        historyRef.current = [initial];
        historyIdxRef.current = 0;
      }
    }
    redrawDisplay();
  }, [redrawDisplay]);

  // Keep visible canvas & parent in sync when color/title/mode changes
  useEffect(() => {
    redrawDisplay();
    syncParentState();
  }, [redrawDisplay, syncParentState]);

  const pushHistory = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const ctx = drawCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const trimmed = historyRef.current.slice(0, historyIdxRef.current + 1);
    trimmed.push(snap);
    if (trimmed.length > MAX_HISTORY) {
      trimmed.shift();
    }
    historyRef.current = trimmed;
    historyIdxRef.current = trimmed.length - 1;
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(false);
    syncParentState();
  }, [syncParentState]);

  const handleUndo = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas || historyIdxRef.current <= 0) return;
    const ctx = drawCanvas.getContext("2d");
    if (!ctx) return;
    historyIdxRef.current -= 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
    redrawDisplay();
    syncParentState();
  }, [redrawDisplay, syncParentState]);

  const handleRedo = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    if (
      !drawCanvas ||
      historyIdxRef.current >= historyRef.current.length - 1
    ) {
      return;
    }
    const ctx = drawCanvas.getContext("2d");
    if (!ctx) return;
    historyIdxRef.current += 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
    redrawDisplay();
    syncParentState();
  }, [redrawDisplay, syncParentState]);

  const handleReset = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const ctx = drawCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    pushHistory();
    redrawDisplay();
    setPreviewTiled(false);
    showToast(
      isEn
        ? "Canvas cleared — ready to draw a new motif."
        : "Kain dibersihkan — siap melukis motif baru."
    );
  }, [pushHistory, redrawDisplay, showToast]);

  const getCanvasPoint = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const applyStrokeSegment = (
    from: { x: number; y: number },
    to: { x: number; y: number }
  ) => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const ctx = drawCanvas.getContext("2d");
    if (!ctx) return;

    const fromPts = getPatternPoints(from.x, from.y, patternMode);
    const toPts = getPatternPoints(to.x, to.y, patternMode);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.lineWidth = brushSize * 2.2;
      ctx.globalAlpha = 1;
    } else if (tool === "colet") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = brushSize * 2.1;
      ctx.globalAlpha = 0.48;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = brushSize;
      ctx.globalAlpha = 0.96;
    }

    for (let i = 0; i < toPts.length; i++) {
      const a = fromPts[i] ?? toPts[i];
      const b = toPts[i];
      // Prevent ugly wrap-around jump line in tile mode
      if (Math.hypot(b.x - a.x, b.y - a.y) > CANVAS_W * 0.35) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    ctx.restore();
    redrawDisplay();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const pt = getCanvasPoint(event);

    if (tool === "stamp") {
      const ctx = drawCanvas.getContext("2d");
      if (!ctx) return;
      const targets = getPatternPoints(pt.x, pt.y, patternMode);
      const stampRadius = 20 + brushSize * 2.1;
      targets.forEach((p) => {
        drawBatikStamp(ctx, activeStamp, p.x, p.y, stampRadius, inkColor);
      });
      redrawDisplay();
      pushHistory();
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    applyStrokeSegment(pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const pt = getCanvasPoint(event);
    applyStrokeSegment(lastPointRef.current, pt);
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    pushHistory();
  };

  const handleDownload = async (format: "png" | "jpg") => {
    const out = renderExportCanvas(1080, 780);
    if (!out) return;
    const mime = format === "jpg" ? "image/jpeg" : "image/png";
    const dataUrl = out.toDataURL(mime, 0.94);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `motif-custom-kenanga-batik.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast(
      isEn
        ? `Design downloaded as ${format.toUpperCase()}!`
        : `Desain berhasil diunduh sebagai ${format.toUpperCase()}!`
    );
  };

  const handleCopyImage = async () => {
    try {
      const out = renderExportCanvas(1080, 780);
      if (!out || typeof ClipboardItem === "undefined" || !navigator.clipboard) {
        showToast(
          isEn
            ? "This browser does not support copying images — use Download PNG."
            : "Browser ini tidak mendukung salin gambar — gunakan tombol Unduh PNG."
        );
        return;
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        out.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) return;
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      showToast("Gambar disalin! Di WhatsApp Web tinggal tekan Ctrl+V.");
    } catch {
      showToast(
        isEn
          ? "Failed to copy image — please use Download PNG."
          : "Gagal menyalin gambar — silakan gunakan tombol Unduh PNG."
      );
    }
  };

  const handleToggleSheetPreview = () => {
    if (!previewTiled) {
      const out = renderExportCanvas(CANVAS_W, CANVAS_H);
      setTiledUrl(out ? out.toDataURL("image/png") : null);
      setPreviewTiled(true);
    } else {
      setPreviewTiled(false);
    }
  };

  const scrollToCalculator = () => {
    const el = document.getElementById("kalkulator");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectFabric = (fc: (typeof FABRIC_COLORS)[number]) => {
    setFabricColor(fc);
    // Smart ink contrast convenience when user hasn't drawn yet
    if (!hasStrokes) {
      setInkColor(fc.isDark ? "#F5E6C4" : "#7A0400");
    }
  };

  return (
    <section
      id="studio-motif"
      className="scroll-mt-16 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 py-12 sm:py-16"
      aria-labelledby="studio-motif-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <ScrollReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a6523]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.custom.eyebrow}</span>
            </p>
            <h1
              id="studio-motif-heading"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.75rem]"
            >
              {dict.custom.title}
            </h1>
          </div>
          <p className="max-w-md border-l-2 border-[#c88a3b] pl-4 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
            {dict.custom.desc}
          </p>
        </ScrollReveal>

        {/* Studio Workbench Card */}
        <ScrollReveal
          delay={0.06}
          className="mt-7 grid grid-cols-1 gap-5 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-[0_6px_0_rgba(42,24,18,0.1)] sm:p-6 lg:grid-cols-12"
        >
          {/* Left: Canvas Stage */}
          <div className="flex flex-col lg:col-span-8">
            {/* Top Utility Bar: Pattern Mode + History */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Mode pola otomatis"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              >
                {[
                  { id: "free" as const, label: isEn ? "Free" : "Bebas", icon: Brush },
                  {
                    id: "mirror" as const,
                    label: isEn ? "Mirror" : "Cermin",
                    icon: FlipHorizontal2,
                  },
                  { id: "tile" as const, label: isEn ? "Tile 2×2" : "Ubin 2×2", icon: Grid2X2 },
                ].map(({ id, label, icon: Icon }) => {
                  const active = patternMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPatternMode(id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? "bg-[#221410] text-[#fffbf4]"
                          : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  title={isEn ? "Undo" : "Urungkan (Undo)"}
                  aria-label={isEn ? "Undo" : "Urungkan"}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title={isEn ? "Redo" : "Ulangi (Redo)"}
                  aria-label={isEn ? "Redo" : "Ulangi"}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Redo2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleSheetPreview}
                  aria-pressed={previewTiled}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    previewTiled
                      ? "border-[#7a0400] bg-[#7a0400] text-[#fffbf4]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {previewTiled
                      ? isEn
                        ? "Back to Drawing"
                        : "Kembali Menggambar"
                      : isEn
                        ? "Preview Cloth"
                        : "Pratinjau Kain"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title={isEn ? "Clear canvas" : "Bersihkan kain"}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-bold text-[#7a0400] transition-colors hover:border-[#7a0400] hover:bg-[#7a0400]/5"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              </div>
            </div>

            {/* Canvas Viewport */}
            <div className="relative aspect-[18/13] w-full overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-[#221410] shadow-inner">
              <canvas
                ref={displayCanvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                aria-label="Kanvas desain motif batik custom"
                className={`block h-full w-full touch-none ${
                  tool === "stamp" ? "cursor-pointer" : "cursor-crosshair"
                }`}
              />

              {/* Subtle Empty Canvas Hint */}
              {!hasStrokes && !previewTiled && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                  <div className="rounded-full bg-[#1a0f0b]/65 px-4 py-2 text-center text-xs font-semibold text-[#fbf4ea] backdrop-blur-[2px]">
                    {tool === "stamp"
                      ? isEn
                        ? `Click / tap the cloth to stamp the ${
                            STAMPS.find((s) => s.id === activeStamp)?.label ?? ""
                          } motif`
                        : `Klik / sentuh kain untuk mengecap motif ${
                            STAMPS.find((s) => s.id === activeStamp)?.label ?? ""
                          }`
                      : isEn
                        ? "Drag your cursor or finger on the cloth to start drawing"
                        : "Goreskan kursor atau jari di atas kain untuk mulai menggambar"}
                  </div>
                </div>
              )}

              {/* 3x2 Repeating Fabric Sheet Preview Overlay */}
              {previewTiled && tiledUrl && (
                <div className="absolute inset-0 flex flex-col bg-[#1a0f0b]">
                  <div
                    className="grid flex-1 grid-cols-3 grid-rows-2"
                    aria-label="Pratinjau bentangan lembaran kain batik"
                  >
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="border border-white/5 bg-cover bg-center"
                        style={{ backgroundImage: `url('${tiledUrl}')` }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between bg-[#221410] px-3 py-2 text-[11px] font-semibold text-[#f3cfa0]">
                    <span>
                      {isEn
                        ? "Repeated Fabric Sheet Preview (3×2 Pattern)"
                        : "Pratinjau Bentangan Lembaran Kain (Pola 3×2)"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewTiled(false)}
                      className="cursor-pointer rounded bg-[#c88a3b] px-2.5 py-0.5 font-bold text-[#1e120d]"
                    >
                      {isEn ? "Close" : "Tutup"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Canvas Action Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDownload("png")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? "Download PNG" : "Unduh PNG"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload("jpg")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>JPG</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyImage}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? "Copy Image" : "Salin Gambar"}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={scrollToCalculator}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7a0400] px-3.5 py-1.5 text-xs font-bold text-[#fffbf4] transition-colors hover:bg-[#5c0300]"
              >
                <span>{isEn ? "Set Size & Send WA" : "Atur Ukuran & Kirim WA"}</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {feedbackMsg && (
              <p
                role="status"
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/25 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900"
              >
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{feedbackMsg}</span>
              </p>
            )}
          </div>

          {/* Right: Compact Heritage Controls */}
          <div className="flex flex-col gap-5 border-t border-[var(--border-subtle)] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            {/* 1. Tool Selector */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                1. {isEn ? "Artisan Tool" : "Alat Pengrajin"}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {[
                  { id: "stamp" as const, label: isEn ? "Instant Stamp" : "Cap Instan", icon: Stamp },
                  { id: "canting" as const, label: "Canting Tulis", icon: PenTool },
                  { id: "colet" as const, label: isEn ? "Colet Brush" : "Kuas Colet", icon: Brush },
                  { id: "eraser" as const, label: isEn ? "Eraser" : "Penghapus", icon: Eraser },
                ].map(({ id, label, icon: Icon }) => {
                  const active = tool === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTool(id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                        active
                          ? "border-[#221410] bg-[#221410] text-[#fffbf4]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Stamp Picker (visible when stamp tool active) */}
            {tool === "stamp" && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  2. {isEn ? "Choose Stamp Motif" : "Pilih Stempel Cap"}
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {STAMPS.map((st) => {
                    const active = activeStamp === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setActiveStamp(st.id)}
                        className={`cursor-pointer rounded-lg border px-2 py-2 text-center text-[11px] font-bold transition-colors ${
                          active
                            ? "border-[#c88a3b] bg-[#c88a3b]/20 text-[#221410] ring-1 ring-[#c88a3b]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Base Fabric Color */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {isEn ? "Base Fabric Color" : "Warna Dasar Kain"}{" "}
                <span className="font-semibold normal-case text-[var(--text-primary)]">
                  &bull; {isEn ? fabricColor.nameEn : fabricColor.name}
                </span>
              </p>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {FABRIC_COLORS.map((fc) => {
                  const active = fabricColor.id === fc.id;
                  const fcName = isEn ? fc.nameEn : fc.name;
                  return (
                    <button
                      key={fc.id}
                      type="button"
                      title={fcName}
                      aria-label={`${isEn ? "Base fabric color" : "Warna dasar kain"} ${fcName}`}
                      aria-pressed={active}
                      onClick={() => handleSelectFabric(fc)}
                      className={`h-8 w-full cursor-pointer rounded-lg border transition-transform ${
                        active
                          ? "scale-105 border-[#c88a3b] ring-2 ring-[#c88a3b]/60"
                          : "border-[var(--border-strong)]/40 hover:scale-105"
                      }`}
                      style={{ backgroundColor: fc.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* 4. Ink / Dye Color */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {isEn ? "Wax / Dye Color" : "Warna Malam / Pewarna"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {INK_SWATCHES.map((sw) => {
                  const active =
                    inkColor.toLowerCase() === sw.hex.toLowerCase();
                  const swName = isEn ? sw.nameEn : sw.name;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={swName}
                      aria-label={`${isEn ? "Stroke color" : "Warna goresan"} ${swName}`}
                      aria-pressed={active}
                      onClick={() => setInkColor(sw.hex)}
                      className={`h-7 w-7 cursor-pointer rounded-full border transition-transform ${
                        active
                          ? "scale-110 border-[#221410] ring-2 ring-[#c88a3b]"
                          : "border-[var(--border-strong)]/40 hover:scale-105"
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
                <label
                  title="Pilih warna bebas"
                  className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[10px] font-bold text-[var(--text-primary)]"
                >
                  +
                  <input
                    type="color"
                    value={inkColor}
                    onChange={(e) => setInkColor(e.target.value)}
                    aria-label="Pilih warna kustom"
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
              </div>
            </div>

            {/* 5. Brush / Stamp Size */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                <label htmlFor="studio-size-slider">
                  {tool === "stamp"
                    ? isEn
                      ? "Stamp Size"
                      : "Ukuran Cap"
                    : isEn
                      ? "Brush Size"
                      : "Ukuran Kuas"}
                </label>
                <span className="font-mono text-[var(--text-primary)]">
                  {brushSize}px
                </span>
              </div>
              <input
                id="studio-size-slider"
                type="range"
                min={2}
                max={26}
                step={1}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[var(--bg-elevated)] accent-[#7a0400]"
              />
            </div>

            {/* 6. Optional Custom Motif Title */}
            <div>
              <label
                htmlFor="studio-motif-title"
                className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]"
              >
                {isEn ? "Design Name" : "Nama Desain"}{" "}
                <span className="font-normal normal-case">
                  ({isEn ? "optional" : "opsional"})
                </span>
              </label>
              <input
                id="studio-motif-title"
                type="text"
                value={designTitle}
                onChange={(e) => setDesignTitle(e.target.value)}
                placeholder={isEn ? "Example: Twilight Kenanga" : "Contoh: Kenanga Senja"}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none"
              />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

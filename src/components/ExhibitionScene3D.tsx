"use client";

import React, {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";

export type CameraPresetKey = "overview" | "rack" | "table";

export const EXHIBITION_RACK_SLUGS = [
  "merak-kenanga",
  "parang",
  "sekar-jagad",
  "batik-edukasi-nusantara",
  "daun-kenanga-hijau",
  "kawung-emas-bantul",
  "indigo-lereng-bunga",
  "pelangi-kontemporer",
] as const;

export const EXHIBITION_TABLE_SLUGS = [
  "sekar-merah-tumpal",
  "ceplok-kunyit-soga",
  "kembang-malam-hijau",
  "gunungan-bambu-merah",
  "malam-soga-emas",
] as const;

const RACK_ITEMS: Array<{
  slug: string;
  imageUrl: string;
  tier: "top" | "bottom";
  slot: number;
  label: string;
}> = [
  {
    slug: "merak-kenanga",
    imageUrl: "/images/produk/merak-kenanga.jpg",
    tier: "top",
    slot: 0,
    label: "Merak Kenanga",
  },
  {
    slug: "parang",
    imageUrl: "/images/produk/parang-klasik.jpg",
    tier: "top",
    slot: 1,
    label: "Parang",
  },
  {
    slug: "sekar-jagad",
    imageUrl: "/images/produk/sekar-jagad.jpg",
    tier: "top",
    slot: 2,
    label: "Sekar Jagad",
  },
  {
    slug: "batik-edukasi-nusantara",
    imageUrl: "/images/produk/batik-edukasi-nusantara.jpg",
    tier: "top",
    slot: 3,
    label: "Batik Edukasi Nusantara",
  },
  {
    slug: "daun-kenanga-hijau",
    imageUrl: "/images/produk/daun-kenanga-hijau.jpg",
    tier: "bottom",
    slot: 0,
    label: "Daun Kenanga Hijau",
  },
  {
    slug: "kawung-emas-bantul",
    imageUrl: "/images/produk/kawung-emas-bantul.jpg",
    tier: "bottom",
    slot: 1,
    label: "Kawung Emas Bantul",
  },
  {
    slug: "indigo-lereng-bunga",
    imageUrl: "/images/produk/indigo-lereng-bunga.jpg",
    tier: "bottom",
    slot: 2,
    label: "Indigo Lereng Bunga",
  },
  {
    slug: "pelangi-kontemporer",
    imageUrl: "/images/produk/pelangi-kontemporer.jpg",
    tier: "bottom",
    slot: 3,
    label: "Pelangi Kontemporer",
  },
];

const TABLE_ITEMS: Array<{
  slug: string;
  imageUrl: string;
  xOffset: number;
  label: string;
}> = [
  {
    slug: "sekar-merah-tumpal",
    imageUrl: "/images/produk/sekar-merah-tumpal.jpg",
    xOffset: -0.78,
    label: "Sekar Merah Tumpal",
  },
  {
    slug: "ceplok-kunyit-soga",
    imageUrl: "/images/produk/ceplok-kunyit-soga.jpg",
    xOffset: -0.39,
    label: "Ceplok Kunyit Soga",
  },
  {
    slug: "kembang-malam-hijau",
    imageUrl: "/images/produk/kembang-malam-hijau.jpg",
    xOffset: 0,
    label: "Kembang Malam Hijau",
  },
  {
    slug: "gunungan-bambu-merah",
    imageUrl: "/images/produk/gunungan-bambu-merah.jpg",
    xOffset: 0.39,
    label: "Gunungan Bambu Merah",
  },
  {
    slug: "malam-soga-emas",
    imageUrl: "/images/produk/malam-soga-emas.jpg",
    xOffset: 0.78,
    label: "Malam Soga Emas",
  },
];

const LEFT_WALL_PHOTOS = [
  {
    src: "/images/pameran/suasana-booth-undagi.jpg",
    position: [-2.61, 1.56, 0.34] as [number, number, number],
    size: [0.68, 0.5] as [number, number],
  },
  {
    src: "/images/pameran/display-motif-merak.jpg",
    position: [-2.61, 1.56, -0.44] as [number, number, number],
    size: [0.68, 0.5] as [number, number],
  },
  {
    src: "/images/pameran/interaksi-pengrajin.jpg",
    position: [-2.61, 0.94, -0.05] as [number, number, number],
    size: [0.84, 0.56] as [number, number],
  },
] as const;

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: {
    pos: [0.25, 2.05, 5.45],
    target: [0.05, 1.15, -0.25],
  },
  rack: {
    pos: [2.45, 1.52, 2.55],
    target: [1.95, 1.15, 0.08],
  },
  table: {
    pos: [-1.55, 1.66, 2.8],
    target: [-1.02, 0.88, -0.2],
  },
};

export interface ExhibitionScene3DProps {
  cameraPreset: CameraPresetKey;
  presetTrigger: number;
  selectedSlug: string | null;
  onSelectProduct: (slug: string) => void;
  onHoverProduct?: (label: string | null) => void;
  onWebGLError?: () => void;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onError?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#23140f] px-6 text-center text-[#f6efe4]">
          <p className="font-serif text-xl font-bold">
            Mode 3D WebGL tidak tersedia di perangkat ini
          </p>
          <p className="mt-2 max-w-md text-sm text-[#f6efe4]/75">
            Beralih otomatis ke Galeri 2D agar Anda tetap dapat melihat foto asli
            Pameran Undagi dan seluruh motif Kenanga Batik.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function createTiledFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d6d1ca";
    ctx.fillRect(0, 0, 512, 512);

    const tile = 128;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        const shade = ((x / tile + y / tile) % 2 === 0) ? "#d9d4cd" : "#d2cdc6";
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, tile, tile);
      }
    }

    ctx.strokeStyle = "rgba(120, 112, 102, 0.25)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  return tex;
}

function createBazarSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d9622b";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 240);
    ctx.quadraticCurveTo(128, 320, 0, 240);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#221410";
    ctx.font = "700 44px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BAZAR", 128, 92);

    // Subtle geometric expo diamond emblem
    ctx.strokeStyle = "#221410";
    ctx.lineWidth = 8;
    ctx.save();
    ctx.translate(128, 178);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-30, -30, 60, 60);
    ctx.strokeRect(-14, -14, 28, 28);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRattanTextures(): {
  lightMap: THREE.CanvasTexture;
  darkMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const buildWeave = (
    base: string,
    strandA: string,
    strandB: string,
    groove: string
  ): THREE.CanvasTexture => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = groove;
      ctx.fillRect(0, 0, 512, 512);

      const cellW = 32;
      const cellH = 16;
      for (let row = 0; row < 512 / cellH; row++) {
        for (let col = 0; col < 512 / cellW; col++) {
          const x = col * cellW;
          const y = row * cellH;
          const stagger = row % 2 === 0 ? 0 : cellW / 2;
          const drawX = (x + stagger) % 512;

          // Draw wrapped-around strand segments cleanly
          const paintCell = (px: number) => {
            const grad = ctx.createLinearGradient(px, y, px, y + cellH);
            grad.addColorStop(0, groove);
            grad.addColorStop(0.22, strandA);
            grad.addColorStop(0.55, base);
            grad.addColorStop(0.84, strandB);
            grad.addColorStop(1, groove);
            ctx.fillStyle = grad;
            ctx.fillRect(px + 1, y + 1, cellW - 3, cellH - 2);

            // Fine horizontal woven fiber streaks
            ctx.fillStyle = "rgba(255,245,220,0.08)";
            ctx.fillRect(px + 2, y + 4, cellW - 5, 1.5);
            ctx.fillStyle = "rgba(50,30,10,0.12)";
            ctx.fillRect(px + 2, y + 10, cellW - 5, 1.5);
          };

          paintCell(drawX);
          if (drawX + cellW > 512) {
            paintCell(drawX - 512);
          }

          // Vertical cross-strand shadow tick
          ctx.fillStyle = "rgba(42,24,10,0.28)";
          ctx.fillRect((drawX + cellW - 3) % 512, y, 2, cellH);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = 4;
    return tex;
  };

  const lightMap = buildWeave("#dab26e", "#ecc98a", "#b78842", "#754f20");
  const darkMap = buildWeave("#a27442", "#b88751", "#785129", "#402810");

  // Matching grayscale bump map for tactile weave depth
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext("2d");
  if (bctx) {
    bctx.fillStyle = "#2b2b2b";
    bctx.fillRect(0, 0, 512, 512);
    const cellW = 32;
    const cellH = 16;
    for (let row = 0; row < 512 / cellH; row++) {
      for (let col = 0; col < 512 / cellW; col++) {
        const stagger = row % 2 === 0 ? 0 : cellW / 2;
        const px = (col * cellW + stagger) % 512;
        const y = row * cellH;
        const drawBump = (dx: number) => {
          const g = bctx.createLinearGradient(dx, y, dx, y + cellH);
          g.addColorStop(0, "#383838");
          g.addColorStop(0.5, "#f0f0f0");
          g.addColorStop(1, "#383838");
          bctx.fillStyle = g;
          bctx.fillRect(dx + 1.5, y + 1.5, cellW - 4, cellH - 3);
        };
        drawBump(px);
        if (px + cellW > 512) drawBump(px - 512);
      }
    }
  }
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { lightMap, darkMap, bumpMap };
}

function createDrapedClothGeometry(
  width: number,
  height: number,
  phase: number
): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(width, height, 10, 18);
  const pos = geometry.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // normalized t from top (0) to bottom (1)
    const t = (height / 2 - y) / height;

    // Gentle drape fold wrapping over the steel rail at the top
    const topBend = Math.exp(-t * 8.5) * -0.055;
    const wave =
      Math.sin((x / width) * Math.PI * 3.1 + phase) * 0.018 * Math.min(1, t * 1.45);
    const fallCurve = Math.sin(t * Math.PI * 0.9) * 0.025;
    const slightTaper = 1 + t * 0.04;

    pos.setX(i, x * slightTaper);
    pos.setZ(i, topBend + wave + fallCurve);
  }

  geometry.computeVertexNormals();
  return geometry;
}

function DrapedClothItem({
  texture,
  position,
  width,
  height,
  phase,
  slug,
  label,
  isSelected,
  onSelect,
  onHover,
}: {
  texture: THREE.Texture;
  position: [number, number, number];
  width: number;
  height: number;
  phase: number;
  slug: string;
  label: string;
  isSelected: boolean;
  onSelect: (slug: string) => void;
  onHover?: (label: string | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const geometry = useMemo(
    () => createDrapedClothGeometry(width, height, phase),
    [width, height, phase]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const targetY = position[1] + (hovered || isSelected ? 0.055 : 0);
    const targetZ = position[2] + (hovered || isSelected ? 0.04 : 0);
    const sway = Math.sin(t * 0.85 + phase) * 0.018;

    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 8)
    );
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      targetZ,
      Math.min(1, delta * 8)
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      sway,
      Math.min(1, delta * 4)
    );
  });

  const active = hovered || isSelected;

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
        onHover?.(label);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
        onHover?.(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(slug);
      }}
    >
      {/* Hanging loop bar cap */}
      <mesh position={[0, height / 2 - 0.01, -0.025]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, width * 0.98, 12]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.85}
          metalness={0.02}
          emissive={active ? "#b68d40" : "#000000"}
          emissiveIntensity={active ? 0.18 : 0}
        />
      </mesh>

      {/* Main draped fabric */}
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={texture}
          roughness={0.86}
          metalness={0.02}
          side={THREE.DoubleSide}
          emissive={active ? "#b68d40" : "#000000"}
          emissiveIntensity={active ? 0.14 : 0}
        />
      </mesh>

      {/* Gold selection bar indicator */}
      {active && (
        <mesh position={[0, height / 2 + 0.025, 0.03]}>
          <boxGeometry args={[width + 0.02, 0.018, 0.018]} />
          <meshStandardMaterial
            color="#d4a853"
            emissive="#d4a853"
            emissiveIntensity={0.6}
          />
        </mesh>
      )}
    </group>
  );
}

function FoldedClothItem({
  texture,
  position,
  slug,
  label,
  isSelected,
  onSelect,
  onHover,
}: {
  texture: THREE.Texture;
  position: [number, number, number];
  slug: string;
  label: string;
  isSelected: boolean;
  onSelect: (slug: string) => void;
  onHover?: (label: string | null) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const targetY = position[1] + (hovered || isSelected ? 0.032 : 0);
    ref.current.position.y = THREE.MathUtils.lerp(
      ref.current.position.y,
      targetY,
      Math.min(1, delta * 9)
    );
  });

  const active = hovered || isSelected;

  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
        onHover?.(label);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
        onHover?.(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(slug);
      }}
    >
      {/* Lower stacked fold */}
      <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.31, 0.036, 0.36]} />
        <meshStandardMaterial map={texture} roughness={0.88} metalness={0.01} />
      </mesh>
      {/* Upper neat fold */}
      <mesh position={[0, 0.045, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[0.29, 0.024, 0.33]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.86}
          metalness={0.01}
          emissive={active ? "#d4a853" : "#000000"}
          emissiveIntensity={active ? 0.16 : 0}
        />
      </mesh>
      {/* Active golden edge marker */}
      {active && (
        <mesh position={[0, 0.06, 0.155]}>
          <boxGeometry args={[0.27, 0.008, 0.012]} />
          <meshStandardMaterial
            color="#d4a853"
            emissive="#d4a853"
            emissiveIntensity={0.65}
          />
        </mesh>
      )}
    </group>
  );
}

type WovenBagVariant = "tote" | "bucket" | "round" | "clutch";

function createTaperedToteGeometry(
  topW: number,
  bottomW: number,
  height: number,
  topD: number,
  bottomD: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(1, height, 1, 4, 6, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y + height / 2) / height; // 0 bottom -> 1 top
    const w = THREE.MathUtils.lerp(bottomW, topW, t);
    const d = THREE.MathUtils.lerp(bottomD, topD, t);
    // Subtle corner softening
    const round = 1 - 0.04 * (x * x) * (z * z);
    pos.setX(i, x * w * round);
    pos.setZ(i, z * d * round);
  }
  geo.computeVertexNormals();
  return geo;
}

function WovenBagProp({
  position,
  rotationY = 0,
  map,
  bumpMap,
  variant = "tote",
  trimColor = "#2d1d13",
  scale = 1,
  showHook = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  map: THREE.Texture;
  bumpMap: THREE.Texture;
  variant?: WovenBagVariant;
  trimColor?: string;
  scale?: number;
  showHook?: boolean;
}) {
  const geometries = useMemo(() => {
    if (variant === "tote") {
      return {
        body: createTaperedToteGeometry(0.24, 0.19, 0.21, 0.105, 0.082),
      };
    }
    if (variant === "bucket") {
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.068, 0.0),
        new THREE.Vector2(0.075, 0.02),
        new THREE.Vector2(0.088, 0.11),
        new THREE.Vector2(0.102, 0.195),
        new THREE.Vector2(0.098, 0.205),
        new THREE.Vector2(0.086, 0.198),
        new THREE.Vector2(0.072, 0.04),
        new THREE.Vector2(0.0, 0.03),
      ];
      return { body: new THREE.LatheGeometry(pts, 28) };
    }
    if (variant === "clutch") {
      const flapShape = new THREE.Shape();
      flapShape.moveTo(-0.12, 0.068);
      flapShape.lineTo(0.12, 0.068);
      flapShape.lineTo(0.09, -0.008);
      flapShape.quadraticCurveTo(0, -0.032, -0.09, -0.008);
      flapShape.closePath();
      const flap = new THREE.ExtrudeGeometry(flapShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 2,
      });
      flap.center();
      return { body: flap };
    }
    return null;
  }, [variant]);

  useEffect(() => {
    return () => {
      geometries?.body.dispose();
    };
  }, [geometries]);

  const hookEl = showHook ? (
    <group position={[0, variant === "round" ? 0.27 : 0.295, -0.015]}>
      <mesh>
        <torusGeometry args={[0.02, 0.0045, 8, 16, Math.PI * 1.4]} />
        <meshStandardMaterial color="#24201d" roughness={0.42} metalness={0.78} />
      </mesh>
    </group>
  ) : null;

  if (variant === "round") {
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Rounded drum body facing forward */}
        <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.105, 0.105, 0.072, 32]} />
          <meshStandardMaterial
            map={map}
            bumpMap={bumpMap}
            bumpScale={0.016}
            roughness={0.86}
            metalness={0.02}
          />
        </mesh>
        {/* Braided front & back outer rims */}
        {[-0.036, 0.036].map((zOff) => (
          <mesh key={zOff} position={[0, 0.105, zOff]} castShadow>
            <torusGeometry args={[0.102, 0.009, 10, 32]} />
            <meshStandardMaterial color={trimColor} roughness={0.78} />
          </mesh>
        ))}
        {/* Leather strap clasp & wooden button on front */}
        <mesh position={[0, 0.155, 0.04]} castShadow>
          <boxGeometry args={[0.026, 0.075, 0.008]} />
          <meshStandardMaterial color={trimColor} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.122, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.008, 14]} />
          <meshStandardMaterial color="#b88a44" roughness={0.4} metalness={0.55} />
        </mesh>
        {/* Upright circular top handle */}
        <mesh position={[0, 0.205, 0]} castShadow>
          <torusGeometry args={[0.058, 0.008, 10, 24, Math.PI]} />
          <meshStandardMaterial color={trimColor} roughness={0.62} />
        </mesh>
        {hookEl}
      </group>
    );
  }

  if (variant === "bucket") {
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
        {geometries && (
          <mesh geometry={geometries.body} castShadow receiveShadow>
            <meshStandardMaterial
              map={map}
              bumpMap={bumpMap}
              bumpScale={0.018}
              roughness={0.86}
              metalness={0.02}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
        {/* Dark recessed interior base */}
        <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.088, 24]} />
          <meshStandardMaterial color="#1f140e" roughness={0.95} />
        </mesh>
        {/* Thick woven upper rim */}
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.098, 0.01, 10, 28]} />
          <meshStandardMaterial color={trimColor} roughness={0.76} />
        </mesh>
        {/* Upright front & back arched handles */}
        {[-0.088, 0.088].map((zOff) => (
          <group key={zOff} position={[0, 0.2, zOff]}>
            <mesh castShadow>
              <torusGeometry args={[0.056, 0.0075, 8, 22, Math.PI]} />
              <meshStandardMaterial color={trimColor} roughness={0.62} />
            </mesh>
            {[-0.056, 0.056].map((xRivet) => (
              <mesh
                key={xRivet}
                position={[xRivet, -0.008, zOff > 0 ? 0.005 : -0.005]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.006, 0.006, 0.006, 10]} />
                <meshStandardMaterial color="#c99b4f" roughness={0.35} metalness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Wooden front button accent */}
        <mesh position={[0, 0.155, 0.098]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 14]} />
          <meshStandardMaterial color="#d2a562" roughness={0.55} />
        </mesh>
        {hookEl}
      </group>
    );
  }

  if (variant === "clutch") {
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Main slim pouch body sitting flat on y=0 */}
        <mesh position={[0, 0.058, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.25, 0.116, 0.056]} />
          <meshStandardMaterial
            map={map}
            bumpMap={bumpMap}
            bumpScale={0.014}
            roughness={0.86}
            metalness={0.02}
          />
        </mesh>
        {/* Envelope flap */}
        {geometries && (
          <mesh
            geometry={geometries.body}
            position={[0, 0.088, 0.031]}
            rotation={[0.08, 0, 0]}
            castShadow
          >
            <meshStandardMaterial color={trimColor} roughness={0.62} metalness={0.05} />
          </mesh>
        )}
        {/* Brass clasp buckle */}
        <mesh position={[0, 0.052, 0.038]}>
          <boxGeometry args={[0.024, 0.018, 0.008]} />
          <meshStandardMaterial color="#d1a454" roughness={0.32} metalness={0.78} />
        </mesh>
        {/* Slight rear top piping */}
        <mesh position={[0, 0.118, 0]}>
          <boxGeometry args={[0.252, 0.008, 0.058]} />
          <meshStandardMaterial color={trimColor} roughness={0.68} />
        </mesh>
      </group>
    );
  }

  // Default: "tote" — structured tapered woven shopper bag with twin upright handles
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {geometries && (
        <mesh geometry={geometries.body} position={[0, 0.105, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={map}
            bumpMap={bumpMap}
            bumpScale={0.016}
            roughness={0.85}
            metalness={0.03}
          />
        </mesh>
      )}
      {/* Recessed dark bag interior opening at top */}
      <mesh position={[0, 0.211, 0]}>
        <boxGeometry args={[0.205, 0.006, 0.078]} />
        <meshStandardMaterial color="#1d120c" roughness={0.96} />
      </mesh>
      {/* Top stitched leather trim border */}
      <mesh position={[0, 0.206, 0]}>
        <boxGeometry args={[0.244, 0.012, 0.108]} />
        <meshStandardMaterial color={trimColor} roughness={0.62} />
      </mesh>
      {/* Vertical leather straps + upright arched handles front & back */}
      {[-0.054, 0.054].map((zOff) => (
        <group key={zOff}>
          {[-0.055, 0.055].map((xStrap) => (
            <group key={xStrap}>
              <mesh position={[xStrap, 0.145, zOff]} castShadow>
                <boxGeometry args={[0.016, 0.125, 0.007]} />
                <meshStandardMaterial color={trimColor} roughness={0.62} />
              </mesh>
              <mesh
                position={[xStrap, 0.19, zOff + (zOff > 0 ? 0.004 : -0.004)]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.0055, 0.0055, 0.006, 10]} />
                <meshStandardMaterial color="#d2a556" roughness={0.35} metalness={0.76} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.208, zOff]} castShadow>
            <torusGeometry args={[0.055, 0.0085, 10, 24, Math.PI]} />
            <meshStandardMaterial color={trimColor} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {hookEl}
    </group>
  );
}

function createKaftanGeometry(): THREE.BufferGeometry {
  const radialSegs = 40;
  const heightSegs = 28;
  const yTop = 1.44;
  const yBottom = 0.48;
  const height = yTop - yBottom;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 top (shoulder) -> 1 bottom (hem)
    const y = yTop - v * height;

    // Anatomical dress-form envelope tapering smoothly at waist then flaring gently
    let rx = 0.175;
    let rz = 0.12;
    if (v < 0.2) {
      const k = v / 0.2;
      rx = THREE.MathUtils.lerp(0.185, 0.168, k);
      rz = THREE.MathUtils.lerp(0.105, 0.132, k);
    } else if (v < 0.36) {
      const k = (v - 0.2) / 0.16;
      rx = THREE.MathUtils.lerp(0.168, 0.145, k);
      rz = THREE.MathUtils.lerp(0.132, 0.112, k);
    } else {
      const k = (v - 0.36) / 0.64;
      rx = THREE.MathUtils.lerp(0.145, 0.265, Math.pow(k, 0.9));
      rz = THREE.MathUtils.lerp(0.112, 0.215, Math.pow(k, 0.9));
    }

    const foldFactor = Math.max(0, (v - 0.24) / 0.76);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const pleat =
        (Math.sin(theta * 7) * 0.015 + Math.sin(theta * 13 + 0.8) * 0.007) *
        foldFactor;
      const rX = rx + pleat;
      const rZ = rz + pleat * 0.85;

      positions.push(Math.sin(theta) * rX, y, Math.cos(theta) * rZ);
      uvs.push(u * 1.4, 1 - v);
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * (radialSegs + 1) + ix;
      const b = a + 1;
      const c = (iy + 1) * (radialSegs + 1) + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSleeveWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.19, 0.56, 8, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -0.095..0.095
    const y = pos.getY(i); // -0.28..0.28
    const t = (0.28 - y) / 0.56; // 0 top shoulder -> 1 bottom drape
    const spread = 0.02 + t * 0.085;
    const wave = Math.sin(t * Math.PI * 1.6) * 0.022 + Math.cos((x / 0.19) * Math.PI) * 0.025;
    const localX = side * (Math.abs(x + 0.095 * side) * 0.55 + spread * 0.6);
    pos.setX(i, localX);
    pos.setZ(i, wave - t * 0.02);
  }
  geo.computeVertexNormals();
  return geo;
}

function MannequinStand({
  position,
  rotationY = 0,
  drapeTexture,
  torsoColor,
  hasBelt = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  drapeTexture: THREE.Texture;
  torsoColor: string;
  hasBelt?: boolean;
}) {
  const assets = useMemo(() => {
    // Turned wooden center pole (y = 0.12 to y = 0.88)
    const polePts = [
      new THREE.Vector2(0.0, 0.11),
      new THREE.Vector2(0.036, 0.12),
      new THREE.Vector2(0.028, 0.18),
      new THREE.Vector2(0.052, 0.24), // Tripod hub ring
      new THREE.Vector2(0.034, 0.30),
      new THREE.Vector2(0.026, 0.36),
      new THREE.Vector2(0.042, 0.40), // Decorative turned ring
      new THREE.Vector2(0.026, 0.45),
      new THREE.Vector2(0.022, 0.82),
      new THREE.Vector2(0.038, 0.86),
      new THREE.Vector2(0.0, 0.88),
    ];
    const poleGeo = new THREE.LatheGeometry(polePts, 20);

    // 3 curved tripod legs arching OUTWARD and DOWN to rest flat on floor y=0
    const legGeos = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle) => {
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sinA * 0.032, 0.245, cosA * 0.032),
        new THREE.Vector3(sinA * 0.115, 0.195, cosA * 0.115),
        new THREE.Vector3(sinA * 0.175, 0.09, cosA * 0.175),
        new THREE.Vector3(sinA * 0.215, 0.016, cosA * 0.215),
      ]);
      return {
        angle,
        footX: sinA * 0.215,
        footZ: cosA * 0.215,
        geo: new THREE.TubeGeometry(curve, 18, 0.017, 10, false),
      };
    });

    // Anatomical dress-form torso (y = 0.84 to y = 1.50, scaled elliptically)
    const torsoPts = [
      new THREE.Vector2(0.0, 0.84),
      new THREE.Vector2(0.118, 0.85),
      new THREE.Vector2(0.148, 0.94),
      new THREE.Vector2(0.142, 1.03),
      new THREE.Vector2(0.118, 1.13), // Waist
      new THREE.Vector2(0.146, 1.28), // Bust
      new THREE.Vector2(0.156, 1.40), // Shoulders
      new THREE.Vector2(0.125, 1.46),
      new THREE.Vector2(0.062, 1.49), // Collar base
      new THREE.Vector2(0.056, 1.55), // Neck
      new THREE.Vector2(0.0, 1.555),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 28);
    torsoGeo.scale(1.16, 1, 0.78);

    const kaftanGeo = createKaftanGeometry();
    const leftWingGeo = createSleeveWingGeometry(-1);
    const rightWingGeo = createSleeveWingGeometry(1);

    return { poleGeo, legGeos, torsoGeo, kaftanGeo, leftWingGeo, rightWingGeo };
  }, []);

  useEffect(() => {
    return () => {
      assets.poleGeo.dispose();
      assets.legGeos.forEach((l) => l.geo.dispose());
      assets.torsoGeo.dispose();
      assets.kaftanGeo.dispose();
      assets.leftWingGeo.dispose();
      assets.rightWingGeo.dispose();
    };
  }, [assets]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Turned wooden vertical pole */}
      <mesh geometry={assets.poleGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#6f4020" roughness={0.56} metalness={0.04} />
      </mesh>

      {/* 3 curved wooden tripod legs resting squarely on floor */}
      {assets.legGeos.map((leg) => (
        <group key={leg.angle}>
          <mesh geometry={leg.geo} castShadow receiveShadow>
            <meshStandardMaterial color="#63381b" roughness={0.58} metalness={0.04} />
          </mesh>
          <mesh position={[leg.footX, 0.01, leg.footZ]} castShadow receiveShadow>
            <cylinderGeometry args={[0.022, 0.025, 0.02, 12]} />
            <meshStandardMaterial color="#422411" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Anatomical dress-form torso (dark jersey visible at neck & shoulders) */}
      <mesh geometry={assets.torsoGeo} castShadow receiveShadow>
        <meshStandardMaterial color={torsoColor} roughness={0.9} metalness={0.02} />
      </mesh>

      {/* Turned wooden/metallic neck finial cap */}
      <mesh position={[0, 1.565, 0]} castShadow>
        <cylinderGeometry args={[0.046, 0.052, 0.032, 18]} />
        <meshStandardMaterial color="#d4ccc0" roughness={0.34} metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.602, 0]} castShadow>
        <sphereGeometry args={[0.032, 16, 14]} />
        <meshStandardMaterial color="#c99f54" roughness={0.32} metalness={0.62} />
      </mesh>

      {/* Naturally pleated batik kaftan / outer dress (zero color filter) */}
      <mesh geometry={assets.kaftanGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={drapeTexture}
          roughness={0.86}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Left & right draped kimono/kaftan sleeve wings */}
      <mesh
        geometry={assets.leftWingGeo}
        position={[-0.175, 1.15, 0.01]}
        rotation={[0, -0.18, -0.06]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={drapeTexture}
          roughness={0.86}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        geometry={assets.rightWingGeo}
        position={[0.175, 1.15, 0.01]}
        rotation={[0, 0.18, 0.06]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={drapeTexture}
          roughness={0.86}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Optional black waist belt with thin brass buckle */}
      {hasBelt && (
        <group position={[0, 1.13, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.18, 0.85, 1]} castShadow>
            <torusGeometry args={[0.132, 0.015, 10, 32]} />
            <meshStandardMaterial color="#181513" roughness={0.55} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0, 0.124]} castShadow>
            <boxGeometry args={[0.044, 0.028, 0.01]} />
            <meshStandardMaterial color="#d2a556" roughness={0.32} metalness={0.78} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function CameraController({
  preset,
  trigger,
  controlsRef,
}: {
  preset: CameraPresetKey;
  trigger: number;
  controlsRef: React.RefObject<ComponentRef<typeof OrbitControls> | null>;
}) {
  const { camera } = useThree();
  const isTransitioning = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.pos));
  const desiredTarget = useRef(
    new THREE.Vector3(...CAMERA_PRESETS.overview.target)
  );

  useEffect(() => {
    const config = CAMERA_PRESETS[preset];
    desiredPos.current.set(...config.pos);
    desiredTarget.current.set(...config.target);
    isTransitioning.current = true;
  }, [preset, trigger]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cancel = () => {
      isTransitioning.current = false;
    };
    controls.addEventListener("start", cancel);
    return () => {
      controls.removeEventListener("start", cancel);
    };
  }, [controlsRef]);

  useFrame((_, delta) => {
    if (!isTransitioning.current || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 4.5);
    camera.position.lerp(desiredPos.current, alpha);
    controlsRef.current.target.lerp(desiredTarget.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.02 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.02
    ) {
      isTransitioning.current = false;
    }
  });

  return null;
}

function BoothInterior({
  selectedSlug,
  onSelectProduct,
  onHoverProduct,
}: {
  selectedSlug: string | null;
  onSelectProduct: (slug: string) => void;
  onHoverProduct?: (label: string | null) => void;
}) {
  const textureUrls = useMemo(
    () => [
      "/images/pameran/banner-undagi.jpg",
      ...RACK_ITEMS.map((i) => i.imageUrl),
      ...TABLE_ITEMS.map((i) => i.imageUrl),
      ...LEFT_WALL_PHOTOS.map((p) => p.src),
      "/images/produk/gunungan-bambu-merah.jpg",
      "/images/produk/pelangi-hijau-merah.jpg",
    ],
    []
  );

  const loadedTextures = useLoader(THREE.TextureLoader, textureUrls);

  useEffect(() => {
    loadedTextures.forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
    });
  }, [loadedTextures]);

  const procedural = useMemo(() => {
    return {
      floor: createTiledFloorTexture(),
      bazar: createBazarSignTexture(),
      rattan: createRattanTextures(),
    };
  }, []);

  useEffect(() => {
    return () => {
      procedural.floor.dispose();
      procedural.bazar.dispose();
      procedural.rattan.lightMap.dispose();
      procedural.rattan.darkMap.dispose();
      procedural.rattan.bumpMap.dispose();
    };
  }, [procedural]);

  const bannerTex = loadedTextures[0];
  const rackStart = 1;
  const tableStart = rackStart + RACK_ITEMS.length;
  const wallPhotoStart = tableStart + TABLE_ITEMS.length;
  const leftMannequinTex = loadedTextures[wallPhotoStart + LEFT_WALL_PHOTOS.length];
  const rightMannequinTex =
    loadedTextures[wallPhotoStart + LEFT_WALL_PHOTOS.length + 1];

  return (
    <group>
      {/* Tiled expo floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0.5]}
        receiveShadow
      >
        <planeGeometry args={[20, 18]} />
        <meshStandardMaterial map={procedural.floor} roughness={0.82} metalness={0.04} />
      </mesh>

      {/* Masking tape booth boundary border on floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.004, 1.02]}>
        <planeGeometry args={[5.75, 0.06]} />
        <meshStandardMaterial color="#cbb994" roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.95, 0.004, -0.05]}>
        <planeGeometry args={[0.06, 2.2]} />
        <meshStandardMaterial color="#cbb994" roughness={0.92} />
      </mesh>

      {/* Cobalt blue expo rug under folding table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.78, 0.008, -0.22]} receiveShadow>
        <planeGeometry args={[2.55, 1.48]} />
        <meshStandardMaterial color="#1e64a8" roughness={0.95} />
      </mesh>

      {/* Exhibition back wall */}
      <mesh position={[0, 1.425, -1.18]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 2.85, 0.08]} />
        <meshStandardMaterial color="#efeae3" roughness={0.92} />
      </mesh>

      {/* Subtle vertical panel joints matching real expo wall */}
      {[-1.35, 0, 1.35].map((x) => (
        <mesh key={x} position={[x, 1.425, -1.138]}>
          <boxGeometry args={[0.012, 2.84, 0.006]} />
          <meshStandardMaterial color="#dad2c7" roughness={0.9} />
        </mesh>
      ))}

      {/* Left partition wall */}
      <mesh position={[-2.68, 1.425, -0.04]} receiveShadow castShadow>
        <boxGeometry args={[0.08, 2.85, 2.34]} />
        <meshStandardMaterial color="#ece7df" roughness={0.92} />
      </mesh>

      {/* Overhead track lighting bar & spotlights */}
      <mesh position={[0, 2.87, -0.96]} castShadow>
        <boxGeometry args={[5.2, 0.06, 0.08]} />
        <meshStandardMaterial color="#2b2623" roughness={0.5} metalness={0.5} />
      </mesh>
      {[-1.35, 0, 1.75].map((x) => (
        <group key={x} position={[x, 2.78, -0.82]}>
          <mesh rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.065, 0.14, 12]} />
            <meshStandardMaterial color="#2b2623" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0, -0.05, 0.04]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive="#ffe3a8"
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      ))}

      {/* Real Pameran Undagi Banner centered on back wall */}
      <mesh position={[-0.08, 2.02, -1.125]} castShadow>
        <planeGeometry args={[2.38, 1.21]} />
        <meshStandardMaterial map={bannerTex} roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Orange BAZAR hanging sign on upper-right */}
      <group position={[2.22, 2.52, -1.02]}>
        <mesh>
          <planeGeometry args={[0.52, 0.64]} />
          <meshStandardMaterial
            map={procedural.bazar}
            transparent
            alphaTest={0.2}
            side={THREE.DoubleSide}
            roughness={0.72}
          />
        </mesh>
      </group>

      {/* Framed documentary photos on left partition wall */}
      {LEFT_WALL_PHOTOS.map((photo, idx) => {
        const tex = loadedTextures[wallPhotoStart + idx];
        return (
          <group
            key={photo.src}
            position={photo.position}
            rotation={[0, Math.PI / 2, 0]}
          >
            {/* Dark espresso frame */}
            <mesh castShadow>
              <boxGeometry args={[photo.size[0] + 0.07, photo.size[1] + 0.07, 0.032]} />
              <meshStandardMaterial color="#341914" roughness={0.65} />
            </mesh>
            {/* Cream mat */}
            <mesh position={[0, 0, 0.018]}>
              <planeGeometry args={[photo.size[0] + 0.03, photo.size[1] + 0.03]} />
              <meshStandardMaterial color="#f6efe4" roughness={0.85} />
            </mesh>
            {/* Authentic photo */}
            <mesh position={[0, 0, 0.021]}>
              <planeGeometry args={[photo.size[0], photo.size[1]]} />
              <meshStandardMaterial map={tex} roughness={0.76} />
            </mesh>
          </group>
        );
      })}

      {/* Small side bag table (left-back behind main table) */}
      <group position={[-1.92, 0, -0.78]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.04, 0.48]} />
          <meshStandardMaterial color="#b58347" roughness={0.68} />
        </mesh>
        {[
          [-0.38, -0.19],
          [0.38, -0.19],
          [-0.38, 0.19],
          [0.38, 0.19],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.36, lz]} castShadow>
            <boxGeometry args={[0.032, 0.72, 0.032]} />
            <meshStandardMaterial color="#252220" roughness={0.5} metalness={0.55} />
          </mesh>
        ))}
        <WovenBagProp
          position={[-0.2, 0.74, 0.03]}
          rotationY={0.18}
          variant="tote"
          map={procedural.rattan.lightMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#24160e"
          scale={1.32}
        />
        <WovenBagProp
          position={[0.2, 0.74, -0.02]}
          rotationY={-0.25}
          variant="tote"
          map={procedural.rattan.darkMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#3b2415"
          scale={1.18}
        />
      </group>

      {/* Main folding wooden table with 5 clickable folded batik cloths */}
      <group position={[-0.95, 0, -0.22]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.04, 0.045, 0.68]} />
          <meshStandardMaterial color="#b88446" roughness={0.66} />
        </mesh>
        {/* Black steel folding legs */}
        {[
          [-0.92, -0.27],
          [0.92, -0.27],
          [-0.92, 0.27],
          [0.92, 0.27],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.37, lz]} castShadow>
            <boxGeometry args={[0.035, 0.74, 0.035]} />
            <meshStandardMaterial color="#201e1c" roughness={0.48} metalness={0.6} />
          </mesh>
        ))}
        {/* Cross stabilizer bar */}
        <mesh position={[0, 0.24, -0.27]}>
          <boxGeometry args={[1.82, 0.025, 0.025]} />
          <meshStandardMaterial color="#201e1c" roughness={0.5} metalness={0.6} />
        </mesh>

        {TABLE_ITEMS.map((item, idx) => (
          <FoldedClothItem
            key={item.slug}
            texture={loadedTextures[tableStart + idx]}
            position={[item.xOffset, 0.764, 0.04]}
            slug={item.slug}
            label={item.label}
            isSelected={selectedSlug === item.slug}
            onSelect={onSelectProduct}
            onHover={onHoverProduct}
          />
        ))}
      </group>

      {/* White rectangular display plinth with rattan craft bags */}
      <group position={[0.66, 0, -0.02]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.28, 0.48, 0.56]} />
          <meshStandardMaterial color="#f5f3ef" roughness={0.72} />
        </mesh>
        <WovenBagProp
          position={[-0.46, 0.48, 0.04]}
          rotationY={0.2}
          variant="tote"
          map={procedural.rattan.darkMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#22140d"
          scale={1.06}
        />
        <WovenBagProp
          position={[-0.21, 0.48, -0.05]}
          rotationY={-0.15}
          variant="bucket"
          map={procedural.rattan.lightMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#5c381b"
          scale={0.94}
        />
        <WovenBagProp
          position={[0.02, 0.48, 0.1]}
          rotationY={0.12}
          variant="clutch"
          map={procedural.rattan.darkMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#2e1b10"
          scale={1.02}
        />
        <WovenBagProp
          position={[0.24, 0.48, -0.04]}
          rotationY={-0.24}
          variant="tote"
          map={procedural.rattan.lightMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#4f3018"
          scale={0.92}
        />
        <WovenBagProp
          position={[0.47, 0.48, 0.05]}
          rotationY={-0.38}
          variant="round"
          map={procedural.rattan.lightMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#5e3a1c"
          scale={1.04}
        />
      </group>

      {/* Left wooden mannequin stand (terracotta kaftan drape with black waist belt) */}
      <MannequinStand
        position={[-2.18, 0, 0.22]}
        rotationY={0.34}
        drapeTexture={leftMannequinTex}
        torsoColor="#191716"
        hasBelt
      />

      {/* Right wooden mannequin stand (blue-green-soga open drape) */}
      <MannequinStand
        position={[1.18, 0, -0.68]}
        rotationY={-0.25}
        drapeTexture={rightMannequinTex}
        torsoColor="#191716"
      />

      {/* Two-tier black steel rack (gawangan) with 8 hanging authentic batik cloths */}
      <group position={[2.06, 0, 0.06]} rotation={[0, -0.48, 0]}>
        {/* Rack feet */}
        {[-0.86, 0.86].map((x) => (
          <mesh key={x} position={[x, 0.025, 0]} castShadow>
            <boxGeometry args={[0.055, 0.05, 0.56]} />
            <meshStandardMaterial color="#1f1e1d" roughness={0.45} metalness={0.7} />
          </mesh>
        ))}

        {/* Upright back poles (tall tier) */}
        {[-0.86, 0.86].map((x) => (
          <mesh key={x} position={[x, 0.92, -0.18]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 1.82, 12]} />
            <meshStandardMaterial color="#1f1e1d" roughness={0.45} metalness={0.7} />
          </mesh>
        ))}

        {/* Upright front poles (lower tier) */}
        {[-0.86, 0.86].map((x) => (
          <mesh key={x} position={[x, 0.62, 0.18]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 1.24, 12]} />
            <meshStandardMaterial color="#1f1e1d" roughness={0.45} metalness={0.7} />
          </mesh>
        ))}

        {/* Side connecting bars */}
        {[-0.86, 0.86].map((x) => (
          <mesh
            key={x}
            position={[x, 1.22, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.018, 0.018, 0.38, 10]} />
            <meshStandardMaterial color="#1f1e1d" roughness={0.45} metalness={0.7} />
          </mesh>
        ))}

        {/* Top steel bar */}
        <mesh position={[0, 1.81, -0.18]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 1.78, 14]} />
          <meshStandardMaterial color="#232120" roughness={0.4} metalness={0.72} />
        </mesh>

        {/* Lower steel bar */}
        <mesh position={[0, 1.22, 0.18]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 1.78, 14]} />
          <meshStandardMaterial color="#232120" roughness={0.4} metalness={0.72} />
        </mesh>

        {/* Decorative hanging rattan bags on outer rack side (matching booth photo) */}
        <WovenBagProp
          position={[0.88, 1.4, 0.16]}
          rotationY={0.42}
          variant="round"
          map={procedural.rattan.lightMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#5c381b"
          scale={1.08}
          showHook
        />
        <WovenBagProp
          position={[0.88, 0.88, 0.2]}
          rotationY={0.34}
          variant="bucket"
          map={procedural.rattan.darkMap}
          bumpMap={procedural.rattan.bumpMap}
          trimColor="#3b2415"
          scale={1.02}
          showHook
        />

        {/* 8 Hanging clickable authentic batik cloths */}
        {RACK_ITEMS.map((item, idx) => {
          const isTop = item.tier === "top";
          const xPos = -0.6 + item.slot * 0.4;
          const yPos = isTop ? 1.45 : 0.85;
          const zPos = isTop ? -0.15 : 0.21;
          return (
            <DrapedClothItem
              key={item.slug}
              texture={loadedTextures[rackStart + idx]}
              position={[xPos, yPos, zPos]}
              width={0.36}
              height={0.72}
              phase={idx * 0.85}
              slug={item.slug}
              label={item.label}
              isSelected={selectedSlug === item.slug}
              onSelect={onSelectProduct}
              onHover={onHoverProduct}
            />
          );
        })}
      </group>
    </group>
  );
}

function WebGLContextGuard({
  onWebGLError,
}: {
  onWebGLError?: () => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    let isDisposed = false;

    const handleContextLost = (event: Event) => {
      if (isDisposed || !canvas.isConnected) return;
      event.preventDefault();
      onWebGLError?.();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    return () => {
      isDisposed = true;
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
    };
  }, [gl, onWebGLError]);

  return null;
}

export default function ExhibitionScene3D({
  cameraPreset,
  presetTrigger,
  selectedSlug,
  onSelectProduct,
  onHoverProduct,
  onWebGLError,
}: ExhibitionScene3DProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);

  return (
    <CanvasErrorBoundary onError={onWebGLError}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.overview.pos, fov: 40, near: 0.1, far: 45 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.06;
        }}
      >
        <WebGLContextGuard onWebGLError={onWebGLError} />
        <color attach="background" args={["#23140f"]} />
        <fog attach="fog" args={["#23140f", 10, 22]} />

        {/* Warm exhibition lighting */}
        <ambientLight intensity={0.62} color="#fff7eb" />
        <hemisphereLight args={["#fff5e4", "#4a382c", 0.52]} />
        <directionalLight
          position={[3.5, 5.5, 4.2]}
          intensity={1.35}
          color="#fff0d4"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={16}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4}
          shadow-camera-bottom={-2}
          shadow-bias={-0.0004}
        />
        {/* Booth track spotlight warm wash */}
        <pointLight position={[0, 2.65, -0.2]} intensity={3.2} distance={8} color="#ffebd0" />
        <pointLight position={[2.0, 2.55, 0.45]} intensity={2.4} distance={6} color="#ffe3ba" />
        <pointLight position={[-1.4, 2.45, 0.4]} intensity={2.0} distance={6} color="#fff1dc" />

        <Suspense fallback={null}>
          <BoothInterior
            selectedSlug={selectedSlug}
            onSelectProduct={onSelectProduct}
            onHoverProduct={onHoverProduct}
          />
          <ContactShadows
            position={[0.1, 0.012, 0]}
            opacity={0.35}
            scale={9}
            blur={2.2}
            far={3.5}
            color="#20140e"
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.07}
          enablePan={false}
          minDistance={2.2}
          maxDistance={8.5}
          minPolarAngle={0.28}
          maxPolarAngle={Math.PI / 2.08}
          target={CAMERA_PRESETS.overview.target}
        />

        <CameraController
          preset={cameraPreset}
          trigger={presetTrigger}
          controlsRef={controlsRef}
        />
      </Canvas>
    </CanvasErrorBoundary>
  );
}

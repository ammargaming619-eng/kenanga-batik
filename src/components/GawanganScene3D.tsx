"use client";

import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Html } from "@react-three/drei";
import * as THREE from "three";
import { formatRupiah } from "@/lib/pricing";
import type { CatalogProduct } from "@/lib/types";

interface GawanganScene3DProps {
  items: CatalogProduct[];
  selectedSlug: string;
  activeIndex: number;
  inspectedSlug: string | null;
  inspectSide: "front" | "back";
  onSelect: (slug: string) => void;
  onInspect: (slug: string) => void;
  onWebGLFailure: () => void;
}

interface RailPhysicsState {
  restX: number[];
  x: number[];
  vx: number[];
  hoveredIndex: number;
}

interface PanState {
  currentX: number;
  targetX: number;
  maxPan: number;
  panEnabled: boolean;
  isDragging: boolean;
  hasInitialized: boolean;
  suppressClickUntil: number;
}

class CanvasErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const RAIL_Y = 1.56;
const RAIL_RADIUS = 0.082;
const RAIL_HALF_WIDTH = 4.65;
const RAIL_SPAN = 7.7;
const RAIL_OUTER_EXTENT = 5.15;
const MIN_CLOTH_SPACING = 0.86;
const RAIL_BOUND_X = 4.22;
const CLOTH_BAR_Y = -0.34;
const CLOTH_BAR_RADIUS = 0.022;
const CLOTH_WIDTH = 0.9;
const CLOTH_HEIGHT = 2.12;
const CLOTH_SEGS_X = 12;
const CLOTH_SEGS_Y = 20;
const CAMERA_FOV = 38;
const TAN_HALF_FOV = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);

function getCameraMetrics(width: number, height: number) {
  const aspect = width / Math.max(1, height);
  const baseZ = aspect < 1.15 ? 8.8 : aspect < 1.5 ? 8.4 : 7.9;
  const halfVisibleW = baseZ * TAN_HALF_FOV * aspect;
  const maxPan = aspect >= 1.5 ? 0 : Math.max(0, RAIL_OUTER_EXTENT - halfVisibleW);
  const panEnabled = maxPan > 0.08;
  return { aspect, baseZ, maxPan, panEnabled };
}

/**
 * Generates a tileable 256×256 procedural primisima cotton weave bump texture
 * so draped batik cloths catch realistic tactile linen/cotton sheen without
 * applying any color tint over the authentic fabric photography.
 */
function useWeaveBumpTexture(): THREE.CanvasTexture | null {
  const texture = useMemo(() => {
    if (typeof document === "undefined") return null;

    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const warp = Math.sin((x / 4) * Math.PI * 2);
        const weft = Math.sin((y / 4) * Math.PI * 2);
        const checker = ((x >> 2) + (y >> 2)) & 1 ? 1 : -1;
        const thread = checker > 0 ? warp * 0.72 + weft * 0.28 : weft * 0.72 + warp * 0.28;
        const slub = Math.sin(x * 0.37 + y * 0.13) * 0.18 + Math.cos(y * 0.29 - x * 0.11) * 0.14;
        const lum = Math.max(0, Math.min(255, Math.round(128 + thread * 28 + slub * 18)));
        const idx = (y * size + x) * 4;
        data[idx] = lum;
        data[idx + 1] = lum;
        data[idx + 2] = lum;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 12);
    tex.anisotropy = 2;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return texture;
}

function ResponsiveCameraRig({
  activeIndex,
  isInspecting,
  physicsRef,
  panStateRef,
}: {
  activeIndex: number;
  isInspecting: boolean;
  physicsRef: MutableRefObject<RailPhysicsState>;
  panStateRef: MutableRefObject<PanState>;
}) {
  const { camera, size } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 0.24, 7.9));
  const lookTarget = useRef(new THREE.Vector3(0, 0.08, 0));

  // Auto-center the active cloth along the rail on mobile & tablet whenever selection changes
  useEffect(() => {
    const { maxPan, panEnabled } = getCameraMetrics(size.width, size.height);
    panStateRef.current.maxPan = maxPan;
    panStateRef.current.panEnabled = panEnabled;

    if (!panEnabled) {
      panStateRef.current.targetX = 0;
      if (!panStateRef.current.hasInitialized) {
        panStateRef.current.currentX = 0;
        panStateRef.current.hasInitialized = true;
      }
      return;
    }

    if (panStateRef.current.isDragging || isInspecting) return;

    const restX = physicsRef.current.restX[activeIndex] ?? 0;
    const clampedTarget = THREE.MathUtils.clamp(restX, -maxPan, maxPan);
    panStateRef.current.targetX = clampedTarget;

    if (!panStateRef.current.hasInitialized) {
      panStateRef.current.currentX = clampedTarget;
      camera.position.x = clampedTarget;
      panStateRef.current.hasInitialized = true;
    }
  }, [activeIndex, camera, isInspecting, panStateRef, physicsRef, size.height, size.width]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { baseZ, maxPan, panEnabled } = getCameraMetrics(size.width, size.height);
    panStateRef.current.maxPan = maxPan;
    panStateRef.current.panEnabled = panEnabled;

    const desiredPanX = isInspecting || !panEnabled ? 0 : panStateRef.current.targetX;
    panStateRef.current.currentX = THREE.MathUtils.lerp(
      panStateRef.current.currentX,
      desiredPanX,
      Math.min(1, dt * (panStateRef.current.isDragging ? 14 : 6.2))
    );

    const parallaxScale = isInspecting ? 0.16 : panEnabled ? 0.35 : 1;
    const parallaxX = state.pointer.x * 0.34 * parallaxScale;
    const parallaxY = (isInspecting ? 0.14 : 0.24) + state.pointer.y * 0.11 * parallaxScale;

    const camX = panStateRef.current.currentX + parallaxX;
    targetPos.current.set(camX, parallaxY, baseZ);
    camera.position.lerp(targetPos.current, Math.min(1, dt * 6));

    const targetLookX = panStateRef.current.currentX * 0.92;
    const targetLookY = isInspecting ? 0.02 : 0.08;
    lookTarget.current.x = THREE.MathUtils.lerp(lookTarget.current.x, targetLookX, Math.min(1, dt * 6));
    lookTarget.current.y = THREE.MathUtils.lerp(lookTarget.current.y, targetLookY, Math.min(1, dt * 4));
    camera.lookAt(lookTarget.current.x, lookTarget.current.y, 0);
  });

  return null;
}

function RailPhysicsController({
  physicsRef,
  inspectedIndex,
}: {
  physicsRef: MutableRefObject<RailPhysicsState>;
  inspectedIndex: number;
}) {
  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.045);
    const state = physicsRef.current;
    const n = state.restX.length;
    if (n === 0) return;

    const stiffness = 12.2;
    const damping = 5.1;
    const hoveredIdx = state.hoveredIndex;

    // 1. Soft spring pulling each rail-bound cloth toward its dynamic rest slot:
    //    - When inspecting (Aruvi frame 20): part neighbors open left & right behind spotlight cloth.
    //    - When hovering on desktop: nudge immediate neighbors outward slightly like a boutique rack.
    for (let i = 0; i < n; i++) {
      if (i === inspectedIndex) {
        state.vx[i] *= 0.82;
        continue;
      }

      let targetRest = state.restX[i];
      if (inspectedIndex >= 0) {
        targetRest += i < inspectedIndex ? -0.85 : 0.85;
      } else if (hoveredIdx >= 0 && i !== hoveredIdx) {
        if (i === hoveredIdx - 1) targetRest -= 0.14;
        else if (i === hoveredIdx + 1) targetRest += 0.14;
      }

      targetRest = THREE.MathUtils.clamp(targetRest, -RAIL_BOUND_X, RAIL_BOUND_X);

      const disp = state.x[i] - targetRest;
      const acc = -stiffness * disp - damping * state.vx[i];
      state.vx[i] += acc * dt;
      state.x[i] += state.vx[i] * dt;
    }

    // 2. Neighbor repulsion so sliding cloths gently push adjacent hangers aside
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n - 1; i++) {
        if (i === inspectedIndex || i + 1 === inspectedIndex) continue;
        const diff = state.x[i + 1] - state.x[i];
        if (diff < MIN_CLOTH_SPACING) {
          const overlap = (MIN_CLOTH_SPACING - diff) * 0.52;
          state.x[i] -= overlap;
          state.x[i + 1] += overlap;
          const avgV = (state.vx[i] + state.vx[i + 1]) * 0.5;
          const push = overlap * 2.4;
          state.vx[i] = state.vx[i] * 0.65 + (avgV - push) * 0.35;
          state.vx[i + 1] = state.vx[i + 1] * 0.65 + (avgV + push) * 0.35;
        }
      }
    }

    // 3. Clamp smoothly within the teak posts
    for (let i = 0; i < n; i++) {
      if (state.x[i] < -RAIL_BOUND_X) {
        state.x[i] = -RAIL_BOUND_X;
        state.vx[i] = Math.abs(state.vx[i]) * 0.3;
      } else if (state.x[i] > RAIL_BOUND_X) {
        state.x[i] = RAIL_BOUND_X;
        state.vx[i] = -Math.abs(state.vx[i]) * 0.3;
      }
    }
  });

  return null;
}

function JavaneseGawanganFrame() {
  const woodColor = "#56301d";
  const woodDark = "#3b1f12";
  const brassAccent = "#b08a4e";

  return (
    <group position={[0, 0, 0]}>
      {/* Main Horizontal Teak Rail */}
      <mesh
        position={[0, RAIL_Y, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[RAIL_RADIUS, RAIL_RADIUS, RAIL_HALF_WIDTH * 2 + 0.56, 24]} />
        <meshStandardMaterial color={woodColor} roughness={0.44} metalness={0.05} />
      </mesh>

      {/* Subtle Brushed Brass Rail Inlay Rings near the posts */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`inlay-${side}`}
          position={[side * (RAIL_HALF_WIDTH - 0.32), RAIL_Y, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[RAIL_RADIUS + 0.008, RAIL_RADIUS + 0.008, 0.09, 20]} />
          <meshStandardMaterial color={brassAccent} roughness={0.34} metalness={0.62} />
        </mesh>
      ))}

      {/* Secondary lower stretcher bar behind the hanging cloths */}
      <mesh
        position={[0, -1.28, -0.34]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.048, 0.048, RAIL_HALF_WIDTH * 2 - 0.1, 16]} />
        <meshStandardMaterial color={woodDark} roughness={0.6} metalness={0.04} />
      </mesh>

      {/* Carved Javanese Side Uprights + Stepped Brass Finials + Flared Feet */}
      {([-1, 1] as const).map((side) => {
        const x = side * RAIL_HALF_WIDTH;
        return (
          <group key={side} position={[x, 0, 0]}>
            <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.088, 0.112, 3.3, 18]} />
              <meshStandardMaterial color={woodColor} roughness={0.48} metalness={0.04} />
            </mesh>

            <mesh position={[0, RAIL_Y, 0]}>
              <boxGeometry args={[0.25, 0.25, 0.24]} />
              <meshStandardMaterial color={woodDark} roughness={0.44} metalness={0.06} />
            </mesh>
            <mesh position={[0, RAIL_Y + 0.16, 0]}>
              <cylinderGeometry args={[0.105, 0.125, 0.07, 16]} />
              <meshStandardMaterial color={brassAccent} roughness={0.34} metalness={0.6} />
            </mesh>

            <mesh position={[0, RAIL_Y + 0.33, 0]} castShadow>
              <sphereGeometry args={[0.112, 16, 16]} />
              <meshStandardMaterial color={woodColor} roughness={0.4} metalness={0.05} />
            </mesh>
            <mesh position={[0, RAIL_Y + 0.49, 0]} castShadow>
              <coneGeometry args={[0.072, 0.18, 12]} />
              <meshStandardMaterial color={brassAccent} roughness={0.36} metalness={0.54} />
            </mesh>

            <mesh
              position={[side * 0.35, RAIL_Y, 0]}
              rotation={[0, 0, -side * (Math.PI / 2)]}
            >
              <coneGeometry args={[0.09, 0.22, 14]} />
              <meshStandardMaterial color={woodDark} roughness={0.44} metalness={0.08} />
            </mesh>

            <mesh position={[0, -1.66, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.14, 1.38]} />
              <meshStandardMaterial color={woodDark} roughness={0.56} metalness={0.04} />
            </mesh>
            {([-1, 1] as const).map((fz) => (
              <mesh key={fz} position={[0, -1.74, fz * 0.62]} castShadow>
                <boxGeometry args={[0.24, 0.07, 0.22]} />
                <meshStandardMaterial color={woodColor} roughness={0.54} metalness={0.04} />
              </mesh>
            ))}

            {([-1, 1] as const).map((bz) => (
              <mesh
                key={bz}
                position={[0, -1.33, bz * 0.29]}
                rotation={[bz * -0.68, 0, 0]}
                castShadow
              >
                <boxGeometry args={[0.09, 0.72, 0.09]} />
                <meshStandardMaterial color={woodColor} roughness={0.58} metalness={0.04} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

/**
 * Opsi 1: Carved Javanese teak-wood batik cloth hanger with brushed-brass curved hook
 * and lower horizontal cloth bar supporting the draped batik fabric.
 */
function JavaneseBatikHanger({ isSelected }: { isSelected: boolean }) {
  const teakLight = "#6e3e24";
  const teakDark = "#472515";
  const brass = isSelected ? "#c99f54" : "#b08a4e";

  return (
    <group>
      <mesh position={[0, 0.006, 0]} rotation={[0, Math.PI / 2, -Math.PI * 0.16]} castShadow>
        <torusGeometry args={[0.104, 0.017, 12, 24, Math.PI * 1.48]} />
        <meshStandardMaterial color={brass} roughness={0.3} metalness={0.72} />
      </mesh>
      <mesh position={[0, 0.048, -0.096]}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshStandardMaterial color={brass} roughness={0.28} metalness={0.74} />
      </mesh>
      <mesh position={[0, -0.128, 0]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.12, 10]} />
        <meshStandardMaterial color={brass} roughness={0.3} metalness={0.72} />
      </mesh>
      <mesh position={[0, -0.185, 0]}>
        <cylinderGeometry args={[0.032, 0.038, 0.042, 12]} />
        <meshStandardMaterial color={brass} roughness={0.32} metalness={0.68} />
      </mesh>

      <mesh position={[0, -0.218, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.064, 0.056]} />
        <meshStandardMaterial color={teakDark} roughness={0.46} metalness={0.04} />
      </mesh>

      <mesh position={[-0.24, -0.275, 0]} rotation={[0, 0, 0.255]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.054, 0.046]} />
        <meshStandardMaterial color={teakLight} roughness={0.46} metalness={0.04} />
      </mesh>
      <mesh position={[0.24, -0.275, 0]} rotation={[0, 0, -0.255]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.054, 0.046]} />
        <meshStandardMaterial color={teakLight} roughness={0.46} metalness={0.04} />
      </mesh>

      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * 0.465, CLOTH_BAR_Y + 0.008, 0]}>
          <sphereGeometry args={[0.031, 12, 12]} />
          <meshStandardMaterial color={teakDark} roughness={0.44} metalness={0.08} />
        </mesh>
      ))}

      <mesh
        position={[0, CLOTH_BAR_Y, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[CLOTH_BAR_RADIUS, CLOTH_BAR_RADIUS, 0.96, 16]} />
        <meshStandardMaterial color={teakLight} roughness={0.44} metalness={0.05} />
      </mesh>
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`ferrule-${side}`}
          position={[side * 0.482, CLOTH_BAR_Y, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[CLOTH_BAR_RADIUS + 0.005, CLOTH_BAR_RADIUS + 0.005, 0.026, 12]} />
          <meshStandardMaterial color={brass} roughness={0.32} metalness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

interface DrapedClothProps {
  product: CatalogProduct;
  index: number;
  isSelected: boolean;
  isInspected: boolean;
  anyInspected: boolean;
  inspectSide: "front" | "back";
  physicsRef: MutableRefObject<RailPhysicsState>;
  panStateRef: MutableRefObject<PanState>;
  weaveBump: THREE.CanvasTexture | null;
  onSelect: (slug: string) => void;
  onInspect: (slug: string) => void;
}

function DrapedBatikCloth({
  product,
  index,
  isSelected,
  isInspected,
  anyInspected,
  inspectSide,
  physicsRef,
  panStateRef,
  weaveBump,
  onSelect,
  onInspect,
}: DrapedClothProps) {
  const { size } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const clothGroupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const swingX = useRef(0);
  const velSwingX = useRef(0);
  const swingZ = useRef(0);
  const velSwingZ = useRef(0);
  const breezeBoost = useRef(0);

  const restX = physicsRef.current.restX[index] ?? 0;
  const slightYaw = (index % 2 === 0 ? 1 : -1) * 0.05;
  const lengthJitter = index % 3 === 0 ? 0 : index % 3 === 1 ? 0.07 : -0.04;
  const clothHeight = CLOTH_HEIGHT + lengthJitter;

  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      product.imageUrl,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.wrapS = THREE.ClampToEdgeWrapping;
        loaded.wrapT = THREE.ClampToEdgeWrapping;
        loaded.anisotropy = 4;
        loaded.needsUpdate = true;
        setTexture(loaded);
      },
      undefined,
      () => {
        // Leave fallback soga placeholder if an image fails to load
      }
    );

    return () => {
      active = false;
    };
  }, [product.imageUrl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  const { frontGeo, backGeo, baseFrontX, baseFrontZ, baseBackX, baseBackZ } = useMemo(() => {
    const fg = new THREE.PlaneGeometry(CLOTH_WIDTH, clothHeight, CLOTH_SEGS_X, CLOTH_SEGS_Y);
    const bg = new THREE.PlaneGeometry(CLOTH_WIDTH * 0.96, clothHeight * 0.965, 10, 16);

    fg.translate(0, -clothHeight / 2, 0);
    bg.translate(0, -(clothHeight * 0.965) / 2, 0);

    const shapePleats = (geo: THREE.PlaneGeometry, depthOffset: number, flareAmount: number) => {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const arrX = new Float32Array(pos.count);
      const arrZ = new Float32Array(pos.count);

      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const t = Math.min(1, Math.max(0, -py / clothHeight));
        const flaredX = px * (1 + flareAmount * t * t);
        const pleat = Math.sin(px * 10.6 + index * 1.15) * 0.036 * Math.pow(t, 0.82);
        const drapeCurve = depthOffset + Math.sin(t * Math.PI) * 0.028 + pleat;
        pos.setX(i, flaredX);
        pos.setZ(i, drapeCurve);
        arrX[i] = flaredX;
        arrZ[i] = drapeCurve;
      }

      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return { arrX, arrZ };
    };

    const frontRest = shapePleats(fg, CLOTH_BAR_RADIUS + 0.015, 0.075);
    const backRest = shapePleats(bg, -(CLOTH_BAR_RADIUS + 0.022), 0.065);

    return {
      frontGeo: fg,
      backGeo: bg,
      baseFrontX: frontRest.arrX,
      baseFrontZ: frontRest.arrZ,
      baseBackX: backRest.arrX,
      baseBackZ: backRest.arrZ,
    };
  }, [clothHeight, index]);

  useEffect(() => {
    return () => {
      frontGeo.dispose();
      backGeo.dispose();
    };
  }, [frontGeo, backGeo]);

  useEffect(() => {
    if (isSelected && !isInspected) {
      velSwingX.current += 0.85;
      physicsRef.current.vx[index] =
        (physicsRef.current.vx[index] ?? 0) + (index % 2 === 0 ? 0.65 : -0.65);
      breezeBoost.current = Math.max(breezeBoost.current, 0.9);
    }
  }, [index, isInspected, isSelected, physicsRef]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = "pointer";
    }
    return () => {
      if (hovered) document.body.style.cursor = "auto";
    };
  }, [hovered]);

  const handlePointerEnter = (event: ThreeEvent<PointerEvent>) => {
    if (anyInspected && !isInspected) return;
    event.stopPropagation();
    setHovered(true);
    physicsRef.current.hoveredIndex = index;
    velSwingX.current += 1.15;
    breezeBoost.current = 1.25;
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (isInspected || panStateRef.current.isDragging) return;
    event.stopPropagation();
    const dx = event.movementX ?? 0;
    const dy = event.movementY ?? 0;
    const push = THREE.MathUtils.clamp(dx * 0.052, -2.0, 2.0);
    physicsRef.current.vx[index] = THREE.MathUtils.clamp(
      (physicsRef.current.vx[index] ?? 0) + push,
      -2.6,
      2.6
    );
    velSwingZ.current += THREE.MathUtils.clamp(-dx * 0.036, -0.5, 0.5);
    velSwingX.current += THREE.MathUtils.clamp(Math.abs(dy) * 0.02 + Math.abs(dx) * 0.012, 0, 0.25);
    breezeBoost.current = Math.min(1.5, breezeBoost.current + 0.07);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    if (physicsRef.current.hoveredIndex === index) {
      physicsRef.current.hoveredIndex = -1;
    }
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (isInspected || performance.now() < panStateRef.current.suppressClickUntil) return;
    onSelect(product.slug);
    onInspect(product.slug);
    velSwingX.current += 1.4;
    breezeBoost.current = 1.35;
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const tClock = state.clock.elapsedTime;
    const aspect = size.width / Math.max(1, size.height);
    const isNarrow = aspect < 1.15;

    const slideX = physicsRef.current.x[index] ?? restX;
    const slideVx = physicsRef.current.vx[index] ?? 0;

    const targetSwingX = isInspected ? -0.02 : isSelected ? -0.1 : hovered ? -0.075 : 0;
    const stiffness = isInspected ? 16 : 21;
    const damping = isInspected ? 5.2 : 3.9;

    const accX = -stiffness * (swingX.current - targetSwingX) - damping * velSwingX.current;
    const accZ = -stiffness * swingZ.current - damping * velSwingZ.current;

    velSwingX.current += accX * dt;
    velSwingZ.current += accZ * dt;
    swingX.current += velSwingX.current * dt;
    swingZ.current += velSwingZ.current * dt;

    breezeBoost.current = Math.max(0, breezeBoost.current - dt * 0.85);

    const root = rootRef.current;
    if (root) {
      if (isInspected) {
        // Lift hanger & cloth gracefully forward ("Take Off the Rail")
        const inspectTargetX = isNarrow ? 0 : -1.55;
        const inspectTargetY = isNarrow ? 1.38 : 1.28;
        const inspectTargetZ = isNarrow ? 2.6 : 2.35;
        const inspectTargetScale = isNarrow ? 1.12 : 1.06;
        const inspectYaw = inspectSide === "back" ? Math.PI : 0.08;

        root.position.x = THREE.MathUtils.lerp(root.position.x, inspectTargetX, dt * 5.2);
        root.position.y = THREE.MathUtils.lerp(root.position.y, inspectTargetY, dt * 5.2);
        root.position.z = THREE.MathUtils.lerp(root.position.z, inspectTargetZ, dt * 5.2);
        root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, inspectYaw, dt * 5.4);
        root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, swingX.current * 0.4, dt * 5);
        root.rotation.z = THREE.MathUtils.lerp(root.rotation.z, 0, dt * 5);
        const s = THREE.MathUtils.lerp(root.scale.x, inspectTargetScale, dt * 5.2);
        root.scale.setScalar(s);
      } else {
        const railTargetY = isSelected && !anyInspected ? RAIL_Y + 0.04 : RAIL_Y;
        const railTargetZ = anyInspected ? -0.35 : isSelected ? 0.24 : hovered ? 0.14 : 0;
        const railTargetScale = anyInspected ? 0.94 : 1;

        root.position.x = THREE.MathUtils.lerp(root.position.x, slideX, dt * 10);
        root.position.y = THREE.MathUtils.lerp(root.position.y, railTargetY, dt * 6);
        root.position.z = THREE.MathUtils.lerp(root.position.z, railTargetZ, dt * 5.4);
        root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, slightYaw, dt * 5.5);
        root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, swingX.current, dt * 7);
        root.rotation.z = THREE.MathUtils.lerp(
          root.rotation.z,
          THREE.MathUtils.clamp(swingZ.current - slideVx * 0.065, -0.38, 0.38),
          dt * 7
        );
        const s = THREE.MathUtils.lerp(root.scale.x, railTargetScale, dt * 5);
        root.scale.setScalar(s);
      }
    }

    // Livelier velocity-driven C-curve hem bending + soft living cotton breeze
    const bendFactor = THREE.MathUtils.clamp(-slideVx * 0.22, -0.38, 0.38);
    const amp = (isInspected ? 0.015 : 0.022) + breezeBoost.current * 0.045;

    const frontPos = frontGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < frontPos.count; i++) {
      const px = baseFrontX[i];
      const py = frontPos.getY(i);
      const t = Math.min(1, Math.max(0, -py / clothHeight));
      const wBend = Math.pow(t, 1.6);
      const wave =
        Math.sin(tClock * 1.85 + index * 0.85 + py * 2.2 + px * 2.5) * amp * Math.pow(t, 1.45);
      frontPos.setX(i, px + bendFactor * wBend);
      frontPos.setZ(i, baseFrontZ[i] + wave);
    }
    frontPos.needsUpdate = true;
    frontGeo.computeVertexNormals();

    const backPos = backGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < backPos.count; i++) {
      const py = backPos.getY(i);
      const t = Math.min(1, Math.max(0, -py / (clothHeight * 0.965)));
      const wBend = Math.pow(t, 1.6);
      const wave =
        Math.sin(tClock * 1.75 + index * 0.85 + py * 2.0) * (amp * 0.72) * Math.pow(t, 1.45);
      backPos.setX(i, baseBackX[i] + bendFactor * wBend * 0.92);
      backPos.setZ(i, baseBackZ[i] + wave);
    }
    backPos.needsUpdate = true;
  });

  // CRITICAL: keying each meshStandardMaterial by texture.uuid forces R3F/Three.js
  // to recompile the shader with USE_MAP the moment TextureLoader resolves.
  const matKey = texture ? texture.uuid : "loading";
  const frontColor = texture ? "#ffffff" : "#5e2b21";
  const backColor = texture ? "#e4dbd0" : "#441f18";

  return (
    <group ref={rootRef} position={[restX, RAIL_Y, 0]} rotation={[0, slightYaw, 0]}>
      <JavaneseBatikHanger isSelected={isSelected || isInspected} />

      <group ref={clothGroupRef} position={[0, CLOTH_BAR_Y, 0]}>
        <mesh
          position={[0, 0.002, 0]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          receiveShadow
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
        >
          <cylinderGeometry
            args={[
              CLOTH_BAR_RADIUS + 0.017,
              CLOTH_BAR_RADIUS + 0.017,
              CLOTH_WIDTH * 0.99,
              16,
              1,
              true,
              0,
              Math.PI,
            ]}
          />
          <meshStandardMaterial
            key={`sleeve-${matKey}`}
            map={texture ?? undefined}
            color={frontColor}
            bumpMap={weaveBump ?? undefined}
            bumpScale={0.018}
            roughness={0.86}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh
          geometry={frontGeo}
          castShadow
          receiveShadow
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
        >
          <meshStandardMaterial
            key={`front-${matKey}`}
            map={texture ?? undefined}
            color={frontColor}
            bumpMap={weaveBump ?? undefined}
            bumpScale={0.018}
            roughness={0.86}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh
          geometry={backGeo}
          position={[0.018, -0.02, -0.018]}
          receiveShadow
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
        >
          <meshStandardMaterial
            key={`back-${matKey}`}
            map={texture ?? undefined}
            color={backColor}
            bumpMap={weaveBump ?? undefined}
            bumpScale={0.018}
            roughness={0.9}
            metalness={0.01}
            side={THREE.DoubleSide}
          />
        </mesh>

        {hovered && !anyInspected && (
          <Html
            position={[0, -0.35, 0.35]}
            center
            distanceFactor={8.2}
            style={{ pointerEvents: "none" }}
          >
            <div className="whitespace-nowrap rounded-full border border-white/25 bg-[#221410]/92 px-3 py-1.5 text-center shadow-lg backdrop-blur-sm">
              <p className="text-[11px] font-bold leading-tight text-[#fffbf4]">
                {product.name}
              </p>
              <p className="text-[10px] font-medium text-[#dfd2c0]">
                {formatRupiah(product.price)} &bull; Klik angkat kain
              </p>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

function GawanganAssembly({
  items,
  selectedSlug,
  inspectedSlug,
  inspectSide,
  physicsRef,
  panStateRef,
  onSelect,
  onInspect,
}: {
  items: CatalogProduct[];
  selectedSlug: string;
  inspectedSlug: string | null;
  inspectSide: "front" | "back";
  physicsRef: MutableRefObject<RailPhysicsState>;
  panStateRef: MutableRefObject<PanState>;
  onSelect: (slug: string) => void;
  onInspect: (slug: string) => void;
}) {
  const railGroupRef = useRef<THREE.Group>(null);
  const weaveBump = useWeaveBumpTexture();

  const inspectedIndex = useMemo(
    () => (inspectedSlug ? items.findIndex((item) => item.slug === inspectedSlug) : -1),
    [inspectedSlug, items]
  );

  const anyInspected = inspectedIndex >= 0;

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const group = railGroupRef.current;
    if (!group) return;

    const targetRotY = anyInspected ? 0 : 0.12;
    const targetRotZ = anyInspected ? 0 : -0.045;
    const targetPosY = anyInspected ? 0.06 : 0.04;
    const targetPosZ = anyInspected ? -0.65 : 0;

    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetRotY, dt * 4.5);
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, targetRotZ, dt * 4.5);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetPosY, dt * 4.5);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetPosZ, dt * 4.5);
  });

  const handleRailBrushMove = (event: ThreeEvent<PointerEvent>) => {
    if (anyInspected || panStateRef.current.isDragging) return;
    const px = event.point.x;
    const dx = event.movementX ?? 0;
    if (Math.abs(dx) < 0.25) return;

    const pushBase = THREE.MathUtils.clamp(dx * 0.05, -1.6, 1.6);
    const state = physicsRef.current;
    for (let i = 0; i < state.x.length; i++) {
      const dist = Math.abs(state.x[i] - px);
      if (dist < 1.35) {
        const falloff = 1 - dist / 1.35;
        state.vx[i] = THREE.MathUtils.clamp(state.vx[i] + pushBase * falloff * 0.85, -2.5, 2.5);
      }
    }
  };

  return (
    <>
      <RailPhysicsController physicsRef={physicsRef} inspectedIndex={inspectedIndex} />

      <group ref={railGroupRef} rotation={[0, 0.12, -0.045]} position={[0, 0.04, 0]}>
        <JavaneseGawanganFrame />

        {!anyInspected && (
          <mesh
            position={[0, 0.25, 0.18]}
            onPointerMove={handleRailBrushMove}
            visible={false}
          >
            <planeGeometry args={[9.4, 3.2]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>
        )}

        {items.map((product, idx) => (
          <DrapedBatikCloth
            key={product.slug}
            product={product}
            index={idx}
            isSelected={product.slug === selectedSlug}
            isInspected={product.slug === inspectedSlug}
            anyInspected={anyInspected}
            inspectSide={inspectSide}
            physicsRef={physicsRef}
            panStateRef={panStateRef}
            weaveBump={weaveBump}
            onSelect={onSelect}
            onInspect={onInspect}
          />
        ))}

        <ContactShadows
          position={[0, -1.77, 0]}
          opacity={0.34}
          scale={13.2}
          blur={2.2}
          far={4.4}
          color="#2a1812"
        />
      </group>
    </>
  );
}

function WebGLContextGuard({
  onWebGLFailure,
}: {
  onWebGLFailure: () => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    let isDisposed = false;

    const handleContextLost = (event: Event) => {
      if (isDisposed || !canvas.isConnected) return;
      event.preventDefault();
      onWebGLFailure();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    return () => {
      isDisposed = true;
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
    };
  }, [gl, onWebGLFailure]);

  return null;
}

export default function GawanganScene3D({
  items,
  selectedSlug,
  activeIndex,
  inspectedSlug,
  inspectSide,
  onSelect,
  onInspect,
  onWebGLFailure,
}: GawanganScene3DProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const initialSlots = useMemo(() => {
    const n = items.length;
    return items.map((_item, idx) =>
      n <= 1 ? 0 : -RAIL_SPAN / 2 + (idx / (n - 1)) * RAIL_SPAN
    );
  }, [items]);

  const physicsRef = useRef<RailPhysicsState>({
    restX: initialSlots,
    x: [...initialSlots],
    vx: initialSlots.map(() => 0),
    hoveredIndex: -1,
  });

  useEffect(() => {
    physicsRef.current.restX = initialSlots;
    if (physicsRef.current.x.length !== initialSlots.length) {
      physicsRef.current.x = [...initialSlots];
      physicsRef.current.vx = initialSlots.map(() => 0);
    }
  }, [initialSlots]);

  const panStateRef = useRef<PanState>({
    currentX: 0,
    targetX: 0,
    maxPan: 0,
    panEnabled: false,
    isDragging: false,
    hasInitialized: false,
    suppressClickUntil: 0,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    engaged: boolean;
    totalDx: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    engaged: false,
    totalDx: 0,
  });

  const handleWrapperPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (inspectedSlug !== null) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      engaged: false,
      totalDx: 0,
    };
  };

  const handleWrapperPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId || inspectedSlug !== null) return;

    const dxFromStart = event.clientX - drag.startX;
    const dyFromStart = event.clientY - drag.startY;

    if (!drag.engaged) {
      if (Math.abs(dxFromStart) > 6 && Math.abs(dxFromStart) > Math.abs(dyFromStart)) {
        drag.engaged = true;
        panStateRef.current.isDragging = true;
      } else {
        return;
      }
    }

    const deltaPx = event.clientX - drag.lastX;
    drag.lastX = event.clientX;
    drag.totalDx += Math.abs(deltaPx);

    const pan = panStateRef.current;
    if (pan.panEnabled) {
      pan.targetX = THREE.MathUtils.clamp(
        pan.targetX - deltaPx * 0.015,
        -pan.maxPan,
        pan.maxPan
      );
    }

    // Transfer swipe momentum to every hanging batik cloth so it glides & bends organically
    const impulse = THREE.MathUtils.clamp(deltaPx * 0.055, -2.4, 2.4);
    const vxArr = physicsRef.current.vx;
    for (let i = 0; i < vxArr.length; i++) {
      vxArr[i] = THREE.MathUtils.clamp(vxArr[i] + impulse * 0.45, -2.8, 2.8);
    }
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    if (drag.engaged && drag.totalDx > 8) {
      panStateRef.current.suppressClickUntil = performance.now() + 220;
    }

    if (drag.engaged && drag.totalDx > 14 && panStateRef.current.panEnabled) {
      const targetX = panStateRef.current.targetX;
      const slots = physicsRef.current.restX;
      let nearestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < slots.length; i++) {
        const d = Math.abs(slots[i] - targetX);
        if (d < bestDist) {
          bestDist = d;
          nearestIdx = i;
        }
      }
      const nearest = items[nearestIdx];
      if (nearest && nearest.slug !== selectedSlug) {
        onSelect(nearest.slug);
      }
    }

    drag.active = false;
    drag.engaged = false;
    panStateRef.current.isDragging = false;
  };

  return (
    <div
      ref={wrapperRef}
      onPointerDown={handleWrapperPointerDown}
      onPointerMove={handleWrapperPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onPointerLeave={finishDrag}
      className="relative h-full w-full touch-pan-y select-none"
    >
      <CanvasErrorBoundary onError={onWebGLFailure}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.24, 7.9], fov: CAMERA_FOV, near: 0.1, far: 45 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          className="h-full w-full"
        >
          <WebGLContextGuard onWebGLFailure={onWebGLFailure} />
          <color attach="background" args={["#f7efe2"]} />

          {/* Warm natural Javanese gallery lighting */}
          <ambientLight intensity={0.92} color="#fff9f0" />
          <hemisphereLight args={["#fffbf4", "#d9c5a7", 0.58]} />
          <directionalLight
            position={[5.2, 7.2, 6.2]}
            intensity={1.28}
            color="#fffaf2"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-near={1}
            shadow-camera-far={24}
            shadow-camera-left={-7}
            shadow-camera-right={7}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-5, 3, -3.5]} intensity={0.48} color="#f5e7d4" />
          <directionalLight position={[0, 1.5, 5.5]} intensity={0.34} color="#fffcf7" />

          <ResponsiveCameraRig
            activeIndex={activeIndex}
            isInspecting={inspectedSlug !== null}
            physicsRef={physicsRef}
            panStateRef={panStateRef}
          />

          <GawanganAssembly
            items={items}
            selectedSlug={selectedSlug}
            inspectedSlug={inspectedSlug}
            inspectSide={inspectSide}
            physicsRef={physicsRef}
            panStateRef={panStateRef}
            onSelect={onSelect}
            onInspect={onInspect}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}

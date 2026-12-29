"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";

interface BatikScrollRibbonProps {
  direction: "left" | "right" | "split";
  batikImage: string;
  ariaLabel: string;
  tintClass?: string;
  className?: string;
}

const CHEVRON_COUNT = 68;
const SPLIT_CHEVRON_COUNT = 36;

const CHEVRON_CLIP_LEFT =
  "polygon(100% 0%, 60% 0%, 0% 50%, 60% 100%, 100% 100%, 40% 50%)";
const CHEVRON_CLIP_RIGHT =
  "polygon(0% 0%, 40% 0%, 100% 50%, 40% 100%, 0% 100%, 60% 50%)";

function ChevronItem({
  clipPath,
  batikImage,
  idx,
}: {
  clipPath: string;
  batikImage: string;
  idx: number;
}) {
  return (
    <div
      className="h-8 w-7 shrink-0 transition-transform duration-300 ease-out hover:scale-[1.08] sm:h-10 sm:w-8"
      style={{
        clipPath,
        backgroundColor: "#220e0b",
        backgroundImage: `linear-gradient(rgba(34, 14, 11, 0.58), rgba(34, 14, 11, 0.58)), url("${batikImage}")`,
        backgroundSize: "100% 100%, 240px auto",
        backgroundRepeat: "no-repeat, repeat",
        backgroundPosition: `0 0, ${idx * 46}px ${(idx % 3) * 28}%`,
      }}
    />
  );
}

export default function BatikScrollRibbon({
  direction,
  batikImage,
  ariaLabel,
  className = "",
}: BatikScrollRibbonProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);

  // Single-direction glide (left / right)
  const rawX = useTransform(
    scrollYProgress,
    [0, 1],
    direction === "left" ? [0, -560] : [-560, 0]
  );
  const springX = useSpring(rawX, {
    stiffness: 180,
    damping: 28,
    mass: 0.25,
  });

  const rawSkew = useTransform(
    scrollVelocity,
    [-1800, 0, 1800],
    direction === "left" ? [8, 0, -8] : [-8, 0, 8],
    { clamp: true }
  );
  const springSkew = useSpring(rawSkew, {
    stiffness: 220,
    damping: 26,
  });

  // Symmetrical parting glide for closing split mode (<<<<<< ◆ >>>>>>)
  const rawLeftX = useTransform(scrollYProgress, [0, 1], [0, -360]);
  const rawRightX = useTransform(scrollYProgress, [0, 1], [0, 360]);
  const springLeftX = useSpring(rawLeftX, {
    stiffness: 180,
    damping: 28,
    mass: 0.25,
  });
  const springRightX = useSpring(rawRightX, {
    stiffness: 180,
    damping: 28,
    mass: 0.25,
  });
  const rawRightSkew = useTransform(
    scrollVelocity,
    [-1800, 0, 1800],
    [-8, 0, 8],
    { clamp: true }
  );
  const springRightSkew = useSpring(rawRightSkew, {
    stiffness: 220,
    damping: 26,
  });

  const hasCustomBg = className.includes("bg-");
  const baseBgClass = hasCustomBg ? "" : "bg-[var(--bg-canvas)]";

  if (direction === "split") {
    return (
      <div
        ref={sectionRef}
        role="region"
        aria-label={ariaLabel}
        className={`group relative flex h-12 w-full items-center overflow-hidden ${baseBgClass} sm:h-14 ${className}`}
      >
        {/* Outer soft edge fades blended into page canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 bg-gradient-to-r from-[var(--bg-canvas)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l from-[var(--bg-canvas)] to-transparent"
        />

        {/* Centered Full-Height Chocolate-Soga Batik Diamond (interlocks with < and >) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-8 w-8 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 group-hover:scale-110 sm:h-10 sm:w-10"
          style={{
            clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
            backgroundColor: "#220e0b",
            backgroundImage: `linear-gradient(rgba(34, 14, 11, 0.58), rgba(34, 14, 11, 0.58)), url("${batikImage}")`,
            backgroundSize: "100% 100%, 240px auto",
            backgroundRepeat: "no-repeat, repeat",
            backgroundPosition: "0 0, 120px 50%",
          }}
        />

        {/* Left Half: <<<<<< clipped diagonally parallel to the center diamond */}
        <div
          aria-hidden="true"
          className="relative flex h-full w-1/2 items-center justify-start overflow-hidden [--split-tip:22px] sm:[--split-tip:26px]"
          style={{
            clipPath:
              "polygon(0 0, calc(100% - 6px) 0, calc(100% - var(--split-tip)) 50%, calc(100% - 6px) 100%, 0 100%)",
          }}
        >
          <div className="flex w-max items-center transition-transform duration-500 ease-out group-hover:-translate-x-2">
            <motion.div
              style={
                prefersReduced
                  ? undefined
                  : { x: springLeftX, skewX: springSkew }
              }
              className="flex w-max items-center gap-2 pr-0 will-change-transform sm:gap-2.5"
            >
              {Array.from({ length: SPLIT_CHEVRON_COUNT }).map((_, idx) => (
                <ChevronItem
                  key={`l-${idx}`}
                  clipPath={CHEVRON_CLIP_LEFT}
                  batikImage={batikImage}
                  idx={idx}
                />
              ))}
            </motion.div>
          </div>
        </div>

        {/* Right Half: >>>>>> clipped diagonally parallel to the center diamond */}
        <div
          aria-hidden="true"
          className="relative flex h-full w-1/2 items-center justify-end overflow-hidden [--split-tip:22px] sm:[--split-tip:26px]"
          style={{
            clipPath:
              "polygon(6px 0, 100% 0, 100% 100%, 6px 100%, var(--split-tip) 50%)",
          }}
        >
          <div className="flex w-max items-center transition-transform duration-500 ease-out group-hover:translate-x-2">
            <motion.div
              style={
                prefersReduced
                  ? undefined
                  : { x: springRightX, skewX: springRightSkew }
              }
              className="flex w-max items-center gap-2 pl-0 will-change-transform sm:gap-2.5"
            >
              {Array.from({ length: SPLIT_CHEVRON_COUNT }).map((_, idx) => (
                <ChevronItem
                  key={`r-${idx}`}
                  clipPath={CHEVRON_CLIP_RIGHT}
                  batikImage={batikImage}
                  idx={idx + 17}
                />
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  const clipPath = direction === "left" ? CHEVRON_CLIP_LEFT : CHEVRON_CLIP_RIGHT;
  const hoverNudge =
    direction === "left"
      ? "group-hover:-translate-x-2"
      : "group-hover:translate-x-2";

  return (
    <div
      ref={sectionRef}
      role="region"
      aria-label={ariaLabel}
      className={`group relative flex h-12 w-full items-center overflow-hidden ${baseBgClass} sm:h-14 ${className}`}
    >
      {/* Soft edge fade masks blended into page canvas when default bg is active */}
      {!hasCustomBg && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 bg-gradient-to-r from-[var(--bg-canvas)] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l from-[var(--bg-canvas)] to-transparent"
          />
        </>
      )}

      {/* Hover nudge wrapper kept separate from scroll-linked motion transform */}
      <div
        aria-hidden="true"
        className={`relative z-10 flex w-max items-center transition-transform duration-500 ease-out ${hoverNudge}`}
      >
        {/* Scroll-linked kinetic glide + velocity lean chevron track */}
        <motion.div
          style={prefersReduced ? undefined : { x: springX, skewX: springSkew }}
          className="flex w-max items-center gap-2 px-1 will-change-transform sm:gap-2.5"
        >
          {Array.from({ length: CHEVRON_COUNT }).map((_, idx) => (
            <ChevronItem
              key={idx}
              clipPath={clipPath}
              batikImage={batikImage}
              idx={idx}
            />
          ))}
        </motion.div>
      </div>
    </div>
  );
}

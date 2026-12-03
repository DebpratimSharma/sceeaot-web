"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";

export interface SectionDividerProps {
  className?: string;
  lineClassName?: string;
  badgeClassName?: string;
  /** Optional scroll progress (0..1) to scrub the line draw and center cross rotation */
  scrollProgress?: MotionValue<number>;
  /** Scroll progress range for horizontal line scaleX [start, end] */
  lineRange?: [number, number];
  /** Scroll progress range for center cross rotation [start, end] */
  rotateRange?: [number, number];
  /** Whether the horizontal line animates its width on scroll (defaults to true) */
  animateLine?: boolean;
}

export function SectionDivider({
  className = "my-8 md:my-12",
  lineClassName = "",
  badgeClassName = "",
  scrollProgress,
  lineRange,
  rotateRange,
  animateLine = true,
}: SectionDividerProps) {
  const dividerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: localScrollProgress } = useScroll({
    target: dividerRef,
    offset: ["start end", "center center"],
  });

  const progress = scrollProgress ?? localScrollProgress;
  const resolvedLineRange: [number, number] =
    lineRange ?? (scrollProgress ? [0.5, 0.9] : [0, 0.9]);
  const resolvedRotateRange: [number, number] =
    rotateRange ?? (scrollProgress ? [0.65, 0.92] : [0.2, 1]);

  const lineScaleX = useTransform(progress, resolvedLineRange, [0, 1]);
  const crossRotate = useTransform(progress, resolvedRotateRange, [0, 90]);

  return (
    <div
      ref={dividerRef}
      className={`relative flex w-full items-center justify-center ${className}`}
    >
      {/* Horizontal Line: full-width static or animated from center to both sides on scroll */}
      <motion.div
        style={animateLine ? { scaleX: lineScaleX } : undefined}
        className={`h-px w-full origin-center bg-[var(--line)] ${animateLine ? "will-change-transform" : ""} ${lineClassName}`}
      />

      {/* Center Cross rotating with scroll */}
      <div
        className={`absolute px-3 leading-none text-[var(--foreground)] select-none ${badgeClassName}`}
      >
        <motion.span
          className="inline-flex items-center justify-center will-change-transform"
          style={{ rotate: crossRotate }}
          aria-hidden="true"
        >
          <svg
            className="size-5 md:size-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="square"
          >
            <line x1="12" y1="3" x2="12" y2="21" />
            <line x1="3" y1="12" x2="21" y2="12" />
          </svg>
        </motion.span>
      </div>
    </div>
  );
}

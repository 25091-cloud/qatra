"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import type { ReactNode } from "react";

/** Tilts toward the pointer in 3D, with a soft moving highlight. */
export function TiltCard({
  children,
  className = "",
  max = 12,
  onClick,
  pressed,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  onClick?: () => void;
  pressed?: boolean;
  ariaLabel?: string;
}) {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rx = useSpring(useTransform(y, [0, 1], [max, -max]), { stiffness: 220, damping: 18 });
  const ry = useSpring(useTransform(x, [0, 1], [-max, max]), { stiffness: 220, damping: 18 });
  const glareX = useTransform(x, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(y, [0, 1], ["0%", "100%"]);

  const Tag = onClick ? motion.button : motion.div;
  return (
    <div style={{ perspective: 700 }} className="h-full">
      <Tag
        type={onClick ? "button" : undefined}
        aria-pressed={onClick ? pressed : undefined}
        aria-label={ariaLabel}
        onClick={onClick}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          x.set((e.clientX - r.left) / r.width);
          y.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          x.set(0.5);
          y.set(0.5);
        }}
        whileTap={{ scale: 0.96 }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className={`relative h-full w-full overflow-hidden ${className}`}
      >
        {children}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100"
          style={{
            background: useTransform(
              [glareX, glareY] as never,
              ([gx, gy]: string[]) =>
                `radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.35), transparent 55%)`,
            ),
          }}
        />
      </Tag>
    </div>
  );
}

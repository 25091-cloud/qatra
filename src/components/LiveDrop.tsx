"use client";

import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useState } from "react";

const DROP = "M100 6 C100 6 18 112 18 168 a82 82 0 0 0 164 0 C182 112 100 6 100 6Z";
const WAVE =
  "M0 12 Q25 0 50 12 T100 12 T150 12 T200 12 T250 12 T300 12 T350 12 T400 12 V300 H0Z";

/**
 * A glossy drop that fills as donors join, tilts toward the pointer or the phone's
 * angle, and ripples when someone new registers.
 */
export function LiveDrop({ count, goal = 50, pulseKey }: { count: number; goal?: number; pulseKey?: string | null }) {
  const uid = useId().replace(/:/g, "");
  const level = Math.min(1, Math.max(0.08, count / goal));
  const fillY = useSpring(256 - level * 236, { stiffness: 40, damping: 14 });
  useEffect(() => {
    fillY.set(256 - level * 236);
  }, [level, fillY]);

  const shown = useMotionValue(0);
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const c = animate(shown, count, { duration: 1.2, ease: "easeOut", onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => c.stop();
  }, [count, shown]);

  // Tilt: pointer on desktop, gyroscope on phones that allow it.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const rotY = useSpring(useTransform(tx, [-1, 1], [-18, 18]), { stiffness: 80, damping: 14 });
  const rotX = useSpring(useTransform(ty, [-1, 1], [14, -14]), { stiffness: 80, damping: 14 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      tx.set((e.clientX / window.innerWidth) * 2 - 1);
      ty.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    const orient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx.set(Math.max(-1, Math.min(1, e.gamma / 30)));
      ty.set(Math.max(-1, Math.min(1, (e.beta - 45) / 30)));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("deviceorientation", orient);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("deviceorientation", orient);
    };
  }, [tx, ty]);

  return (
    <div className="relative mx-auto aspect-[200/262] w-[min(68vw,300px)]" style={{ perspective: 900 }}>
      {/* soft shadow on the ground */}
      <motion.div
        aria-hidden
        className="absolute -bottom-6 left-1/2 h-6 w-2/3 -translate-x-1/2 rounded-[50%] bg-crimson/20 blur-xl"
        style={{ x: useTransform(rotY, [-18, 18], [-14, 14]) }}
      />
      <motion.div style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }} className="h-full w-full">
        <svg viewBox="0 0 200 262" className="h-full w-full overflow-visible" role="img" aria-label={`${count}`}>
          <defs>
            <clipPath id={`clip-${uid}`}>
              <path d={DROP} />
            </clipPath>
            <linearGradient id={`liquid-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E0263F" />
              <stop offset="1" stopColor="#8E0A1F" />
            </linearGradient>
            <radialGradient id={`gloss-${uid}`} cx="0.32" cy="0.3" r="0.55">
              <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
              <stop offset="0.35" stopColor="#fff" stopOpacity="0.15" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* glass shell */}
          <path d={DROP} fill="#fff" fillOpacity="0.55" stroke="#C8102E" strokeOpacity="0.18" strokeWidth="2" />

          <g clipPath={`url(#clip-${uid})`}>
            <motion.g style={{ y: fillY }}>
              <g className="animate-wave-slow" opacity="0.55">
                <path d={WAVE} fill="#C8102E" transform="translate(0,-6)" />
              </g>
              <g className="animate-wave">
                <path d={WAVE} fill={`url(#liquid-${uid})`} />
              </g>
            </motion.g>
            {/* bubbles */}
            {[30, 70, 120, 150].map((cx, i) => (
              <circle
                key={cx}
                cx={cx + 10}
                cy={250}
                r={2 + (i % 2) * 1.5}
                fill="#fff"
                opacity="0.5"
                className="animate-bubble"
                style={{ animationDelay: `${i * 0.9}s` }}
              />
            ))}
          </g>

          {/* gloss highlight */}
          <path d={DROP} fill={`url(#gloss-${uid})`} />
          <path d="M62 120 C70 92 84 70 94 56" stroke="#fff" strokeOpacity="0.8" strokeWidth="6" strokeLinecap="round" fill="none" />
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-[20%] flex flex-col items-center text-white" style={{ transform: "translateZ(40px)" }}>
          <span className="font-display text-5xl font-bold tabular-nums drop-shadow-[0_2px_8px_rgba(80,0,10,0.45)]">{display}</span>
        </div>
      </motion.div>

      {/* ripple when someone joins */}
      {pulseKey && (
        <motion.span
          key={pulseKey}
          aria-hidden
          initial={{ scale: 0.6, opacity: 0.6 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 m-auto h-3/5 w-3/5 rounded-full border-4 border-crimson"
        />
      )}
    </div>
  );
}

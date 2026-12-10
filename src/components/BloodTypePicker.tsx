"use client";

import { motion } from "motion/react";
import { BLOOD_TYPES } from "@/lib/blood";
import type { BloodType } from "@/lib/supabase";
import { TiltCard } from "./TiltCard";

/** Eight big tilting cards; the chosen one fills with red like a drop. */
export function BloodTypePicker({
  value,
  onChange,
  highlight = [],
  label,
}: {
  value: BloodType | null;
  onChange: (t: BloodType) => void;
  highlight?: BloodType[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-2.5 sm:gap-3">
      {BLOOD_TYPES.map((t) => {
        const on = value === t;
        const lit = !on && highlight.includes(t);
        return (
          <TiltCard
            key={t}
            onClick={() => onChange(t)}
            pressed={on}
            ariaLabel={t}
            className={`group rounded-2xl border bg-surface py-4 sm:py-5 shadow-[0_1px_0_rgb(0_0_0/0.04)] transition-colors ${
              on ? "border-crimson" : lit ? "border-crimson/40 bg-blush/60" : "border-line hover:border-crimson/40"
            }`}
          >
            <motion.span
              aria-hidden
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-crimson-dark to-crimson"
              initial={false}
              animate={{ height: on ? "100%" : "0%" }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
            />
            <span
              dir="ltr"
              className={`relative z-10 block text-center font-display text-2xl font-bold tracking-tight sm:text-3xl ${
                on ? "text-white" : "text-ink"
              }`}
              style={{ transform: "translateZ(30px)" }}
            >
              {t}
            </span>
          </TiltCard>
        );
      })}
    </div>
  );
}

"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { ArrowIcon, HeartIcon, SearchIcon } from "../icons";

const LiquidScene = dynamic(() => import("./LiquidScene"), {
  ssr: false,
  loading: () => <Glow />,
});

function Glow() {
  return (
    <div aria-hidden className="absolute inset-0 grid place-items-center">
      <div className="h-[44vmin] w-[32vmin] rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-[radial-gradient(closest-side,#ff3a52_0%,#a50a22_50%,transparent_80%)] opacity-80 blur-xl" />
    </div>
  );
}

function useCount(target: number) {
  const mv = useMotionValue(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = animate(mv, target, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [target, mv]);
  return n;
}

export function Hero({
  t,
  count,
  demoCount,
  pulseKey,
  onNeed,
  onDonate,
}: {
  t: Dict;
  count: number;
  demoCount: number;
  pulseKey: string | null;
  onNeed: () => void;
  onDonate: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const n = useCount(count);
  const words = t.heroTitle.split(" ");

  return (
    <section className="relative isolate -mt-16 overflow-hidden bg-[#070304] pt-16 text-white">
      {/* ambient glow and grain */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_70%_45%,rgb(200_16_46/0.28),transparent_70%),radial-gradient(40%_40%_at_15%_90%,rgb(120_8_28/0.35),transparent_70%)] rtl:bg-[radial-gradient(60%_55%_at_30%_45%,rgb(200_16_46/0.28),transparent_70%),radial-gradient(40%_40%_at_85%_90%,rgb(120_8_28/0.35),transparent_70%)]" />

      <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl grid-rows-[1fr_auto] px-4 sm:px-6 md:grid-cols-[1fr_1.1fr] md:grid-rows-1">
        {/* 3D liquid */}
        <div className="relative order-first h-[27svh] md:order-last md:h-auto">
          <div className="absolute -inset-x-4 inset-y-0 md:-inset-x-16 md:-inset-y-10">
            <LiquidScene pulseKey={pulseKey} reduced={reduced} mirror={t.brand === "قطرة"} fallback={<Glow />} />
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-center pb-28 md:py-20">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-sm backdrop-blur"
          >
            <span className="h-2 w-2 animate-live rounded-full bg-[#ff3a52]" />
            <span className="font-semibold tabular-nums">{n}</span>
            <span className="text-white/70">{t.donorsCount}</span>
            <span className="text-white/40">·</span>
            <span className="text-white/70">{t.liveNow}</span>
          </motion.p>

          <h1 className="font-hero mt-4 text-[2.05rem] font-bold leading-[1.08] tracking-tight text-balance sm:text-6xl lg:text-7xl">
            {words.map((w, i) => (
              <motion.span
                key={i + w}
                className="inline-block"
                initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.15 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                {w}&nbsp;
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-4 max-w-lg text-base leading-relaxed text-white/70 sm:mt-6 sm:text-lg"
          >
            {t.heroSub}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75 }}
            className="mt-6 flex flex-col gap-3 sm:mt-9 sm:flex-row"
          >
            <button
              type="button"
              onClick={onNeed}
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#e0193a] px-7 py-3.5 text-lg sm:py-4 font-semibold text-white shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_20px_50px_-12px_rgb(224_25_58/0.8)] transition hover:bg-[#f02446] active:scale-[0.98]"
            >
              <SearchIcon width={20} height={20} />
              {t.needBlood}
              <ArrowIcon width={18} height={18} className="transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </button>
            <button
              type="button"
              onClick={onDonate}
              className="inline-flex items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/[0.07] px-7 py-3.5 text-lg sm:py-4 font-semibold backdrop-blur transition hover:bg-white/[0.12] active:scale-[0.98]"
            >
              <HeartIcon width={20} height={20} className="text-[#ff5a6e]" />
              {t.wantDonate}
            </button>
          </motion.div>

          {demoCount > 0 && (
            <p className="mt-6 text-xs text-white/45">{t.demoNote(demoCount)}</p>
          )}
        </div>
      </div>

      {/* fade into the light page */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#070304]" />
    </section>
  );
}

export function HowItWorks({ t }: { t: Dict }) {
  const steps = [
    { n: "01", title: t.step1, body: t.step1b },
    { n: "02", title: t.step2, body: t.step2b },
    { n: "03", title: t.step3, body: t.step3b },
  ];
  return (
    <section className="bg-[#070304] pb-20 text-white">
      <div className="mx-auto grid max-w-6xl gap-px overflow-hidden rounded-[28px] border border-white/10 bg-white/10 md:grid-cols-3">
        {steps.map((s, i) => (
          <motion.div
            key={s.n}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#0d0608] p-7"
          >
            <span className="font-hero text-sm font-semibold text-[#ff5a6e]" dir="ltr">{s.n}</span>
            <h3 className="font-hero mt-4 text-xl font-bold">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-white/60">{s.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

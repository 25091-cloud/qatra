"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { BLOOD_TYPES, daysUntilEligible } from "@/lib/blood";
import { DISTRICT_NAMES, type Dict, type Lang } from "@/lib/i18n";
import type { District, Donor } from "@/lib/supabase";

const R = 52;
const W = Math.sqrt(3) * R;

// Schematic hex layout, roughly following the city: coast to the west, Teyarett and
// Dar Naïm to the north, Riyad to the south-east, El Mina on the southern coast.
const TILES: { id: District; col: number; row: number }[] = [
  { id: "teyarett", col: 1, row: 0 },
  { id: "dar_naim", col: 2, row: 0 },
  { id: "tevragh_zeina", col: 0, row: 1 },
  { id: "ksar", col: 1, row: 1 },
  { id: "toujounine", col: 2, row: 1 },
  { id: "sebkha", col: 0, row: 2 },
  { id: "arafat", col: 1, row: 2 },
  { id: "riyad", col: 2, row: 2 },
  { id: "el_mina", col: 0, row: 3 },
];

function center(col: number, row: number) {
  return { x: 132 + col * W + (row % 2 ? W / 2 : 0), y: 62 + row * R * 1.5 };
}

function hexPath(cx: number, cy: number, r: number) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
}

function mix(a: string, b: string, t: number) {
  const pa = a.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

export function MapView({
  donors,
  t,
  lang,
  lastDonorId,
}: {
  donors: Donor[];
  t: Dict;
  lang: Lang;
  lastDonorId: string | null;
}) {
  const [selected, setSelected] = useState<District | null>("ksar");

  const stats = useMemo(() => {
    const by: Record<string, Donor[]> = {};
    for (const d of donors) (by[d.district] ??= []).push(d);
    return by;
  }, [donors]);
  const max = Math.max(1, ...TILES.map((x) => stats[x.id]?.length ?? 0));
  const lastDistrict = donors.find((d) => d.id === lastDonorId)?.district;

  const sel = selected ? stats[selected] ?? [] : [];
  const selAvail = sel.filter((d) => daysUntilEligible(d.last_donation) === 0).length;

  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t.mapTitle}</h1>
      <p className="mt-1 text-muted">{t.mapSub}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div dir="ltr" className="relative overflow-hidden rounded-[28px] border border-line bg-white/70 p-2">
          <svg viewBox="0 0 420 380" className="h-auto w-full" role="group" aria-label={t.mapTitle}>
            <defs>
              <linearGradient id="sea" x1="0" x2="1">
                <stop offset="0" stopColor="#cfe3ea" />
                <stop offset="1" stopColor="#e9f2f3" stopOpacity="0" />
              </linearGradient>
              <pattern id="waves" width="28" height="14" patternUnits="userSpaceOnUse">
                <path d="M0 7 Q7 2 14 7 T28 7" fill="none" stroke="#9fc3cf" strokeWidth="1.2" opacity="0.6" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="100" height="380" fill="url(#sea)" />
            <rect x="0" y="0" width="70" height="380" fill="url(#waves)" opacity="0.7" />
            <text x="30" y="190" transform="rotate(-90 30 190)" textAnchor="middle" className="fill-[#5f8f9c] text-[13px] font-medium tracking-wide">
              {t.ocean}
            </text>

            {TILES.map(({ id, col, row }) => {
              const { x, y } = center(col, row);
              const n = stats[id]?.length ?? 0;
              const k = n / max;
              const on = selected === id;
              const fill = n === 0 ? "#f2ece2" : mix("f6d4d8", "c8102e", k);
              const dark = n > 0 && k > 0.45;
              return (
                <g
                  key={id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`${DISTRICT_NAMES[id][lang]}: ${n}`}
                  onClick={() => setSelected(id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelected(id)}
                  className="cursor-pointer outline-none"
                >
                  {lastDistrict === id && (
                    <motion.path
                      key={lastDonorId}
                      d={hexPath(x, y, R - 4)}
                      fill="none"
                      stroke="#c8102e"
                      strokeWidth="3"
                      initial={{ scale: 1, opacity: 0.9 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      transition={{ duration: 1.6, repeat: 2 }}
                      style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" }}
                    />
                  )}
                  <motion.path
                    d={hexPath(x, y, R - 4)}
                    initial={false}
                    animate={{ fill, scale: on ? 1.06 : 1 }}
                    whileHover={{ scale: 1.08 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    stroke={on ? "#1f1a17" : "#fff"}
                    strokeWidth={on ? 3 : 2}
                    strokeLinejoin="round"
                    style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box", filter: on ? "drop-shadow(0 10px 14px rgb(155 12 35 / .3))" : undefined }}
                  />
                  <text x={x} y={y - 2} textAnchor="middle" className={`pointer-events-none text-[26px] font-bold ${dark ? "fill-white" : "fill-ink"}`}>
                    {n}
                  </text>
                  <text x={x} y={y + 19} textAnchor="middle" className={`pointer-events-none text-[13px] font-semibold ${dark ? "fill-white/90" : "fill-muted"}`}>
                    {DISTRICT_NAMES[id][lang]}
                  </text>
                </g>
              );
            })}
          </svg>
          <span className="absolute bottom-3 right-4 rounded-full bg-white/80 px-2.5 py-1 text-[11px] text-muted">{t.mapNote}</span>
        </div>

        <AnimatePresence mode="wait">
          {selected && (
            <motion.div
              key={selected}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-[28px] border border-line bg-white p-6"
            >
              <p className="text-sm text-muted">{t.pickDistrict}</p>
              <h2 className="font-display text-2xl font-bold">{DISTRICT_NAMES[selected][lang]}</h2>
              <div className="mt-4 flex gap-6">
                <div>
                  <p className="font-display text-4xl font-bold text-crimson tabular-nums">{sel.length}</p>
                  <p className="text-sm text-muted">{t.donorsCount}</p>
                </div>
                <div>
                  <p className="font-display text-4xl font-bold text-ok tabular-nums">{selAvail}</p>
                  <p className="text-sm text-muted">{t.availableNow}</p>
                </div>
              </div>
              <div className="mt-6 flex flex-col gap-2" dir="ltr">
                {BLOOD_TYPES.map((bt) => {
                  const c = sel.filter((d) => d.blood_type === bt).length;
                  const pct = sel.length ? (c / sel.length) * 100 : 0;
                  return (
                    <div key={bt} className="flex items-center gap-3">
                      <span className="w-9 font-display text-sm font-bold">{bt}</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-sand-2">
                        <motion.div
                          className="h-full rounded-full bg-crimson"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ type: "spring", stiffness: 120, damping: 20 }}
                        />
                      </div>
                      <span className="w-6 text-end text-sm tabular-nums text-muted">{c}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

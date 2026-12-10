"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { COMPATIBLE_DONORS, DISTRICTS, daysUntilEligible, distanceKm, type LatLng } from "@/lib/blood";
import { DISTRICT_NAMES, type Dict, type Lang } from "@/lib/i18n";
import type { BloodType, District, Donor } from "@/lib/supabase";
import { BloodTypePicker } from "./BloodTypePicker";
import { DonorCard } from "./DonorCard";
import { PinIcon, ShieldIcon } from "./icons";

export function SearchView({
  donors,
  me,
  setMe,
  t,
  lang,
  onUrgent,
}: {
  donors: Donor[];
  me: LatLng | null;
  setMe: (p: LatLng | null) => void;
  t: Dict;
  lang: Lang;
  onUrgent: () => void;
}) {
  const [type, setType] = useState<BloodType | null>(null);
  const [district, setDistrict] = useState<District | "all">("all");
  const [locating, setLocating] = useState(false);
  function locate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      () => setLocating(false),
      { timeout: 10000 },
    );
  }

  const compatible = type ? COMPATIBLE_DONORS[type] : [];
  const results = useMemo(() => {
    if (!type) return [];
    return donors
      .filter((d) => compatible.includes(d.blood_type) && (district === "all" || d.district === district))
      .sort((a, b) => {
        // available first, then exact match, then newest
        const wa = daysUntilEligible(a.last_donation) > 0 ? 1 : 0;
        const wb = daysUntilEligible(b.last_donation) > 0 ? 1 : 0;
        if (wa !== wb) return wa - wb;
        if (me) {
          const da = a.lat != null && a.lng != null ? distanceKm(me, { lat: a.lat, lng: a.lng }) : 999;
          const db = b.lat != null && b.lng != null ? distanceKm(me, { lat: b.lat, lng: b.lng }) : 999;
          if (Math.abs(da - db) > 0.3) return da - db;
        }
        const ea = a.blood_type === type ? 0 : 1;
        const eb = b.blood_type === type ? 0 : 1;
        if (ea !== eb) return ea - eb;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [donors, type, district, compatible, me]);

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t.needBlood}</h1>

      <div className="mt-6">
        <p className="mb-3 text-sm font-medium text-muted">{t.pickType}</p>
        <BloodTypePicker value={type} onChange={setType} highlight={compatible} label={t.pickType} />
        <AnimatePresence>
          {type && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 text-sm text-muted"
            >
              <span className="font-medium text-ink">{t.compatible}:</span>{" "}
              <span dir="ltr" className="font-semibold text-crimson">{compatible.join("  ·  ")}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6">
        <p className="mb-3 text-sm font-medium text-muted">{t.pickDistrict}</p>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {(["all", ...DISTRICTS] as const).map((d) => {
            const on = district === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDistrict(d)}
                aria-pressed={on}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  on ? "border-ink bg-ink text-sand" : "border-line bg-surface text-ink hover:border-ink/30"
                }`}
              >
                {d === "all" ? t.allDistricts : DISTRICT_NAMES[d][lang]}
              </button>
            );
          })}
        </div>
      </div>

      {type && (
        <div className="mt-8">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-lg font-semibold">
              <span className="font-display text-2xl text-crimson tabular-nums">{results.length}</span> {t.results}
            </p>
            <p className="inline-flex items-center gap-1 text-xs text-muted">
              <ShieldIcon width={15} height={15} /> {t.privacy}
            </p>
          </div>
          <p className="mb-3 text-xs text-muted">{t.eligibilityNote}</p>
          {!me && (
            <button
              type="button"
              onClick={locate}
              className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium"
            >
              <PinIcon width={16} height={16} />
              {locating ? t.locating : t.sortByDistance}
            </button>
          )}
          <ul className="flex flex-col gap-3">
            <AnimatePresence mode="popLayout">
              {results.map((d, i) => (
                <DonorCard key={d.id} donor={d} wanted={type} t={t} lang={lang} index={i} me={me} />
              ))}
            </AnimatePresence>
          </ul>
          {results.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-6 text-center">
              <p className="text-muted">{t.noResults}</p>
              <button
                type="button"
                onClick={onUrgent}
                className="mt-4 rounded-full bg-crimson px-5 py-2.5 text-sm font-semibold text-white"
              >
                {t.newRequest}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

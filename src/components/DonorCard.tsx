"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { daysUntilEligible, distanceKm, whatsappLink, type LatLng } from "@/lib/blood";
import { DISTRICT_NAMES, type Dict, type Lang } from "@/lib/i18n";
import { supabase, type BloodType, type Donor } from "@/lib/supabase";
import { PinIcon, WhatsAppIcon } from "./icons";

export function DonorCard({
  donor,
  wanted,
  t,
  lang,
  index,
  me,
}: {
  donor: Donor;
  wanted: BloodType;
  t: Dict;
  lang: Lang;
  index: number;
  me?: LatLng | null;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const wait = daysUntilEligible(donor.last_donation);
  const exact = donor.blood_type === wanted;
  const dist = me && donor.lat != null && donor.lng != null ? distanceKm(me, { lat: donor.lat, lng: donor.lng }) : null;

  async function contact() {
    setBusy(true);
    setErr(false);
    // Open the tab synchronously so phones don't block it as a popup.
    const tab = window.open("", "_blank");
    const { data, error } = await supabase.rpc("donor_phone", { donor_id: donor.id });
    setBusy(false);
    if (error || !data) {
      tab?.close();
      setErr(true);
      return;
    }
    const link = whatsappLink(data as string, t.waMessage(wanted));
    if (tab) tab.location.href = link;
    else window.location.href = link;
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ delay: Math.min(index, 8) * 0.04, type: "spring", stiffness: 260, damping: 24 }}
      className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_0_rgb(0_0_0/0.03)]"
    >
      <div
        dir="ltr"
        className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold ${
          exact ? "bg-crimson text-white" : "bg-blush text-crimson"
        }`}
      >
        {donor.blood_type}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-base font-semibold">{donor.name}</p>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              exact ? "bg-crimson/10 text-crimson" : "bg-sand-2 text-muted"
            }`}
          >
            {exact ? t.exact : t.compatible}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <PinIcon width={15} height={15} />
            {DISTRICT_NAMES[donor.district][lang]}
            {dist != null && <span className="font-semibold text-ink">· {t.km(dist)}</span>}
          </span>
          {donor.is_demo && <span className="rounded-full border border-dashed border-line px-2 py-0.5 text-[11px] text-muted">{t.demo}</span>}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
              wait === 0 ? "bg-ok-soft text-ok" : "bg-wait-soft text-wait"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${wait === 0 ? "bg-ok" : "bg-wait"}`} />
            {wait === 0 ? t.availableNow : t.availableIn(wait)}
          </span>
        </div>
        {err && <p className="mt-1 text-xs text-crimson">{t.errorGeneric}</p>}
      </div>

      <button
        type="button"
        onClick={contact}
        disabled={busy || wait > 0}
        aria-label={t.contact}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#1fa855] text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
      >
        {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <WhatsAppIcon />}
      </button>
    </motion.li>
  );
}

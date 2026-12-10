"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { HOSPITALS } from "@/lib/blood";
import type { Dict, Lang } from "@/lib/i18n";
import { supabase, type BloodType, type UrgentRequest } from "@/lib/supabase";
import { BloodTypePicker } from "./BloodTypePicker";
import { PhoneIcon, PlusIcon } from "./icons";

export function hospitalName(id: string, lang: Lang) {
  return HOSPITALS.find((h) => h.id === id)?.[lang] ?? id;
}

function minutesAgo(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

const field =
  "w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base outline-none transition focus:border-crimson focus:ring-4 focus:ring-crimson/10";

export function UrgentView({
  requests,
  responses,
  t,
  lang,
  openForm,
}: {
  requests: UrgentRequest[];
  responses: Record<string, number>;
  t: Dict;
  lang: Lang;
  openForm?: boolean;
}) {
  const [showForm, setShowForm] = useState(!!openForm);
  const [type, setType] = useState<BloodType | null>(null);
  const [hospital, setHospital] = useState(HOSPITALS[0].id);
  const [units, setUnits] = useState(1);
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string[]>([]);
  const [, tick] = useState(0);

  useEffect(() => {
    setJoined(JSON.parse(localStorage.getItem("qatra-joined") ?? "[]"));
    const id = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (openForm) setShowForm(true);
  }, [openForm]);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const digits = contact.replace(/\D/g, "");
    if (!type) return setError(t.errorType);
    if (digits.length < 8) return setError(t.errorPhone);
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.from("requests").insert({
      blood_type: type,
      hospital,
      units,
      contact: digits,
      note: note.trim() || null,
    });
    setBusy(false);
    if (err) return setError(t.errorGeneric);
    setShowForm(false);
    setType(null);
    setNote("");
  }

  async function join(id: string) {
    if (joined.includes(id)) return;
    const next = [...joined, id];
    setJoined(next);
    localStorage.setItem("qatra-joined", JSON.stringify(next));
    await supabase.from("responses").insert({ request_id: id });
  }

  return (
    <section className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t.urgentTitle}</h1>
          <p className="mt-1 text-muted">{t.urgentSub}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-crimson px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(200_16_46/0.7)]"
        >
          <PlusIcon width={18} height={18} className={`transition ${showForm ? "rotate-45" : ""}`} />
          {t.newRequest}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showForm && (
          <motion.form
            onSubmit={publish}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
            noValidate
          >
            <div className="mt-6 flex flex-col gap-5 rounded-3xl border border-line bg-surface/70 p-5">
              <BloodTypePicker value={type} onChange={setType} label={t.bloodType} />
              <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium">{t.hospital}</span>
                  <select className={field} value={hospital} onChange={(e) => setHospital(e.target.value)}>
                    {HOSPITALS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h[lang]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">{t.units}</span>
                  <div className="flex items-center gap-2" dir="ltr">
                    <button type="button" onClick={() => setUnits((u) => Math.max(1, u - 1))} className="h-12 w-12 rounded-2xl border border-line bg-surface text-xl">−</button>
                    <span className="w-8 text-center font-display text-2xl font-bold tabular-nums">{units}</span>
                    <button type="button" onClick={() => setUnits((u) => Math.min(20, u + 1))} className="h-12 w-12 rounded-2xl border border-line bg-surface text-xl">+</button>
                  </div>
                </div>
              </div>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium">{t.contactPhone}</span>
                <input className={field} dir="ltr" inputMode="tel" value={contact} onChange={(e) => setContact(e.target.value)} placeholder={t.phonePh} style={{ textAlign: lang === "ar" ? "right" : "left" }} />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium">{t.note}</span>
                <input className={field} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
              </label>
              {error && <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-crimson">{error}</p>}
              <button type="submit" disabled={busy} className="rounded-2xl bg-crimson py-3.5 font-semibold text-white disabled:opacity-70">
                {t.publish}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <ul className="mt-6 flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {requests.map((r) => {
            const n = responses[r.id] ?? 0;
            const mine = joined.includes(r.id);
            const fresh = minutesAgo(r.created_at) < 10;
            return (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: -24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 22 }}
                className="relative overflow-hidden rounded-3xl border border-crimson/15 bg-surface p-5 shadow-[0_18px_40px_-28px_rgb(155_12_35/0.6)]"
              >
                <span aria-hidden className="absolute inset-y-0 start-0 w-1.5 bg-crimson" />
                <div className="flex items-start gap-4">
                  <div dir="ltr" className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-crimson font-display text-2xl font-bold text-white">
                    {r.blood_type}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {fresh && <span className="h-2.5 w-2.5 animate-live rounded-full bg-crimson" />}
                      <p className="font-semibold">{t.needs(r.units, r.blood_type)}</p>
                    </div>
                    <p className="mt-0.5 text-muted">{hospitalName(r.hospital, lang)}</p>
                    {r.note && <p className="mt-2 text-sm">{r.note}</p>}
                    <p className="mt-2 text-xs text-muted">{t.ago(minutesAgo(r.created_at))}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => join(r.id)}
                    disabled={mine}
                    className={`flex-1 rounded-2xl py-3 font-semibold transition ${
                      mine ? "bg-ok-soft text-ok" : "bg-ink text-sand hover:bg-ink/90"
                    }`}
                  >
                    {mine ? "✓ " : ""}
                    {t.imComing}
                  </motion.button>
                  <a href={`tel:${r.contact}`} aria-label={t.contactPhone} className="grid h-12 w-12 place-items-center rounded-2xl border border-line">
                    <PhoneIcon width={20} height={20} />
                  </a>
                </div>
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <div className="flex -space-x-2 rtl:space-x-reverse">
                    {Array.from({ length: Math.min(n, 5) }).map((_, i) => (
                      <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-6 w-6 rounded-full border-2 border-white bg-crimson/80" />
                    ))}
                  </div>
                  <motion.span key={n} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-medium text-muted">
                    {t.volunteers(n)}
                  </motion.span>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {requests.length === 0 && !showForm && (
        <p className="mt-10 rounded-3xl border border-dashed border-line p-8 text-center text-muted">{t.noRequests}</p>
      )}
    </section>
  );
}

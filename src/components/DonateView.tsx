"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DISTRICTS, inNouakchott, type LatLng } from "@/lib/blood";
import { DISTRICT_NAMES, type Dict, type Lang } from "@/lib/i18n";
import { supabase, type BloodType, type District } from "@/lib/supabase";
import { BloodTypePicker } from "./BloodTypePicker";
import { HeartIcon, PinIcon, ShieldIcon } from "./icons";

const field =
  "w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-base outline-none transition placeholder:text-muted/60 focus:border-crimson focus:ring-4 focus:ring-crimson/10";

export function DonateView({ t, lang, onDone }: { t: Dict; lang: Lang; onDone?: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<BloodType | null>(null);
  const [district, setDistrict] = useState<District | "">("");
  const [last, setLast] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ name: string; type: BloodType } | null>(null);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [locState, setLocState] = useState<"idle" | "busy" | "error">("idle");

  function addLocation() {
    if (!navigator.geolocation) return setLocState("error");
    setLocState("busy");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const here = { lat: p.coords.latitude, lng: p.coords.longitude };
        if (!inNouakchott(here)) return setLocState("error");
        setPos(here);
        setLocState("idle");
      },
      () => setLocState("error"),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (name.trim().length < 2) return setError(t.errorName);
    if (!(digits.length === 8 || (digits.length === 11 && digits.startsWith("222")))) return setError(t.errorPhone);
    if (!type) return setError(t.errorType);
    if (!district) return setError(t.errorDistrict);
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.rpc("register_donor", {
      p_name: name.trim(),
      p_blood_type: type,
      p_district: district,
      p_phone: digits,
      p_last_donation: last || null,
      p_lat: pos?.lat ?? null,
      p_lng: pos?.lng ?? null,
    });
    setBusy(false);
    if (err) return setError(t.errorGeneric);
    setDone({ name: name.trim(), type });
    onDone?.();
  }

  function reset() {
    setName("");
    setPhone("");
    setType(null);
    setDistrict("");
    setLast("");
    setPos(null);
    setDone(null);
  }

  const shareUrl = typeof window !== "undefined" ? window.location.origin : "";
  const shareText = `${t.shareText} ${shareUrl}`;

  return (
    <section className="mx-auto max-w-xl">
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="thanks"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-crimson to-crimson-dark p-8 text-center text-white shadow-[0_30px_60px_-20px_rgb(155_12_35/0.55)]"
          >
            {/* falling drops */}
            {Array.from({ length: 10 }).map((_, i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute top-0 h-3 w-2 rounded-b-full rounded-t-[60%] bg-surface/30"
                style={{ left: `${8 + i * 9}%` }}
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 420, opacity: [0, 1, 0] }}
                transition={{ duration: 2.2 + (i % 3) * 0.5, delay: i * 0.15, repeat: Infinity, repeatDelay: 1.5 }}
              />
            ))}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.25, 1] }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-surface text-crimson"
            >
              <HeartIcon width={38} height={38} fill="currentColor" />
            </motion.div>
            <h2 className="mt-6 font-display text-3xl font-bold">{t.thanksTitle}</h2>
            <p className="mt-1 text-lg font-medium">
              {done.name} · <span dir="ltr">{done.type}</span>
            </p>
            <p className="mx-auto mt-3 max-w-sm text-white/85">{t.thanksBody}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white px-6 py-3 font-semibold text-crimson transition hover:bg-surface/90"
              >
                {t.share}
              </a>
              <button type="button" onClick={reset} className="rounded-full border border-white/40 px-6 py-3 font-semibold">
                {t.another}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={submit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="flex flex-col gap-6"
            noValidate
          >
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t.registerTitle}</h1>
              <p className="mt-2 flex items-start gap-2 text-muted">
                <ShieldIcon className="mt-0.5 shrink-0 text-ok" width={18} height={18} />
                {t.registerSub}
              </p>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t.name}</span>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePh} autoComplete="name" maxLength={60} />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t.phone}</span>
              <input
                className={field}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.phonePh}
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                maxLength={16}
                style={{ textAlign: lang === "ar" ? "right" : "left" }}
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t.bloodType}</span>
              <BloodTypePicker value={type} onChange={setType} label={t.bloodType} />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t.district}</span>
              <div className="grid grid-cols-3 gap-2">
                {DISTRICTS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDistrict(d)}
                    aria-pressed={district === d}
                    className={`rounded-xl border px-2 py-2.5 text-sm font-medium transition ${
                      district === d ? "border-ink bg-ink text-sand" : "border-line bg-surface hover:border-ink/30"
                    }`}
                  >
                    {DISTRICT_NAMES[d][lang]}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t.lastDonation}</span>
              <input
                type="date"
                className={field}
                value={last}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setLast(e.target.value)}
              />
            </label>

            <button
              type="button"
              onClick={addLocation}
              className={`flex items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-3.5 text-sm font-medium transition ${
                pos ? "border-ok bg-ok-soft text-ok" : "border-line bg-surface hover:border-ink/30"
              }`}
            >
              <PinIcon width={18} height={18} />
              {pos ? `✓ ${t.locationAdded}` : locState === "busy" ? t.locating : t.addLocation}
            </button>
            {locState === "error" && <p className="-mt-4 text-xs text-crimson">{t.locError}</p>}

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, x: 0 }}
                  animate={{ opacity: 1, x: [0, -8, 8, -4, 4, 0] }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-crimson"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={busy}
              whileTap={{ scale: 0.97 }}
              className="rounded-2xl bg-crimson py-4 text-lg font-semibold text-white shadow-[0_14px_30px_-12px_rgb(200_16_46/0.7)] transition hover:bg-crimson-dark disabled:opacity-70"
            >
              {busy ? t.submitting : t.submit}
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}

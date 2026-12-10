"use client";

import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useState } from "react";
import { BLOOD_BANK_PHONE } from "@/lib/blood";
import { DICT, DISTRICT_NAMES, type Lang } from "@/lib/i18n";
import type { Donor, UrgentRequest } from "@/lib/supabase";
import { DonateView } from "./DonateView";
import { AlertIcon, ArrowIcon, DropIcon, HeartIcon, HomeIcon, MapIcon, PhoneIcon, SearchIcon, ShieldIcon } from "./icons";
import { LiveDrop } from "./LiveDrop";
import { MapView } from "./MapView";
import { SearchView } from "./SearchView";
import { hospitalName, UrgentView } from "./UrgentView";
import { useQatra, type Toast } from "./useQatra";

type View = "home" | "search" | "donate" | "urgent" | "map";

export function QatraApp() {
  const [lang, setLang] = useState<Lang>("ar");
  const [view, setView] = useState<View>("home");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [origin, setOrigin] = useState("");
  const [urgentForm, setUrgentForm] = useState(false);
  const t = DICT[lang];

  useEffect(() => {
    const saved = localStorage.getItem("qatra-lang");
    if (saved === "fr" || saved === "ar") setLang(saved);
    setOrigin(window.location.origin);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("qatra-lang", lang);
  }, [lang]);

  const push = useCallback((text: string, tone: Toast["tone"]) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 4200);
  }, []);

  const onDonor = useCallback(
    (d: Donor) => push(DICT[lang].newDonorToast(d.name, DISTRICT_NAMES[d.district][lang]), "donor"),
    [lang, push],
  );
  const onRequest = useCallback(
    (r: UrgentRequest) => push(DICT[lang].newRequestToast(r.blood_type, hospitalName(r.hospital, lang)), "urgent"),
    [lang, push],
  );
  const { donors, requests, responses, lastDonorId } = useQatra(onDonor, onRequest);

  const go = (v: View) => {
    setView(v);
    setUrgentForm(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const nav: { id: View; label: string; Icon: typeof HomeIcon }[] = [
    { id: "home", label: t.navHome, Icon: HomeIcon },
    { id: "search", label: t.navSearch, Icon: SearchIcon },
    { id: "donate", label: t.navDonate, Icon: HeartIcon },
    { id: "urgent", label: t.navUrgent, Icon: AlertIcon },
    { id: "map", label: t.navMap, Icon: MapIcon },
  ];
  const latestUrgent = requests[0];

  return (
    <div className="flex min-h-dvh flex-col">
      {/* header */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-sand/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <button type="button" onClick={() => go("home")} className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-crimson text-white">
              <DropIcon width={20} height={20} fill="currentColor" stroke="none" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight">{t.brand}</span>
          </button>

          <nav className="ms-6 hidden items-center gap-1 md:flex" aria-label="main">
            {nav.slice(1).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                aria-current={view === id ? "page" : undefined}
                className={`relative rounded-full px-4 py-2 text-sm font-medium transition ${view === id ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {view === id && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm" />}
                {label}
                {id === "urgent" && requests.length > 0 && (
                  <span className="ms-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-crimson px-1 text-[11px] font-bold text-white">{requests.length}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-muted sm:flex">
              <span className="h-2 w-2 animate-live rounded-full bg-crimson" />
              {t.liveNow}
            </span>
            <div role="group" aria-label="language" className="flex rounded-full border border-line bg-white p-0.5 text-sm font-semibold">
              {(["ar", "fr"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`relative rounded-full px-3 py-1 transition ${lang === l ? "text-white" : "text-muted"}`}
                >
                  {lang === l && <motion.span layoutId="lang-pill" className="absolute inset-0 -z-0 rounded-full bg-ink" />}
                  <span className="relative">{l === "ar" ? "ع" : "FR"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* toasts */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-40 flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((x) => (
            <motion.div
              key={x.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium shadow-lg ${
                x.tone === "urgent" ? "bg-crimson text-white" : "bg-ink text-white"
              }`}
            >
              {x.tone === "urgent" ? <AlertIcon width={18} height={18} /> : <DropIcon width={16} height={16} fill="currentColor" stroke="none" className="text-crimson" />}
              {x.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-6 sm:px-6 md:pb-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={view + lang}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {view === "home" && (
              <Home
                lang={lang}
                count={donors.length}
                lastDonorId={lastDonorId}
                origin={origin}
                latestUrgent={latestUrgent}
                urgentCount={latestUrgent ? responses[latestUrgent.id] ?? 0 : 0}
                go={go}
              />
            )}
            {view === "search" && (
              <SearchView
                donors={donors}
                t={t}
                lang={lang}
                onUrgent={() => {
                  setView("urgent");
                  setUrgentForm(true);
                }}
              />
            )}
            {view === "donate" && <DonateView t={t} lang={lang} />}
            {view === "urgent" && <UrgentView requests={requests} responses={responses} t={t} lang={lang} openForm={urgentForm} />}
            {view === "map" && <MapView donors={donors} t={t} lang={lang} lastDonorId={lastDonorId} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="hidden border-t border-line/70 py-6 text-center text-sm text-muted md:block">
        {t.footer} · {t.bloodBank}: <a href={`tel:${BLOOD_BANK_PHONE.replace(/\s/g, "")}`} dir="ltr" className="font-medium text-ink">{BLOOD_BANK_PHONE}</a>
      </footer>

      {/* mobile tab bar */}
      <nav aria-label="main" className="fixed inset-x-3 bottom-3 z-30 rounded-[22px] border border-line bg-white/90 p-1.5 shadow-[0_10px_40px_-12px_rgb(31_26_23/0.35)] backdrop-blur-md md:hidden">
        <ul className="grid grid-cols-5">
          {nav.map(({ id, label, Icon }) => {
            const on = view === id;
            return (
              <li key={id}>
                <button type="button" onClick={() => go(id)} aria-current={on ? "page" : undefined} className="relative flex w-full flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-medium">
                  {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-2xl bg-blush" />}
                  <span className={`relative ${on ? "text-crimson" : "text-muted"}`}>
                    <Icon width={22} height={22} />
                    {id === "urgent" && requests.length > 0 && <span className="absolute -end-1 -top-1 h-2.5 w-2.5 animate-live rounded-full bg-crimson" />}
                  </span>
                  <span className={`relative ${on ? "text-crimson" : "text-muted"}`}>{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function Home({
  lang,
  count,
  lastDonorId,
  origin,
  latestUrgent,
  urgentCount,
  go,
}: {
  lang: Lang;
  count: number;
  lastDonorId: string | null;
  origin: string;
  latestUrgent?: UrgentRequest;
  urgentCount: number;
  go: (v: View) => void;
}) {
  const t = DICT[lang];
  return (
    <div className="flex flex-col gap-10">
      <AnimatePresence>
        {latestUrgent && (
          <motion.button
            type="button"
            onClick={() => go("urgent")}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="group flex items-center gap-3 rounded-2xl bg-crimson px-4 py-3 text-start text-white shadow-[0_16px_40px_-18px_rgb(200_16_46/0.8)]"
          >
            <span className="grid h-9 w-9 shrink-0 animate-live place-items-center rounded-full bg-white/15">
              <AlertIcon width={18} height={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">
                {t.needs(latestUrgent.units, latestUrgent.blood_type)} · {hospitalName(latestUrgent.hospital, lang)}
              </span>
              <span className="text-sm text-white/80">{t.volunteers(urgentCount)}</span>
            </span>
            <ArrowIcon width={20} height={20} className="shrink-0 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
          </motion.button>
        )}
      </AnimatePresence>

      <section className="grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-crimson shadow-sm"
          >
            <DropIcon width={16} height={16} fill="currentColor" stroke="none" />
            {t.tagline}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-5 font-display text-[2.4rem] font-bold leading-[1.15] tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            {t.heroTitle}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-5 max-w-xl text-lg leading-relaxed text-muted"
          >
            {t.heroSub}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <button
              type="button"
              onClick={() => go("search")}
              className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-crimson px-7 py-4 text-lg font-semibold text-white shadow-[0_18px_36px_-14px_rgb(200_16_46/0.75)] transition hover:bg-crimson-dark active:scale-[0.98]"
            >
              <SearchIcon width={20} height={20} />
              {t.needBlood}
            </button>
            <button
              type="button"
              onClick={() => go("donate")}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-ink/15 bg-white px-7 py-4 text-lg font-semibold transition hover:border-ink/40 active:scale-[0.98]"
            >
              <HeartIcon width={20} height={20} className="text-crimson" />
              {t.wantDonate}
            </button>
          </motion.div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
            <span className="inline-flex items-center gap-2">
              <ShieldIcon width={18} height={18} className="text-ok" />
              {t.privacy}
            </span>
            <a href={`tel:${BLOOD_BANK_PHONE.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 hover:text-ink">
              <PhoneIcon width={17} height={17} />
              {t.bloodBank}
            </a>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <LiveDrop count={count} pulseKey={lastDonorId} />
          <p className="mt-8 flex items-center gap-2 text-muted">
            <span className="h-2 w-2 animate-live rounded-full bg-crimson" />
            <span className="font-medium text-ink">{t.donorsCount}</span> · {t.liveNow}
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
        <button type="button" onClick={() => go("map")} className="group rounded-3xl border border-line bg-white p-6 text-start transition hover:border-crimson/30">
          <MapIcon className="text-crimson" />
          <h2 className="mt-4 text-lg font-semibold">{t.mapTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.mapSub}</p>
        </button>
        <button type="button" onClick={() => go("urgent")} className="group rounded-3xl border border-line bg-white p-6 text-start transition hover:border-crimson/30">
          <AlertIcon className="text-crimson" />
          <h2 className="mt-4 text-lg font-semibold">{t.urgentTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.urgentSub}</p>
        </button>
        {origin && (
          <div className="hidden flex-col items-center justify-center rounded-3xl bg-ink p-5 text-white md:flex">
            <div className="rounded-2xl bg-white p-2.5">
              <QRCodeSVG value={origin} size={116} fgColor="#1f1a17" />
            </div>
            <p className="mt-3 text-sm font-medium">{t.scanToJoin}</p>
          </div>
        )}
      </section>
    </div>
  );
}

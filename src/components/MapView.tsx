"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MLMap, MapLayerMouseEvent } from "maplibre-gl";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BLOOD_TYPES, HOSPITALS, MAP_PLACES, daysUntilEligible, distanceKm, inNouakchott, type LatLng } from "@/lib/blood";
import { DISTRICT_NAMES, type Dict, type Lang } from "@/lib/i18n";
import type { Donor } from "@/lib/supabase";
import { PinIcon, ShieldIcon } from "./icons";

const STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
const CENTER: [number, number] = [-15.975, 18.085];

function donorsGeoJSON(donors: Donor[]) {
  return {
    type: "FeatureCollection" as const,
    features: donors
      .filter((d) => d.lat != null && d.lng != null)
      .map((d) => ({
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [Number(d.lng), Number(d.lat)] },
        properties: {
          id: d.id,
          type: d.blood_type,
          district: d.district,
          available: daysUntilEligible(d.last_donation) === 0 ? 1 : 0,
          demo: d.is_demo ? 1 : 0,
        },
      })),
  };
}

export function MapView({
  donors,
  t,
  lang,
  lastDonorId,
  me,
  setMe,
}: {
  donors: Donor[];
  t: Dict;
  lang: Lang;
  lastDonorId: string | null;
  me: LatLng | null;
  setMe: (p: LatLng | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const meMarker = useRef<maplibregl.Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: STYLE,
      center: CENTER,
      zoom: 11.4,
      attributionControl: { compact: true },
    });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    m.on("load", () => {
      m.addSource("donors", { type: "geojson", data: donorsGeoJSON([]) });
      // A soft halo shows the area (~1 km), never an exact spot.
      m.addLayer({
        id: "donor-halo",
        type: "circle",
        source: "donors",
        paint: {
          "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 10, 6, 13, 34, 15, 130],
          "circle-color": "#c8102e",
          "circle-opacity": 0.12,
          "circle-blur": 0.6,
        },
      });
      m.addLayer({
        id: "donor-dot",
        type: "circle",
        source: "donors",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 4, 14, 8],
          "circle-color": ["case", ["==", ["get", "available"], 1], "#c8102e", "#d9a35b"],
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 2,
          "circle-opacity": ["case", ["==", ["get", "demo"], 1], 0.75, 1],
        },
      });
      m.on("click", "donor-dot", (e: MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (!f) return;
        const p = f.properties as { type: string; district: keyof typeof DISTRICT_NAMES; available: number; demo: number };
        const tt = tRef.current;
        const el = document.createElement("div");
        el.className = "qatra-pop";
        el.innerHTML = `<strong dir="ltr">${p.type}</strong> · ${DISTRICT_NAMES[p.district][langRef.current]}<br/><span>${
          p.available ? tt.availableNow : ""
        }${p.demo ? ` · ${tt.demo}` : ""}</span>`;
        new maplibregl.Popup({ closeButton: false, offset: 10 })
          .setLngLat((f.geometry as GeoJSON.Point).coordinates as [number, number])
          .setDOMContent(el)
          .addTo(m);
      });
      m.on("mouseenter", "donor-dot", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "donor-dot", () => (m.getCanvas().style.cursor = ""));

      for (const place of MAP_PLACES) {
        const h = HOSPITALS.find((x) => x.id === place.id);
        if (!h) continue;
        const el = document.createElement("div");
        el.className = "qatra-hospital";
        el.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
        const pop = document.createElement("div");
        pop.className = "qatra-pop";
        pop.innerHTML = `<strong>${h[langRef.current]}</strong><br/><span>${place.source}</span>`;
        new maplibregl.Marker({ element: el })
          .setLngLat([place.lng, place.lat])
          .setPopup(new maplibregl.Popup({ closeButton: false, offset: 18 }).setDOMContent(pop))
          .addTo(m);
      }
      setReady(true);
    });
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // live data
  useEffect(() => {
    if (!ready || !map.current) return;
    (map.current.getSource("donors") as GeoJSONSource | undefined)?.setData(donorsGeoJSON(donors));
  }, [donors, ready]);

  // ripple where a new donor just appeared
  useEffect(() => {
    if (!ready || !map.current || !lastDonorId) return;
    const d = donors.find((x) => x.id === lastDonorId);
    if (!d || d.lat == null || d.lng == null) return;
    const el = document.createElement("div");
    el.className = "qatra-ripple";
    const mk = new maplibregl.Marker({ element: el }).setLngLat([Number(d.lng), Number(d.lat)]).addTo(map.current);
    const id = setTimeout(() => mk.remove(), 3200);
    return () => clearTimeout(id);
  }, [lastDonorId, donors, ready]);

  // my position
  useEffect(() => {
    if (!ready || !map.current) return;
    meMarker.current?.remove();
    if (!me) return;
    const el = document.createElement("div");
    el.className = "qatra-me";
    meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(map.current);
    map.current.flyTo({ center: [me.lng, me.lat], zoom: 13, speed: 1.2 });
  }, [me, ready]);

  function locate() {
    if (!navigator.geolocation) return setLocErr(true);
    setLocating(true);
    setLocErr(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        setLocErr(true);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const located = donors.filter((d) => d.lat != null && d.lng != null);
  const avail = located.filter((d) => daysUntilEligible(d.last_donation) === 0).length;
  const nearest = useMemo(() => {
    if (!me) return [];
    return located
      .map((d) => ({ d, km: distanceKm(me, { lat: Number(d.lat), lng: Number(d.lng) }) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 4);
  }, [me, located]);
  const outside = me && !inNouakchott(me);

  return (
    <section className="mx-auto max-w-6xl">
      <h1 className="font-hero text-3xl font-bold tracking-tight sm:text-4xl">{t.mapTitle}</h1>
      <p className="mt-1 text-muted">{t.mapSub}</p>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="relative overflow-hidden rounded-[28px] border border-line bg-sand-2">
          <div ref={box} dir="ltr" className="h-[62svh] min-h-[380px] w-full" />
          <button
            type="button"
            onClick={locate}
            className="absolute bottom-4 start-4 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
          >
            <PinIcon width={18} height={18} />
            {locating ? t.locating : t.locate}
          </button>
          {locErr && <p className="absolute bottom-16 start-4 rounded-xl bg-white px-3 py-2 text-xs text-crimson shadow">{t.locError}</p>}
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-[28px] border border-line bg-white p-6">
            <div className="flex gap-6">
              <div>
                <p className="font-hero text-4xl font-bold tabular-nums text-crimson">{located.length}</p>
                <p className="text-sm text-muted">{t.withLocation}</p>
              </div>
              <div>
                <p className="font-hero text-4xl font-bold tabular-nums text-ok">{avail}</p>
                <p className="text-sm text-muted">{t.availableNow}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2" dir="ltr">
              {BLOOD_TYPES.map((bt) => {
                const c = located.filter((d) => d.blood_type === bt).length;
                const pct = located.length ? (c / located.length) * 100 : 0;
                return (
                  <div key={bt} className="flex items-center gap-3">
                    <span className="w-9 text-sm font-bold">{bt}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-2">
                      <motion.div className="h-full rounded-full bg-crimson" initial={{ width: 0 }} animate={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-6 text-end text-sm tabular-nums text-muted">{c}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {me && (
            <div className="rounded-[28px] border border-line bg-white p-6">
              <p className="font-semibold">{t.nearest}</p>
              {outside && <p className="mt-1 text-xs text-muted">{t.locError}</p>}
              <ul className="mt-3 flex flex-col gap-2">
                {nearest.map(({ d, km }) => (
                  <li key={d.id} className="flex items-center gap-3">
                    <span dir="ltr" className="grid h-9 w-11 place-items-center rounded-xl bg-blush text-sm font-bold text-crimson">{d.blood_type}</span>
                    <span className="flex-1 text-sm">{DISTRICT_NAMES[d.district][lang]}</span>
                    <span className="text-sm font-semibold tabular-nums">{t.km(km)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2 rounded-[22px] bg-sand-2 p-4 text-xs text-muted">
            <span className="flex items-center gap-2"><ShieldIcon width={16} height={16} className="text-ok" />{t.approx}</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-white bg-crimson shadow" />{t.availableNow}</span>
            <span className="flex items-center gap-2"><span className="grid h-4 w-4 place-items-center rounded-md bg-ink text-[10px] text-white">+</span>{t.hospitals}</span>
            {located.some((d) => d.is_demo) && <span>{t.demoApprox}</span>}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, type Donor, type UrgentRequest } from "@/lib/supabase";

export type Toast = { id: number; text: string; tone: "donor" | "urgent" };

/** Loads donors, requests and responses, and keeps them live through Supabase Realtime. */
export function useQatra(onDonor: (d: Donor) => void, onRequest: (r: UrgentRequest) => void) {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [requests, setRequests] = useState<UrgentRequest[]>([]);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  const [lastDonorId, setLastDonorId] = useState<string | null>(null);
  const cb = useRef({ onDonor, onRequest });
  cb.current = { onDonor, onRequest };

  const load = useCallback(async () => {
    const [d, r, s] = await Promise.all([
      supabase
        .from("donors")
        .select("id,name,blood_type,district,last_donation,created_at,lat,lng,is_demo")
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase
        .from("requests")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.from("responses").select("request_id").limit(5000),
    ]);
    if (d.data) setDonors(d.data as Donor[]);
    if (r.data) setRequests(r.data as UrgentRequest[]);
    if (s.data) {
      const counts: Record<string, number> = {};
      for (const row of s.data) counts[row.request_id] = (counts[row.request_id] ?? 0) + 1;
      setResponses(counts);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel("qatra-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "donors" }, (p) => {
        const donor = p.new as Donor;
        setDonors((prev) => (prev.some((x) => x.id === donor.id) ? prev : [donor, ...prev]));
        setLastDonorId(donor.id);
        cb.current.onDonor(donor);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "requests" }, (p) => {
        const req = p.new as UrgentRequest;
        setRequests((prev) => (prev.some((x) => x.id === req.id) ? prev : [req, ...prev]));
        cb.current.onRequest(req);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "responses" }, (p) => {
        const id = (p.new as { request_id: string }).request_id;
        setResponses((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  return { donors, requests, responses, loaded, lastDonorId, setDonors, setRequests, setResponses };
}

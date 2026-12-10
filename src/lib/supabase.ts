import { createClient } from "@supabase/supabase-js";

// The publishable key is designed to ship in the browser; RLS protects the data.
const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://qtbjdqdlpcyhpdlwdimn.supabase.co";
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_Kj57-73v6xrju86UDkvSEw_S1FzNGC_";

export const supabase = createClient(url, key);

export type Donor = {
  id: string;
  name: string;
  blood_type: BloodType;
  district: District;
  last_donation: string | null;
  created_at: string;
  lat: number | null;
  lng: number | null;
  is_demo: boolean;
};

export type UrgentRequest = {
  id: string;
  blood_type: BloodType;
  hospital: string;
  units: number;
  contact: string;
  note: string | null;
  active: boolean;
  created_at: string;
};

export type BloodType = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type District =
  | "tevragh_zeina"
  | "ksar"
  | "teyarett"
  | "arafat"
  | "el_mina"
  | "sebkha"
  | "dar_naim"
  | "toujounine"
  | "riyad";

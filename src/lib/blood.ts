import type { BloodType, District } from "./supabase";

export const BLOOD_TYPES: BloodType[] = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

// Who can give to a recipient of each type (red cells).
export const COMPATIBLE_DONORS: Record<BloodType, BloodType[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
};

export const WAIT_DAYS = 90;

/** Days until the donor can give again; 0 means available now. */
export function daysUntilEligible(lastDonation: string | null): number {
  if (!lastDonation) return 0;
  const last = new Date(lastDonation + "T00:00:00").getTime();
  const elapsed = Math.floor((Date.now() - last) / 86_400_000);
  return Math.max(0, WAIT_DAYS - elapsed);
}

export const DISTRICTS: District[] = [
  "teyarett",
  "dar_naim",
  "tevragh_zeina",
  "ksar",
  "toujounine",
  "sebkha",
  "arafat",
  "riyad",
  "el_mina",
];

export const HOSPITALS = [
  { id: "chn", ar: "المستشفى الوطني", fr: "Centre Hospitalier National" },
  { id: "zayed", ar: "مستشفى الشيخ زايد", fr: "Hôpital Cheikh Zayed" },
  { id: "amitie", ar: "مستشفى الصداقة", fr: "Hôpital de l'Amitié" },
  { id: "militaire", ar: "المستشفى العسكري", fr: "Hôpital Militaire" },
  { id: "mere_enfant", ar: "مستشفى الأم والطفل", fr: "Hôpital Mère et Enfant" },
];

export const BLOOD_BANK_PHONE = "+222 45 24 21 80";

/** Mauritanian numbers are 8 digits; WhatsApp wants the 222 country code. */
export function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 8) digits = "222" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export type LatLng = { lat: number; lng: number };

/** Great-circle distance in km. */
export function distanceKm(a: LatLng, b: LatLng) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Rough Nouakchott bounds; positions outside are not stored. */
export function inNouakchott(p: LatLng) {
  return p.lat > 17.8 && p.lat < 18.4 && p.lng > -16.2 && p.lng < -15.7;
}

// Coordinates with their public source. Others are left off the map until verified.
export const MAP_PLACES = [
  { id: "chn", lat: 18.0875, lng: -15.9881, source: "Wikipedia: Grand National Hospital of Mauritania" },
  { id: "zayed", lat: 18.0750747, lng: -15.9358175, source: "Waze / Elidge listing" },
];

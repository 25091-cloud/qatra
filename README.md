# قطرة · Qatra 🩸

منصة تربط من يحتاج الدم بمتبرعين **متوافقين** في مقاطعات نواكشوط، مباشرة وعلى الهاتف.
Qatra relie patients et donneurs de sang compatibles à Nouakchott, en temps réel.

Built for **Supabase Builder Day** with Next.js + Supabase.

## Features
- **Smart compatible search**: searching A+ also finds A−, O+ and O− donors, sorted by availability.
- **Eligibility**: donors who gave less than 90 days ago show when they can give again.
- **Private phone numbers**: numbers live in a table the API can't read; a `security definer` function reveals one number only when someone taps WhatsApp.
- **Live**: Supabase Realtime updates the donor drop, the map and urgent requests on every screen.
- **Urgent requests** with a live volunteer counter.
- **Interactive map** of Nouakchott's nine moughataas.
- Arabic (RTL) and French.

## Supabase
- `donors` (public directory, no phone), `donor_contacts` (private), `requests`, `responses`
- RLS on every table; `register_donor()` and `donor_phone()` RPCs
- Realtime publication on `donors`, `requests`, `responses`

## Run
```bash
npm install
npm run dev
```
Optional env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

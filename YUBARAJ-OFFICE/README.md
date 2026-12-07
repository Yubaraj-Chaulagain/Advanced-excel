# YUBARAJ OFFICE — Hybrid Starter

A starter repository for the agreed architecture:
- Web/PWA frontend (Vite + vanilla JS)
- Offline cache and local IndexedDB queue
- Supabase PostgreSQL + Auth + Row Level Security
- ImgBB photo upload through a Supabase Edge Function (API key stays server-side)
- GitHub Actions Android APK build (Capacitor)

## Important
This ZIP is a **working foundation/starter**, not a completed production finance/cooperative system.
Loan workflows, double-entry accounting, stock ledgers, approval screens, reporting, push notifications,
conflict resolution and full Excel compatibility still need implementation and testing.
Do not use it for real financial transactions until those modules and security rules have been audited.

## Setup
1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. In Supabase project settings, copy Project URL and anon key.
4. Copy `.env.example` to `.env` and fill in the values.
5. Run:
   ```bash
   npm install
   npm run dev
   ```
6. Deploy the ImgBB function:
   ```bash
   supabase functions deploy upload-image
   supabase secrets set IMGBB_API_KEY=YOUR_IMGBB_KEY
   ```
7. Deploy the frontend to Cloudflare Pages. Set build command `npm run build` and output directory `dist`.
8. For Android, push this repository to GitHub. The workflow `.github/workflows/build-apk.yml`
   creates a debug APK artifact on manual run/push. A signed release APK requires Android signing secrets.

## Security notes
- Never put the ImgBB API key in frontend code, `.env` variables prefixed with `VITE_`, or APK.
- The Edge Function checks the caller's Supabase access token before forwarding the image to ImgBB.
- The database schema enables RLS and scopes rows by company membership.
- Configure email confirmation, password reset, backups, and production domain settings in Supabase.
- ImgBB is suitable for ordinary profile/product images, not confidential identity or financial documents.
- Free hosting/storage quotas and service availability limits apply. There is no unlimited free cloud tier.

## Repository layout
- `src/` — frontend
- `public/` — PWA assets
- `supabase/schema.sql` — initial database schema
- `supabase/functions/upload-image/` — secure ImgBB proxy
- `.github/workflows/` — Android build

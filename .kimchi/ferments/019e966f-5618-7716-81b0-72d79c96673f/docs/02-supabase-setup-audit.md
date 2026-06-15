# TerraRun Phase 2: Supabase Backend Setup — Audit Notes

**Date:** 2026-06-05
**Task:** Set up Supabase backend for TerraRun PWA

## Files Created

### Environment Configuration
- `.env.local` — placeholder credentials for local development
- `.env.example` — template for team collaboration

### Supabase Client Utilities (`src/lib/supabase/`)
- `client.ts` — Browser client using `createBrowserClient` from `@supabase/ssr`
- `server.ts` — Server client using `createServerClient` with cookie handling for Next.js App Router
- `middleware.ts` — Session refresh middleware for Next.js edge runtime

### Database Schema (`supabase/migrations/schema.sql`)
Tables created with RLS enabled:
- `users` — user profiles with stats (distance, territory, streaks)
- `territories` — claimed map polygons with GeoJSON
- `runs` — individual run records with route GeoJSON
- `sponsor_zones` — brand sponsor polygons with coupon codes
- `user_sponsor_unlocks` — junction table for claimed coupons
- `achievements` — badge/unlock system for user accomplishments

RLS Policies:
- `users`: read all, insert/update own
- `territories`: read all, insert/update own
- `runs`: read all, insert own
- `sponsor_zones`: read active only (no anon modifications)
- `user_sponsor_unlocks`: read/insert own
- `achievements`: read/insert own

### Seed Data (`supabase/migrations/seed.sql`)
4 sponsor zones created:
1. **Nike** — NYC Central Park area (coupon: `NIKE-RUN-2024`)
2. **Adidas** — SF Golden Gate Park (coupon: `ADIDAS-TERRA-24`)
3. **Gatorade** — Chicago Lincoln Park (coupon: `GATORADE-RUN24`)
4. **Under Armour** — Austin Town Lake (coupon: `UA-TURF-2024`)

## Verification
All files created and verified via `test -f`:
- `supabase/migrations/schema.sql` ✓
- `supabase/migrations/seed.sql` ✓
- `src/lib/supabase/client.ts` ✓
- `src/lib/supabase/server.ts` ✓
- `src/lib/supabase/middleware.ts` ✓
- `.env.local` ✓
- `.env.example` ✓

## Dependencies
- `@supabase/ssr` installed (previously only `@supabase/supabase-js` was present)

## Next Steps
1. Create Supabase project at supabase.com
2. Run `schema.sql` in Supabase SQL editor
3. Run `seed.sql` to populate sponsor zones
4. Update `.env.local` with real credentials
5. Add middleware to `middleware.ts` in Next.js root
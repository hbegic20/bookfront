# Architecture

```
Browser ──► Netlify (Next.js via OpenNext)
              │  proxy.ts: custom domain → /<slug>/...   (Edge Function)
              │  app/[tenant]/layout.tsx: load tenant, apply theme
              │  app/[tenant]/*: sections + booking flow (Server Components)
              │  app/admin/[tenant]/*: owner dashboard (Supabase Auth)
              ▼
           Supabase
              ├─ Postgres: tenants, services, staff, hours, closures, customers, bookings, quotes
              ├─ RLS: public catalogue readable, everything else members-only
              ├─ RPC: get_day_usage, get_busy_slots, create_*_booking, create_quote_request, get_booking_status
              ├─ Storage: branding, gallery (public), quote-photos (private)
              └─ Edge Functions / cron: emails and reminders (week 8)
```

## Tenancy

- One database, one deployment. Each business is a row in `tenants` with a `slug` and a `config` (jsonb).
- `tenant_id` on every table. RLS policies use `is_tenant_member(tenant_id)` for owners and staff.
- Tenant from the URL:
  - **Path** on platform hosts: `app.netlify.app/msdesign` → slug `msdesign`.
  - **Custom domain**: `proxy.ts` asks `tenant_slug_for_domain()` (cached 5 min) and rewrites to `/msdesign/...`.
- Admin lives at `/admin/<slug>`; the user must be in `tenant_members` for that tenant.

## Config and theming

- `tenants.config` is validated by `src/lib/tenant/schema.ts` (Zod) on every read and every save.
- Theme → CSS variables (`themeToCssVars`) on the tenant layout root → Tailwind utilities via `src/styles/theme.css`.
- Fonts: Google Fonts link built from the config (`googleFontsHref`).
- `config.sections` = ordered list of section ids; a registry maps ids to components.
- `config.features` = flags (quote requests, staff picker, status page, gallery).
- Brand settings in admin runs `checkThemeContrast()` and warns before saving unreadable colours.

## Booking: where the rules live

| Concern | App (`src/lib/booking`) | Database |
|---|---|---|
| Show availability | `getDayAvailability`, `getTimeSlots` (pure, tested) | `get_day_usage`, `get_busy_slots` return counts / busy ranges only |
| Accept a booking | – | `create_day_booking` (advisory lock per tenant), `create_slot_booking` (exclusion constraint) |
| Open days | `makeIsOpen` | `is_open_day` (same rule) |

The app is fast and friendly; the database is the final authority. If they ever disagree, the
database wins and the UI shows "Taj termin je upravo zauzet, izaberite drugi".

## PWA

- Each tenant has two installable apps: customer (`/<slug>/manifest.webmanifest`) and admin
  (`/admin/<slug>/manifest.webmanifest`), with icons drawn per tenant by `app/[tenant]/icons/[file]`.
- One service worker (`public/sw.js`, scope `/`) for all tenants: caches static files and public pages,
  never availability, bookings, API, RSC or admin pages. Offline → `/offline`.
- Push: booking/quote Server Actions → `after()` → `sendPushToTenant()` (web-push, service-role read of
  `push_subscriptions`) → owner devices. Details and platform limits: `PWA.md`.

## Security notes

- Customers are anonymous. They can only call the public RPCs, which return no personal data.
- Booking status page uses a random `public_token` (uuid), not the booking id.
- Quote photos go to a private bucket under `<tenant_id>/`; the RPC rejects paths of other tenants.
- Add rate limiting to public RPC calls before launch (PLAN week 3–4).
- Never expose the Supabase service-role key to the browser or to Netlify's public env vars.
- VAPID private key is server-only. The public key is meant to be public (`NEXT_PUBLIC_`).
- `push_subscriptions` RLS: users manage only their own devices, only for tenants they belong to.

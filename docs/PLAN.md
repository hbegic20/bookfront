# Plan

About 10 weeks part-time. One PR per checkbox. Tick boxes as you go.

## Week 1: Design system
- [x] Screens for M&S design: landing, phone booking (day capacity), admin dashboard, logo
- [x] Barber demo screens (time slots + staff picker) and theme token comparison
- [x] PWA screens: app icons, install card (Android + iPhone), owner push opt-in, notification, offline page
- [ ] Collect real M&S material: logo, before/after photos, services, prices, address, hours
- [ ] Decide the final token list (see `DESIGN-SYSTEM.md`) and freeze it

## Week 2: Foundation
- [ ] Scaffold Next.js app (see `SETUP.md`), Tailwind, shadcn/ui, ESLint, Prettier
- [x] Copy starter files from this kit into the scaffold; `npm test` green
- [ ] Supabase project (EU region) + local `supabase start`; apply migration + seed
- [ ] Generate DB types; Supabase server/browser clients
- [x] Tenant resolution: path (`/msdesign`) and custom domain (`proxy.ts`)
- [x] Load tenant config, validate with Zod, inject CSS variables in `[tenant]/layout.tsx`
- [ ] GitHub Actions CI (lint, typecheck, test) + Netlify deploy from `main`
- [ ] PWA basics (files are in the kit): service worker registered, `/offline` page, per-tenant manifest + icons; Lighthouse "Installable" passes for `/msdesign` and `/ostrica`

## Weeks 3–4: Booking engine
- [x] `day_capacity` engine + tests (multi-day jobs, closures, weekends, capacity)
- [x] `time_slots` engine + tests (staff hours, breaks, buffers, "any staff", past times)
- [x] RPC `get_busy_days` / `get_busy_slots` wired to the UI
- [x] RPC `create_day_booking` / `create_slot_booking`; race test: two parallel requests for the last spot, one must fail
- [x] Rate limiting / basic spam protection on public RPCs: per phone + per business caps in the DB, per-IP limit + honeypot in the server actions

## Week 5: Public site
- [x] Section components: Hero, Process, Services, Gallery, Team, Cta, Contact
- [x] Section registry rendering `config.sections`
- [x] Booking flow for both modes (service → [staff] → day/slot → details → done)
- [x] Quote request with photo upload (Storage bucket `quote-photos`)
- [x] next-intl: `bs` + `en`

## Week 6: Admin panel
- [x] Supabase Auth login (email or phone + password), `tenant_members` roles
- [x] Dashboard: today, capacity this week, jobs in progress, new quotes
- [x] Calendar view; change booking status (pending → confirmed → waiting_material → in_progress → ready → completed)
- [x] Reply to a quote (price + days) → customer gets a booking link (owner sends it via Viber/WhatsApp/SMS)
- [x] **Brand settings**: logo upload, colours, fonts, live preview (+ preview of the app icon, normal and maskable)
- [x] **Team page**: owners add people by email or phone (temporary password shown once) and remove them; never the last owner
- [x] Admin PWA: "<Name> admin" manifest and icons, first-run card with install steps + `PushToggle` + test notification

## Week 7: Presets + onboarding
- [x] Presets: car-upholstery, barber (+ salon, car-wash later)
- [ ] Super-admin wizard: create tenant from preset in < 10 minutes
- [ ] Create Oštrica demo through the wizard (not by seed) to prove it works

## Week 8: Notifications + status
- [x] Push to owners: VAPID keys, `push_subscriptions` migration, `/api/push/subscribe`, booking/quote actions send with `after()` (see `PWA.md`)
- [ ] Test push on a real Android phone and a real iPhone (installed app only)
- [ ] Customer install card on the booking confirmation / status page
- [ ] Email via Resend (confirmation, reminder day before, "ready for pickup")
- [x] Public status page `/[tenant]/status/[token]`: timeline, linked from the confirmation, the owner's confirmed/ready messages and the admin booking page
- [ ] Scheduled reminders (Supabase cron or Netlify scheduled function)
- [ ] Later: SMS / Viber

## Landing redesign + media (Dec 2026)
- [x] Landing redesign: before/after hero with sweep and drag, service ticker, count-up stats, shared section header
- [x] Gallery lightbox serves resized photos at their own shape; shared `Lightbox` for gallery, videos and admin photos
- [x] Videos section: admin upload (poster, captions, order, show/hide), public 3D carousel, `videos` bucket + table
- [x] Admin: prices accepted as typed (`120 KM`, `1.200,00`), errors stay on the requests list
- [x] Bookings from accepted quote offers start confirmed
- [x] Owner sets the drop-off time when approving a day booking
- [x] Quote photos open in a lightbox in the admin
- [x] Mobile-first landing: sticky call/Viber/book bar, gallery carousel with car/service/duration captions, services link to booking, contact details in admin, OG image + tenant favicon

## Weeks 9–10: Launch + portfolio
- [ ] Accessibility pass, Lighthouse ≥ 90, phone testing
- [ ] PWA launch checklist in `PWA.md` (installable, offline, push on Android + iPhone)
- [ ] Playwright e2e for both tenants
- [ ] M&S live on its own domain (Netlify domain alias)
- [ ] README: screenshots side by side, architecture diagram, demo admin login
- [ ] Case study: double-booking prevention, multi-tenancy, theming
- [ ] 2-minute video: change logo + colours in Brand settings and watch the site update; book on one phone, owner's phone buzzes

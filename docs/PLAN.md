# Plan

About 10 weeks part-time. One PR per checkbox. Tick boxes as you go.

## Week 1: Design system
- [x] Screens for M&S design: landing, phone booking (day capacity), admin dashboard, logo
- [x] Barber demo screens (time slots + staff picker) and theme token comparison
- [x] PWA screens: app icons, install card (Android + iPhone), owner push opt-in, notification, offline page
- [ ] Collect real M&S material: logo, before/after photos, services, prices, address, hours
  - Missing: seed has `logo: null` and no gallery photos; services/prices/hours are placeholders.
- [ ] Decide the final token list (see `DESIGN-SYSTEM.md`) and freeze it
  - Token table is written and implemented (`theme.css`, `schema.ts`, `theme.ts`); only the explicit "frozen" decision is missing. README still describes M&S as "dark, leather tan".

## Week 2: Foundation
- [ ] Scaffold Next.js app (see `SETUP.md`), Tailwind, shadcn/ui, ESLint, Prettier
  - Next.js, Tailwind and ESLint are done. Missing: shadcn/ui is not initialised (no `components.json`, `ui/` is hand-written) and there is no Prettier config.
- [x] Copy starter files from this kit into the scaffold; `npm test` green
- [ ] Supabase project (EU region) + local `supabase start`; apply migration + seed
  - Local is done (8 migrations applied, both tenants seeded). Missing: no hosted EU project linked (`linked_project: null`).
- [ ] Generate DB types; Supabase server/browser clients
  - Clients are done and `database.types.ts` is generated. Missing: clients don't use the `Database` type yet.
- [x] Tenant resolution: path (`/msdesign`) and custom domain (`proxy.ts`)
- [x] Load tenant config, validate with Zod, inject CSS variables in `[tenant]/layout.tsx`
- [ ] GitHub Actions CI (lint, typecheck, test) + Netlify deploy from `main`
  - CI is done (`check` + `database` jobs). Missing: Netlify site linked to `main` not confirmed (only `netlify.toml` in the repo).
- [ ] PWA basics (files are in the kit): service worker registered, `/offline` page, per-tenant manifest + icons; Lighthouse "Installable" passes for `/msdesign` and `/ostrica`
  - Code is done (`register-sw.tsx`, `/offline`, manifest + icon routes). Missing: Lighthouse "Installable" run not recorded.

## Weeks 3–4: Booking engine
- [x] `day_capacity` engine + tests (multi-day jobs, closures, weekends, capacity)
- [x] `time_slots` engine + tests (staff hours, breaks, buffers, "any staff", past times)
- [x] RPC `get_busy_days` / `get_busy_slots` wired to the UI
  - `get_busy_days` shipped as `get_day_usage`.
- [ ] RPC `create_day_booking` / `create_slot_booking`; race test: two parallel requests for the last spot, one must fail
  - RPCs are done (advisory lock + exclusion constraint). Missing: `supabase/tests/booking_rules.sql` only tests a 5th sequential booking, no real parallel race test.
- [ ] Rate limiting / basic spam protection on public RPCs (Netlify edge or Supabase function)

## Week 5: Public site
- [x] Section components: Hero, Process, Services, Gallery, Team, Cta, Contact
- [x] Section registry rendering `config.sections`
- [x] Booking flow for both modes (service → [staff] → day/slot → details → done)
- [x] Quote request with photo upload (Storage bucket `quote-photos`)
- [ ] next-intl: `bs` + `en`
  - `messages/bs.json` and `en.json` match (417 keys each) and components use them. Missing: locale is always `config.defaultLocale`; there is no way to view the site in `en`.

## Week 6: Admin panel
- [x] Supabase Auth login (email or phone + password), `tenant_members` roles
- [x] Dashboard: today, capacity this week, jobs in progress, new quotes
- [x] Calendar view; change booking status (pending → confirmed → waiting_material → in_progress → ready → completed)
- [x] Reply to a quote (price + days) → customer gets a booking link (owner sends it via Viber/WhatsApp/SMS)
- [x] **Brand settings**: logo upload, colours, fonts, live preview (+ preview of the app icon, normal and maskable)
- [ ] Admin PWA: "<Name> admin" manifest and icons, first-run card with install steps + `PushToggle`
  - Admin manifest + icons are done. Missing: first-run card; `PushToggle` exists but is not mounted anywhere.

## Week 7: Presets + onboarding
- [x] Presets: car-upholstery, barber (+ salon, car-wash later)
- [ ] Super-admin wizard: create tenant from preset in < 10 minutes
- [ ] Create Oštrica demo through the wizard (not by seed) to prove it works

## Week 8: Notifications + status
- [ ] Push to owners: VAPID keys, `push_subscriptions` migration, `/api/push/subscribe`, booking/quote actions send with `after()` (see `PWA.md`)
  - Migration, subscribe route, `sendPushToTenant()` and `after()` in `book/actions.ts` are done. Missing: `PushToggle` not mounted in admin, VAPID keys not in `.env.local`.
- [ ] Test push on a real Android phone and a real iPhone (installed app only)
- [ ] Customer install card on the booking confirmation / status page
  - `InstallPrompt` component exists but is not used on any page.
- [ ] Email via Resend (confirmation, reminder day before, "ready for pickup")
- [ ] Public status page `/[tenant]/status/[token]`
  - `get_booking_status` RPC and the service worker rule exist. Missing: the page itself.
- [ ] Scheduled reminders (Supabase cron or Netlify scheduled function)
- [ ] Later: SMS / Viber

## Weeks 9–10: Launch + portfolio
- [ ] Accessibility pass, Lighthouse ≥ 90, phone testing
- [ ] PWA launch checklist in `PWA.md` (installable, offline, push on Android + iPhone)
- [ ] Playwright e2e for both tenants
- [ ] M&S live on its own domain (Netlify domain alias)
- [ ] README: screenshots side by side, architecture diagram, demo admin login
  - Text README exists. Missing: screenshots, diagram, demo login.
- [ ] Case study: double-booking prevention, multi-tenancy, theming
- [ ] 2-minute video: change logo + colours in Brand settings and watch the site update; book on one phone, owner's phone buzzes

## Weeks 11–15: AI booking assistant (see `AI-ASSISTANT.md`)

### Week 11: Foundation
- [x] Migration: `assistant_conversations`, `assistant_messages` + RLS + database test
- [ ] Config schema: `features.assistant` and `assistant` block (name, tone, greeting, FAQ, handoff topics) + tests
- [ ] `agent/` skeleton: FastAPI, `/health`, `/chat` streaming a fixed reply, pytest, ruff, mypy, Dockerfile
- [ ] CI: `agent` job (lint, typecheck, test)

### Week 12: First real answers
- [ ] LLM client behind a small interface (Claude or OpenAI), system prompt from tenant context
- [ ] Read-only tools: `list_services`, `get_opening_hours`, `check_days`, `check_slots` (shared fixtures with `src/lib/booking`)
- [ ] Route handler `/api/assistant/[tenant]`: rate limit, store messages, call agent, stream
- [ ] `AssistantWidget` on the public site (theme variables, next-intl, accessible, mobile)
- [ ] Eval set v1: 10 conversations per booking mode (bs + en)

### Week 13: Booking from the chat
- [ ] `propose_booking` → booking card → Confirm runs the existing booking action; "slot just taken" → ask again
- [ ] `propose_quote` → prefilled quote form (photos still via the normal upload)
- [ ] Evals: never claims a booking is made, never invents prices

### Week 14: Owner handoff
- [ ] `handoff_to_owner` → status `needs_human` + `sendPushToTenant()`
- [ ] `/admin/[tenant]/inbox`: list, thread with tool calls, reply, give back to AI, close
- [ ] Owner replies reach the widget (Supabase Realtime; polling as fallback)
- [ ] `/admin/[tenant]/assistant`: settings + test chat; dashboard count of waiting conversations

### Week 15: Ship it
- [ ] `infra/` Terraform for the agent host + deploy job on `main`; secrets in Netlify and the host
- [ ] Playwright e2e: ask → card → confirm → booking exists; handoff → owner inbox (mocked agent)
- [ ] Usage log per tenant (messages, tokens, handoffs) and a daily cap
- [ ] Turn it on for M&S design; collect real questions into the eval set
- [ ] README + case study section + video clip of booking through chat
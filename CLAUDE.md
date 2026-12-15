# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this project is

A **multi-tenant booking and presentation platform** for small appointment-based
businesses (car upholstery shops, barber shops, salons, car washes…). One codebase
and one database serve many businesses. Each business ("tenant") gets:

- a public website (presentation + online booking), rebranded from config
- an admin panel for the owners (calendar, bookings, quote requests, brand settings)
- an AI booking assistant (chat on the public site, owner inbox for handoffs): `docs/AI-ASSISTANT.md`

First real client: **M&S design** (car upholstery: headliners, seat reupholstery).
Demo tenant: **Oštrica** (barber shop) – proves the template works for a different business.

Full plan: `docs/PLAN.md`. Architecture: `docs/ARCHITECTURE.md`. AI assistant: `docs/AI-ASSISTANT.md`.

## Stack

- Next.js (App Router) + TypeScript (strict) + Tailwind CSS + shadcn/ui
- Supabase: Postgres, Auth (admins only), Storage (logos, gallery, quote photos), RLS, Edge Functions
- Zod for validating tenant config and all form input
- next-intl for translations (`bs` default, `en`)
- Vitest (unit), Playwright (e2e)
- Hosted on Netlify (OpenNext adapter, zero config)
- AI agent: Python 3.12 + FastAPI in `agent/` (uv, ruff, mypy, pytest), LLM tool calling, SSE streaming,
  Docker; infrastructure in `infra/` (Terraform)
- PWA: per-tenant manifests + icons, hand-written `public/sw.js`, web-push for owner notifications (`docs/PWA.md`)

## Golden rules

1. **Never hard-code a brand.** No tenant names, colors, fonts or logos in components.
   Components use only the CSS variables from `src/styles/theme.css`
   (`bg-bg`, `text-fg`, `bg-primary`, `rounded-brand`, `font-heading`…).
   Brand values come from `tenants.config` → `themeToCssVars()`.
2. **Every table has `tenant_id`.** Every query filters by it. RLS enforces it anyway.
3. **Customers never write to tables directly.** Public writes go through the
   `security definer` RPC functions in the migration (`create_day_booking`,
   `create_slot_booking`, `create_quote_request`). They re-check availability
   inside a transaction, so double booking is impossible even under races.
4. **Booking logic lives in `src/lib/booking/`** as pure functions with no I/O.
   They are used for showing availability in the UI. The database functions are
   the final authority. Keep both in sync and keep the tests green.
5. **Two booking modes**, chosen per tenant in `config.booking.mode`:
   - `day_capacity` – a job occupies N working days, limited by cars per day (M&S)
   - `time_slots` – appointment of N minutes with a specific staff member (barber)
   New business types should be presets of these, not new code paths, unless truly needed.
6. **Features are flags** (`config.features.*`) and page sections are a list
   (`config.sections`). Adding a section = one component in `src/components/sections/`
   + registering it in the section registry.
7. Dates: store `date` for day bookings and `timestamptz` for slot bookings. All
   tenant-facing logic runs in the tenant's `timezone` (default `Europe/Sarajevo`).
8. UI copy goes through next-intl message files. No hard-coded Bosnian/English strings in components.
9. Accessibility: real `<button>`/`<a>`/`<label>`, touch targets ≥ 44px, text contrast ≥ 4.5:1.
10. **PWA caching:** the service worker must never cache availability, booking RPCs, API routes,
    RSC requests or `/admin` pages. Rules live in `strategyFor()` in `public/sw.js` and are tested in
    `src/lib/pwa/sw.test.ts`. Change both together and bump `VERSION`.
11. Tenant links: on a custom domain the public base path is `""`, on the platform host `/<slug>`
    (`tenantBasePath()`). Manifest and icon URLs always use the real path `/<slug>/...`.
12. **The AI agent only reads public data and proposes.** Its tools use the anon key and public
    RPCs for one tenant. It never writes bookings or quotes: it returns a card, the customer
    confirms, and the existing actions in `src/app/[tenant]/book/actions.ts` run. Never give the
    agent the service-role key.
13. **The agent is stateless.** Next.js (`src/app/api/assistant/[tenant]/`) owns conversations,
    rate limiting and handoff; the agent gets tenant context + history and streams a reply.
    Agent request/response types live in one place on each side and must match (contract test).
14. **Every assistant change needs an eval.** New tool or prompt rule → add a case in
    `agent/evals/` and keep the eval run green.

## Commands

```bash
npm run dev          # local dev server
npm run lint         # eslint
npm run typecheck    # tsc --noEmit
npm test             # vitest (booking engine + config schema)
npm run test:e2e     # playwright
npx supabase start   # local Supabase (Docker)
npx supabase db reset  # re-run migrations + seed.sql locally
npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
npm run member:add -- <email|phone> <slug> [owner|staff] [--password <pw>]   # give someone admin access

# AI agent (from agent/)
uv run fastapi dev app/main.py   # agent on :8000 (set AGENT_URL=http://localhost:8000 in .env.local)
uv run pytest                    # unit tests
uv run python -m evals.run       # conversation evals
uv run ruff check . && uv run mypy .
docker compose up agent          # agent in Docker next to supabase start
```

## Layout

```
src/
  app/
    [tenant]/            # public site, path-based: /msdesign, /ostrica
      page.tsx           # renders config.sections in order
      book/              # booking flow + actions.ts (RPC + push to owners)
      status/[token]/    # public job/booking status page
      manifest.webmanifest/  icons/[file]/   # PWA per tenant
    admin/[tenant]/      # owner dashboard (Supabase Auth required) + admin manifest
    api/push/subscribe/  # save/remove owner push subscriptions
    api/assistant/[tenant]/  # chat endpoint: rate limit, store messages, call agent, stream
    offline/             # offline page (cached by the service worker)
  components/
    sections/            # Hero, Process, Services, Gallery, Team, Cta, Contact…
    booking/             # DayPicker, SlotPicker, StaffPicker, ServicePicker…
    pwa/                 # RegisterServiceWorker, InstallPrompt, PushToggle
    assistant/           # AssistantWidget, message list, booking/quote cards
    admin/inbox/         # conversation list, thread, reply box
    ui/                  # shadcn/ui components (theme-variable based)
  lib/
    booking/             # pure availability engine + tests
    tenant/              # config schema (Zod), presets, tenant resolution
    theme/               # config → CSS variables
    pwa/                 # manifest builder, notification texts, push sender, client helpers
    supabase/            # server (user session) + admin (service role) clients, generated types
  proxy.ts               # host → tenant rewrite (named middleware.ts before Next 16)
  styles/theme.css
public/
  sw.js                  # service worker (plain JS, no build step)
supabase/
  migrations/            # schema, RLS, RPC functions
  seed.sql               # M&S design + Oštrica demo
docs/                    # plan, architecture, booking engine, design system, AI assistant
agent/                   # Python FastAPI agent: app/ (api, tools, prompts, llm), tests/, evals/, Dockerfile
infra/                   # Terraform for the agent host
```

## Workflow

- Work in small vertical slices; one PR per item in `docs/PLAN.md`; tick the box when done.
- Before finishing a task: `npm run lint && npm run typecheck && npm test`
  (and in `agent/`: `uv run ruff check . && uv run mypy . && uv run pytest` when you touched it).
- Schema change = new migration file (never edit an applied one) + regenerate types.
- Design reference: the Claude design canvas (link in `docs/DESIGN-SYSTEM.md`).
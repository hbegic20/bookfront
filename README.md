# Booking platform (multi-tenant)

One codebase that gives any small appointment-based business a branded website with
online booking and an admin panel. Rebrand it with a logo and a few colours, pick a
booking mode, and a new business is live in minutes.

| Tenant | Business | Booking mode | Theme |
|---|---|---|---|
| **M&S design** | Car upholstery (headliners, seats, steering wheels) | `day_capacity`: car stays 1–4 days, max cars per day | Dark, leather tan |
| **Oštrica** (demo) | Barber shop | `time_slots`: 20–45 min per barber | Light, blue |

## Highlights

- **Multi-tenant** Postgres with Row Level Security on every table
- **Two booking engines**, both covered by unit tests and enforced again in the database
  (advisory locks for day capacity, an exclusion constraint for time slots), so double booking is impossible
- **Theme from data**: colours, radius and fonts become CSS variables at request time
- **Presets** for new business types; sections and features toggled by config
- **Installable PWA** per business (own name, icon, colours) plus an owners' app with **push notifications** for new bookings
- Bosnian + English, accessible, mobile first

## Stack

Next.js · TypeScript · Tailwind · shadcn/ui · Supabase · Zod · next-intl · Vitest · Playwright · Netlify

## Getting started

See [docs/SETUP.md](docs/SETUP.md). Plan and progress: [docs/PLAN.md](docs/PLAN.md).

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Booking engine](docs/BOOKING-ENGINE.md)
- [Design system and themes](docs/DESIGN-SYSTEM.md)
- [Adding a new business](docs/ADD-A-TENANT.md)
- [PWA and push notifications](docs/PWA.md)

<!-- Portfolio TODO: live links, screenshots of both tenants side by side, 2-minute video -->

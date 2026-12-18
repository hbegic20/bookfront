# PWA (installable app + push notifications)

Every business gets **two installable apps** from the same deployment:

| App | Who | Manifest | Starts at | Icon |
|---|---|---|---|---|
| **M&S design** | Customers | `/msdesign/manifest.webmanifest` | `/msdesign` (or `/` on msdesign.ba) | brand colour + logo or "M&S" |
| **M&S design admin** | Owners/staff | `/admin/msdesign/manifest.webmanifest` | `/admin/msdesign` | same, with an "ADMIN" strip |

Design reference: page "PWA" on the design canvas (see `DESIGN-SYSTEM.md`).

## Files

| File | What it does |
|---|---|
| `src/lib/pwa/manifest.ts` | `buildManifest()`, icon names, monogram (pure, tested) |
| `src/app/[tenant]/manifest.webmanifest/route.ts` | Customer manifest per tenant |
| `src/app/admin/[tenant]/manifest.webmanifest/route.ts` | Admin manifest per tenant |
| `src/app/[tenant]/icons/[file]/route.tsx` | Draws icons with `next/og`: `192.png`, `512.png`, `maskable-512.png`, `180.png` (Apple), `admin-*` variants |
| `public/sw.js` | Service worker: caching rules, offline page, push, notification click |
| `src/lib/pwa/sw.test.ts` | Tests the caching rules by loading `public/sw.js` |
| `src/app/offline/page.tsx` | Offline page (static, cached at install) |
| `src/components/pwa/register-sw.tsx` | Registers the worker (production only) |
| `src/components/pwa/install-prompt.tsx` | Install card: Android button, iPhone steps |
| `src/components/pwa/push-toggle.tsx` | "Uključi obavještenja" for owners |
| `src/components/pwa/admin-app-card.tsx` | Admin dashboard card: install steps + `PushToggle`; once on, a compact row with "Pošalji probno obavještenje" |
| `src/app/admin/[tenant]/push-actions.ts` | `sendTestPush()`: test notification to the current device only |
| `src/app/api/push/subscribe/route.ts` | Save / delete a device subscription (RLS-protected) |
| `src/lib/pwa/push.ts` | Sends a push to all devices of a tenant; deletes dead subscriptions |
| `src/lib/pwa/notifications.ts` | Notification texts (pure, tested) |
| `src/app/[tenant]/book/actions.ts` | Booking/quote Server Actions that push to owners with `after()` |
| `supabase/migrations/…_push.sql` | `push_subscriptions` table + RLS |

## Caching rules (the important part)

| Request | Strategy | Why |
|---|---|---|
| `/_next/static/*` | cache first | file names are hashed, never change |
| icons, images, fonts, Supabase public storage | stale while revalidate | fast, refreshed in the background |
| public pages (home, services, gallery) | network first, cached copy offline | fresh when online, still opens offline |
| `/book`, `/status`, `/admin` pages | network only, offline page when offline | must be fresh; admin pages hold customer data and are never stored |
| API, Supabase REST/RPC/auth, RSC requests | network only, **never cached** | a cached calendar would show full days as free |

Changing the rules: edit `public/sw.js`, bump `VERSION`, update `sw.test.ts`.
New workers take over on the next navigation (`SKIP_WAITING`).

## Push notifications

Flow: customer books → Server Action calls the RPC → on success `after()` runs
`sendPushToTenant()` → web-push → every subscribed owner device shows
"Nova rezervacija · Amer H. · Presvlačenje sjedišta · donosi auto uto 15. 12." → tap opens the booking in admin.

Setup:
```bash
npm install web-push && npm install -D @types/web-push
npx web-push generate-vapid-keys
```
Put the keys in `.env.local` and in Netlify env vars:
`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=mailto:you@example.com`.
Generate them **once**. New keys invalidate every existing subscription.

The admin icon also gets a red badge (Badging API) on each push; it clears when a notification is tapped.
Pass `badgeCount` in the payload to show a number (e.g. unanswered quotes), otherwise a dot is shown.

Platform rules:
- **Android / desktop Chrome, Edge, Firefox**: works in the browser and in the installed app.
- **iPhone / iPad (iOS 16.4+)**: works **only in the installed home-screen app**, and the permission
  request must come from a tap. `PushToggle` therefore shows install steps in Safari and the button
  only inside the installed app. Test on a real iPhone; the simulator is not enough.

Why Server Actions and not a database webhook: one less moving part for a solo project.
Limitation: bookings made outside our app (e.g. someone calling the RPC directly) don't push.
Upgrade path when needed: Supabase Database Webhook on `bookings` insert → Edge Function → web-push.

## Install prompt: when to show it

Not on first visit. Good moments:
- **Customers**: on the booking confirmation ("Dodaj M&S na početni ekran da lakše pratiš status posla").
  For the barber: after the 2nd booking (regulars).
- **Owners**: first login to admin, as a dashboard card, together with the push toggle (`AdminAppCard`).
  iPhone in Safari sees the three Add to Home Screen steps; Android/desktop see the install button
  (when the browser offers it) and the toggle. Once push is on, the card shrinks to one row with a test button.
After "Ne sada" the card stays hidden for 14 days.

## Custom domains

- Manifest and icons are always linked as `/<slug>/...`. Those paths exist on every host, and the proxy
  ignores paths with a file extension, so no rewrite is involved.
- `start_url` and `scope` come from `tenantBasePath()`: `/msdesign` on the platform host, `/` on msdesign.ba.
- The manifest `id` is always `/<slug>`, so moving a client to their own domain later doesn't create a
  second app. (Installed apps are tied to an origin, so people who installed from the platform host keep that one.)

## Checklist before launch

- [ ] Lighthouse → "Installable" passes for `/msdesign` and `/admin/msdesign`
- [ ] Chrome DevTools → Application → Manifest shows name, colours and all icons; maskable preview looks right
- [ ] Offline: DevTools → Network → Offline → reload `/msdesign` (cached) and `/msdesign/book` (offline page)
- [ ] Android: install, open, book, receive push on owner phone
- [ ] iPhone: Share → Add to Home Screen, open, turn on notifications, receive push
- [ ] Brand change in admin → new icon/colours appear on phones (manifest cache 1 h, icons 1 day)

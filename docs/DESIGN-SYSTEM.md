# Design system and themes

Design canvas (screens for both brands): https://claude.ai/artifact/CRKcFjTc4b6qcgBA7LBZXr
- Page "M&S design": landing page, phone booking (day capacity), admin dashboard, logo sheet
- Page "Barber demo + teme": theme token comparison, barber landing page, phone booking (time slots)
- Page "PWA": app icons (normal, maskable, admin), install card (Android + iPhone), owner push opt-in + notification, offline page

## Tokens (the only things a tenant can change visually)

White + blue. Both presets (car-upholstery and barber) use the same colours and `mode: "light"`;
they differ in radius, fonts and heading case.

| Token | CSS variable | Tailwind | M&S design | Oštrica | Use |
|---|---|---|---|---|---|
| Background | `--brand-bg` | `bg-bg` | `#FFFFFF` | `#FFFFFF` | page background |
| Surface | `--brand-surface` | `bg-surface` | `#F5F5F4` | `#F5F5F4` | cards, soft sections, KPI cards |
| Text | `--brand-fg` | `text-fg` | `#0F172A` | `#0F172A` | body text |
| Muted text | `--brand-muted` | `text-muted` | `#5F5F5F` | `#5F5F5F` | secondary text |
| Primary | `--brand-primary` | `bg-primary` / `text-primary` | `#2563EB` | `#2563EB` | buttons, accents, selected states |
| Text on primary | `--brand-primary-fg` | `text-primary-fg` | `#FFFFFF` | `#FFFFFF` | always white |
| Border | `--brand-border` | `border-border` | `#E5E5E5` | `#E5E5E5` | borders |
| Ink | `--brand-ink` | `bg-ink` | `#1E3A8A` | `#1E3A8A` | dark bands: gallery, footer, admin sidebar, hero photo frame |
| Radius | `--brand-radius` | `rounded-brand` | 12px | 6px | |
| Heading font | `--brand-font-heading` | `font-heading` | Space Grotesk | Archivo | |
| Body font | `--brand-font-body` | `font-body` | Inter | Inter | |
| Heading case | `--brand-heading-case` | (applied to h1–h3) | normal | uppercase | |

Contrast (`checkThemeContrast`, 4.5:1 minimum): text and muted text on bg and surface, primary-fg on
primary, and **light text on dark bands** (bg on ink). Both presets pass.

### Fixed tokens (same for every tenant, in `src/styles/theme.css`)

| Tailwind | Value | Use |
|---|---|---|
| `text-on-ink` | `#DBEAFE` | body text and links on ink. Headings on ink use `text-bg` (white). Never gray on ink. |
| `bg-primary-soft` | `#EFF6FF` | empty chart track, hover on white buttons |
| `bg-status-progress-bg` / `text-status-progress-fg` | `#DBEAFE` / `#1E40AF` | status "U radu" |
| `bg-status-waiting-bg` / `text-status-waiting-fg` | `#F0F0F0` / `#404040` | status "Čeka materijal" |
| `bg-primary` / `text-primary-fg` | `#2563EB` / `#FFFFFF` | status "Gotovo" |
| `bg-status-today-bg` / `text-status-today-fg` | `#EFF6FF` / `#1D4ED8` | status "Dolazi danas" |

No black (`#000`, `#111`) backgrounds anywhere. Dark areas are always `bg-ink`.

## Fixed rules (same for every tenant)

- Spacing scale: Tailwind default (4px steps). Sections: `py-20` desktop, `py-14` mobile.
- Max content width 1200px, side padding 24px.
- Type scale: hero 56–66px, section titles 36–40px, card titles 21–22px, body 16px, small 13–14px.
- Buttons: min height 44px, primary = `bg-primary text-primary-fg`, secondary = border + `text-fg`.
- Icons: one stroke icon set (lucide-react, which ships with shadcn/ui). No emoji in UI.
- Images: before/after pairs 1:1 halves; gallery uses `next/image`, `object-cover`.

## Public site

- **Header:** white (`bg-bg`), logo mark in primary, nav links `text-fg`, "Rezerviši termin" button `bg-primary text-primary-fg`.
  Below `md` the links move into a menu button (`MobileMenu`) and the name is screen-reader only below `sm`.
- **Hero:** label chip above the headline (`bg-primary text-primary-fg`, from `content.eyebrow`); the last words
  of the headline in `text-primary`; photo frame `bg-ink`. Without a gallery photo the hero is text-only and centered
  on `bg-surface` (dot grid + soft `bg-primary/15` glow) with a facts row: city, first opening-hours group, phone.
- **Stats (`stats`):** strip under the hero, up to 4 items from `content.stats` (`value` big in `text-primary`, `label` muted).
- **Kako radimo (process):** full-width band `bg-primary`, white text; numbered circles all `bg-bg text-primary`,
  one row on `lg` joined by a dashed line.
- **Services:** white cards, `border-border`, duration chip, price bold ("Cijena na upit" small and muted), hover lift.
- **Price list:** rows on the left, `bg-surface` side card with opening hours + booking button on `lg`.
- **Team:** photo cards when any staff member has a photo, otherwise compact cards with a round `bg-primary` monogram.
- **Contact:** `bg-surface` cards with a `bg-primary` icon tile (address, phone + Viber/WhatsApp, hours).
- **Motion:** cards use `.reveal` (fade/slide in on scroll via `animation-timeline: view()`), only with
  `prefers-reduced-motion: no-preference` and browser support; otherwise content is simply shown.
- **Gallery "Naši radovi":** `bg-ink` section, text `text-on-ink`, headings white. Bento grid (`GalleryGrid`): in each
  page of 7 the 1st tile is 2×2 and the 5th and 7th are 2 wide, so a full page fills 3 rows of 4; "Prikaži još" adds 7.
  Before/after tiles cross-fade to the before photo on hover. A tile opens a full-screen `<dialog>` viewer
  (prev/next, arrow keys, swipe, counter); before/after jobs get a drag-to-compare slider (a real range input).
  Viewer images skip the Next image optimizer (uploads are already 2000 px JPEGs).
  Optional captions (`gallery_captions`, max 120 chars, owners write) sit on the tile over a strong `ink` gradient and
  under the photo in the viewer; they also become the photo's alt text.
  Photos come from the `gallery` bucket as `<tenant_id>/<key>-after.jpg` + optional `<tenant_id>/<key>-before.jpg`
  (jpg, png or webp), newest key first. The newest "after" photo also fills the hero frame.
  Owners upload in admin → Galerija (resized to 2000 px JPEG in the browser, EXIF/GPS removed).
  Without photos the section is hidden (and dropped from the nav).
- **Reviews "Utisci" (`reviews`):** `bg-surface` band, white quote cards from `content.reviews`
  (`quote`, `author`, `detail`), optional "Sve recenzije" link from `content.reviewsUrl`. Only real reviews.
- **Call to action:** rounded box `bg-primary`, white text, a white button (`bg-bg text-primary`) and a white outline button.
- Section components render with `id="<section id>"` (`services`, `gallery`, …): the footer's quick links point there.
- Sections with nothing to show (no photos, services, staff, stats or reviews) are skipped by `shownSections()`,
  and header/footer links only list shown sections.

## Footer (`components/layout/site-footer.tsx`, rendered by `[tenant]/layout.tsx`)

- `bg-ink`, text `text-on-ink`, headings white uppercase 13px.
- Four columns, `repeat(auto-fit, minmax(220px, 1fr))`, stack on phones:
  1. Brand: logo mark (on-ink version), `content.subheadline`, Facebook/Instagram buttons (44px) from `config.social`, hidden when empty.
  2. Kontakt: address, phone (`tel:`), "Viber i WhatsApp na isti broj" (from `contact.viber`/`whatsapp`), "Kako do nas (mapa)" (`contact.mapUrl`, else a Google Maps search for the address).
  3. Radno vrijeme: from `working_hours` (shop rows, else merged staff hours), days with equal hours grouped, closed days "zatvoreno".
  4. Brzi linkovi: anchors for the tenant's sections + white "Rezerviši termin" button ("Zakaži termin" for `time_slots`).
- Bottom row with top border: "© <year> <name>. Sva prava zadržana." + Politika privatnosti (`/privacy`) + Uslovi rezervacije (`/terms`).

## Booking flow (phone)

- Header band `bg-primary`; back button white outline; progress bars white, inactive `bg-bg/30`.
- Selected service/day/time: `border-primary` or `bg-primary text-primary-fg`. Full days greyed (`text-muted`, `bg-surface`) + label "popunjeno".

## Admin

- Sidebar `bg-ink`, links `text-on-ink`, active item `bg-primary text-primary-fg`, count badge `bg-bg text-fg`, lucide icon per item.
- Page content is left-aligned next to the sidebar (`px-4 md:px-10`, no `mx-auto`) so titles don't move between pages.
- KPI cards `bg-surface`; "Novi upiti za ponudu" card `bg-primary text-primary-fg`.
- Capacity chart: bars `bg-primary`, fully booked day `bg-ink`, empty track `bg-primary-soft`. Legend next to the
  title (Zauzeto / Puno / Slobodno). A full day is labelled "4/4 · puno": never colour alone.
- Status labels: see fixed tokens above. "Čeka materijal" is the `waiting_material` booking status (day-capacity
  businesses only); "Dolazi danas" is shown for pending/confirmed jobs starting today. Other statuses use the grey tone.
- "Sadržaj stranice" (owners only, `/admin/<slug>/content`): hero texts, up to 4 stats, up to 6 reviews + reviews link.
  Saving `stats`/`reviews` content also adds the section to `config.sections` if it is missing (`applyContent`).
- "Galerija" (owners only, `/admin/<slug>/gallery`): show/hide switch (`features.gallery` + section), upload work photo
  with optional before photo and caption, edit captions inline, delete with a confirm step. Max 60 jobs.
- Month grid: past days `bg-surface text-muted` with grey bars and no "N slobodna" label.
- Calendar: one panel per working day with the count ("2/4", "4/4 · puno"); multi-day jobs appear on every day they
  occupy with "dan 2/3". Status changes on the booking page are plain form buttons (work without JavaScript).

## App icons (PWA)

- Drawn per tenant by `app/[tenant]/icons/[file]/route.tsx`: `primary` background, logo or monogram in `primaryText` (white).
- Sizes: 192, 512, maskable 512 (artwork inside the middle 62%, Android crops the rest), 180 for Apple.
- Admin icons add a white "ADMIN" strip (`primaryText` fill, `primary` letters), so owners can tell the two apps apart.
- Logos for icons: upload a square PNG (min 512×512, transparent background). SVG works on the website, but PNG renders most reliably in generated icons.

## Logo

M&S design: "M&S" in white on a primary square with a dashed light "stitch" border; wordmark "M&S" + "DESIGN" in spaced capitals.
On ink the mark is the outline version (stitch + monogram in light colours). Without an uploaded logo,
`components/brand/logo-mark.tsx` draws this mark from the tenant's monogram.
Versions on the logo sheet: dark, light, square/round icon, stitched label. Export SVG and upload to the
`branding` bucket under `<tenant_id>/logo.svg`; set `config.logo.path`.

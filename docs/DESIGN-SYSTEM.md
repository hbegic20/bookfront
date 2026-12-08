# Design system and themes

Design canvas (screens for both brands): https://claude.ai/artifact/CRKcFjTc4b6qcgBA7LBZXr
- Page "M&S design": landing page, phone booking (day capacity), admin dashboard, logo sheet
- Page "Barber demo + teme": theme token comparison, barber landing page, phone booking (time slots)
- Page "PWA": app icons (normal, maskable, admin), install card (Android + iPhone), owner push opt-in + notification, offline page

## Tokens (the only things a tenant can change visually)

| Token | CSS variable | Tailwind | M&S design | Oštrica |
|---|---|---|---|---|
| Background | `--brand-bg` | `bg-bg` | `#141210` | `#F7F7F5` |
| Surface (cards) | `--brand-surface` | `bg-surface` | `#1C1916` | `#FFFFFF` |
| Text | `--brand-fg` | `text-fg` | `#F2EBE1` | `#16181D` |
| Muted text | `--brand-muted` | `text-muted` | `#A39A8F` | `#5D6168` |
| Primary (buttons, accents) | `--brand-primary` | `bg-primary` / `text-primary` | `#C9955F` | `#2B59C3` |
| Text on primary | `--brand-primary-fg` | `text-primary-fg` | `#141210` | `#FFFFFF` |
| Border | `--brand-border` | `border-border` | `#2F2923` | `#E3E3DE` |
| Radius | `--brand-radius` | `rounded-brand` | 12px | 6px |
| Heading font | `--brand-font-heading` | `font-heading` | Space Grotesk | Archivo |
| Body font | `--brand-font-body` | `font-body` | Inter | Inter |
| Heading case | `--brand-heading-case` | (applied to h1–h3) | normal | uppercase |

Every pair of text and background colours must reach **4.5:1** contrast (`checkThemeContrast`); both presets pass.

## Fixed rules (same for every tenant)

- Spacing scale: Tailwind default (4px steps). Sections: `py-20` desktop, `py-14` mobile.
- Max content width 1200px, side padding 24px.
- Type scale: hero 56–66px, section titles 36–40px, card titles 21–22px, body 16px, small 13–14px.
- Buttons: min height 44px, primary = `bg-primary text-primary-fg`, secondary = border + `text-fg`.
- Icons: one stroke icon set (lucide-react, which ships with shadcn/ui). No emoji in UI.
- Images: before/after pairs 1:1 halves; gallery uses `next/image`, `object-cover`.

## App icons (PWA)

- Drawn per tenant by `app/[tenant]/icons/[file]/route.tsx`: brand `primary` background, logo or monogram in `primaryText`.
- Sizes: 192, 512, maskable 512 (artwork inside the middle 62%, Android crops the rest), 180 for Apple.
- Admin icons add an "ADMIN" strip in `bg`/`text`, so owners can tell the two apps apart.
- Logos for icons: upload a square PNG (min 512×512, transparent background). SVG works on the website, but PNG renders most reliably in generated icons.

## Logo

M&S design: "M&S" inside a dashed (stitched) rounded square, wordmark "M&S" + "DESIGN" in spaced capitals.
Versions on the logo sheet: dark, light, square/round icon, stitched label. Export SVG and upload to the
`branding` bucket under `<tenant_id>/logo.svg`; set `config.logo.path`.

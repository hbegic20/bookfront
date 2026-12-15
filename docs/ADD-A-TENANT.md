# Adding a new business

Target: under 10 minutes. Until the onboarding wizard exists (PLAN week 7), do it by hand.

1. **Pick a preset** in `src/lib/tenant/presets.ts` (`car-upholstery`, `barber`) or write a new one.
2. **Insert the tenant** (SQL editor in Supabase):
   ```sql
   insert into tenants (slug, config) values ('frizer-x', '<preset config + name/contact as JSON>') returning id;
   ```
   Tip: in the app, `tenantConfigSchema.parse({...preset.config, name, contact, social})` and
   `JSON.stringify` the result, so it is valid before it touches the database.
3. **Services**: insert rows from `preset.services` with prices from the owner.
4. **Hours**: `working_hours` per weekday (shop-level for day capacity, per staff for time slots).
5. **Staff** (time slots only): insert rows, then their hours.
6. **Owner login**: `npm run member:add -- <email|phone> <slug>` creates the account with a password
   and adds it to `tenant_members` (see `docs/SETUP.md` → Admin login).
7. **Logo + colours**: upload logo to `branding/<tenant_id>/logo.svg`; adjust `config.theme`
   (check contrast in Brand settings).
8. **Domain** (optional): Netlify domain alias + `insert into tenant_domains ...`.
9. Open `/<slug>` and make a test booking; cancel it in admin.
10. PWA check: open `/<slug>/icons/maskable-512.png` (logo not cut off?), install the customer app and the
    admin app on a phone, turn on notifications for the owner and make a test booking.

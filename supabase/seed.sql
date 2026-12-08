-- Local development data: M&S design (day capacity) and Oštrica demo barber (time slots).
-- Run with: npx supabase db reset
-- Placeholders in [BRACKETS] are replaced with real details from the client.

insert into public.tenants (id, slug, config) values
(
  '11111111-1111-4111-8111-111111111111',
  'msdesign',
  $json${
    "name": "M&S design",
    "preset": "car-upholstery",
    "logo": null,
    "theme": {
      "mode": "dark",
      "colors": { "bg": "#141210", "surface": "#1C1916", "text": "#F2EBE1", "muted": "#A39A8F",
                  "primary": "#C9955F", "primaryText": "#141210", "border": "#2F2923" },
      "radius": 12, "fontHeading": "Space Grotesk", "fontBody": "Inter", "headingCase": "normal"
    },
    "locales": ["bs", "en"], "defaultLocale": "bs", "timezone": "Europe/Sarajevo", "currency": "BAM",
    "booking": { "mode": "day_capacity", "capacityPerDay": 4, "openWeekdays": [1, 2, 3, 4, 5, 6],
                 "dropOffTime": "08:00", "fewThreshold": 1, "maxDaysAhead": 60 },
    "features": { "quoteRequests": true, "staffPicker": false, "statusPage": true, "gallery": true },
    "sections": ["hero", "process", "services", "gallery", "cta", "contact"],
    "content": { "eyebrow": "Auto tapetarija", "headline": "Unutrašnjost vašeg auta, kao nova.",
                 "subheadline": "Zamjena neba, presvlačenje sjedišta, volana i ručice mjenjača." },
    "contact": { "phone": "[TELEFON]", "email": "", "address": "[ADRESA]", "city": "[GRAD]",
                 "hoursText": "Pon–Pet 8–17, Sub 8–13", "viber": true, "whatsapp": false, "mapUrl": "" },
    "social": { "facebook": "https://www.facebook.com/p/MS-Design-100095493915910/", "instagram": "" }
  }$json$::jsonb
),
(
  '22222222-2222-4222-8222-222222222222',
  'ostrica',
  $json${
    "name": "Oštrica",
    "preset": "barber",
    "logo": null,
    "theme": {
      "mode": "light",
      "colors": { "bg": "#F7F7F5", "surface": "#FFFFFF", "text": "#16181D", "muted": "#5D6168",
                  "primary": "#2B59C3", "primaryText": "#FFFFFF", "border": "#E3E3DE" },
      "radius": 6, "fontHeading": "Archivo", "fontBody": "Inter", "headingCase": "uppercase"
    },
    "locales": ["bs", "en"], "defaultLocale": "bs", "timezone": "Europe/Sarajevo", "currency": "BAM",
    "booking": { "mode": "time_slots", "stepMinutes": 15, "bufferMinutes": 0, "minNoticeMinutes": 60, "maxDaysAhead": 30 },
    "features": { "quoteRequests": false, "staffPicker": true, "statusPage": false, "gallery": false },
    "sections": ["hero", "priceList", "team", "cta", "contact"],
    "content": { "eyebrow": "Barber shop · demo", "headline": "Šišanje bez čekanja u redu.",
                 "subheadline": "Izaberi frizera i slobodan termin u 30 sekundi." },
    "contact": { "phone": "[TELEFON]", "email": "", "address": "[ADRESA]", "city": "[GRAD]",
                 "hoursText": "Pon–Sub 9–20", "viber": false, "whatsapp": false, "mapUrl": "" },
    "social": { "facebook": "", "instagram": "" }
  }$json$::jsonb
);

-- M&S design ------------------------------------------------------------
insert into public.services (id, tenant_id, name, description, price_from, duration_days, sort) values
  ('a1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Zamjena neba', 'Novo platno, uklanjanje mrlja i opuštenog neba.', null, 1, 1),
  ('a1000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Presvlačenje sjedišta', 'Prednja, zadnja ili kompletna garnitura.', null, 3, 2),
  ('a1000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Volan i ručica', 'Presvlačenje volana i manžetne mjenjača kožom.', null, 1, 3),
  ('a1000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'Popravka oštećenja', 'Pukotine, progoretine i istrošeni bokovi.', null, 1, 4);

insert into public.working_hours (tenant_id, weekday, opens, closes)
select '11111111-1111-4111-8111-111111111111', d, '08:00', case when d = 6 then '13:00'::time else '17:00'::time end
from generate_series(1, 6) as d;

-- Oštrica ---------------------------------------------------------------
insert into public.services (id, tenant_id, name, price_from, duration_minutes, sort) values
  ('b1000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'Šišanje', null, 30, 1),
  ('b1000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'Šišanje + brada', null, 45, 2),
  ('b1000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'Brada i kontura', null, 20, 3),
  ('b1000000-0000-4000-8000-000000000004', '22222222-2222-4222-8222-222222222222', 'Dječije šišanje', null, 20, 4);

insert into public.staff (id, tenant_id, name, bio, sort) values
  ('c1000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'Frizer 1', 'Fade, klasični rezovi', 1),
  ('c1000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'Frizer 2', 'Brada, britva', 2),
  ('c1000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'Frizer 3', 'Dječije frizure', 3);

-- Each barber: Mon–Sat 09–13 and 14–20 (lunch break 13–14)
insert into public.working_hours (tenant_id, staff_id, weekday, opens, closes)
select '22222222-2222-4222-8222-222222222222', s.id, d, r.opens, r.closes
from public.staff s
cross join generate_series(1, 6) as d
cross join (values ('09:00'::time, '13:00'::time), ('14:00'::time, '20:00'::time)) as r(opens, closes)
where s.tenant_id = '22222222-2222-4222-8222-222222222222';

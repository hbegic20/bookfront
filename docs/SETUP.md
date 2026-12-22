# Setup

## 1. Accounts (all free to start)

- GitHub: new private repo `booking-platform`
- Supabase: new project, region **Frankfurt (eu-central-1)**, closest to Bosnia
- Netlify: connect the GitHub repo later (step 6)
- Docker Desktop: needed for local Supabase (`supabase start`)

## 2. Scaffold the Next.js app

In an empty folder, then copy this kit's files over it (say "yes" to overwrite README):

```bash
npx create-next-app@latest booking-platform --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
cd booking-platform

npm install @supabase/supabase-js @supabase/ssr zod next-intl server-only web-push
npm install -D vitest @vitest/coverage-v8 @playwright/test supabase prettier @types/web-push
npx shadcn@latest init
```

Copy from this kit into the project root: `CLAUDE.md`, `docs/`, `supabase/`, `src/`, `public/sw.js`,
`messages/`, `.env.example`, `netlify.toml`, `vitest.config.ts`, `.github/`.

Generate push keys once (see `docs/PWA.md`) and put them in `.env.local`:

```bash
npx web-push generate-vapid-keys
```

Add to `src/app/globals.css`, right after `@import "tailwindcss";`:

```css
@import "../styles/theme.css";
```

Add these scripts to `package.json`:

```json
"typecheck": "tsc --noEmit",
"test": "vitest run",
"test:watch": "vitest",
"test:e2e": "playwright test",
"db:reset": "supabase db reset",
"db:types": "supabase gen types typescript --local > src/lib/supabase/database.types.ts"
```

## 3. Local database

```bash
npx supabase init        # keep the existing supabase/ folder when asked
npx supabase start       # prints the local URL and anon key
npx supabase db reset    # runs migrations + seed.sql
npm run db:types
```

Copy `.env.example` to `.env.local` and paste the URL and anon key from `supabase start`.

## 4. Check it works

```bash
npm test            # booking engine, theme, tenant resolution
npm run dev
```

Open http://localhost:3000/msdesign and http://localhost:3000/ostrica: two different brands
from one codebase (once the section components from week 5 exist; until then the layout applies the theme).

## 4b. Admin login

Owners sign in at `/admin/<slug>/login` (inside the installable admin app; `/admin/login` still works) with their email **or** mobile number plus a password. Self sign-up is off,
so add each owner once:

```bash
npm run member:add -- owner@example.com msdesign                        # role owner, prints a generated password
npm run member:add -- "061 234 567" ostrica staff --password 'secret-pass'   # phone login, own password
```

Local numbers starting with `0` get the Bosnian `+387` prefix; other countries need `+` or `00`. Running the
command again for an existing account with `--password` resets the password. It needs `SUPABASE_SERVICE_ROLE_KEY`
in `.env.local` (from `npx supabase status`).

Phone + password sign-in needs the **Phone** provider turned on (locally `auth.sms.enabled` in
`supabase/config.jsonc`; hosted: Authentication → Providers → Phone). No SMS is ever sent, so the SMS provider
credentials are not used, but keep phone sign-ups disabled.

## 5. Hosted database

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push     # applies migrations to the hosted project
```

Run `seed.sql` only on a dev/demo project, never on production with real customers.

Auth settings in `supabase/config.jsonc` apply only locally. In the hosted project (Dashboard → Authentication) set:

- **Sign In / Providers:** turn off "Allow new users to sign up".
- **URL Configuration:** Site URL = your Netlify URL; Redirect URLs = `https://<your-host>/**` (and each custom domain).
- **Emails → Magic Link:** subject and body from `supabase/templates/magic-link.html` (it must contain `{{ .Token }}`).
- **SMTP:** connect a real email provider (Resend) before launch; the built-in sender is heavily rate limited.

## 6. Netlify

1. Netlify → Add new site → Import from GitHub → pick the repo. Next.js is detected automatically.
2. Site settings → Environment variables: add everything from `.env.example`, including the VAPID keys
   (`PLATFORM_HOSTS` = your Netlify host, e.g. `booking-platform.netlify.app`).
3. Deploy. Demo URLs: `https://<site>.netlify.app/msdesign`, `/ostrica`.
4. Real client domain: Domain management → Add domain alias → `msdesign.ba`, then add a row
   `insert into tenant_domains (domain, tenant_id) values ('msdesign.ba', '<id>');`

## 7. Working with Claude Code

Open the folder in VS Code and start Claude Code. `CLAUDE.md` gives it the rules of the project.
Good first prompts:

- "Read CLAUDE.md and docs/PLAN.md. Do the first unchecked item of week 2."
- "Create the Supabase server and browser clients using @supabase/ssr, typed with database.types.ts."
- "Build the Hero, Services and Contact section components using only theme utilities, then the section registry."

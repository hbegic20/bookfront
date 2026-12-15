
# AI booking assistant

A chat on each tenant's public site that answers questions about the business and
helps customers book. When it can't help, it hands the conversation to the owner,
who replies from a new Inbox in the admin panel.

Example: *"Mogu li dovesti auto u četvrtak za nove sjedalice?"* → the assistant checks
day capacity, answers that Thursday is free and the job takes 2 days, and shows a
booking card. The customer confirms on the card; the normal booking action runs.

## Principles

1. **The agent never books on its own.** It *proposes* (a booking card or a quote card).
   The customer presses Confirm, and the existing server actions in
   `src/app/[tenant]/book/actions.ts` run. Golden rule 3 stays true: the database RPCs are
   still the only way to write a booking.
2. **The agent sees only public data.** Its tools use the anon key and the public RPCs /
   RLS-readable catalogue, scoped to one tenant. It never gets the service-role key,
   other customers' data, or another tenant's data.
3. **The Python agent is stateless.** Next.js stores the conversation and sends the history
   with each request. The agent can be restarted, scaled and tested without a database.
4. **A human is always one step away.** The customer can ask for the owner at any time, and
   the agent hands over when it is unsure, when the request is a complaint or a price
   negotiation, or when the tenant's rules say so.
5. **Same rules as the rest of the app:** no hard-coded brand (the widget uses theme CSS
   variables), UI strings through next-intl, accessible, mobile first.

## Architecture

```
Customer browser (tenant site)
  └─ <AssistantWidget>  (client component, shown if config.features.assistant)
        │ POST /api/assistant/[tenant]   (streams back)
        ▼
Next.js route handler  (Netlify)
  ├─ resolve tenant, rate limit (per IP + daily cap per tenant)
  ├─ load/create conversation, save the customer message   (Supabase, service role)
  ├─ if conversation.status = 'needs_human' → don't call the agent
  └─ call agent with { tenant context, history }  (shared secret header)
        │ SSE stream
        ▼
agent/  Python FastAPI service  (Docker, deployed separately)
  ├─ builds the system prompt from tenant context (services, prices, hours, FAQ, tone)
  ├─ LLM with tool calling (Claude or OpenAI, behind one small interface)
  └─ tools ──► Supabase public RPCs with the anon key
        │
        ▼
Next.js saves the assistant message + tool calls, streams text and cards to the widget.
Handoff → status 'needs_human' → sendPushToTenant() → owner replies in /admin/[tenant]/inbox.
Owner replies reach the widget via Supabase Realtime (or polling every few seconds as v1).
```

`/api/*` is already `network-only` in `public/sw.js`, so the service worker needs no change.

## Agent tools (v1)

| Tool | Uses | Returns |
|---|---|---|
| `list_services` | `services` (public catalogue) | name, duration / days, price from |
| `get_opening_hours` | `working_hours`, `closures` | week schedule, upcoming closures |
| `check_days` (day_capacity) | `get_day_usage`, `is_open_day` | free start days for a service in a date range |
| `check_slots` (time_slots) | `get_busy_slots`, staff hours | free times, optionally per staff member |
| `propose_booking` | – (no write) | a booking card: service, day/slot, staff; the widget renders it |
| `propose_quote` | – (no write) | a quote card that opens the existing quote form, prefilled |
| `handoff_to_owner` | – (Next.js acts on it) | reason; Next.js sets status and sends push |

Free-availability logic should match `src/lib/booking` (port the pure functions to Python,
or expose availability from Next.js as an internal endpoint the agent calls; pick one and
test both sides against the same fixtures). The database stays the final authority: the
confirm step can still fail with "Taj termin je upravo zauzet", and the widget then asks
the assistant for another option.

## Data (new migration)

- `assistant_conversations`: `id`, `tenant_id`, `public_token` (uuid, kept in the
  customer's browser), `status` (`ai` | `needs_human` | `closed`), `handoff_reason`,
  `customer_name`, `customer_phone` (only if given), `locale`, `created_at`, `updated_at`.
- `assistant_messages`: `id`, `tenant_id`, `conversation_id`, `role`
  (`customer` | `assistant` | `owner` | `tool`), `content`, `tool_name`, `tool_payload`
  (jsonb), `created_at`.
- RLS: tenant members read and write their tenant's rows; customers have no direct access
  (the route handler uses the admin client and checks `public_token`).
- Retention: delete closed conversations after N days (cron, later).

## Tenant config (schema.ts)

- `features.assistant: boolean` (default `false`).
- `assistant`: `{ name, tone: 'friendly' | 'formal', greeting, faq: [{ q, a }],
  handoffTopics: string[] }`, validated by Zod like the rest of the config.
- Start without RAG: a small business's services, hours and FAQ fit in the prompt.
  Add pgvector search later only if a tenant uploads long documents.

## Admin

- `/admin/[tenant]/inbox`: list (Needs reply / AI / Closed) + thread + reply box,
  "Give back to AI" and "Close". Shows the agent's tool calls for each answer.
- `/admin/[tenant]/assistant`: on/off, name, tone, greeting, FAQ editor, handoff topics,
  and a test chat that uses the draft settings.
- Dashboard: count of conversations waiting for a reply.

## Testing

- `agent/`: pytest for each tool (fake Supabase client), prompt building, and the SSE format.
- **Eval set** `agent/evals/*.json`: ~20 real conversations per booking mode, in Bosnian
  and English, with expected tool calls and things that must not happen (never claims a
  booking is made, never invents a price, hands off on "želim razgovarati s vlasnikom").
  Run in CI against a recorded or cheap model; run the full set before releases.
- Vitest: route handler (rate limit, needs_human skip, token check), config schema.
- Playwright: widget on `/msdesign` and `/ostrica` with a mocked agent: ask → card →
  confirm → booking exists; handoff → owner sees it in the inbox.

## Safety and cost

- Rate limit per IP and a daily message cap per tenant; max tokens per reply.
- Treat customer text as untrusted: tools can only read public data and propose, so a
  prompt injection can't book, read personal data or reach another tenant.
- Log tool calls, latency and token use per tenant (for the admin view and cost control).
- Secrets: `AGENT_URL`, `AGENT_SECRET` in Netlify; `LLM_API_KEY`, `SUPABASE_URL`,
  `SUPABASE_ANON_KEY`, `AGENT_SECRET` in the agent's environment. Never in the browser.

## Deployment

- `agent/Dockerfile`; run locally with `docker compose up agent` next to `supabase start`.
- Host: a small VM (Hetzner) or Fly.io, created with Terraform in `infra/`.
- CI: a new `agent` job (ruff, mypy, pytest, evals) and a deploy job on `main`
  that builds the image and deploys it.
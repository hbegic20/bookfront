# Assistant learning path

How we build the AI booking assistant (`AI-ASSISTANT.md`) while learning Python and how
chat assistants work. It runs alongside Weeks 11–13 of `PLAN.md`.

## The idea: same tools, three brains

Every assistant has two halves:

- **Tools** – functions that read real data: opening hours, services, free days. They are the
  same no matter what understands the customer.
- **Brain** – decides what the customer wants and which tool to call.

We build the tools once, then try three brains behind the same small interface and measure
them on the same test conversations:

1. **Rules** – keywords and templates. Free, simple, and you see where it breaks.
2. **Trained classifier** – a small model you train yourself on example sentences (scikit-learn). Free.
3. **Language model** – Claude with tool calling. Costs cents; used when you decide.

## How we work

- **Phase 1** – Claude writes small pieces and explains them (Python next to TypeScript); you review.
- **Phase 2** – you write pieces, Claude writes the tests first and reviews.
- Tasks marked **you** are yours to write. Tasks marked **Claude** you review.

## Stage 1: Python and tools (free)

- [x] 1. **Claude** – Python 3.12 with `uv` in `agent/`; first tool `get_opening_hours` reads M&S hours from local Supabase
  - Learn: `uv` vs npm, modules and imports, functions and type hints, dicts and lists, the Supabase Python client
- [x] 2. **Claude** – tests for `get_opening_hours` with fake rows (pytest)
  - Learn: pytest vs Vitest, pure functions vs I/O, why tools are tested without a database
- [ ] 3. **you** – add upcoming closures (holidays) to `get_opening_hours`
- [ ] 4. **you** – `list_services` (name, duration, price from), tests written first by Claude
- [ ] 5. **Claude** – `check_days` for `day_capacity`, using the public `get_day_usage` RPC
  - Learn: dates and time zones in Python, calling RPCs, matching `src/lib/booking`
- [ ] 6. **you** – `check_slots` for `time_slots`, using `get_busy_slots`

## Stage 2: Brain 1, rules (free)

- [ ] 7. **Claude** – a chat loop in the terminal: read a message, find the intent by keywords, call a tool, answer from a template
  - Learn: loops, string handling, the `Brain` interface (a Python `Protocol`, like a TS `interface`)
- [ ] 8. **you** – conversation state: remember the chosen service between messages
- [ ] 9. **together** – write 20 realistic customer messages (bs + en) and record what the bot should do: the first eval set
  - Learn: what an eval is, pass/fail checks, reading failures

## Stage 3: Brain 2, a classifier you train (free)

- [ ] 10. **you** – about 150 labelled example sentences (`book`, `ask_price`, `ask_hours`, `talk_to_owner`, …)
- [ ] 11. **Claude** – train with scikit-learn: train/test split, accuracy, confusion matrix
  - Learn: features, training vs testing, overfitting, why more varied examples beat more of the same
- [ ] 12. **you** – plug the classifier in as a `Brain`; compare it with rules on the eval set

## Stage 4: Into the app (`PLAN.md` Week 11)

- [ ] 13. **Claude** – FastAPI skeleton: `/health`, `/chat` streaming a reply, Dockerfile, ruff, mypy
- [ ] 14. **you design, Claude builds** – the `assistant` block in the tenant config (name, tone, greeting, FAQ, handoff topics)
- [ ] 15. **Claude** – CI job for `agent/`

## Stage 5: Brain 3, a language model (when you decide)

- [ ] 16. **Claude** – Console sign-in; the tool-calling loop with the same tools
  - Learn: messages, tool schemas, `stop_reason`, tokens and cost
- [ ] 17. **together** – run all three brains on the eval set and compare

After this we continue with `PLAN.md` Week 12 onwards (route handler, widget, booking cards, handoff).

## Notes

Write here what you learned, or want to revisit, after each task.

- Task 2: passing tests only prove the cases you test. Changing `<=` to `<` passed all 6 tests; the missing case was touching ranges (09–13 + 13–17). Added `test_touching_ranges_are_merged`, saw it fail, then pass.
- Strings compare letter by letter: `"9:00" > "14:00"` because `"9" > "1"`. Zero-padded times sort correctly; Postgres `time` always returns `HH:MM:SS`.
- Tools return neutral data (English keys, 24h times). The brain writes the reply in the customer's language.

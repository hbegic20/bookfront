# Booking engine

Two modes cover most small service businesses. Pick per tenant in `config.booking.mode`.

## `day_capacity`: things that stay for days (car upholstery, repair, car wash with pickup)

- A service has `duration_days`. A job occupies that many **working** days from the drop-off day.
  Closed days are skipped: a 2-day job dropped off on Friday occupies Friday + Monday.
- The shop has `capacityPerDay` (cars that fit). A day is **full** when the jobs occupying it reach capacity.
- A drop-off day is offered only if **every** day of the job has room (`canStart`).
- Today can be booked only until `dropOffTime` (tenant timezone). After that the first offered day is
  tomorrow, and `create_day_booking` refuses today with `too_late`.
- Statuses for the calendar: `closed`, `full`, `few` (≤ `fewThreshold` spots left), `free`.

Database: `create_day_booking` takes a transaction-level advisory lock per tenant, re-counts usage
and inserts. Two customers racing for the last spot are served one after the other; the second gets
`day_full`. This is tested in `supabase/tests/booking_rules.sql`, and under a real race in
`supabase/tests/booking_race.sh` (10 parallel sessions for a 4-car day: exactly 4 get in).

## `time_slots`: appointments with a person (barber, salon, physio)

- A service has `duration_minutes`. Staff have working ranges per weekday (a break = two ranges).
- Start times sit on a grid (`stepMinutes`), must fit fully inside a range, must not overlap busy
  blocks (plus `bufferMinutes` on both sides) and must be after now + `minNoticeMinutes`.
- Times are computed in the tenant's timezone (`src/lib/booking/zoned.ts`), never the phone's.
- "Bilo ko" (any staff): slots merge all staff; on booking, `pickStaffForAny` gives it to the person with the least work that day.

Database: the `no_overlapping_slots` exclusion constraint (btree_gist) makes overlapping bookings
for the same staff member impossible. `create_slot_booking` turns that into `slot_taken`.
`supabase/tests/booking_race.sh` sends 10 parallel requests for one barber's 10:00; exactly 1 gets in.

## Quotes → bookings

The owner replies to a quote with a service, price and number of days (`quote_requests.status = quoted`). The
customer opens `/<slug>/offer/<public_token>` (`get_quote_offer`) and picks a drop-off day;
`create_day_booking_from_quote` books it with the quoted days and price, already `confirmed` (the owner agreed to
it when sending the offer, so it skips the requests list), and marks the quote `accepted`, so a link works once. Both booking functions use the internal `insert_day_booking` (capacity check + insert), which the
public cannot call. Until email/SMS exist (week 8), the owner sends the link with the Viber/WhatsApp/SMS buttons.

## Error codes from the RPCs (map these to translated messages)

| Code | Meaning for the customer |
|---|---|
| `day_full` | That day just filled up, pick another |
| `day_closed` | The shop is closed that day |
| `slot_taken` | Someone just took that time |
| `outside_working_hours` | That time is outside working hours |
| `too_late` | Too close to now; pick a later time |
| `date_out_of_range` | Too far ahead or in the past |
| `invalid_name`, `invalid_phone` | Form validation |
| `quotes_disabled`, `invalid_photo_path`, `too_many_photos` | Quote request problems |
| `quote_not_found`, `quote_not_open`, `invalid_days` | Offer link problems (already used, declined, bad data) |

## Adding a new mode later

Only if a business really cannot be expressed as one of the two (e.g. table reservations with
party size). Add: a schema variant in `bookingSchema`, a pure engine + tests, a DB function with its
own concurrency guarantee, and a booking flow. Everything else (theme, sections, admin) stays the same.

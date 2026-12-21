#!/usr/bin/env bash
set -euo pipefail

DB_URL="${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
WORKERS=10
GATE=424242
WED="(date_trunc('week', current_date + 7)::date + 2)"
T10="(($WED + time '10:00') at time zone 'Europe/Sarajevo')"
OUT="$(mktemp -d)"

sql() { psql "$DB_URL" -X -q -t -A -v ON_ERROR_STOP=1 -c "$1"; }

remove_race_bookings() {
  sql "delete from public.bookings b using public.customers c
       where b.customer_id = c.id and c.phone like '0639%';
       delete from public.customers where phone like '0639%';" >/dev/null
}

trap 'remove_race_bookings; rm -rf "$OUT"' EXIT
remove_race_bookings

race() {
  local name="$1" call="$2" phone pids=()
  psql "$DB_URL" -X -q -c "select pg_advisory_lock($GATE); select pg_sleep(2);" >/dev/null &
  local gate=$!
  sleep 1
  for i in $(seq 1 "$WORKERS"); do
    phone="0639$(printf '%s%02d' "$name" "$i")"
    psql "$DB_URL" -X -q -t -A -v ON_ERROR_STOP=1 \
      -c "select pg_advisory_lock_shared($GATE); select pg_advisory_unlock_shared($GATE);" \
      -c "set role service_role;" \
      -c "select 'ok' from ${call//PHONE/$phone};" \
      >"$OUT/$name.$i" 2>&1 &
    pids+=($!)
  done
  for pid in "${pids[@]}"; do wait "$pid" || true; done
  wait "$gate"
}

expect() {
  local name="$1" want_ok="$2" refusal="$3" ok refused other
  ok=$(cat "$OUT/$name".* | grep -cx 'ok' || true)
  refused=$(cat "$OUT/$name".* | grep -c "ERROR: *$refusal" || true)
  other=$((WORKERS - ok - refused))
  if [ "$ok" -ne "$want_ok" ] || [ "$other" -ne 0 ]; then
    echo "FAIL: race $name: $ok accepted (want $want_ok), $refused refused with $refusal, $other other errors"
    cat "$OUT/$name".*
    exit 1
  fi
  echo "Race $name: $ok of $WORKERS accepted, $refused refused with $refusal"
}

race 1 "public.create_day_booking('msdesign', 'a1000000-0000-4000-8000-000000000001', $WED, 'Race car', 'PHONE')"
expect 1 4 day_full

used=$(sql "select used from public.get_day_usage('msdesign', $WED, $WED);")
if [ "$used" -ne 4 ]; then echo "FAIL: day holds $used cars after the race, want 4"; exit 1; fi

race 2 "public.create_slot_booking('ostrica', 'b1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', $T10, 'Race cut', 'PHONE')"
expect 2 1 slot_taken

echo "All race tests passed"

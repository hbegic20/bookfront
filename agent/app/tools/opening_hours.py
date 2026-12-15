from typing import TypedDict

from supabase import Client

DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]


class HoursRow(TypedDict):
    weekday: int
    opens: str
    closes: str
    staff_id: str | None


def weekly_hours(rows: list[HoursRow]) -> dict[str, list[str]]:
    shop_rows = [row for row in rows if row["staff_id"] is None]
    source = shop_rows or rows

    week: dict[str, list[str]] = {}
    for weekday in WEEK_ORDER:
        ranges = sorted((row["opens"][:5], row["closes"][:5]) for row in source if row["weekday"] == weekday)
        merged: list[list[str]] = []
        for opens, closes in ranges:
            if merged and opens <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], closes)
            else:
                merged.append([opens, closes])
        week[DAY_NAMES[weekday]] = [f"{opens}-{closes}" for opens, closes in merged]
    return week


def get_opening_hours(client: Client, tenant_slug: str) -> dict[str, list[str]]:
    tenant = client.table("tenants").select("id").eq("slug", tenant_slug).eq("is_active", True).maybe_single().execute()
    if tenant is None or tenant.data is None:
        raise ValueError(f"Unknown tenant: {tenant_slug}")

    rows = (
        client.table("working_hours")
        .select("weekday, opens, closes, staff_id")
        .eq("tenant_id", tenant.data["id"])
        .execute()
    )
    return weekly_hours(rows.data)

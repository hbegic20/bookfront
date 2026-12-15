from app.tools.opening_hours import HoursRow, weekly_hours


def row(weekday: int, opens: str, closes: str, staff_id: str | None = None) -> HoursRow:
    return {"weekday": weekday, "opens": opens, "closes": closes, "staff_id": staff_id}


def test_shop_hours_per_day() -> None:
    week = weekly_hours([row(1, "08:00:00", "17:00:00"), row(6, "08:00:00", "13:00:00")])
    assert week["monday"] == ["08:00-17:00"]
    assert week["saturday"] == ["08:00-13:00"]


def test_days_without_rows_are_closed() -> None:
    week = weekly_hours([row(1, "08:00:00", "17:00:00")])
    assert week["sunday"] == []
    assert week["tuesday"] == []


def test_week_starts_on_monday() -> None:
    week = weekly_hours([])
    assert list(week) == ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def test_shop_rows_win_over_staff_rows() -> None:
    week = weekly_hours([row(1, "08:00:00", "17:00:00"), row(1, "10:00:00", "12:00:00", "barber-a")])
    assert week["monday"] == ["08:00-17:00"]


def test_staff_rows_are_merged_when_no_shop_rows() -> None:
    week = weekly_hours(
        [
            row(2, "09:00:00", "13:00:00", "barber-a"),
            row(2, "14:00:00", "20:00:00", "barber-a"),
            row(2, "09:00:00", "13:00:00", "barber-b"),
            row(2, "12:00:00", "15:00:00", "barber-b"),
        ]
    )
    assert week["tuesday"] == ["09:00-20:00"]


def test_lunch_break_stays_a_gap() -> None:
    week = weekly_hours([row(3, "09:00:00", "13:00:00", "a"), row(3, "14:00:00", "20:00:00", "a")])
    assert week["wednesday"] == ["09:00-13:00", "14:00-20:00"]


def test_touching_ranges_are_merged() -> None:
    week = weekly_hours([row(4, "09:00:00", "13:00:00", "a"), row(4, "13:00:00", "17:00:00", "a")])
    assert week["thursday"] == ["09:00-17:00"]

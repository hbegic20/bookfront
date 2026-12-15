from datetime import date

from app.tools.opening_hours import ClosureRow, upcoming_closures

TODAY = date(2026, 12, 15)


def closure(date_from: str, date_to: str, reason: str = "", staff_id: str | None = None) -> ClosureRow:
    return {"date_from": date_from, "date_to": date_to, "reason": reason, "staff_id": staff_id}


def test_no_rows_means_no_closures() -> None:
    assert upcoming_closures([], TODAY) == []


def test_closure_in_the_next_30_days_is_returned() -> None:
    rows = [closure("2026-12-24", "2026-12-26", "Božić")]
    assert upcoming_closures(rows, TODAY) == [{"from": "2026-12-24", "to": "2026-12-26", "reason": "Božić"}]


def test_past_closures_are_skipped() -> None:
    rows = [closure("2026-12-01", "2026-12-03")]
    assert upcoming_closures(rows, TODAY) == []


def test_closure_that_already_started_is_returned() -> None:
    rows = [closure("2026-12-10", "2026-12-20", "Godišnji odmor")]
    assert upcoming_closures(rows, TODAY) == [{"from": "2026-12-10", "to": "2026-12-20", "reason": "Godišnji odmor"}]


def test_closure_ending_today_is_returned() -> None:
    rows = [closure("2026-12-14", "2026-12-15")]
    assert len(upcoming_closures(rows, TODAY)) == 1


def test_closures_after_the_window_are_skipped() -> None:
    rows = [closure("2027-02-01", "2027-02-03")]
    assert upcoming_closures(rows, TODAY) == []


def test_window_size_can_be_changed() -> None:
    rows = [closure("2027-02-01", "2027-02-03")]
    assert len(upcoming_closures(rows, TODAY, days=60)) == 1


def test_staff_closures_are_skipped() -> None:
    rows = [closure("2026-12-24", "2026-12-24", "Bolovanje", staff_id="barber-a")]
    assert upcoming_closures(rows, TODAY) == []


def test_closures_are_sorted_by_start_date() -> None:
    rows = [closure("2027-01-06", "2027-01-07"), closure("2026-12-31", "2027-01-02")]
    result = upcoming_closures(rows, TODAY)
    assert [item["from"] for item in result] == ["2026-12-31", "2027-01-06"]

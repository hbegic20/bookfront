export interface WorkingHoursRow {
  weekday: number;
  opens: string;
  closes: string;
  staff_id: string | null;
}

export interface OpeningHoursGroup {
  from: number;
  to: number;
  ranges: { opens: string; closes: string }[];
}

const WEEK = [1, 2, 3, 4, 5, 6, 0];

const hhmm = (t: string) => t.slice(0, 5);

export function openingHoursGroups(rows: WorkingHoursRow[]): OpeningHoursGroup[] {
  const shop = rows.filter((r) => r.staff_id === null);
  const source = shop.length > 0 ? shop : rows;

  const perDay = WEEK.map((weekday) => {
    const sorted = source
      .filter((r) => r.weekday === weekday)
      .map((r) => ({ opens: hhmm(r.opens), closes: hhmm(r.closes) }))
      .sort((a, b) => a.opens.localeCompare(b.opens));
    const merged: { opens: string; closes: string }[] = [];
    for (const r of sorted) {
      const last = merged.at(-1);
      if (last && r.opens <= last.closes) {
        if (r.closes > last.closes) last.closes = r.closes;
      } else merged.push({ ...r });
    }
    return { weekday, ranges: merged };
  });

  const key = (ranges: { opens: string; closes: string }[]) => ranges.map((r) => `${r.opens}-${r.closes}`).join(',');
  const groups: OpeningHoursGroup[] = [];
  for (const day of perDay) {
    const last = groups.at(-1);
    if (last && key(last.ranges) === key(day.ranges)) last.to = day.weekday;
    else groups.push({ from: day.weekday, to: day.weekday, ranges: day.ranges });
  }
  return groups;
}

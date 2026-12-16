export type DropOffInput = { ok: true; time: string | null } | { ok: false };

export function readDropOffTime(raw: FormDataEntryValue | null): DropOffInput {
  const value = String(raw ?? '').trim();
  if (value === '') return { ok: true, time: null };
  const match = /^(\d{1,2})[:.](\d{2})$/.exec(value);
  if (!match) return { ok: false };
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return { ok: false };
  return { ok: true, time: `${String(hours).padStart(2, '0')}:${match[2]}` };
}

export function dropOffLabel(stored: string | null | undefined): string | null {
  return stored ? stored.slice(0, 5) : null;
}

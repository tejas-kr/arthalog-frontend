// Dates are ISO `YYYY-MM-DD` strings on the wire (backend `date` fields).

export function toISODate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISODate(d);
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00`);
  return !Number.isNaN(d.getTime()) && toISODate(d) === value;
}

/** First day of the month containing `iso` (defaults to this month). */
export function monthStartISO(iso: string = todayISO()): string {
  return `${iso.slice(0, 8)}01`;
}

/** Inclusive range of the month before the month containing `iso`. */
export function lastMonthRangeISO(iso: string = todayISO()): { from: string; to: string } {
  const d = new Date(`${iso}T00:00:00`);
  const first = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  const last = new Date(d.getFullYear(), d.getMonth(), 0);
  return { from: toISODate(first), to: toISODate(last) };
}

const display = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** "2026-12-20" -> "20 Dec 2026"; invalid input returned unchanged. */
export function formatDate(iso: string): string {
  if (!isValidISODate(iso)) return iso;
  return display.format(new Date(`${iso}T00:00:00`));
}

/** Bucket label for grouped lists (DESIGN.md W03). */
export function dayLabel(iso: string): string {
  if (iso === todayISO()) return 'Today';
  if (iso === daysAgoISO(1)) return 'Yesterday';
  return formatDate(iso);
}

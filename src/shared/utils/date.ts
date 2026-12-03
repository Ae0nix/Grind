const MONTHS_IT = [
  'gen',
  'feb',
  'mar',
  'apr',
  'mag',
  'giu',
  'lug',
  'ago',
  'set',
  'ott',
  'nov',
  'dic',
];

export const WEEKDAYS_IT: { value: number; label: string; short: string }[] = [
  { value: 1, label: 'Lunedì', short: 'Lun' },
  { value: 2, label: 'Martedì', short: 'Mar' },
  { value: 3, label: 'Mercoledì', short: 'Mer' },
  { value: 4, label: 'Giovedì', short: 'Gio' },
  { value: 5, label: 'Venerdì', short: 'Ven' },
  { value: 6, label: 'Sabato', short: 'Sab' },
  { value: 7, label: 'Domenica', short: 'Dom' },
];

/**
 * Returns local calendar date in YYYY-MM-DD format.
 */
export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns ISO weekday (1 = Lunedì .. 7 = Domenica) for a local Date.
 */
export function getLocalWeekday(date: Date = new Date()): number {
  const jsDay = date.getDay(); // 0 = Sun .. 6 = Sat
  return jsDay === 0 ? 7 : jsDay;
}

/**
 * Formats YYYY-MM-DD into short Italian label (e.g. "24 nov") or "Oggi" if matches today.
 */
export function formatShortDateIt(
  isoDate: string,
  todayIso: string = getLocalIsoDate()
): string {
  if (isoDate === todayIso) {
    return 'Oggi';
  }
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const monthIndex = Number(parts[1]) - 1;
  const dayNum = Number(parts[2]);
  const monthName = MONTHS_IT[monthIndex] ?? parts[1];
  return `${dayNum} ${monthName}`;
}

export function getWeekdayLabel(weekday: number | null): string | null {
  if (weekday === null) return null;
  return WEEKDAYS_IT.find((w) => w.value === weekday)?.label ?? null;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return getLocalIsoDate(d);
}

/** Lunedì della settimana che contiene la data (YYYY-MM-DD). */
export function getWeekStartIso(iso: string): string {
  const weekday = getLocalWeekday(parseIsoDate(iso));
  return addDaysIso(iso, -(weekday - 1));
}

export function getMonthShortIt(monthIndex: number): string {
  return MONTHS_IT[monthIndex] ?? '';
}

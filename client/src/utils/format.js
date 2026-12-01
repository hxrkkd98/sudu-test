// Display helpers. Due dates are calendar dates ("2026-12-31"), so they're formatted in UTC
// to avoid shifting a day in negative-offset time zones.
const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const numberFmt = new Intl.NumberFormat();

export const formatQuantity = (n) => numberFmt.format(n);
export const formatDate = (isoDate) => dateFmt.format(new Date(`${isoDate}T00:00:00Z`));

/** Local "today" as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whole days from today to the due date (negative = overdue). */
export function daysUntil(isoDate, now = new Date()) {
  const day = 24 * 60 * 60 * 1000;
  return Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${todayIso(now)}T00:00:00Z`)) / day);
}

export function relativeDue(isoDate, now = new Date()) {
  const d = daysUntil(isoDate, now);
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  if (d > 1) return `In ${d} days`;
  return d === -1 ? 'Overdue by 1 day' : `Overdue by ${-d} days`;
}

/** Priority bands shown next to the 1–100 score. */
export function priorityLevel(score) {
  if (score === null || score === undefined) return null;
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

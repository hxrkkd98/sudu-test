// Rule-based "AI" priority score (FR-OPT-02), 1–100, higher = schedule sooner.
//
//   score = 1 + 99 × (0.7 × urgency + 0.3 × size)
//   urgency = 1 when due today or overdue, falling linearly to 0 at 30+ days out
//   size    = log10(quantity) / 4, capped at 1 (10,000 units = max)
//
// Computed at read time rather than stored, because urgency changes every day.
// Completed orders have no priority (null).
const DAY_MS = 24 * 60 * 60 * 1000;
export const URGENCY_HORIZON_DAYS = 30;
const WEIGHT_URGENCY = 0.7;
const WEIGHT_SIZE = 0.3;

const startOfUtcDay = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

export function daysUntil(dueDate, now = new Date()) {
  return Math.round((startOfUtcDay(dueDate) - startOfUtcDay(now)) / DAY_MS);
}

export function computePriorityScore({ quantity, dueDate, status }, now = new Date()) {
  if (status === 'Completed') return null;

  const days = daysUntil(dueDate, now);
  const urgency = days <= 0 ? 1 : Math.max(0, 1 - days / URGENCY_HORIZON_DAYS);
  const size = Math.min(1, Math.log10(Math.max(1, quantity)) / 4);

  const score = 1 + 99 * (WEIGHT_URGENCY * urgency + WEIGHT_SIZE * size);
  return Math.min(100, Math.max(1, Math.round(score)));
}

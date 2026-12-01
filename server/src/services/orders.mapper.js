// Translates between the API shape and the Prisma model.
// Prisma's client uses enum *names* (PENDING); the API and DB use the mapped strings ("Pending").
import { computePriorityScore } from './priority.service.js';

export const STATUS_TO_API = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};
export const API_STATUSES = Object.values(STATUS_TO_API);
export const STATUS_FROM_API = Object.fromEntries(Object.entries(STATUS_TO_API).map(([k, v]) => [v, k]));

/** "2026-12-31" -> Date at UTC midnight (the column is DATE, so time is irrelevant). */
export const dateFromApi = (isoDate) => new Date(`${isoDate}T00:00:00Z`);

export function toOrderDTO(order, now = new Date()) {
  const status = STATUS_TO_API[order.status];
  return {
    id: order.id,
    productName: order.productName,
    quantity: order.quantity,
    status,
    dueDate: order.dueDate.toISOString().slice(0, 10),
    priorityScore: computePriorityScore({ quantity: order.quantity, dueDate: order.dueDate, status }, now),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

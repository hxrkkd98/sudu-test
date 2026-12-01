// Business logic for production orders. Talks to the database only through Prisma.
import { prisma } from '../lib/prisma.js';
import { notFound } from '../utils/httpError.js';
import { STATUS_FROM_API, STATUS_TO_API, dateFromApi, toOrderDTO } from './orders.mapper.js';

export async function listOrders({ status, page, limit, sort, order }) {
  const where = status ? { status: STATUS_FROM_API[status] } : {};

  const [rows, total] = await prisma.$transaction([
    prisma.productionOrder.findMany({
      where,
      // Secondary sort on id keeps pagination stable when sort values tie.
      orderBy: [{ [sort]: order }, { id: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.productionOrder.count({ where }),
  ]);

  const now = new Date();
  return { orders: rows.map((o) => toOrderDTO(o, now)), total, page, limit };
}

export async function getSummary() {
  const groups = await prisma.productionOrder.groupBy({ by: ['status'], _count: { _all: true } });
  const counts = Object.fromEntries(Object.values(STATUS_TO_API).map((s) => [s, 0]));
  for (const g of groups) counts[STATUS_TO_API[g.status]] = g._count._all;
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), byStatus: counts };
}

export async function createOrder({ productName, quantity, dueDate }) {
  const created = await prisma.productionOrder.create({
    data: { productName, quantity, dueDate: dateFromApi(dueDate) },
  });
  return toOrderDTO(created);
}

export async function updateOrderStatus(id, status) {
  const existing = await prisma.productionOrder.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw notFound(`Order ${id} not found`);

  const updated = await prisma.productionOrder.update({
    where: { id },
    data: { status: STATUS_FROM_API[status] },
  });
  return toOrderDTO(updated);
}

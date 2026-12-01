// HTTP layer for orders: reads validated input, calls the service, shapes the response.
// Express 5 forwards rejected promises to the error handler, so no try/catch is needed.
import * as ordersService from '../services/orders.service.js';

export async function list(req, res) {
  const { orders, total, page, limit } = await ordersService.listOrders(req.validated.query);
  res.set({ 'X-Total-Count': String(total), 'X-Page': String(page), 'X-Limit': String(limit) });
  res.json(orders);
}

export async function summary(req, res) {
  res.json(await ordersService.getSummary());
}

export async function create(req, res) {
  const order = await ordersService.createOrder(req.validated.body);
  res.status(201).location(`/api/orders/${order.id}`).json(order);
}

export async function updateStatus(req, res) {
  const order = await ordersService.updateOrderStatus(req.validated.params.id, req.validated.body.status);
  res.json(order);
}

<script setup>
import { storeToRefs } from 'pinia';
import { NEXT_STATUS, useOrdersStore } from '../stores/orders.js';
import { daysUntil, formatDate, formatQuantity, relativeDue } from '../utils/format.js';
import StatusBadge from './StatusBadge.vue';
import PriorityIndicator from './PriorityIndicator.vue';

const store = useOrdersStore();
const { visibleOrders, loading } = storeToRefs(store);

const isOverdue = (o) => o.status !== 'Completed' && daysUntil(o.dueDate) < 0;
</script>

<template>
  <div class="table-wrap" :aria-busy="loading">
    <table class="orders-table">
      <caption class="visually-hidden">Production orders</caption>
      <thead>
        <tr>
          <th scope="col">Order ID</th>
          <th scope="col">Product</th>
          <th scope="col" class="num">Quantity</th>
          <th scope="col">Status</th>
          <th scope="col">Due date</th>
          <th scope="col">Priority</th>
          <th scope="col"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in visibleOrders" :key="order.id" data-testid="order-row">
          <td data-label="Order ID" class="mono">#{{ order.id }}</td>
          <td data-label="Product" class="product">{{ order.productName }}</td>
          <td data-label="Quantity" class="num">{{ formatQuantity(order.quantity) }}</td>
          <td data-label="Status"><StatusBadge :status="order.status" /></td>
          <td data-label="Due date">
            <span class="due">
              <time :datetime="order.dueDate">{{ formatDate(order.dueDate) }}</time>
              <small class="due-hint" :class="{ 'due-hint--late': isOverdue(order) }">
                {{ order.status === 'Completed' ? 'Done' : relativeDue(order.dueDate) }}
              </small>
            </span>
          </td>
          <td data-label="Priority"><PriorityIndicator :score="order.priorityScore" /></td>
          <td class="actions">
            <button
              v-if="order.status === 'In Progress'"
              type="button"
              class="btn btn--ghost btn--sm"
              :disabled="store.isUpdating(order.id)"
              :aria-label="`Pause order ${order.id}, ${order.productName}, back to Pending`"
              @click="store.updateStatus(order, 'Pending')"
            >
              Pause
            </button>
            <button
              type="button"
              class="btn btn--sm"
              :class="order.status === 'Completed' ? 'btn--ghost' : 'btn--primary'"
              :disabled="store.isUpdating(order.id)"
              :aria-label="`${NEXT_STATUS[order.status].label} order ${order.id}, ${order.productName}: set status to ${NEXT_STATUS[order.status].to}`"
              @click="store.updateStatus(order, NEXT_STATUS[order.status].to)"
            >
              {{ NEXT_STATUS[order.status].label }}
            </button>
          </td>
        </tr>
        <tr v-if="!loading && visibleOrders.length === 0">
          <td colspan="7" class="empty">No orders match this view.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

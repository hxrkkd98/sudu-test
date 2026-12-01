import { defineStore } from 'pinia';
import { api } from '../api/http.js';

export const STATUSES = ['Pending', 'In Progress', 'Completed'];

/** The one-click "advance" action for each status. */
export const NEXT_STATUS = {
  Pending: { to: 'In Progress', label: 'Start' },
  'In Progress': { to: 'Completed', label: 'Complete' },
  Completed: { to: 'Pending', label: 'Reopen' },
};

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    items: [],
    total: 0,
    page: 1,
    limit: 20,
    statusFilter: '', // '' = all
    sort: 'dueDate', // 'dueDate' | 'createdAt' (server) | 'priority' (client-side, current page)
    summary: { total: 0, byStatus: { Pending: 0, 'In Progress': 0, Completed: 0 } },
    loading: false,
    error: null,
    updatingIds: [], // rows with a status change in flight
  }),

  getters: {
    totalPages: (s) => Math.max(1, Math.ceil(s.total / s.limit)),
    visibleOrders: (s) => {
      if (s.sort !== 'priority') return s.items;
      return [...s.items].sort((a, b) => (b.priorityScore ?? -1) - (a.priorityScore ?? -1));
    },
    isUpdating: (s) => (id) => s.updatingIds.includes(id),
  },

  actions: {
    async fetchOrders() {
      this.loading = true;
      this.error = null;
      try {
        const serverSort = this.sort === 'createdAt' ? { sort: 'createdAt', order: 'desc' } : { sort: 'dueDate', order: 'asc' };
        const { data, headers } = await api.get('/orders', {
          status: this.statusFilter,
          page: this.page,
          limit: this.limit,
          ...serverSort,
        });
        this.items = data;
        this.total = Number(headers.get('X-Total-Count') ?? data.length);
        // If a filter change left us past the last page, step back.
        if (this.page > this.totalPages) {
          this.page = this.totalPages;
          if (this.total > 0) return this.fetchOrders();
        }
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false;
      }
    },

    async fetchSummary() {
      try {
        const { data } = await api.get('/orders/summary');
        this.summary = data;
      } catch {
        /* non-critical: keep the previous numbers */
      }
    },

    refreshAll() {
      return Promise.all([this.fetchOrders(), this.fetchSummary()]);
    },

    setFilter(status) {
      this.statusFilter = status;
      this.page = 1;
      return this.fetchOrders();
    },

    setSort(sort) {
      this.sort = sort;
      this.page = 1;
      return this.fetchOrders();
    },

    goToPage(page) {
      this.page = Math.min(Math.max(1, page), this.totalPages);
      return this.fetchOrders();
    },

    /** Creates an order. Throws ApiError (with field details) so the form can show them. */
    async createOrder(payload) {
      const { data } = await api.post('/orders', payload);
      await this.refreshAll();
      return data;
    },

    /** Optimistic status change: update the row immediately, roll back if the API rejects it. */
    async updateStatus(order, status) {
      const index = this.items.findIndex((o) => o.id === order.id);
      if (index === -1 || this.isUpdating(order.id)) return;

      const previous = { ...this.items[index] };
      // Completed orders have no priority; mirror that immediately (server copy replaces it below).
      this.items[index] = { ...previous, status, ...(status === 'Completed' ? { priorityScore: null } : {}) };
      this.updatingIds.push(order.id);
      this.error = null;

      try {
        const { data } = await api.patch(`/orders/${order.id}`, { status });
        const i = this.items.findIndex((o) => o.id === order.id);
        if (i !== -1) this.items[i] = data; // server copy includes the new priority score
        this.fetchSummary();
        if (this.statusFilter && this.statusFilter !== status) this.fetchOrders(); // row left the filter
      } catch (err) {
        const i = this.items.findIndex((o) => o.id === order.id);
        if (i !== -1) this.items[i] = previous;
        this.error = `Could not update order #${order.id}: ${err.message}`;
      } finally {
        this.updatingIds = this.updatingIds.filter((id) => id !== order.id);
      }
    },
  },
});

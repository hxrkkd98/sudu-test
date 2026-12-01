<script setup>
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useOrdersStore } from '../stores/orders.js';
import SummaryCards from '../components/SummaryCards.vue';
import OrderForm from '../components/OrderForm.vue';
import OrderTable from '../components/OrderTable.vue';

const store = useOrdersStore();
const { page, totalPages, total, loading, error, sort } = storeToRefs(store);

onMounted(() => store.refreshAll());
</script>

<template>
  <div class="dashboard">
    <SummaryCards />

    <div class="dashboard__grid">
      <OrderForm />

      <section class="card orders-panel" aria-labelledby="orders-title">
        <div class="orders-panel__toolbar">
          <h2 id="orders-title" class="card__title">Order queue</h2>
          <div class="toolbar-controls">
            <label for="sort" class="muted">Sort by</label>
            <select id="sort" :value="sort" @change="store.setSort($event.target.value)">
              <option value="dueDate">Due date (soonest first)</option>
              <option value="priority">Priority (highest first, this page)</option>
              <option value="createdAt">Newest first</option>
            </select>
            <button type="button" class="btn btn--ghost btn--sm" :disabled="loading" aria-label="Reload orders" @click="store.refreshAll()">
              Refresh
            </button>
          </div>
        </div>

        <p v-if="error" class="form-message form-message--error" role="alert">
          {{ error }}
          <button type="button" class="link-button" @click="store.fetchOrders()">Try again</button>
        </p>
        <p v-if="loading && total === 0" class="muted" role="status">Loading orders…</p>

        <OrderTable />

        <nav v-if="totalPages > 1" class="pager" aria-label="Order pages">
          <button type="button" class="btn btn--ghost btn--sm" :disabled="page <= 1 || loading" @click="store.goToPage(page - 1)">
            Previous
          </button>
          <span aria-live="polite">Page {{ page }} of {{ totalPages }} · {{ total }} orders</span>
          <button type="button" class="btn btn--ghost btn--sm" :disabled="page >= totalPages || loading" @click="store.goToPage(page + 1)">
            Next
          </button>
        </nav>
      </section>
    </div>
  </div>
</template>

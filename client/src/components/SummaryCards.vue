<script setup>
import { storeToRefs } from 'pinia';
import { STATUSES, useOrdersStore } from '../stores/orders.js';

const store = useOrdersStore();
const { summary, statusFilter } = storeToRefs(store);

const tiles = [{ key: '', label: 'All orders' }, ...STATUSES.map((s) => ({ key: s, label: s }))];
const count = (key) => (key ? summary.value.byStatus[key] : summary.value.total) ?? 0;
</script>

<template>
  <section aria-label="Orders by status" class="summary">
    <button
      v-for="tile in tiles"
      :key="tile.key || 'all'"
      type="button"
      class="summary__tile"
      :class="{ 'summary__tile--active': statusFilter === tile.key }"
      :aria-pressed="statusFilter === tile.key"
      :aria-label="`Show ${tile.label.toLowerCase()}: ${count(tile.key)}`"
      @click="store.setFilter(tile.key)"
    >
      <span class="summary__count">{{ count(tile.key) }}</span>
      <span class="summary__label">{{ tile.label }}</span>
    </button>
  </section>
</template>

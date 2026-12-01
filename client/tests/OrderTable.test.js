import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import OrderTable from '../src/components/OrderTable.vue';
import { useOrdersStore } from '../src/stores/orders.js';

const order = (overrides) => ({
  id: 1,
  productName: 'Widget',
  quantity: 10,
  status: 'Pending',
  dueDate: '2030-01-15',
  priorityScore: 40,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('OrderTable', () => {
  let pinia;
  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
  });

  it('renders one row per order from store state', () => {
    const store = useOrdersStore();
    store.items = [
      order({ id: 7, productName: 'Hydraulic Valve HV-80', quantity: 12500, status: 'In Progress', priorityScore: 88 }),
      order({ id: 8, productName: 'Copper Busbar', status: 'Completed', priorityScore: null }),
    ];

    const wrapper = mount(OrderTable, { global: { plugins: [pinia] } });
    const rows = wrapper.findAll('[data-testid="order-row"]');

    expect(rows).toHaveLength(2);
    expect(rows[0].text()).toContain('#7');
    expect(rows[0].text()).toContain('Hydraulic Valve HV-80');
    expect(rows[0].text()).toContain((12500).toLocaleString());
    expect(rows[0].text()).toContain('In Progress');
    expect(rows[0].text()).toContain('88');
    expect(rows[1].text()).toContain('Completed');
  });

  it('labels the action button with the next status for screen readers', () => {
    const store = useOrdersStore();
    store.items = [order({ id: 3, status: 'Pending' })];

    const wrapper = mount(OrderTable, { global: { plugins: [pinia] } });
    const button = wrapper.get('button');

    expect(button.text()).toBe('Start');
    expect(button.attributes('aria-label')).toContain('set status to In Progress');
  });

  it('shows an empty state when there are no orders', () => {
    const wrapper = mount(OrderTable, { global: { plugins: [pinia] } });
    expect(wrapper.text()).toContain('No orders match this view.');
  });
});

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import AppLayout from '../src/layouts/AppLayout.vue';
import { useAuthStore } from '../src/stores/auth.js';

// jsdom has no matchMedia: emulate a viewport that is either desktop (≥1024px) or not.
function stubViewport(isDesktop) {
  window.matchMedia = (query) => ({
    matches: query.includes('min-width: 1024px') ? isDesktop : false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  });
}

async function mountLayout() {
  const pinia = createPinia();
  setActivePinia(pinia);
  useAuthStore().user = { id: 1, email: 'demo@sudu.ai', name: 'Demo Floor Manager' };

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: AppLayout,
        children: [{ path: '', name: 'dashboard', component: { template: '<p>page body</p>' }, meta: { title: 'Production orders' } }],
      },
      { path: '/login', name: 'login', component: { template: '<p>login</p>' } },
    ],
  });
  router.push('/');
  await router.isReady();

  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [pinia, router] }, attachTo: document.body });
  await flushPromises();
  return wrapper;
}

describe('AppLayout', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders topbar title, user, sidebar nav and the routed page', async () => {
    stubViewport(true);
    const wrapper = await mountLayout();

    expect(wrapper.get('h1').text()).toBe('Production orders');
    expect(wrapper.text()).toContain('Demo Floor Manager');
    expect(wrapper.get('#app-sidebar a').text()).toContain('Production orders');
    expect(wrapper.get('main#main').text()).toContain('page body');
  });

  it('desktop: toggle collapses the sidebar to a rail and remembers it', async () => {
    stubViewport(true);
    const wrapper = await mountLayout();
    const toggle = wrapper.get('[aria-controls="app-sidebar"]');

    expect(toggle.attributes('aria-label')).toBe('Collapse sidebar');
    await toggle.trigger('click');

    expect(wrapper.get('#app-sidebar').classes()).toContain('sidebar--collapsed');
    expect(toggle.attributes('aria-label')).toBe('Expand sidebar');
    expect(localStorage.getItem('sudu.sidebarCollapsed')).toBe('true');
  });

  it('mobile: toggle opens the drawer; backdrop and Escape close it', async () => {
    stubViewport(false);
    const wrapper = await mountLayout();
    const sidebar = () => wrapper.get('#app-sidebar');

    expect(sidebar().classes()).toContain('sidebar--drawer');
    expect(sidebar().attributes('inert')).toBeDefined(); // closed drawer is not focusable

    await wrapper.get('[aria-label="Open navigation"]').trigger('click');
    expect(sidebar().classes()).toContain('sidebar--open');
    expect(sidebar().attributes('inert')).toBeUndefined();

    await wrapper.get('.layout__backdrop').trigger('click');
    expect(sidebar().classes()).not.toContain('sidebar--open');

    await wrapper.get('[aria-label="Open navigation"]').trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(sidebar().classes()).not.toContain('sidebar--open');
  });
});

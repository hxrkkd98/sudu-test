import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';
import AppLayout from '../layouts/AppLayout.vue';
import DashboardView from '../views/DashboardView.vue';
import LoginView from '../views/LoginView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // Signed-in pages render inside AppLayout (sidebar + topbar). `meta.title` is shown in the topbar.
    // Child routes inherit `requiresAuth` from the parent. Add new pages here + in layouts/navigation.js.
    {
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [{ path: '', name: 'dashboard', component: DashboardView, meta: { title: 'Production orders' } }],
    },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.restore(); // runs once: re-hydrates the session from the stored token / refresh cookie

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} };
  }
  if (to.name === 'login' && auth.isAuthenticated) return { name: 'dashboard' };
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · SuDu AI` : 'SuDu AI · Production Orders';
});

export default router;

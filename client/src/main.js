import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router/index.js';
import { configureHttp } from './api/http.js';
import { useAuthStore } from './stores/auth.js';
import { useUiStore } from './stores/ui.js';
import './assets/main.css';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);

// Connect the HTTP client to the stores (kept separate to avoid circular imports).
const auth = useAuthStore(pinia);
const ui = useUiStore(pinia);
configureHttp({
  getToken: () => auth.accessToken,
  refresh: () => auth.refresh(),
  onUnauthorized: () => {
    auth.clearSession();
    if (router.currentRoute.value.meta.requiresAuth) router.push({ name: 'login' });
  },
  onSlowChange: (slow) => {
    ui.serverSlow = slow;
  },
});

app.use(router);
app.mount('#app');

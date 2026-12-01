import { defineStore } from 'pinia';
import { api } from '../api/http.js';

// The access token is kept in memory and mirrored to sessionStorage so a page reload in the
// same tab stays signed in. The long-lived refresh token is an HttpOnly cookie the JS never sees.
const TOKEN_KEY = 'sudu.accessToken';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    accessToken: sessionStorage.getItem(TOKEN_KEY),
    restored: false,
  }),

  getters: {
    isAuthenticated: (s) => Boolean(s.user && s.accessToken),
  },

  actions: {
    setSession({ user, accessToken }) {
      this.user = user;
      this.accessToken = accessToken;
      sessionStorage.setItem(TOKEN_KEY, accessToken);
    },

    clearSession() {
      this.user = null;
      this.accessToken = null;
      sessionStorage.removeItem(TOKEN_KEY);
    },

    async login(email, password) {
      const { data } = await api.post('/auth/login', { email, password }, { skipAuthRefresh: true });
      this.setSession(data);
    },

    async register(email, password, name) {
      const { data } = await api.post('/auth/register', { email, password, name: name || undefined }, { skipAuthRefresh: true });
      this.setSession(data);
    },

    /** Exchanges the refresh cookie for a new access token. Returns true on success. */
    async refresh() {
      try {
        const { data } = await api.post('/auth/refresh', undefined, { skipAuthRefresh: true });
        this.setSession(data);
        return true;
      } catch {
        this.clearSession();
        return false;
      }
    },

    /** Called once on app start: re-hydrates the user from a stored token or the refresh cookie. */
    async restore() {
      if (this.restored) return;
      this.restored = true;
      if (this.accessToken) {
        try {
          const { data } = await api.get('/auth/me');
          this.user = data.user;
          return;
        } catch {
          /* token expired and refresh failed; fall through */
        }
      }
      await this.refresh();
    },

    async logout() {
      try {
        await api.post('/auth/logout', undefined, { skipAuthRefresh: true });
      } finally {
        this.clearSession();
      }
    },
  },
});

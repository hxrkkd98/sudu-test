import { defineStore } from 'pinia';

const COLLAPSED_KEY = 'sudu.sidebarCollapsed';

// App-wide UI state that isn't owned by a domain store.
export const useUiStore = defineStore('ui', {
  state: () => ({
    serverSlow: false, // true while any request has been pending > 2.5s (Render cold start)
    sidebarCollapsed: localStorage.getItem(COLLAPSED_KEY) === 'true', // desktop: icon-only rail
    mobileNavOpen: false, // tablet/phone: off-canvas drawer
  }),

  actions: {
    toggleSidebarCollapsed() {
      this.sidebarCollapsed = !this.sidebarCollapsed;
      localStorage.setItem(COLLAPSED_KEY, String(this.sidebarCollapsed));
    },
    openMobileNav() {
      this.mobileNavOpen = true;
    },
    closeMobileNav() {
      this.mobileNavOpen = false;
    },
  },
});

<script setup>
// Shell for every signed-in page: sidebar + topbar + routed content.
// Desktop (≥1024px): sidebar is always shown and collapses to an icon rail (remembered).
// Below 1024px: sidebar is an off-canvas drawer (backdrop, Esc to close, closes on navigation).
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { storeToRefs } from 'pinia';
import AppSidebar from '../components/layout/AppSidebar.vue';
import AppTopbar from '../components/layout/AppTopbar.vue';
import { useUiStore } from '../stores/ui.js';
import { useMediaQuery } from '../composables/useMediaQuery.js';

const DESKTOP_QUERY = '(min-width: 1024px)';

const ui = useUiStore();
const { sidebarCollapsed, mobileNavOpen } = storeToRefs(ui);
const isDesktop = useMediaQuery(DESKTOP_QUERY);
const route = useRoute();

const title = computed(() => route.meta.title ?? '');

function toggleNav() {
  if (isDesktop.value) ui.toggleSidebarCollapsed();
  else ui.openMobileNav();
}

// Drawer housekeeping: close on navigation / resize to desktop, lock page scroll while open.
watch(() => route.fullPath, () => ui.closeMobileNav());
watch(isDesktop, (desktop) => desktop && ui.closeMobileNav());
watch(mobileNavOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : '';
});

const onKey = (e) => {
  if (e.key === 'Escape' && mobileNavOpen.value) {
    ui.closeMobileNav();
    document.querySelector('[aria-controls="app-sidebar"]')?.focus();
  }
};
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
});
</script>

<template>
  <div class="layout">
    <AppSidebar :is-desktop="isDesktop" :collapsed="sidebarCollapsed" :open="mobileNavOpen" @close="ui.closeMobileNav()" />

    <Transition name="fade">
      <div v-if="!isDesktop && mobileNavOpen" class="layout__backdrop" aria-hidden="true" @click="ui.closeMobileNav()"></div>
    </Transition>

    <div class="layout__main">
      <AppTopbar
        :title="title"
        :is-desktop="isDesktop"
        :collapsed="sidebarCollapsed"
        :mobile-nav-open="mobileNavOpen"
        @toggle-nav="toggleNav"
      />
      <main id="main" class="layout__content" tabindex="-1">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout { display: flex; min-height: 100vh; min-height: 100dvh; }
.layout__main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.layout__content { flex: 1; padding: clamp(1rem, 2.5vw, 1.75rem); outline: none; }
.layout__backdrop { position: fixed; inset: 0; background: rgb(15 23 42 / 45%); z-index: 35; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .fade-enter-active, .fade-leave-active { transition: none; }
}
</style>

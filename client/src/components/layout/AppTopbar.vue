<script setup>
import AppIcon from '../AppIcon.vue';
import UserMenu from './UserMenu.vue';

// One toggle button: collapses the rail on desktop, opens the drawer on mobile/tablet.
defineProps({
  title: { type: String, default: '' },
  isDesktop: { type: Boolean, required: true },
  collapsed: { type: Boolean, default: false },
  mobileNavOpen: { type: Boolean, default: false },
});
const emit = defineEmits(['toggle-nav']);
</script>

<template>
  <header class="topbar">
    <button
      type="button"
      class="icon-btn"
      aria-controls="app-sidebar"
      :aria-expanded="isDesktop ? !collapsed : mobileNavOpen"
      :aria-label="isDesktop ? (collapsed ? 'Expand sidebar' : 'Collapse sidebar') : 'Open navigation'"
      @click="emit('toggle-nav')"
    >
      <AppIcon :name="isDesktop ? (collapsed ? 'expand' : 'collapse') : 'menu'" />
    </button>

    <h1 class="topbar__title">{{ title }}</h1>

    <div class="topbar__actions">
      <slot name="actions" />
      <UserMenu />
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 64px;
  padding: 0.5rem clamp(0.75rem, 2.5vw, 1.75rem);
  background: rgb(255 255 255 / 92%);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid var(--border);
}
.topbar__title {
  font-size: 1.15rem;
  font-weight: 700;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.topbar__actions { margin-left: auto; display: flex; align-items: center; gap: 0.5rem; }
</style>

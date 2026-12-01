<script setup>
import { nextTick, ref, watch } from 'vue';
import AppIcon from '../AppIcon.vue';
import { NAV_SECTIONS } from '../../layouts/navigation.js';

// Desktop: always visible, `collapsed` shrinks it to an icon rail.
// Mobile/tablet: off-canvas drawer controlled by `open`.
const props = defineProps({
  isDesktop: { type: Boolean, required: true },
  collapsed: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
});
const emit = defineEmits(['close']);

const closeButton = ref(null);

// Move focus into the drawer when it opens (keyboard / screen-reader users).
watch(
  () => props.open,
  async (open) => {
    if (open && !props.isDesktop) {
      await nextTick();
      closeButton.value?.focus();
    }
  },
);
</script>

<template>
  <aside
    id="app-sidebar"
    class="sidebar"
    :class="{
      'sidebar--collapsed': isDesktop && collapsed,
      'sidebar--drawer': !isDesktop,
      'sidebar--open': !isDesktop && open,
    }"
    :aria-label="'Main navigation'"
    :inert="!isDesktop && !open ? true : undefined"
  >
    <div class="sidebar__brand">
      <img src="/favicon.svg" alt="" width="30" height="30" />
      <span class="sidebar__brand-text"><strong>SuDu AI</strong><small>Production ERP</small></span>
      <button
        v-if="!isDesktop"
        ref="closeButton"
        type="button"
        class="icon-btn sidebar__close"
        aria-label="Close navigation"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </div>

    <nav class="sidebar__nav">
      <div v-for="section in NAV_SECTIONS" :key="section.label" class="sidebar__section">
        <p class="sidebar__section-label">{{ section.label }}</p>
        <ul role="list">
          <li v-for="item in section.items" :key="item.label">
            <RouterLink
              v-if="item.to"
              :to="item.to"
              class="sidebar__link"
              active-class="sidebar__link--active"
              :title="collapsed && isDesktop ? item.label : undefined"
              @click="!isDesktop && emit('close')"
            >
              <AppIcon :name="item.icon" />
              <span class="sidebar__label">{{ item.label }}</span>
            </RouterLink>
            <span
              v-else
              class="sidebar__link sidebar__link--disabled"
              aria-disabled="true"
              :title="`${item.label} (coming soon)`"
            >
              <AppIcon :name="item.icon" />
              <span class="sidebar__label">{{ item.label }}</span>
              <span class="sidebar__soon">Soon</span>
            </span>
          </li>
        </ul>
      </div>
    </nav>

    <p class="sidebar__footer"><span class="sidebar__label">v1.0 · Prototype</span></p>
  </aside>
</template>

<style scoped>
.sidebar {
  --sidebar-width: 248px;
  --rail-width: 72px;
  width: var(--sidebar-width);
  flex: none;
  display: flex;
  flex-direction: column;
  background: #0f172a;
  color: #cbd5e1;
  height: 100vh;
  height: 100dvh;
  position: sticky;
  top: 0;
  overflow: hidden auto;
  transition: width 0.2s ease, transform 0.25s ease;
  z-index: 40;
}

/* Desktop collapsed: icon rail */
.sidebar--collapsed { width: var(--rail-width); }
.sidebar--collapsed .sidebar__label,
.sidebar--collapsed .sidebar__brand-text,
.sidebar--collapsed .sidebar__soon { display: none; }
.sidebar--collapsed .sidebar__section-label { visibility: hidden; height: 0; margin: 0.25rem 0; }
.sidebar--collapsed .sidebar__link,
.sidebar--collapsed .sidebar__brand { justify-content: center; padding-inline: 0; }

/* Mobile/tablet: off-canvas drawer */
.sidebar--drawer {
  position: fixed;
  inset: 0 auto 0 0;
  width: min(var(--sidebar-width), 85vw);
  transform: translateX(-100%);
  box-shadow: none;
}
.sidebar--open { transform: translateX(0); box-shadow: 0 0 40px rgb(0 0 0 / 35%); }

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 1rem 1.1rem;
  min-height: 64px;
  border-bottom: 1px solid rgb(255 255 255 / 8%);
}
.sidebar__brand-text { display: grid; line-height: 1.15; color: #fff; white-space: nowrap; }
.sidebar__brand-text small { color: #94a3b8; font-size: 0.75rem; }
.sidebar__close { margin-left: auto; color: #cbd5e1; }
.sidebar__close:hover { background: rgb(255 255 255 / 8%); }

.sidebar__nav { flex: 1; padding: 0.75rem 0.6rem; }
.sidebar__section + .sidebar__section { margin-top: 1rem; }
.sidebar__section-label {
  margin: 0.25rem 0.6rem 0.4rem;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  white-space: nowrap;
}
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.15rem; }

.sidebar__link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 44px;
  padding: 0.55rem 0.7rem;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
  font-weight: 500;
}
a.sidebar__link:hover { background: rgb(255 255 255 / 7%); color: #fff; }
.sidebar__link--active { background: #1d4ed8; color: #fff; }
a.sidebar__link--active:hover { background: #1e40af; }
.sidebar__link--disabled { opacity: 0.5; cursor: not-allowed; }
.sidebar__soon {
  margin-left: auto;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  background: rgb(255 255 255 / 10%);
}

.sidebar__footer { margin: 0; padding: 0.9rem 1.2rem; font-size: 0.75rem; color: #64748b; border-top: 1px solid rgb(255 255 255 / 8%); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .sidebar { transition: none; }
}
</style>

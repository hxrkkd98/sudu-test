<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '../AppIcon.vue';
import { useAuthStore } from '../../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();

const open = ref(false);
const root = ref(null);
const trigger = ref(null);

const displayName = computed(() => auth.user?.name || auth.user?.email || '');
const initials = computed(() =>
  displayName.value
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join(''),
);

function close({ restoreFocus = false } = {}) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus();
}

// Close on outside click / Escape.
const onDocClick = (e) => {
  if (open.value && !root.value?.contains(e.target)) close();
};
const onKey = (e) => {
  if (open.value && e.key === 'Escape') close({ restoreFocus: true });
};
onMounted(() => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKey);
});

async function logout() {
  close();
  await auth.logout();
  router.push({ name: 'login' });
}
</script>

<template>
  <div ref="root" class="user-menu">
    <button
      ref="trigger"
      type="button"
      class="user-menu__trigger"
      aria-haspopup="true"
      :aria-expanded="open"
      aria-controls="user-menu-panel"
      @click="open = !open"
    >
      <span class="avatar" aria-hidden="true">{{ initials }}</span>
      <span class="user-menu__name">{{ displayName }}</span>
      <AppIcon name="chevronDown" :size="16" />
      <span class="visually-hidden">Account menu</span>
    </button>

    <div v-show="open" id="user-menu-panel" class="user-menu__panel">
      <div class="user-menu__who">
        <strong>{{ auth.user?.name || 'Signed in' }}</strong>
        <span class="muted">{{ auth.user?.email }}</span>
      </div>
      <button type="button" class="user-menu__item" @click="logout">
        <AppIcon name="logout" :size="18" /> Sign out
      </button>
    </div>
  </div>
</template>

<style scoped>
.user-menu { position: relative; }
.user-menu__trigger {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.25rem 0.5rem 0.25rem 0.25rem;
  border: 1px solid transparent;
  border-radius: 999px;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.user-menu__trigger:hover { background: #f1f4f9; }
.avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #dbe5ff;
  color: #1d4ed8;
  font-weight: 700;
  font-size: 0.85rem;
}
.user-menu__name { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
@media (max-width: 640px) { .user-menu__name { display: none; } }

.user-menu__panel {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  min-width: 230px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: 0 10px 30px rgb(16 24 40 / 14%);
  padding: 0.4rem;
  z-index: 50;
}
.user-menu__who { display: grid; padding: 0.6rem 0.7rem; border-bottom: 1px solid var(--border); margin-bottom: 0.3rem; font-size: 0.9rem; overflow-wrap: anywhere; }
.user-menu__item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  min-height: 40px;
  padding: 0.5rem 0.7rem;
  border: 0;
  border-radius: 6px;
  background: none;
  font: inherit;
  color: var(--danger);
  cursor: pointer;
  text-align: left;
}
.user-menu__item:hover { background: var(--danger-bg); }
</style>

<script setup>
import ServerStatusBanner from './components/ServerStatusBanner.vue';
</script>

<template>
  <a class="skip-link" href="#main">Skip to main content</a>
  <ServerStatusBanner />
  <!-- Signed-in routes render AppLayout (sidebar + topbar); /login renders on its own. -->
  <RouterView />
</template>

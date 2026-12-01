<script setup>
import { useUiStore } from '../stores/ui.js';

const ui = useUiStore();
</script>

<template>
  <div v-if="ui.serverSlow" class="banner" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
    Waking up the server… On free hosting the first request after a quiet period can take up to a minute.
  </div>
</template>

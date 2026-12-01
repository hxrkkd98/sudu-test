<script setup>
import { computed } from 'vue';
import { priorityLevel } from '../utils/format.js';

const props = defineProps({ score: { type: Number, default: null } });
const level = computed(() => priorityLevel(props.score));
</script>

<template>
  <span v-if="level" class="priority" :class="`priority--${level.toLowerCase()}`" :title="`Priority ${score} of 100 (${level})`">
    <span class="priority__bar" aria-hidden="true"><span :style="{ width: `${score}%` }"></span></span>
    <span class="priority__score">{{ score }}</span>
    <span class="visually-hidden">out of 100, {{ level }} priority</span>
  </span>
  <span v-else class="muted" title="Completed orders have no priority">—<span class="visually-hidden">No priority</span></span>
</template>

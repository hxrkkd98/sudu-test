<script setup>
defineProps({ status: { type: String, required: true } });

const classes = { Pending: 'badge--pending', 'In Progress': 'badge--progress', Completed: 'badge--done' };
</script>

<template>
  <span class="badge" :class="classes[status]">
    <span class="badge__dot" aria-hidden="true"></span>{{ status }}
  </span>
</template>

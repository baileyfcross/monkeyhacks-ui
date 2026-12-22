<script setup lang="ts">
defineProps<{ eyebrow: string; title: string; description: string }>()
</script>

<template>
  <header class="panel page-header">
    <p class="eyebrow">{{ eyebrow }}</p>
    <h1>{{ title }}</h1>
    <p class="muted">{{ description }}</p>
  </header>
</template>

<style scoped>
.page-header {
  display: grid;
  gap: 0.45rem;
}
</style>

<script setup lang="ts">
defineProps<{ title: string; src: string }>()
</script>

<template>
  <iframe
    :title="title"
    :src="src"
    height="352"
    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    loading="lazy"
  ></iframe>
</template>

<style scoped>
iframe {
  display: block;
  width: 100%;
  border: 0;
  border-radius: 12px;
}
</style>

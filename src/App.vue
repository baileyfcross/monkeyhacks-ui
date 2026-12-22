<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MonitorFrame from '@/components/MonitorFrame.vue'
import { tints } from '@/scene/screens'

const route = useRoute()
const tint = computed(() => route.meta.tool && tints[route.meta.tool])
</script>

<template>
  <div :class="{ 'on-monitor': tint }" :style="tint && { '--accent': tint }">
    <RouterView />
    <footer class="muted">
      MonkeyHacks is a fan project. It isn't affiliated with Valve or Skinport.
    </footer>
    <!-- The key replays the power-on effect for each monitor. -->
    <MonitorFrame v-if="tint" :key="route.meta.tool" />
  </div>
</template>

<style scoped>
footer {
  padding: 0 1rem 1.5rem;
  font-size: 0.82rem;
  text-align: center;
}

.on-monitor {
  --bezel: clamp(14px, 2.4vw, 34px);
  --chin: 58px;
  --accent-hover: color-mix(in srgb, var(--accent) 80%, white);
  --accent-line: color-mix(in srgb, var(--accent) 55%, transparent);

  min-height: 100svh;
  padding: var(--bezel) var(--bezel) var(--chin);
  background: color-mix(in srgb, var(--accent) 5%, #080c11);
}

.on-monitor :deep(:is(h1, h2)) {
  font-family: 'Courier New', monospace;
  text-shadow: 0 0 14px color-mix(in srgb, var(--accent) 60%, transparent);
}

@media (max-width: 560px) {
  .on-monitor :deep(.page) {
    padding: 0.4rem 0.2rem;
  }

  .on-monitor :deep(.panel) {
    padding: 0.75rem;
  }
}

/* Keeps focused controls clear of the casing, and blends the scrollbar into it. */
:global(html:has(.on-monitor)) {
  scroll-padding: 50px 0 74px;
  scrollbar-color: #6f6857 #b9b09c;
}
</style>

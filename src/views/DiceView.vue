<script setup lang="ts">
import PageHeader from '@/components/PageHeader.vue'
import SiteRoller from '@/components/SiteRoller.vue'
</script>

<template>
  <main class="page">
    <PageHeader
      eyebrow="CS2 Utility"
      title="🎲 CS Site Roller"
      description="Roll both dice, read the call, and run the round without overthinking the entry."
    />
    <SiteRoller />
    <p class="panel muted">
      A, B and Mid all have the same chance. If you're curious, try to work out which totals route
      to each one.
    </p>
  </main>
</template>

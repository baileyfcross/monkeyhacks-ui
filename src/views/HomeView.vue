<script setup lang="ts">
import GameCard from '@/components/GameCard.vue'
import MissionControl from '@/components/MissionControl.vue'
import TopDeals from '@/components/TopDeals.vue'
import { games } from '@/data/games'
</script>

<template>
  <main>
    <MissionControl />

    <div class="page">
      <section class="panel tools" aria-labelledby="tools-title">
        <h2 id="tools-title">Tools and games</h2>
        <div class="grid">
          <GameCard v-for="game in games" :key="game.route" :game="game" />
        </div>
      </section>

      <TopDeals />
    </div>
  </main>
</template>

<style scoped>
.tools {
  display: grid;
  gap: 0.8rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
}

@media (max-width: 760px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

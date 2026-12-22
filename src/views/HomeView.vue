<script setup lang="ts">
import GameCard from '@/components/GameCard.vue'
import SiteRoller from '@/components/SiteRoller.vue'
import TopDeals from '@/components/TopDeals.vue'
import { games } from '@/data/games'
</script>

<template>
  <main class="page">
    <header class="panel hero">
      <div class="intro">
        <p class="eyebrow">MonkeyHacks</p>
        <h1>Quick CS2 tools for you and your stack</h1>
        <p class="muted">
          Can't agree on a site? Roll for it. Waiting on a queue? Play a duel or hunt for a cheap
          skin.
        </p>
        <div class="actions">
          <RouterLink to="/market" class="button button-primary">Find Skin Deals</RouterLink>
          <RouterLink to="/aim-duel" class="button">Play Aim Duel</RouterLink>
        </div>
      </div>
      <SiteRoller />
    </header>

    <section class="panel tools" aria-labelledby="tools-title">
      <h2 id="tools-title">Tools and games</h2>
      <div class="grid">
        <GameCard v-for="game in games" :key="game.route" :game="game" />
      </div>
    </section>

    <TopDeals />
  </main>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  align-items: center;
  gap: 1.5rem;
  padding: clamp(1rem, 3vw, 2rem);
}

.intro {
  display: grid;
  gap: 0.8rem;
}

h1 {
  font-size: clamp(1.9rem, 5vw, 3rem);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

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
  .hero,
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

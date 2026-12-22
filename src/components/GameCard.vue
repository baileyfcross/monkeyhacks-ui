<script setup lang="ts">
import type { GameInfo } from '@/data/games'

defineProps<{ game: GameInfo }>()
</script>

<template>
  <article class="inset game-card">
    <p class="label">{{ game.category }}</p>
    <h3>
      <span aria-hidden="true">{{ game.icon }}</span> {{ game.title }}
    </h3>
    <p class="muted">{{ game.description }}</p>
    <RouterLink :to="game.route" class="button button-primary">{{ game.buttonText }}</RouterLink>
  </article>
</template>

<style scoped>
.game-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 1rem;
  overflow: hidden;
  transition: border-color 140ms ease;
}

.game-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 46px;
  height: 3px;
  background: var(--accent);
}

.game-card:hover {
  border-color: var(--accent-line);
}

.button {
  margin-top: auto;
}
</style>

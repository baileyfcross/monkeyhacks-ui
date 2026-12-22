<script setup lang="ts">
import GameCard from '@/components/GameCard.vue'
import SpotifyEmbed from '@/components/SpotifyEmbed.vue'
import { games } from '@/data/games'

const notes = [
  { title: 'Maps', description: 'Built around quick match decisions.' },
  { title: 'Site Calls', description: 'Use dice rolls to pick A, B, or Mid.' },
  { title: 'Warmup', description: 'Small games and tools for downtime between queues.' },
]
</script>

<template>
  <main class="page">
    <header class="panel intro">
      <p class="eyebrow">CS2 Utility Hub</p>
      <h1>MonkeyHacks</h1>
      <p class="muted">Counter-Strike 2 tools, site rollers, and small match utilities.</p>
    </header>

    <section class="panel section" aria-labelledby="tools-title">
      <h2 id="tools-title">Featured Tools</h2>
      <div class="grid tools">
        <GameCard v-for="game in games" :key="game.route" :game="game" />
      </div>
    </section>

    <section class="panel section" aria-labelledby="notes-title">
      <h2 id="notes-title">Match Utility Notes</h2>
      <div class="grid notes">
        <article v-for="note in notes" :key="note.title" class="inset">
          <h3>{{ note.title }}</h3>
          <p class="muted">{{ note.description }}</p>
        </article>
      </div>
    </section>

    <section class="panel section" aria-labelledby="extras-title">
      <h2 id="extras-title">Extras</h2>
      <div class="grid music">
        <SpotifyEmbed
          title="Landmark Erick on Spotify"
          src="https://open.spotify.com/embed/artist/5JVDnNOK4mEKtNLGKyzZAv?utm_source=generator"
        />
        <SpotifyEmbed
          title="Arnie Woods on Spotify"
          src="https://open.spotify.com/embed/album/3PPcq5UsFcxywfhj5uM0u3?utm_source=generator&theme=0"
        />
      </div>
    </section>
  </main>
</template>

<style scoped>
.intro {
  display: grid;
  gap: 0.45rem;
  padding: clamp(1rem, 2.6vw, 1.5rem);
}

.section,
.grid {
  display: grid;
  gap: 0.8rem;
}

.tools,
.music {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.notes {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

@media (max-width: 760px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

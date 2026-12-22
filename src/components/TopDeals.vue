<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchSkins, formatPrice, skinUrl, type Skin } from '@/utils/skins'

const DEAL_COUNT = 4

const deals = ref<Skin[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    deals.value = (await fetchSkins(DEAL_COUNT)).items
  } catch (error) {
    // The home page works without this section, so it just stays hidden.
    console.error('Failed to load deals:', error)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section v-if="loading || deals.length" class="panel deals" aria-labelledby="deals-title">
    <div class="heading">
      <h2 id="deals-title">Top skin deals right now</h2>
      <RouterLink to="/market">See all deals</RouterLink>
    </div>
    <div class="grid" :aria-busy="loading">
      <template v-if="loading">
        <div v-for="index in DEAL_COUNT" :key="index" class="inset deal"></div>
      </template>
      <a
        v-for="deal in deals"
        :key="deal.id"
        :href="skinUrl(deal)"
        class="inset deal"
        target="_blank"
        rel="noopener"
      >
        <span class="discount">{{ Math.round((deal.discount ?? 0) * 100) }}% off</span>
        <span class="title">{{ deal.title }}</span>
        <span class="muted small">{{ deal.wear ?? deal.kind }}</span>
        <span class="price">
          {{ formatPrice(deal.price) }}
          <s v-if="deal.usual" class="muted small">{{ formatPrice(deal.usual) }}</s>
        </span>
      </a>
    </div>
  </section>
</template>

<style scoped>
.deals {
  display: grid;
  gap: 0.8rem;
}

.heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.4rem 1rem;
}

.heading a {
  color: var(--accent);
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.8rem;
}

.deal {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-height: 9.5rem;
  color: var(--text);
  text-decoration: none;
  transition: border-color 140ms ease;
}

a.deal:hover {
  border-color: var(--accent-line);
}

.discount {
  color: var(--good);
  font-weight: 700;
}

.title {
  font-weight: 700;
  overflow-wrap: anywhere;
}

.price {
  margin-top: auto;
  font-size: 1.1rem;
  font-weight: 700;
}

.small {
  font-size: 0.82rem;
  font-weight: 400;
}

@media (max-width: 760px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

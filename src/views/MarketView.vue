<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import type { SkinPrice, SkinPricesApiResponse } from '@/types/skinPrice'

const DISPLAY_LIMIT = 250
const LOAD_ERROR = 'Unable to load price data right now. Please try again shortly.'
const wears = ['Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred']
const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const loading = ref(true)
const errorMessage = ref('')
const notice = ref('')
const lastUpdated = ref('')
const items = ref<SkinPrice[]>([])

const searchQuery = ref('')
const selectedWear = ref('')
const selectedWeapon = ref('')
const maxPrice = ref<number | ''>('')

const weapons = computed(() =>
  [...new Set(items.value.flatMap((item) => item.weapon ?? []))].sort((a, b) => a.localeCompare(b)),
)

const filteredItems = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const limit = maxPrice.value

  return items.value.filter(
    (item) =>
      item.marketHashName.toLowerCase().includes(query) &&
      (!selectedWear.value || item.wear === selectedWear.value) &&
      (!selectedWeapon.value || item.weapon === selectedWeapon.value) &&
      (limit === '' || (item.lowestPrice !== null && item.lowestPrice <= limit)),
  )
})

const visibleItems = computed(() => filteredItems.value.slice(0, DISPLAY_LIMIT))

function formatDate(value: string): string {
  return new Date(value).toLocaleString()
}

async function loadPrices() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch('/api/prices')
    const payload = (await response.json()) as SkinPricesApiResponse

    if (!response.ok) {
      errorMessage.value = payload.error ?? LOAD_ERROR
      return
    }

    items.value = payload.items
    lastUpdated.value = payload.lastUpdated
    notice.value = payload.error ?? ''
  } catch (error) {
    console.error('Failed to load skin prices:', error)
    errorMessage.value = LOAD_ERROR
  } finally {
    loading.value = false
  }
}

onMounted(loadPrices)
</script>

<template>
  <main class="page">
    <PageHeader
      eyebrow="Read-Only Price Watch"
      title="CS2 Skin Price Watch"
      description="Track the lowest listed CS2 skin prices on Skinport. No buying, no selling, just quick price checks."
    />

    <section class="panel filters" aria-label="Filters">
      <label class="field">
        Search skin name
        <input v-model="searchQuery" type="search" placeholder="e.g. Redline" />
      </label>

      <label class="field">
        Wear
        <select v-model="selectedWear">
          <option value="">All</option>
          <option v-for="wear in wears" :key="wear">{{ wear }}</option>
        </select>
      </label>

      <label class="field">
        Weapon
        <select v-model="selectedWeapon">
          <option value="">All</option>
          <option v-for="weapon in weapons" :key="weapon">{{ weapon }}</option>
        </select>
      </label>

      <label class="field">
        Max price (USD)
        <input v-model="maxPrice" type="number" min="0" step="0.01" placeholder="Optional" />
      </label>
    </section>

    <section class="panel results" aria-labelledby="results-title">
      <div class="results-header">
        <h2 id="results-title">Price Results</h2>
        <p v-if="lastUpdated" class="muted small">Last sync: {{ formatDate(lastUpdated) }}</p>
      </div>

      <p v-if="notice" class="muted">{{ notice }}</p>

      <p v-if="loading" class="muted" role="status">Loading skin prices...</p>
      <div v-else-if="errorMessage" class="error" role="alert">
        <p>{{ errorMessage }}</p>
        <button type="button" class="button" @click="loadPrices">Try Again</button>
      </div>
      <p v-else-if="!filteredItems.length" class="muted">No skins matched your search.</p>

      <template v-else>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Skin</th>
                <th>Wear</th>
                <th>Lowest Price</th>
                <th>Quantity</th>
                <th>Source</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in visibleItems" :key="item.marketHashName">
                <td class="name">{{ item.displayName }}</td>
                <td>{{ item.wear ?? '–' }}</td>
                <td>
                  {{ item.lowestPrice === null ? 'N/A' : priceFormat.format(item.lowestPrice) }}
                </td>
                <td>{{ item.quantity ?? '–' }}</td>
                <td>
                  <a v-if="item.marketUrl" :href="item.marketUrl" target="_blank" rel="noopener">
                    Skinport
                  </a>
                  <template v-else>–</template>
                </td>
                <td class="muted small">{{ formatDate(item.lastUpdated) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-if="filteredItems.length > DISPLAY_LIMIT" class="muted small">
          Showing the first {{ DISPLAY_LIMIT }} of {{ filteredItems.length.toLocaleString() }}
          results. Search or filter to narrow them down.
        </p>
      </template>
    </section>

    <p class="muted small">
      Prices are informational, may be delayed, and can change at any time. MonkeyHacks does not
      process purchases, sales, trades, deposits, or withdrawals.
    </p>
  </main>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: 0.75rem;
}

.results {
  display: grid;
  gap: 0.75rem;
}

.results-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.6rem;
}

.small {
  font-size: 0.82rem;
}

.error {
  display: grid;
  justify-items: start;
  gap: 0.6rem;
  color: var(--bad);
}

.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: 10px;
}

table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
}

th,
td {
  padding: 0.58rem 0.66rem;
  text-align: left;
}

th {
  background: var(--bg);
  color: var(--text-muted);
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

tbody tr {
  border-top: 1px solid var(--line);
}

tbody tr:hover {
  background: var(--panel-inset);
}

.name {
  font-weight: 700;
}

a {
  color: var(--accent);
}
</style>

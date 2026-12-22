<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import { fetchSkins, formatPrice, kinds, skinUrl, wears, type Skin } from '@/utils/skins'
import { storedRef } from '@/utils/storedRef'

const PAGE_SIZE = 50

const views = { deals: 'Deals', all: 'All Skins', watchlist: 'Watchlist' }
type View = keyof typeof views

const saving = (skin: Skin) => (skin.usual ?? skin.price) - skin.price
const sorts = {
  discount: {
    label: 'Biggest discount',
    compare: (a: Skin, b: Skin) => (b.discount ?? -99) - (a.discount ?? -99),
  },
  saving: { label: 'Biggest saving', compare: (a: Skin, b: Skin) => saving(b) - saving(a) },
  sold: { label: 'Most sold', compare: (a: Skin, b: Skin) => (b.sold ?? 0) - (a.sold ?? 0) },
  cheapest: { label: 'Price: low to high', compare: (a: Skin, b: Skin) => a.price - b.price },
  priciest: { label: 'Price: high to low', compare: (a: Skin, b: Skin) => b.price - a.price },
}
const defaultSorts: Record<View, keyof typeof sorts> = {
  deals: 'discount',
  all: 'sold',
  watchlist: 'discount',
}

const route = useRoute()
const view = computed<View>(() => {
  const requested = String(route.query.view)
  return Object.keys(views).includes(requested) ? (requested as View) : 'deals'
})

const loading = ref(true)
const errorMessage = ref('')
const notice = ref('')
const updatedAt = ref('')
const skins = shallowRef<Skin[]>([])
const watchlist = storedRef<string[]>('watchlist', [])

const emptyFilters = {
  search: '',
  kind: '',
  weapon: '',
  wear: '',
  minPrice: '' as number | '',
  maxPrice: '' as number | '',
}
const filters = ref({ ...emptyFilters })
const sort = ref(defaultSorts[view.value])
const visibleCount = ref(PAGE_SIZE)

const watched = computed(() => new Set(watchlist.value))
const skinsInView = computed(() => {
  if (view.value === 'deals') return skins.value.filter((skin) => skin.deal)
  if (view.value === 'watchlist') return skins.value.filter((skin) => watched.value.has(skin.id))
  return skins.value
})
const unlistedCount = computed(() =>
  view.value === 'watchlist' ? watched.value.size - skinsInView.value.length : 0,
)

const weapons = computed(() =>
  [...new Set(skins.value.flatMap((skin) => skin.weapon ?? []))].sort((a, b) => a.localeCompare(b)),
)

const results = computed(() => {
  const { search, kind, weapon, wear, minPrice, maxPrice } = filters.value
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)

  return skinsInView.value
    .filter(
      (skin) =>
        (!kind || skin.kind === kind) &&
        (!weapon || skin.weapon === weapon) &&
        (!wear || skin.wear === wear) &&
        (minPrice === '' || skin.price >= minPrice) &&
        (maxPrice === '' || skin.price <= maxPrice) &&
        words.every((word) => skin.searchText.includes(word)),
    )
    .sort(sorts[sort.value].compare)
})
const hasFilters = computed(() => Object.values(filters.value).some((value) => value !== ''))

watch(view, (current) => {
  sort.value = defaultSorts[current]
})
watch(
  [view, filters, sort],
  () => {
    visibleCount.value = PAGE_SIZE
  },
  { deep: true },
)

function toggleWatched(id: string) {
  watchlist.value = watched.value.has(id)
    ? watchlist.value.filter((watchedId) => watchedId !== id)
    : [...watchlist.value, id]
}

function formatDiscount(discount: number): string {
  const percent = Math.round(discount * 100)
  return percent >= 0 ? `${percent}% off` : `${-percent}% over`
}

async function loadPrices() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetchSkins()
    skins.value = response.items
    updatedAt.value = response.updatedAt
    notice.value = response.error ?? ''
  } catch (error) {
    errorMessage.value = (error as Error).message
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
      title="CS2 Skin Deals & Prices"
      description="Find skins listed on Skinport for less than they usually sell for, and keep an eye on the ones you want."
    />

    <section class="panel section" aria-label="Skin prices">
      <nav class="tabs" aria-label="Price views">
        <RouterLink
          v-for="(label, name) in views"
          :key="name"
          :to="{ query: { view: name } }"
          class="button"
          :class="{ 'button-primary': view === name }"
          :aria-current="view === name ? 'page' : undefined"
        >
          {{ label }}<template v-if="name === 'watchlist'"> ({{ watched.size }})</template>
        </RouterLink>
      </nav>

      <div class="filters">
        <label class="field search">
          Search
          <input v-model="filters.search" type="search" placeholder="e.g. ak redline" />
        </label>
        <label class="field">
          Type
          <select v-model="filters.kind">
            <option value="">All</option>
            <option v-for="kind in kinds" :key="kind">{{ kind }}</option>
          </select>
        </label>
        <label class="field">
          Weapon
          <select v-model="filters.weapon">
            <option value="">All</option>
            <option v-for="weapon in weapons" :key="weapon">{{ weapon }}</option>
          </select>
        </label>
        <label class="field">
          Wear
          <select v-model="filters.wear">
            <option value="">All</option>
            <option v-for="wear in wears" :key="wear">{{ wear }}</option>
          </select>
        </label>
        <label class="field">
          Min price
          <input v-model="filters.minPrice" type="number" min="0" step="any" placeholder="$" />
        </label>
        <label class="field">
          Max price
          <input v-model="filters.maxPrice" type="number" min="0" step="any" placeholder="$" />
        </label>
        <label class="field">
          Sort by
          <select v-model="sort">
            <option v-for="(option, name) in sorts" :key="name" :value="name">
              {{ option.label }}
            </option>
          </select>
        </label>
      </div>

      <p v-if="notice" class="notice">{{ notice }}</p>

      <p v-if="loading" class="muted" role="status">Loading skin prices...</p>
      <div v-else-if="errorMessage" class="message" role="alert">
        <p class="error">{{ errorMessage }}</p>
        <button type="button" class="button" @click="loadPrices">Try Again</button>
      </div>

      <template v-else>
        <div class="summary muted">
          <p role="status">
            {{ results.length.toLocaleString() }} {{ results.length === 1 ? 'item' : 'items' }}
          </p>
          <p>Updated {{ new Date(updatedAt).toLocaleTimeString() }}</p>
        </div>

        <table v-if="results.length">
          <thead>
            <tr>
              <th><span class="visually-hidden">Watch</span></th>
              <th>Skin</th>
              <th class="number">Price</th>
              <th class="number usual">Usually</th>
              <th class="number">Discount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="skin in results.slice(0, visibleCount)" :key="skin.id">
              <td>
                <button
                  type="button"
                  class="star"
                  :class="{ watched: watched.has(skin.id) }"
                  :aria-pressed="watched.has(skin.id)"
                  :aria-label="`Watch ${skin.title} ${skin.wear ?? ''}`"
                  @click="toggleWatched(skin.id)"
                >
                  {{ watched.has(skin.id) ? '★' : '☆' }}
                </button>
              </td>
              <td>
                <a :href="skinUrl(skin)" target="_blank" rel="noopener">{{ skin.title }}</a>
                <p class="muted details">
                  <template v-if="skin.wear">{{ skin.wear }} · </template>
                  {{ skin.quantity.toLocaleString() }} listed ·
                  {{ (skin.sold ?? 0).toLocaleString() }} sold in 30 days
                </p>
              </td>
              <td class="number price">{{ formatPrice(skin.price) }}</td>
              <td class="number usual muted">{{ skin.usual ? formatPrice(skin.usual) : '–' }}</td>
              <td class="number" :class="skin.deal ? 'deal' : 'muted'">
                {{ skin.discount === undefined ? '–' : formatDiscount(skin.discount) }}
              </td>
            </tr>
          </tbody>
        </table>

        <div v-else class="message">
          <p v-if="hasFilters">Nothing matches these filters.</p>
          <p v-else-if="view === 'watchlist'">
            Your watchlist is empty. Tap the ☆ next to a skin to save it in this browser.
          </p>
          <p v-else-if="view === 'deals'">No deals right now. Prices refresh every 5 minutes.</p>
          <p v-else>Nothing is listed right now.</p>
          <button
            v-if="hasFilters"
            type="button"
            class="button"
            @click="filters = { ...emptyFilters }"
          >
            Clear Filters
          </button>
        </div>

        <p v-if="unlistedCount > 0" class="muted">
          {{ unlistedCount }} watched {{ unlistedCount === 1 ? 'item is' : 'items are' }} not listed
          right now.
        </p>

        <button
          v-if="results.length > visibleCount"
          type="button"
          class="button"
          @click="visibleCount += PAGE_SIZE"
        >
          Show More
        </button>
      </template>
    </section>

    <section class="panel section muted" aria-labelledby="how-title">
      <h2 id="how-title">How deals are found</h2>
      <p>
        "Usually" is the median price an item recently sold for on Skinport. A deal is listed at
        least 10% and $0.50 below that, and has sold 5 or more times in the last 30 days.
      </p>
      <p>
        Prices can be delayed and change at any time. Float, pattern and stickers also affect what a
        skin is worth, so check the listing first. MonkeyHacks doesn't sell or trade skins.
      </p>
    </section>
  </main>
</template>

<style scoped>
.section {
  display: grid;
  gap: 0.8rem;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}

.search {
  grid-column: span 2;
}

.summary {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.88rem;
}

.notice {
  color: var(--warn);
}

.message {
  display: grid;
  justify-items: start;
  gap: 0.6rem;
}

.error {
  color: var(--bad);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 0.55rem 0.5rem;
  text-align: left;
}

th {
  color: var(--text-muted);
  font-size: 0.76rem;
}

tbody tr {
  border-top: 1px solid var(--line);
}

tbody tr:hover {
  background: var(--panel-inset);
}

td a {
  color: var(--text);
  font-weight: 700;
  overflow-wrap: anywhere;
}

td a:hover {
  color: var(--accent);
}

.details {
  font-size: 0.8rem;
}

.number {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.price,
.deal {
  font-weight: 700;
}

.deal {
  color: var(--good);
}

.star {
  width: 2.2rem;
  height: 2.2rem;
  border: 0;
  background: none;
  color: var(--text-muted);
  font-size: 1.25rem;
  cursor: pointer;
}

.star:hover,
.watched {
  color: var(--accent);
}

@media (max-width: 700px) {
  .filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .usual {
    display: none;
  }

  th,
  td {
    padding: 0.5rem 0.25rem;
  }
}
</style>

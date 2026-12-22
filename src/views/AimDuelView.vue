<script setup lang="ts">
import { computed, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import {
  actions,
  evaluateDecision,
  generateRound,
  totalSpend,
  utilities,
  weapons,
  winChance,
  type PlayerDecision,
} from '@/games/aimDuel'

const assessments = {
  smart: 'Decision quality: Smart economy-aware plan for this context.',
  risky: 'Decision quality: Playable but risky for the economy context.',
  poor: 'Decision quality: Poor economy fit for the round situation.',
}

const round = ref(generateRound())
const decision = ref<PlayerDecision>({
  weapon: 'Galil',
  armor: true,
  utility: 'Flashbang',
  action: 'Flash and swing',
})

const result = ref<{ won: boolean; quality: keyof typeof assessments } | null>(null)
const roundCount = ref(0)
const wins = ref(0)

const spend = computed(() => totalSpend(decision.value))
const evaluation = computed(() => evaluateDecision(round.value, decision.value))
const chance = computed(() => winChance(round.value, decision.value))

const roundFacts = computed(() => ({
  Side: round.value.side,
  'Previous round': round.value.previousRound,
  Money: `$${round.value.playerMoney}`,
  'Team economy': round.value.teamEconomy,
  'Recommended buy': round.value.recommendedBuy.label,
}))

const enemyFacts = computed(() => ({
  Weapon: round.value.enemyWeapon,
  Armor: round.value.enemyArmor ? 'Yes' : 'No',
  Range: round.value.range,
  Position: round.value.enemyPosition,
  Behavior: round.value.enemyBehavior,
  'Utility possibility': round.value.enemyUtility,
}))

const stats = computed(() => ({
  'Simulated rounds': roundCount.value,
  Wins: wins.value,
  'Win rate': roundCount.value ? `${Math.round((wins.value / roundCount.value) * 100)}%` : 'N/A',
}))

function newRound() {
  round.value = generateRound()
  result.value = null
}

function simulateDuel() {
  const won = Math.random() < chance.value
  const { score } = evaluation.value

  roundCount.value += 1
  if (won) wins.value += 1
  result.value = { won, quality: score >= 6 ? 'smart' : score >= -4 ? 'risky' : 'poor' }
}

function resetStats() {
  result.value = null
  roundCount.value = 0
  wins.value = 0
}
</script>

<template>
  <main class="page">
    <PageHeader
      eyebrow="CS2 Mini Game"
      title="Aim Duel Odds Simulator"
      description="Enemy context is randomized each round. Build your buy and action from economy context, then simulate the duel."
    />

    <section class="panel setup" aria-label="Duel setup">
      <div class="inset facts">
        <h2 class="label">Round context</h2>
        <p v-for="(value, name) in roundFacts" :key="name">
          <span class="muted">{{ name }}:</span> {{ value }}
        </p>
        <button type="button" class="button" @click="newRound">Generate New Round</button>
      </div>

      <div class="inset facts">
        <h2 class="label">Enemy setup</h2>
        <p v-for="(value, name) in enemyFacts" :key="name">
          <span class="muted">{{ name }}:</span> {{ value }}
        </p>
      </div>

      <label class="field">
        Your buy this round
        <select v-model="decision.weapon">
          <option v-for="weapon in weapons" :key="weapon">{{ weapon }}</option>
        </select>
      </label>

      <label class="field">
        Utility bought
        <select v-model="decision.utility">
          <option v-for="utility in utilities" :key="utility">{{ utility }}</option>
        </select>
      </label>

      <label class="field">
        Duel action
        <select v-model="decision.action">
          <option v-for="action in actions" :key="action">{{ action }}</option>
        </select>
      </label>

      <label class="inset armor">
        <input v-model="decision.armor" type="checkbox" />
        Bought armor
      </label>
    </section>

    <section class="panel results" aria-label="Duel result">
      <div>
        <h2 class="label">Estimated win odds</h2>
        <p class="odds">{{ Math.round(chance * 100) }}%</p>
        <div role="status">
          <template v-if="result">
            <p :class="result.won ? 'smart' : 'poor'">
              Outcome: You {{ result.won ? 'won' : 'lost' }} the duel.
            </p>
            <p :class="result.quality">{{ assessments[result.quality] }}</p>
          </template>
          <p v-else class="muted">Choose your buy and action, then simulate the duel.</p>
        </div>
      </div>

      <div class="actions">
        <button type="button" class="button button-primary" @click="simulateDuel">
          Simulate Duel
        </button>
        <button type="button" class="button" @click="resetStats">Reset Stats</button>
      </div>

      <div class="stats">
        <div v-for="(value, name) in stats" :key="name" class="inset">
          <p class="label">{{ name }}</p>
          <p class="stat-value">{{ value }}</p>
        </div>
      </div>

      <div>
        <h2 class="label">Decision and context impact</h2>
        <p><span class="muted">Total spend:</span> ${{ spend }} / ${{ round.playerMoney }}</p>
        <ul class="muted">
          <li v-for="note in evaluation.notes" :key="note">{{ note }}</li>
        </ul>
      </div>
    </section>
  </main>
</template>

<style scoped>
.setup {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
}

.facts {
  display: grid;
  align-content: start;
  gap: 0.35rem;
}

.armor {
  display: flex;
  align-items: center;
  align-self: end;
  gap: 0.55rem;
  padding: 0.55rem 0.65rem;
}

.results {
  display: grid;
  gap: 0.85rem;
}

.odds {
  font-size: 2rem;
  font-weight: 700;
  color: var(--accent);
}

.smart {
  color: var(--good);
}

.risky {
  color: var(--warn);
}

.poor {
  color: var(--bad);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.55rem;
}

.stat-value {
  font-size: 1.1rem;
  font-weight: 700;
}

ul {
  margin: 0.45rem 0 0;
  padding-left: 1rem;
}

@media (max-width: 700px) {
  .setup {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

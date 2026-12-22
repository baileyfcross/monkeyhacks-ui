<script setup lang="ts">
import { computed, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import {
  ARMOR_COST,
  BASE_ODDS,
  ROUNDS_TO_WIN,
  choiceCost,
  createMatch,
  estimateOdds,
  isOver,
  playRound,
  plays,
  weapons,
  weaponsFor,
  type Choice,
  type Match,
  type PlayName,
  type RoundResult,
} from '@/games/aimDuel'
import { storedRef } from '@/utils/storedRef'

const playNames = Object.keys(plays) as PlayName[]
const freshChoice = (match: Match): Choice => ({
  weapon: match.weapon,
  armor: match.armor,
  play: 'Dry peek',
})

const match = ref(createMatch())
const choice = ref(freshChoice(match.value))
const result = ref<RoundResult | null>(null)

const streak = ref(0)
const record = storedRef('aim-duel', { played: 0, won: 0, bestStreak: 0 })

const cost = computed(() => choiceCost(match.value, choice.value))
const canAfford = computed(() => cost.value <= match.value.money)
const odds = computed(() => estimateOdds(match.value, choice.value))
// Show the new score as soon as the duel is decided.
const score = computed(() => result.value?.next ?? match.value)
const matchOver = computed(() => isOver(score.value))

const intel = computed(() => {
  const { buy, range, stance, hasFlash } = match.value.enemy
  return { Buy: buy, Range: range, 'What they are doing': stance, Flash: hasFlash ? 'Yes' : 'No' }
})

const formatMoney = (amount: number) => `$${amount.toLocaleString('en-US')}`
const formatCost = (amount: number) => (amount ? formatMoney(amount) : 'Free')
const formatPoints = (points: number) => (points > 0 ? `+${points}` : String(points))

const isTooExpensive = (change: Partial<Choice>) =>
  choiceCost(match.value, { ...choice.value, ...change }) > match.value.money

function takeDuel() {
  const outcome = playRound(match.value, choice.value)
  result.value = outcome

  streak.value = outcome.won ? streak.value + 1 : 0
  record.value.bestStreak = Math.max(record.value.bestStreak, streak.value)

  if (isOver(outcome.next)) {
    record.value.played += 1
    if (outcome.won) record.value.won += 1
  }
}

function start(next: Match) {
  match.value = next
  choice.value = freshChoice(next)
  result.value = null
}
</script>

<template>
  <main class="page">
    <PageHeader
      eyebrow="CS2 Mini Game"
      title="Aim Duel"
      :description="`Read the enemy, buy smart and pick your play. First to ${ROUNDS_TO_WIN} rounds wins, and your money carries over.`"
    />

    <section class="panel scoreboard" aria-label="Scoreboard">
      <div>
        <p class="label">You ({{ match.side }})</p>
        <p class="score">{{ score.score }}</p>
      </div>
      <div>
        <p class="label">Round {{ match.round }}</p>
        <p class="money">{{ formatMoney(match.money) }}</p>
      </div>
      <div>
        <p class="label">Enemy ({{ match.side === 'T' ? 'CT' : 'T' }})</p>
        <p class="score">{{ score.enemyScore }}</p>
      </div>
    </section>

    <section class="panel section" aria-labelledby="intel-title">
      <h2 id="intel-title">Enemy intel</h2>
      <div class="intel">
        <div v-for="(value, name) in intel" :key="name" class="inset">
          <p class="label">{{ name }}</p>
          <p class="intel-value">{{ value }}</p>
        </div>
      </div>
    </section>

    <section v-if="result" class="panel section result" role="status">
      <h2 :class="result.won ? 'good' : 'bad'">
        <template v-if="matchOver">{{ result.won ? 'You won the match!' : 'Match lost' }}</template>
        <template v-else>{{ result.won ? 'You won the duel' : 'You lost the duel' }}</template>
      </h2>
      <p>
        They had the <strong>{{ result.enemyWeapon }}</strong
        >, which made your real odds <strong>{{ Math.round(result.odds * 100) }}%</strong>.
      </p>
      <p v-if="matchOver" class="muted">
        Final score {{ score.score }}–{{ score.enemyScore }}. You've won {{ record.won }} of
        {{ record.played }} {{ record.played === 1 ? 'match' : 'matches' }}.
      </p>
      <p v-else-if="result.isHalftime" class="muted">
        Halftime! You're now {{ result.next.side }}, and both sides are back to
        {{ formatMoney(result.next.money) }}.
      </p>
      <p v-else class="muted">
        You earned {{ formatMoney(result.reward) }}
        {{ result.won ? 'and kept your gear' : 'but lost your gear' }}.
      </p>
      <button
        v-if="matchOver"
        type="button"
        class="button button-primary"
        @click="start(createMatch())"
      >
        Play Again
      </button>
      <button v-else type="button" class="button button-primary" @click="start(result.next)">
        Next Round
      </button>
    </section>

    <template v-else>
      <section class="panel section" aria-labelledby="buy-title">
        <h2 id="buy-title">1. Buy</h2>
        <div class="options weapons" role="radiogroup" aria-labelledby="buy-title">
          <label
            v-for="name in weaponsFor(match.side)"
            :key="name"
            class="inset option"
            :class="{ disabled: isTooExpensive({ weapon: name }) }"
          >
            <input
              v-model="choice.weapon"
              type="radio"
              name="weapon"
              class="visually-hidden"
              :value="name"
              :disabled="isTooExpensive({ weapon: name })"
            />
            <span class="option-title">{{ name }}</span>
            <span class="muted">
              {{ name === match.weapon ? 'Owned' : formatCost(weapons[name].cost) }}
            </span>
            <span class="muted small">
              Power at {{ match.enemy.range.toLowerCase() }}:
              {{ weapons[name].power[match.enemy.range] }}
            </span>
          </label>
        </div>
        <label
          class="inset option armor"
          :class="{ disabled: !choice.armor && isTooExpensive({ armor: true }) }"
        >
          <input
            v-model="choice.armor"
            type="checkbox"
            :disabled="match.armor || (!choice.armor && isTooExpensive({ armor: true }))"
          />
          <span class="option-title">Armor</span>
          <span class="muted">{{ match.armor ? 'Owned' : formatMoney(ARMOR_COST) }}</span>
        </label>
      </section>

      <section class="panel section" aria-labelledby="play-title">
        <h2 id="play-title">2. Pick your play</h2>
        <div class="options" role="radiogroup" aria-labelledby="play-title">
          <label
            v-for="name in playNames"
            :key="name"
            class="inset option"
            :class="{ disabled: isTooExpensive({ play: name }) }"
          >
            <input
              v-model="choice.play"
              type="radio"
              name="play"
              class="visually-hidden"
              :value="name"
              :disabled="isTooExpensive({ play: name })"
            />
            <span class="option-title">{{ name }}</span>
            <span class="muted">{{ formatCost(plays[name].cost) }}</span>
            <span class="muted small">{{ plays[name].description }}</span>
          </label>
        </div>
      </section>

      <section class="panel duel" aria-labelledby="odds-title">
        <div>
          <h2 id="odds-title" class="label">Estimated odds</h2>
          <p class="odds">{{ Math.round(odds.chance * 100) }}%</p>
          <p class="muted">Spending {{ formatMoney(cost) }} of {{ formatMoney(match.money) }}</p>
        </div>
        <ul>
          <li><span class="muted">Even matchup</span> {{ BASE_ODDS }}</li>
          <li v-for="{ label, points } in odds.modifiers" :key="label">
            <span class="muted">{{ label }}</span>
            <span :class="{ good: points > 0, bad: points < 0 }">{{ formatPoints(points) }}</span>
          </li>
        </ul>
        <button
          type="button"
          class="button button-primary duel-button"
          :disabled="!canAfford"
          @click="takeDuel"
        >
          Take the Duel
        </button>
      </section>
    </template>

    <section class="panel stats" aria-label="Your record">
      <p><span class="muted">Win streak:</span> {{ streak }}</p>
      <p><span class="muted">Best streak:</span> {{ record.bestStreak }}</p>
      <p><span class="muted">Matches won:</span> {{ record.won }} of {{ record.played }}</p>
    </section>
  </main>
</template>

<style scoped>
.section {
  display: grid;
  gap: 0.8rem;
}

.scoreboard {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: center;
  text-align: center;
}

.score {
  font-size: 2.2rem;
  font-weight: 800;
  line-height: 1.2;
}

.money {
  color: var(--accent);
  font-size: 1.4rem;
  font-weight: 700;
}

.intel {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.6rem;
}

.intel-value,
.option-title {
  font-weight: 700;
}

.options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}

.weapons {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.option {
  display: grid;
  align-content: start;
  position: relative;
  cursor: pointer;
}

.option:hover {
  border-color: var(--accent-line);
}

.option:has(input:checked) {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 14%, transparent);
}

.option:has(input:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.option.disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.armor {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: fit-content;
}

.small {
  font-size: 0.8rem;
}

.duel {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 1.5rem;
}

.odds {
  color: var(--accent);
  font-size: 2.6rem;
  font-weight: 800;
  line-height: 1.2;
}

ul {
  display: grid;
  gap: 0.15rem;
  margin: 0;
  padding: 0;
  font-size: 0.88rem;
  list-style: none;
}

li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.duel-button {
  padding: 0.9rem 1.4rem;
  font-size: 1rem;
}

.result {
  justify-items: center;
  padding: 1.5rem 1rem;
  text-align: center;
}

.result h2 {
  font-size: 1.6rem;
}

.good {
  color: var(--good);
}

.bad {
  color: var(--bad);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.5rem;
}

@media (max-width: 760px) {
  .intel,
  .options {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .duel {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.9rem;
  }
}
</style>

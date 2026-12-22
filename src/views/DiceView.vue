<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DiceObject from '@/components/DiceObject.vue'
import PageHeader from '@/components/PageHeader.vue'

// Each call has a 12 in 36 chance.
const A_TOTALS = [2, 3, 5, 6]
const B_TOTALS = [4, 7, 10]

const firstDie = ref<InstanceType<typeof DiceObject> | null>(null)
const secondDie = ref<InstanceType<typeof DiceObject> | null>(null)
const hasRolled = ref(false)

const isRolling = computed(() => Boolean(firstDie.value?.isRolling || secondDie.value?.isRolling))

const result = computed(() => {
  if (isRolling.value) return 'Rolling...'
  if (!hasRolled.value) return 'Ready to roll'

  const total = (firstDie.value?.value ?? 0) + (secondDie.value?.value ?? 0)
  if (A_TOTALS.includes(total)) return 'Go to A site'
  if (B_TOTALS.includes(total)) return 'Go to B site'
  return 'Go to Mid'
})

watch(isRolling, () => {
  hasRolled.value = true
})

function rollBoth() {
  firstDie.value?.roll()
  secondDie.value?.roll()
}
</script>

<template>
  <main class="page">
    <PageHeader
      eyebrow="CS2 Utility"
      title="🎲 CS Site Roller"
      description="Roll both dice, read the call, and run the round without overthinking the entry."
    />

    <section class="panel roller" aria-label="Site roller">
      <div class="inset roller-box">
        <div class="dice">
          <DiceObject ref="firstDie" />
          <DiceObject ref="secondDie" />
        </div>
        <button type="button" class="button button-primary roll-button" @click="rollBoth">
          Roll Dice
        </button>
      </div>

      <div class="inset roller-box">
        <h2 class="label">Current Call</h2>
        <p class="result" :class="{ muted: isRolling }" role="status">{{ result }}</p>
        <p class="muted">If you're curious, try to work out which totals route to A, B, or Mid.</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.roller {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
}

.roller-box {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding: 1.5rem 1rem;
  text-align: center;
}

.dice {
  display: flex;
  gap: 1rem;
}

.result {
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 700;
}

@media (max-width: 700px) {
  .roller {
    grid-template-columns: 1fr;
  }
}
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DiceObject from '@/components/DiceObject.vue'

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
  <div class="inset roller">
    <p class="result" :class="{ muted: isRolling }" role="status">{{ result }}</p>
    <div class="dice">
      <DiceObject ref="firstDie" />
      <DiceObject ref="secondDie" />
    </div>
    <button type="button" class="button button-primary roll-button" @click="rollBoth">
      Roll Dice
    </button>
  </div>
</template>

<style scoped>
.roller {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding: 1.5rem 1rem;
}

.dice {
  display: flex;
  gap: 1rem;
}

.result {
  font-size: 1.6rem;
  font-weight: 700;
}
</style>

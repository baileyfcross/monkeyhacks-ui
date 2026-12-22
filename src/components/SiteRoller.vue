<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import DiceObject from '@/components/DiceObject.vue'
import { siteFor, type Site } from '@/games/siteRoller'

const calls: Record<Site, string> = {
  A: 'Go to A site',
  B: 'Go to B site',
  Mid: 'Go to Mid',
}

const firstDie = useTemplateRef('firstDie')
const secondDie = useTemplateRef('secondDie')
const result = ref('Ready to roll')

const isRolling = computed(() => Boolean(firstDie.value?.isRolling || secondDie.value?.isRolling))

// Either die can also be rolled on its own, so follow the dice rather than the button.
watch(isRolling, (rolling) => {
  result.value = rolling
    ? 'Rolling...'
    : calls[siteFor([firstDie.value!.value, secondDie.value!.value])]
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

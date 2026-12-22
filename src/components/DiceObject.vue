<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { rollDie } from '@/games/siteRoller'

const value = ref(1)
const isRolling = ref(false)

let spinTimer: ReturnType<typeof setInterval> | undefined
let stopTimer: ReturnType<typeof setTimeout> | undefined

function randomize() {
  value.value = rollDie()
}

function clearTimers() {
  clearInterval(spinTimer)
  clearTimeout(stopTimer)
}

function roll() {
  clearTimers()
  isRolling.value = true
  spinTimer = setInterval(randomize, 50)
  stopTimer = setTimeout(
    () => {
      clearTimers()
      randomize()
      isRolling.value = false
    },
    800 + Math.random() * 1000,
  )
}

onBeforeUnmount(clearTimers)

defineExpose({ roll, value, isRolling })
</script>

<template>
  <button type="button" class="die" aria-label="Roll this die" @click="roll">
    <span class="label">Die</span>
    <span class="die-value">{{ value }}</span>
  </button>
</template>

<style scoped>
.die {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.15rem;
  width: clamp(96px, 12vw, 118px);
  aspect-ratio: 1;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--bg);
  color: var(--text);
  cursor: pointer;
  user-select: none;
  transition: border-color 140ms ease;
}

.die:hover {
  border-color: var(--accent-line);
}

.die-value {
  font-size: clamp(2rem, 4vw, 2.5rem);
  font-weight: 800;
  line-height: 1;
}
</style>

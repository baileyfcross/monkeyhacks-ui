<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Runner } from 'matter-js'
import PageHeader from '@/components/PageHeader.vue'
import { SLOT_COUNT, createPlinko } from '@/games/plinko'
import { SLOT_COLORS, drawPlinko } from '@/games/plinkoBoard'

const AUTO_DROP_COUNT = 10
const AUTO_DROP_INTERVAL_MS = 140

const canvas = ref<HTMLCanvasElement | null>(null)
const scores = ref<number[]>(Array(SLOT_COUNT).fill(0))
const lastSlot = ref<number | null>(null)
const autoDropsLeft = ref(0)
/** Where the mouse is aiming, from 0 to 1 across the board. */
const aim = ref<number | null>(null)

const totalBalls = computed(() => scores.value.reduce((sum, score) => sum + score, 0))
const highestScore = computed(() => Math.max(1, ...scores.value))

const plinko = createPlinko((slot) => {
  scores.value[slot]! += 1
  lastSlot.value = slot + 1
})
const runner = Runner.create()

let frame = 0
let resizeObserver: ResizeObserver | undefined
let autoDropTimer: ReturnType<typeof setTimeout> | undefined

function pointerPosition(event: MouseEvent) {
  const { left, width } = canvas.value!.getBoundingClientRect()
  return (event.clientX - left) / width
}

function moveAim(event: PointerEvent) {
  aim.value = event.pointerType === 'mouse' ? pointerPosition(event) : null
}

function autoDrop() {
  plinko.drop(Math.random())
  autoDropsLeft.value -= 1
  if (autoDropsLeft.value > 0) autoDropTimer = setTimeout(autoDrop, AUTO_DROP_INTERVAL_MS)
}

function startAutoDrop() {
  autoDropsLeft.value = AUTO_DROP_COUNT
  autoDrop()
}

function stopAutoDrop() {
  clearTimeout(autoDropTimer)
  autoDropsLeft.value = 0
}

function reset() {
  stopAutoDrop()
  plinko.clear()
  scores.value.fill(0)
  lastSlot.value = null
}

function draw() {
  drawPlinko(canvas.value!.getContext('2d')!, plinko.snapshot(), aim.value)
}

function drawLoop() {
  draw()
  frame = requestAnimationFrame(drawLoop)
}

function fitBoard() {
  const { clientWidth, clientHeight } = canvas.value!
  const pixelRatio = window.devicePixelRatio || 1
  canvas.value!.width = clientWidth * pixelRatio
  canvas.value!.height = clientHeight * pixelRatio
  canvas.value!.getContext('2d')!.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  plinko.resize(clientWidth, clientHeight)
  draw() // Resizing blanks the canvas, so redraw before it shows.
}

onMounted(() => {
  fitBoard()
  drawLoop()
  Runner.run(runner, plinko.engine)

  resizeObserver = new ResizeObserver(fitBoard)
  resizeObserver.observe(canvas.value!)
})

onBeforeUnmount(() => {
  stopAutoDrop()
  resizeObserver?.disconnect()
  cancelAnimationFrame(frame)
  Runner.stop(runner)
})
</script>

<template>
  <main class="page">
    <PageHeader
      eyebrow="CS2 Mini Game"
      title="Plinko"
      description="Click inside the board to choose a drop point, or use the controls to drop automatically."
    />

    <div class="layout">
      <section class="panel stack" aria-labelledby="controls-title">
        <h2 id="controls-title" class="label">Controls</h2>
        <button type="button" class="button button-primary" @click="plinko.drop(0.5)">
          Drop Ball
        </button>
        <button type="button" class="button" :disabled="autoDropsLeft > 0" @click="startAutoDrop">
          Auto Drop ({{ AUTO_DROP_COUNT }})
        </button>
        <button type="button" class="button" @click="reset">Reset</button>
      </section>

      <section class="panel board-panel" aria-label="Plinko board">
        <canvas
          ref="canvas"
          class="board"
          @click="plinko.drop(pointerPosition($event))"
          @pointermove="moveAim"
          @pointerleave="aim = null"
        ></canvas>
      </section>

      <section class="panel stack" aria-labelledby="scores-title">
        <h2 id="scores-title" class="label">Slot Hit Totals</h2>
        <ol class="scores">
          <li
            v-for="(score, index) in scores"
            :key="index"
            :style="{ '--slot': SLOT_COLORS[index] }"
          >
            <span class="slot-name">{{ index + 1 }}</span>
            <span class="track">
              <span class="bar" :style="{ width: `${(score / highestScore) * 100}%` }"></span>
            </span>
            <span class="value">{{ score }}</span>
          </li>
        </ol>
        <div class="totals">
          <div>
            <p class="label">Total Balls</p>
            <p class="value">{{ totalBalls }}</p>
          </div>
          <div>
            <p class="label">Last Slot</p>
            <p class="value">{{ lastSlot ?? '–' }}</p>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr) 220px;
  gap: 0.8rem;
}

.stack {
  display: grid;
  align-content: start;
  gap: 0.6rem;
}

.board-panel {
  padding: 0.55rem;
}

.board {
  display: block;
  width: 100%;
  height: clamp(440px, 62vh, 620px);
  border-radius: 10px;
  cursor: crosshair;
}

.scores {
  display: grid;
  gap: 0.55rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.scores li {
  display: grid;
  grid-template-columns: 1rem minmax(0, 1fr) 1.8rem;
  align-items: center;
  gap: 0.55rem;
}

.slot-name {
  color: var(--slot);
  font-weight: 700;
}

.track {
  height: 10px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.07);
}

.bar {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: var(--slot);
  box-shadow: 0 0 10px color-mix(in srgb, var(--slot) 60%, transparent);
  transition: width 250ms ease;
}

.value {
  font-size: 1.1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.scores .value {
  text-align: right;
}

.totals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
  margin-top: 0.4rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .board {
    height: 440px;
  }
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Bodies, Body, Composite, Engine, Events, Render, Runner } from 'matter-js'
import PageHeader from '@/components/PageHeader.vue'

const SLOT_COUNT = 7
const PEG_ROWS = 8
const GRAVITY = 0.72
const MAX_BALL_SPEED = 11
const AUTO_DROP_COUNT = 10
const AUTO_DROP_INTERVAL_MS = 140
const WALL_COLOR = '#364252'

const boardElement = ref<HTMLElement | null>(null)
const scores = ref<number[]>(Array(SLOT_COUNT).fill(0))
const slotPositions = ref<number[]>([])
const autoDropping = ref(false)
const lastSlot = ref<number | null>(null)

const totalBalls = computed(() => scores.value.reduce((sum, score) => sum + score, 0))

const engine = Engine.create()
engine.gravity.y = GRAVITY
const runner = Runner.create()

let render: Render | undefined
let resizeObserver: ResizeObserver | undefined
let autoDropTimer: number | undefined

const board = { width: 0, height: 0, left: 0, right: 0, top: 0, slotTop: 0, slotWidth: 0 }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function wall(x: number, y: number, width: number, height: number, fillStyle = WALL_COLOR) {
  return Bodies.rectangle(x, y, width, height, { isStatic: true, render: { fillStyle } })
}

function buildBoard(width: number, height: number) {
  const pegSize = clamp(width / 85, 5, 9)
  const paddingX = Math.max(22, pegSize * 2.8)
  const top = Math.max(48, height * 0.1)
  const slotHeight = Math.max(96, height * 0.18)
  const dividerHeight = slotHeight + 24
  const innerWidth = width - paddingX * 2
  const slotWidth = innerWidth / SLOT_COUNT
  const rowHeight = (height - top - slotHeight - 24) / PEG_ROWS

  Object.assign(board, {
    width,
    height,
    left: paddingX,
    right: width - paddingX,
    top,
    slotTop: height - slotHeight,
    slotWidth,
  })

  const bodies = [
    wall(paddingX - 7, height / 2, 14, height),
    wall(width - paddingX + 7, height / 2, 14, height),
    wall(width / 2, 6, innerWidth + 8, 12, '#121920'),
    wall(width / 2, height + 6, innerWidth + 14, 12),
  ]

  // Rows alternate between pegs centered over the slots and pegs over the dividers.
  for (let row = 0; row < PEG_ROWS; row += 1) {
    const isCentered = row % 2 === 0
    const pegCount = isCentered ? SLOT_COUNT : SLOT_COUNT - 1
    const firstPeg = paddingX + (isCentered ? slotWidth / 2 : slotWidth)

    for (let peg = 0; peg < pegCount; peg += 1) {
      bodies.push(
        Bodies.circle(firstPeg + peg * slotWidth, top + row * rowHeight, pegSize, {
          isStatic: true,
          restitution: 1,
          friction: 0,
          frictionStatic: 0,
          render: { fillStyle: '#f4a460' },
        }),
      )
    }
  }

  for (let index = 0; index <= SLOT_COUNT; index += 1) {
    const x = paddingX + index * slotWidth
    bodies.push(wall(x, height - dividerHeight / 2, 10, dividerHeight, '#495668'))
  }

  Composite.clear(engine.world, false)
  Composite.add(engine.world, bodies)

  slotPositions.value = Array.from(
    { length: SLOT_COUNT },
    (_, index) => ((paddingX + (index + 0.5) * slotWidth) / width) * 100,
  )
}

function dropBall(x: number) {
  const radius = clamp(board.width / 42, 6, 11)
  const inset = radius + 12

  Composite.add(
    engine.world,
    Bodies.circle(
      clamp(x, board.left + inset, board.right - inset),
      Math.max(radius + 14, board.top - radius - 10),
      radius,
      {
        label: 'ball',
        restitution: 0.62,
        friction: 0.02,
        frictionAir: 0.01,
        density: 0.0012,
        render: { fillStyle: '#dbe8f4' },
      },
    ),
  )
}

function dropAtPointer(event: MouseEvent) {
  if (!boardElement.value) return
  dropBall(event.clientX - boardElement.value.getBoundingClientRect().left)
}

function stopAutoDrop() {
  window.clearInterval(autoDropTimer)
  autoDropping.value = false
}

function startAutoDrop() {
  let remaining = AUTO_DROP_COUNT
  autoDropping.value = true

  autoDropTimer = window.setInterval(() => {
    dropBall(board.left + Math.random() * (board.right - board.left))
    remaining -= 1
    if (remaining === 0) stopAutoDrop()
  }, AUTO_DROP_INTERVAL_MS)
}

function getBalls() {
  return Composite.allBodies(engine.world).filter((body) => body.label === 'ball')
}

function resetBoard() {
  stopAutoDrop()
  getBalls().forEach((ball) => Composite.remove(engine.world, ball))
  scores.value = Array(SLOT_COUNT).fill(0)
  lastSlot.value = null
}

function updateBalls() {
  for (const ball of getBalls()) {
    if (ball.speed > MAX_BALL_SPEED) Body.setSpeed(ball, MAX_BALL_SPEED)

    if (ball.position.y >= board.slotTop - 8) {
      const slot = Math.floor((ball.position.x - board.left) / board.slotWidth)
      const index = clamp(slot, 0, SLOT_COUNT - 1)
      scores.value[index] = (scores.value[index] ?? 0) + 1
      lastSlot.value = index + 1
      Composite.remove(engine.world, ball)
    }
  }
}

function handleResize() {
  if (!boardElement.value || !render) return

  const { clientWidth, clientHeight } = boardElement.value
  if (clientWidth === board.width && clientHeight === board.height) return

  Render.setSize(render, clientWidth, clientHeight)
  buildBoard(clientWidth, clientHeight)
}

onMounted(() => {
  const element = boardElement.value!
  const { clientWidth: width, clientHeight: height } = element

  render = Render.create({
    element,
    engine,
    options: {
      width,
      height,
      wireframes: false,
      background: 'transparent',
      pixelRatio: window.devicePixelRatio || 1,
    },
  })

  buildBoard(width, height)
  Events.on(engine, 'beforeUpdate', updateBalls)
  Render.run(render)
  Runner.run(runner, engine)

  resizeObserver = new ResizeObserver(handleResize)
  resizeObserver.observe(element)
})

onBeforeUnmount(() => {
  stopAutoDrop()
  resizeObserver?.disconnect()
  Runner.stop(runner)
  Events.off(engine, 'beforeUpdate', updateBalls)
  if (render) Render.stop(render)
  Engine.clear(engine)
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
        <button type="button" class="button button-primary" @click="dropBall(board.width / 2)">
          Drop Ball
        </button>
        <button type="button" class="button" :disabled="autoDropping" @click="startAutoDrop">
          Auto Drop ({{ AUTO_DROP_COUNT }})
        </button>
        <button type="button" class="button" @click="resetBoard">Reset</button>
      </section>

      <section class="panel board-panel" aria-label="Plinko board">
        <div ref="boardElement" class="board" @click="dropAtPointer">
          <div class="slot-labels">
            <span
              v-for="(position, index) in slotPositions"
              :key="index"
              :style="{ left: `${position}%` }"
            >
              {{ index + 1 }}
            </span>
          </div>
        </div>
      </section>

      <section class="panel stack" aria-labelledby="scores-title">
        <h2 id="scores-title" class="label">Slot Hit Totals</h2>
        <div class="scores">
          <div v-for="(score, index) in scores" :key="index" class="inset">
            <p class="muted slot-name">Slot {{ index + 1 }}</p>
            <p class="value hit">{{ score }}</p>
          </div>
        </div>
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
  position: relative;
  height: clamp(440px, 62vh, 620px);
  border: 1px solid var(--line);
  border-radius: 10px;
  background: linear-gradient(180deg, rgba(41, 54, 72, 0.76), rgba(25, 33, 44, 0.82));
  overflow: hidden;
  cursor: crosshair;
}

.board :deep(canvas) {
  display: block;
}

.slot-labels {
  position: absolute;
  inset: auto 0 0;
  height: 30px;
  border-top: 1px solid var(--line);
  background: rgba(14, 19, 26, 0.78);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 30px;
  pointer-events: none;
}

.slot-labels span {
  position: absolute;
  transform: translateX(-50%);
}

.scores,
.totals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
}

.scores .inset {
  padding: 0.45rem;
}

.slot-name {
  font-size: 0.75rem;
}

.value {
  font-size: 1.1rem;
  font-weight: 700;
}

.hit {
  color: var(--accent);
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .board {
    height: 440px;
  }

  .scores {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { rollDie, siteFor, type Dice, type Site } from '@/games/siteRoller'
import type { MissionControl } from '@/scene/missionControl'
import type { ToolId } from '@/scene/screens'
import { fetchSkins } from '@/utils/skins'

const FLY_TIMEOUT_MS = 2500
const ROLL_MS = 900

const tools: { id: ToolId; title: string; route: string; line: string }[] = [
  { id: 'deals', title: 'Skin Deals', route: '/market', line: 'Ooh, shiny. And cheap!' },
  { id: 'duel', title: 'Aim Duel', route: '/aim-duel', line: 'I never miss. Your turn.' },
  { id: 'roller', title: 'Site Roller', route: '/diceGame', line: 'Trust the dice, not your IGL.' },
  { id: 'plinko', title: 'Plinko', route: '/plinko', line: 'Ball go bonk. Very scientific.' },
]
const greeting = 'Welcome to Mission Control. Pick a monitor.'
const calls: Record<Site, string> = {
  A: "We're going A. Don't ask questions.",
  B: 'B! Everybody B! Go go go!',
  Mid: 'Mid. Trust me, I ate a banana about it.',
}

const router = useRouter()
const canvas = ref<HTMLCanvasElement | null>(null)
const links = ref<HTMLElement[]>([])
const control = shallowRef<MissionControl | null>(null)
const speech = ref(greeting)
const leaving = ref(false)

/** The tool the visitor just came from, whether by link or by the browser's back button. */
function previousTool() {
  const { forward, back } = router.options.history.state
  const path = String(forward ?? back ?? '').split('?')[0]
  return tools.find((tool) => tool.route === path)
}
const cameFrom = previousTool()

let unmounted = false
let callTimer: ReturnType<typeof setTimeout> | undefined

function focusTool(tool: (typeof tools)[number] | null) {
  if (leaving.value) return
  control.value?.setFocus(tool?.id ?? null)
  if (tool) speech.value = tool.line
}

async function openTool(event: MouseEvent, tool: (typeof tools)[number]) {
  // Let the browser handle opening in a new tab.
  if (event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  if (leaving.value) return

  if (control.value && !prefersReducedMotion()) {
    leaving.value = true
    // The timeout still opens the page if the browser pauses the animation.
    await Promise.race([
      control.value.flyTo(tool.id),
      new Promise((resolve) => setTimeout(resolve, FLY_TIMEOUT_MS)),
    ])
  }
  if (!unmounted) router.push(tool.route)
}

function callSite() {
  const dice: Dice = [rollDie(), rollDie()]
  control.value?.showDice(dice, ROLL_MS / 1000)
  speech.value = 'Hmm, let me check the dice...'
  clearTimeout(callTimer)
  callTimer = setTimeout(() => {
    speech.value = calls[siteFor(dice)]
  }, ROLL_MS)
}

function movePointer(event: PointerEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  control.value?.setPointer(
    ((event.clientX - box.left) / box.width) * 2 - 1,
    1 - ((event.clientY - box.top) / box.height) * 2,
  )
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

onMounted(async () => {
  try {
    const { createMissionControl } = await import('@/scene/missionControl')
    if (unmounted || !canvas.value) return

    control.value = createMissionControl(canvas.value, {
      reducedMotion: prefersReducedMotion(),
      onLayout(id, { left, top, width, height }) {
        const link = links.value[tools.findIndex((tool) => tool.id === id)]
        if (!link) return
        link.style.transform = `translate(${left}px, ${top}px)`
        link.style.width = `${width}px`
        link.style.height = `${height}px`
      },
    })
    if (cameFrom) control.value.flyFrom(cameFrom.id)
  } catch (error) {
    // Without 3D support the tool cards below still lead everywhere.
    console.error('Mission Control could not start:', error)
    speech.value = 'My monitors are down. Use the tools below!'
    return
  }

  const deals = await fetchSkins(4).catch(() => ({ items: [] }))
  control.value?.setDeals(deals.items)
})

onBeforeUnmount(() => {
  unmounted = true
  clearTimeout(callTimer)
  control.value?.dispose()
  control.value = null
})
</script>

<template>
  <header
    class="stage"
    :class="{ ready: control, leaving, returning: cameFrom }"
    @pointermove="movePointer"
    @pointerleave="control?.setPointer(0, 0)"
  >
    <canvas ref="canvas" aria-hidden="true"></canvas>

    <div class="title">
      <h1>MonkeyHacks</h1>
      <p>Quick CS2 tools, run by a monkey.</p>
    </div>

    <nav aria-label="Monitors">
      <RouterLink v-for="tool in tools" :key="tool.id" v-slot="{ href }" :to="tool.route" custom>
        <a
          ref="links"
          :href="href"
          class="monitor"
          :aria-label="tool.title"
          @pointerenter="focusTool(tool)"
          @pointerleave="focusTool(null)"
          @focus="focusTool(tool)"
          @blur="focusTool(null)"
          @click="openTool($event, tool)"
        ></a>
      </RouterLink>
    </nav>

    <div class="dialogue">
      <p role="status">{{ speech }}</p>
      <button type="button" class="button button-primary" @click="callSite">Pick Our Site</button>
    </div>
  </header>
</template>

<style scoped>
.stage {
  position: relative;
  height: 92svh;
  min-height: 520px;
  max-height: 1000px;
  overflow: hidden;
  background: #0b1017;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 700ms ease;
}

.ready canvas {
  opacity: 1;
}

.returning canvas {
  transition: none;
}

.title {
  position: absolute;
  inset: clamp(0.8rem, 2.5vh, 1.6rem) 1rem auto;
  text-align: center;
  pointer-events: none;
  transition: opacity 300ms ease;
}

h1 {
  color: #fff3e2;
  font-size: clamp(2rem, min(7vh, 12vw), 4rem);
  font-weight: 800;
  line-height: 1.05;
  text-shadow:
    0 0 8px rgba(255, 160, 80, 0.9),
    0 0 28px rgba(255, 130, 50, 0.7),
    0 0 60px rgba(255, 110, 30, 0.5);
}

.monitor {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 10px;
}

.dialogue {
  position: absolute;
  bottom: clamp(0.8rem, 2.5vh, 1.5rem);
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: min(560px, calc(100% - 1.6rem));
  padding: 0.7rem 0.8rem 0.7rem 1.1rem;
  border: 1px solid var(--accent-line);
  border-radius: 12px;
  background: rgba(15, 19, 25, 0.88);
  transform: translateX(-50%);
  transition: opacity 300ms ease;
}

.dialogue p {
  font-weight: 700;
}

.dialogue .button {
  flex-shrink: 0;
}

.leaving .title,
.leaving .dialogue {
  opacity: 0;
}
</style>

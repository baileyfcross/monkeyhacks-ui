import { siteFor, type Dice } from '@/games/siteRoller'
import { formatPrice, type Skin } from '@/utils/skins'

export const SCREEN_WIDTH = 512
export const SCREEN_HEIGHT = 384

export type ToolId = 'deals' | 'duel' | 'roller' | 'plinko'

export interface ScreenState {
  /** Undefined while loading, empty if prices are unavailable. */
  deals?: Skin[]
  /** The monkey's latest roll. */
  dice?: Dice
  /** Scene time until which the dice keep tumbling. */
  rollingUntil: number
}

export const tints: Record<ToolId, string> = {
  deals: '#6dffb0',
  duel: '#ff7a5c',
  roller: '#ffc36b',
  plinko: '#9d8cff',
}

const titles: Record<ToolId, string> = {
  deals: 'SKIN DEALS',
  duel: 'AIM DUEL',
  roller: 'SITE ROLLER',
  plinko: 'PLINKO',
}

type Context = CanvasRenderingContext2D
type Draw = (ctx: Context, time: number, state: ScreenState) => void

const TAU = Math.PI * 2
const font = (ctx: Context, size: number) => {
  ctx.font = `bold ${size}px "Courier New", monospace`
}

const drawDeals: Draw = (ctx, time, { deals }) => {
  font(ctx, 24)
  if (!deals?.length) {
    ctx.fillText(deals ? 'NO SIGNAL' : `CONNECTING${'.'.repeat((time * 3) % 4)}`, 32, 130)
    font(ctx, 20)
    ctx.fillText('Open to browse prices', 32, 170)
    return
  }

  deals.slice(0, 4).forEach((deal, index) => {
    const y = 112 + index * 60
    const name = deal.title.length > 33 ? `${deal.title.slice(0, 32)}…` : deal.title
    font(ctx, 22)
    ctx.fillStyle = '#e8fff2'
    ctx.fillText(name, 28, y)
    ctx.fillStyle = tints.deals
    ctx.fillText(
      `${formatPrice(deal.price)}  -${Math.round((deal.discount ?? 0) * 100)}%`,
      28,
      y + 25,
    )
  })
}

const drawDuel: Draw = (ctx, time) => {
  // A target pops up, the crosshair snaps to it, then it bursts.
  const shot = Math.floor(time / 1.4)
  const phase = (time / 1.4) % 1
  const spot = (index: number) => ({
    x: 90 + ((index * 137) % 330),
    y: 125 + ((index * 83) % 170),
  })
  const from = spot(shot)
  const to = spot(shot + 1)
  const aim = Math.min(1, phase * 2.2) ** 0.4
  const x = from.x + (to.x - from.x) * aim
  const y = from.y + (to.y - from.y) * aim
  const hit = phase > 0.6

  ctx.globalAlpha = hit ? Math.max(0, 1 - (phase - 0.6) * 3) : 1
  ctx.beginPath()
  ctx.arc(to.x, to.y, hit ? 24 + (phase - 0.6) * 110 : 24, 0, TAU)
  if (hit) ctx.stroke()
  else ctx.fill()
  ctx.globalAlpha = 1

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 4
  ctx.beginPath()
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    ctx.moveTo(x + dx * 12, y + dy * 12)
    ctx.lineTo(x + dx * 34, y + dy * 34)
  }
  ctx.stroke()
  font(ctx, 22)
  ctx.fillText('FIRST TO 7', 28, 350)
}

function drawDie(ctx: Context, x: number, y: number, value: number, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = tints.roller
  ctx.beginPath()
  ctx.roundRect(-55, -55, 110, 110, 18)
  ctx.fill()
  ctx.fillStyle = '#1b1206'
  const pips: [number, number][] = []
  if (value % 2) pips.push([0, 0])
  if (value > 1) pips.push([-1, -1], [1, 1])
  if (value > 3) pips.push([1, -1], [-1, 1])
  if (value === 6) pips.push([-1, 0], [1, 0])
  for (const [px, py] of pips) {
    ctx.beginPath()
    ctx.arc(px * 30, py * 30, 10, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

const drawRoller: Draw = (ctx, time, { dice, rollingUntil }) => {
  const rolling = time < rollingUntil
  const seed = Math.floor(time * (rolling ? 12 : 0.5))
  const wobble = rolling ? Math.sin(time * 22) * 0.5 : Math.sin(time * 1.5) * 0.08
  const showResult = dice && !rolling
  const [first, second] = showResult ? dice : [1 + ((seed * 5) % 6), 1 + ((seed * 7 + 2) % 6)]
  drawDie(ctx, 175, 180, first, wobble)
  drawDie(ctx, 337, 180, second, -wobble)

  ctx.fillStyle = '#fff4dd'
  ctx.textAlign = 'center'
  font(ctx, 42)
  const idleText = rolling ? '...' : 'A, B OR MID?'
  const text = showResult ? `GO ${siteFor(dice).toUpperCase()}!` : idleText
  ctx.fillText(text, SCREEN_WIDTH / 2, 312)
  ctx.textAlign = 'left'
}

const drawPlinko: Draw = (ctx, time) => {
  const left = (row: number) => 256 - row * 27
  for (let row = 0; row < 6; row += 1) {
    for (let peg = 0; peg <= row; peg += 1) {
      ctx.beginPath()
      ctx.arc(left(row) + peg * 54, 105 + row * 38, 6, 0, TAU)
      ctx.fill()
    }
  }

  // Three balls bounce down different, repeating paths.
  for (let ball = 0; ball < 3; ball += 1) {
    const progress = time * 2.2 + ball * 2.4
    const drop = Math.floor(progress / 7)
    const row = Math.floor(progress % 7)
    const step = progress % 1
    const goesRight = (index: number) => ((drop * 31 + ball * 17 + index * 13) % 7) % 2
    let x = 256
    for (let index = 0; index < row; index += 1) x += goesRight(index) ? 27 : -27
    x += (goesRight(row) ? 27 : -27) * step
    const y = 80 + (row + step) * 38 - Math.sin(step * Math.PI) * 16

    ctx.fillStyle = ['#ffb45e', '#ff6fa8', '#5ee6ff'][ball]!
    ctx.beginPath()
    ctx.arc(x, y, 13, 0, TAU)
    ctx.fill()
  }
}

const drawers: Record<ToolId, Draw> = {
  deals: drawDeals,
  duel: drawDuel,
  roller: drawRoller,
  plinko: drawPlinko,
}

/** Draws one frame of a monitor, with its title bar and old-screen effects. */
export function drawScreen(
  ctx: Context,
  id: ToolId,
  time: number,
  active: boolean,
  state: ScreenState,
) {
  const tint = tints[id]
  ctx.globalAlpha = 1
  ctx.fillStyle = '#060a0f'
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)
  ctx.globalAlpha = active ? 0.24 : 0.1
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)
  ctx.globalAlpha = 1

  ctx.fillRect(0, 0, SCREEN_WIDTH, 58)
  ctx.fillStyle = '#060a0f'
  font(ctx, 32)
  ctx.fillText(titles[id], 28, 40)
  ctx.textAlign = 'right'
  font(ctx, 24)
  ctx.fillText(active ? 'OPEN >>' : '>>', SCREEN_WIDTH - 28, 38)
  ctx.textAlign = 'left'

  ctx.fillStyle = tint
  ctx.strokeStyle = tint
  ctx.lineWidth = 4
  drawers[id](ctx, time, state)

  // Scanlines and a slow rolling band
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
  for (let y = 0; y < SCREEN_HEIGHT; y += 4) ctx.fillRect(0, y, SCREEN_WIDTH, 1.5)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)'
  ctx.fillRect(0, ((time * 70) % (SCREEN_HEIGHT + 80)) - 80, SCREEN_WIDTH, 80)
}

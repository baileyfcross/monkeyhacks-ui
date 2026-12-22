import { SLOT_COUNT, dropX, slotCenter, type Board, type Hit, type PlinkoSnapshot } from './plinko'

export const SLOT_COLORS = [
  '#ff6fa8',
  '#ffb45e',
  '#5ee6ff',
  '#9d8cff',
  '#5ee6ff',
  '#ffb45e',
  '#ff6fa8',
]
const PEG_COLOR = '#a99bff'
const HIT_FADE_MS = 550
const SLOT_FADE_MS = 900
const DIVIDER_WIDTH = 10

type Context = CanvasRenderingContext2D

/** Glows are drawn once per color and reused, which is much faster than canvas shadows. */
const glows = new Map<string, HTMLCanvasElement>()

function glowFor(color: string) {
  let glow = glows.get(color)
  if (!glow) {
    glow = document.createElement('canvas')
    glow.width = 128
    glow.height = 128
    const ctx = glow.getContext('2d')!
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, `${color}cc`)
    gradient.addColorStop(0.35, `${color}44`)
    gradient.addColorStop(1, `${color}00`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
    glows.set(color, glow)
  }
  return glow
}

function drawGlow(ctx: Context, x: number, y: number, radius: number, color: string, alpha = 1) {
  ctx.globalAlpha = alpha
  ctx.drawImage(glowFor(color), x - radius, y - radius, radius * 2, radius * 2)
  ctx.globalAlpha = 1
}

function fillCircle(ctx: Context, x: number, y: number, radius: number) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
}

/** Goes from 1 at the moment of a hit down to 0. */
const strength = (hit: Hit | undefined, time: number, fade: number) =>
  hit ? Math.max(0, 1 - (time - hit.time) / fade) : 0

function drawBackground(ctx: Context, { width, height }: Board) {
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#1d1440')
  sky.addColorStop(0.55, '#120d2b')
  sky.addColorStop(1, '#0a0818')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  drawGlow(ctx, width / 2, 0, width * 0.65, '#7a5cff', 0.4)
}

function drawSlots(ctx: Context, board: Board, hits: Map<number, Hit>, time: number) {
  const { height, dividerTop, slotWidth } = board
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 ${Math.min(24, slotWidth * 0.36)}px Helvetica, Arial, sans-serif`

  for (let slot = 0; slot < SLOT_COUNT; slot += 1) {
    const color = SLOT_COLORS[slot]!
    const center = slotCenter(board, slot)
    const lit = strength(hits.get(slot), time, SLOT_FADE_MS)
    const top = dividerTop - lit * 40

    const light = ctx.createLinearGradient(0, height, 0, top)
    light.addColorStop(0, color)
    light.addColorStop(1, `${color}00`)
    ctx.globalAlpha = 0.3 + lit * 0.6
    ctx.fillStyle = light
    ctx.fillRect(center - slotWidth / 2, top, slotWidth, height - top)
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.fillRect(center - slotWidth / 2, height - 4, slotWidth, 4)

    ctx.fillStyle = lit ? '#ffffff' : color
    ctx.fillText(String(slot + 1), center, height - 30 - lit * 6)
  }
}

function drawFrame(ctx: Context, board: Board) {
  const { left, right, height, dividerTop } = board

  // Dividers, with the outer two hidden behind the walls
  const metal = ctx.createLinearGradient(0, dividerTop, 0, height)
  metal.addColorStop(0, '#d8d0ff')
  metal.addColorStop(0.15, '#7565c9')
  metal.addColorStop(1, '#2c2459')
  ctx.fillStyle = metal
  for (let index = 1; index < SLOT_COUNT; index += 1) {
    const x = slotCenter(board, index - 0.5) - DIVIDER_WIDTH / 2
    ctx.beginPath()
    ctx.roundRect(x, dividerTop, DIVIDER_WIDTH, height, DIVIDER_WIDTH / 2)
    ctx.fill()
  }

  for (const [edge, x, width] of [
    [left, 0, left],
    [right, right, board.width - right],
  ] as const) {
    ctx.fillStyle = '#0b0819'
    ctx.fillRect(x, 0, width, height)
    ctx.fillStyle = `${PEG_COLOR}33`
    ctx.fillRect(edge - 4, 0, 8, height)
    ctx.fillStyle = PEG_COLOR
    ctx.fillRect(edge - 1, 0, 2, height)
  }
}

function drawAim(ctx: Context, board: Board, aim: number) {
  const { ballRadius, dropY: y, dividerTop } = board
  const x = dropX(board, aim)

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([4, 8])
  ctx.beginPath()
  ctx.moveTo(x, y + ballRadius)
  ctx.lineTo(x, dividerTop)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.beginPath()
  ctx.arc(x, y, ballRadius, 0, Math.PI * 2)
  ctx.stroke()
}

/** Draws one frame. `aim` is where the next ball would drop, from 0 to 1 across the board. */
export function drawPlinko(
  ctx: Context,
  { board, pegs, pegHits, slotHits, balls, time }: PlinkoSnapshot,
  aim: number | null,
) {
  drawBackground(ctx, board)
  drawSlots(ctx, board, slotHits, time)
  drawFrame(ctx, board)
  if (aim !== null) drawAim(ctx, board, aim)

  ctx.globalCompositeOperation = 'lighter'
  for (const peg of pegs) {
    const { x, y } = peg.position
    const hit = pegHits.get(peg)
    const lit = strength(hit, time, HIT_FADE_MS)
    drawGlow(ctx, x, y, board.pegRadius * 3, PEG_COLOR, 0.55)
    if (!hit || !lit) continue

    drawGlow(ctx, x, y, board.pegRadius * 6, hit.color, lit)
    ctx.globalAlpha = lit
    ctx.strokeStyle = hit.color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, board.pegRadius * (1 + (1 - lit) * 3), 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  for (const [body, { color, trail }] of balls) {
    const radius = body.circleRadius ?? board.ballRadius
    ctx.fillStyle = color
    trail.forEach(({ x, y }, index) => {
      const age = (index + 1) / trail.length
      ctx.globalAlpha = age * 0.16
      fillCircle(ctx, x, y, radius * age)
    })
    drawGlow(ctx, body.position.x, body.position.y, radius * 3, color, 0.8)
  }
  ctx.globalCompositeOperation = 'source-over'

  // Solid shapes go on top of the glows, with a small highlight to make them look round.
  for (const peg of pegs) {
    const { x, y } = peg.position
    const lit = strength(pegHits.get(peg), time, HIT_FADE_MS)
    ctx.fillStyle = lit > 0.3 ? '#ffffff' : PEG_COLOR
    fillCircle(ctx, x, y, board.pegRadius)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    fillCircle(ctx, x - board.pegRadius * 0.3, y - board.pegRadius * 0.3, board.pegRadius * 0.35)
  }
  for (const [body, { color }] of balls) {
    const { x, y } = body.position
    const radius = body.circleRadius ?? board.ballRadius
    ctx.fillStyle = color
    fillCircle(ctx, x, y, radius)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    fillCircle(ctx, x - radius * 0.32, y - radius * 0.34, radius * 0.28)
  }
}

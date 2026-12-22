import { Bodies, Body, Composite, Engine, Events } from 'matter-js'

export const SLOT_COUNT = 7
const PEG_ROWS = 8
const GRAVITY = 0.72
const MAX_BALL_SPEED = 11
const RESTING_SPEED = 0.05
/** Balls start up to this many pixels off target, so no two drops are the same. */
const DROP_SPREAD = 3
const TRAIL_LENGTH = 14
const BALL_COLORS = ['#ffb45e', '#ff6fa8', '#5ee6ff', '#8dffb0']

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function measureBoard(width: number, height: number) {
  const pegRadius = clamp(width / 85, 5, 9)
  const left = Math.max(22, pegRadius * 2.8)
  const top = Math.max(48, height * 0.1)
  const slotHeight = Math.max(96, height * 0.18)
  const slotWidth = (width - left * 2) / SLOT_COUNT
  const wallGap = slotWidth / 2 - pegRadius
  // Small enough to fall between the wall and the nearest peg on narrow boards.
  const ballRadius = Math.min(clamp(width / 42, 6, 11), wallGap * 0.4)

  return {
    width,
    height,
    pegRadius,
    ballRadius,
    left,
    right: width - left,
    top,
    dropY: Math.max(ballRadius + 14, top - ballRadius - 10),
    slotTop: height - slotHeight,
    dividerTop: height - slotHeight - 24,
    slotWidth,
    rowHeight: (height - top - slotHeight - 24) / PEG_ROWS,
  }
}

export type Board = ReturnType<typeof measureBoard>

/** The last ball to touch a peg or land in a slot, so it can light up. */
export interface Hit {
  color: string
  time: number
}

interface Ball {
  color: string
  /** Recent positions, oldest first. */
  trail: { x: number; y: number }[]
}

export const slotCenter = ({ left, slotWidth }: Board, slot: number) =>
  left + (slot + 0.5) * slotWidth

/** Turns a position from 0 to 1 across the board into where a ball can really drop. */
export const dropX = ({ width, left, right, ballRadius }: Board, position: number) =>
  clamp(position * width, left + ballRadius + 12, right - ballRadius - 12)

const block = (x: number, y: number, width: number, height: number) =>
  Bodies.rectangle(x, y, width, height, { isStatic: true })

function createWalls({ width, height, left, right }: Board) {
  const innerWidth = right - left
  return [
    block(left - 7, height / 2, 14, height),
    block(right + 7, height / 2, 14, height),
    block(width / 2, 6, innerWidth + 8, 12),
    block(width / 2, height + 6, innerWidth + 14, 12),
  ]
}

/** Rows alternate between pegs centered over the slots and pegs over the dividers. */
function createPegs(board: Board) {
  return Array.from({ length: PEG_ROWS }, (_, row) => {
    const isCentered = row % 2 === 0

    return Array.from({ length: isCentered ? SLOT_COUNT : SLOT_COUNT - 1 }, (_, peg) =>
      Bodies.circle(
        slotCenter(board, isCentered ? peg : peg + 0.5),
        board.top + row * board.rowHeight,
        board.pegRadius,
        { isStatic: true, restitution: 1, friction: 0, frictionStatic: 0 },
      ),
    )
  }).flat()
}

function createDividers(board: Board) {
  const height = board.height - board.dividerTop
  return Array.from({ length: SLOT_COUNT + 1 }, (_, index) =>
    block(slotCenter(board, index - 0.5), board.height - height / 2, 10, height),
  )
}

/** Runs the Plinko physics. Drawing is in plinkoBoard.ts. Slots count from 0. */
export function createPlinko(onScore: (slot: number) => void) {
  const engine = Engine.create()
  engine.gravity.y = GRAVITY
  const balls = new Map<Body, Ball>()
  const pegHits = new Map<Body, Hit>()
  const slotHits = new Map<number, Hit>()
  let board = measureBoard(0, 0)
  let pegs: Body[] = []
  let dropCount = 0

  function removeBall(ball: Body) {
    balls.delete(ball)
    Composite.remove(engine.world, ball)
  }

  Events.on(engine, 'beforeUpdate', () => {
    for (const [ball, { color, trail }] of balls) {
      trail.push({ ...ball.position })
      if (trail.length > TRAIL_LENGTH) trail.shift()

      if (ball.speed > MAX_BALL_SPEED) Body.setSpeed(ball, MAX_BALL_SPEED)
      // Tip over any ball that has come to rest on a peg.
      if (ball.speed < RESTING_SPEED) Body.setVelocity(ball, { x: Math.random() * 2 - 1, y: 0 })

      if (ball.position.y >= board.slotTop - 8) {
        const column = Math.floor((ball.position.x - board.left) / board.slotWidth)
        const slot = clamp(column, 0, SLOT_COUNT - 1)
        slotHits.set(slot, { color, time: engine.timing.timestamp })
        removeBall(ball)
        onScore(slot)
      }
    }
  })

  Events.on(engine, 'collisionStart', ({ pairs }) => {
    for (const { bodyA, bodyB } of pairs) {
      const [ball, other] = balls.has(bodyA) ? [bodyA, bodyB] : [bodyB, bodyA]
      const color = balls.get(ball)?.color
      if (color) pegHits.set(other, { color, time: engine.timing.timestamp })
    }
  })

  return {
    engine,

    /** Everything needed to draw the current frame. */
    snapshot: () => ({ board, pegs, pegHits, slotHits, balls, time: engine.timing.timestamp }),

    /** Rebuilds the board. Balls in play keep their relative position. */
    resize(width: number, height: number) {
      const previous = board
      board = measureBoard(width, height)
      pegs = createPegs(board)
      pegHits.clear()

      Composite.clear(engine.world, false)
      Composite.add(engine.world, [
        ...createWalls(board),
        ...pegs,
        ...createDividers(board),
        ...balls.keys(),
      ])
      for (const [ball, { trail }] of balls) {
        trail.length = 0
        Body.setPosition(ball, {
          x: (ball.position.x / previous.width) * width,
          y: (ball.position.y / previous.height) * height,
        })
      }
    },

    /** Drops a ball at a position from 0 (left edge) to 1 (right edge) of the board. */
    drop(position: number) {
      const spread = (Math.random() * 2 - 1) * DROP_SPREAD
      const ball = Bodies.circle(
        dropX(board, position + spread / board.width),
        board.dropY,
        board.ballRadius,
        { restitution: 0.62, friction: 0.02, frictionAir: 0.01, density: 0.0012 },
      )
      balls.set(ball, { color: BALL_COLORS[dropCount % BALL_COLORS.length]!, trail: [] })
      dropCount += 1
      Composite.add(engine.world, ball)
    },

    clear() {
      for (const ball of balls.keys()) removeBall(ball)
    },
  }
}

export type PlinkoSnapshot = ReturnType<ReturnType<typeof createPlinko>['snapshot']>

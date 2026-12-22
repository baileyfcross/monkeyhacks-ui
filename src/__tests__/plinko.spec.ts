import { Composite, Engine } from 'matter-js'
import { describe, expect, it, vi } from 'vitest'
import { SLOT_COUNT, createPlinko } from '../games/plinko'

const run = (engine: Engine, seconds: number) => {
  for (let step = 0; step < seconds * 60; step += 1) Engine.update(engine, 1000 / 60)
}

describe('plinko', () => {
  // Balls once balanced on the center peg, or wedged beside the wall on narrow boards.
  it.each([250, 330, 560, 640, 900])('never gets a ball stuck on a %dpx board', (width) => {
    const slots: number[] = []
    const plinko = createPlinko((slot) => slots.push(slot))
    plinko.resize(width, 460)

    for (let index = 0; index < 60; index += 1) {
      plinko.drop(index % 2 ? 0.5 : index / 59)
      run(plinko.engine, 0.2)
    }
    run(plinko.engine, 15)

    expect(slots).toHaveLength(60)
    expect(slots.every((slot) => slot >= 0 && slot < SLOT_COUNT)).toBe(true)
    expect(new Set(slots).size).toBeGreaterThan(2)
  })

  it('keeps falling balls when the board is resized', () => {
    const onScore = vi.fn()
    const plinko = createPlinko(onScore)
    plinko.resize(640, 500)
    plinko.drop(0.5)
    run(plinko.engine, 0.5)

    plinko.resize(330, 440)
    run(plinko.engine, 15)
    expect(onScore).toHaveBeenCalledTimes(1)
  })

  it('clears every ball without scoring it', () => {
    const onScore = vi.fn()
    const plinko = createPlinko(onScore)
    plinko.resize(640, 500)
    const emptyBoard = Composite.allBodies(plinko.engine.world).length

    plinko.drop(0.2)
    plinko.drop(0.8)
    plinko.clear()
    expect(Composite.allBodies(plinko.engine.world)).toHaveLength(emptyBoard)
    run(plinko.engine, 10)
    expect(onScore).not.toHaveBeenCalled()
  })
})

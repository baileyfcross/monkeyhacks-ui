import { expect, it } from 'vitest'
import { siteFor } from '../games/siteRoller'

it('gives every site the same chance', () => {
  const counts = { A: 0, B: 0, Mid: 0 }
  for (let first = 1; first <= 6; first += 1) {
    for (let second = 1; second <= 6; second += 1) counts[siteFor([first, second])] += 1
  }
  expect(counts).toEqual({ A: 12, B: 12, Mid: 12 })
})

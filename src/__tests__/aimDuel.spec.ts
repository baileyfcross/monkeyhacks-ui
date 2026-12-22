import { describe, expect, it } from 'vitest'
import {
  evaluateDecision,
  generateRound,
  recommendBuy,
  totalSpend,
  winChance,
  type PlayerDecision,
  type RoundContext,
} from '../games/aimDuel'

const round: RoundContext = {
  side: 'T',
  previousRound: 'Won previous round',
  playerMoney: 5000,
  teamEconomy: 'Stable',
  recommendedBuy: recommendBuy(5000, 'Won previous round'),
  enemyWeapon: 'AK-47',
  enemyArmor: false,
  enemyPosition: 'Rotating',
  range: 'Mid',
  enemyBehavior: 'Jiggle peeking',
  enemyUtility: 'Low utility threat',
}

const decision: PlayerDecision = {
  weapon: 'AK-47',
  armor: true,
  utility: 'Smoke',
  action: 'Dry peek',
}

describe('aim duel', () => {
  it('adds up the cost of a buy', () => {
    expect(totalSpend(decision)).toBe(4000)
    expect(totalSpend({ ...decision, armor: false, utility: 'None' })).toBe(2700)
  })

  it('scores a full buy with armor', () => {
    expect(evaluateDecision(round, decision).score).toBe(9)
    expect(winChance(round, decision)).toBeCloseTo(0.59)
  })

  it.each([
    [1500, 'Lost previous round'],
    [2000, 'Eco round'],
  ] as const)('rewards saving with $%d after "%s"', (money, previousRound) => {
    const ecoRound = {
      ...round,
      playerMoney: money,
      recommendedBuy: recommendBuy(money, previousRound),
    }
    const save: PlayerDecision = { ...decision, weapon: 'P250', armor: false, utility: 'None' }

    expect(evaluateDecision(ecoRound, save).notes).toContain(
      '+8% economy discipline on eco recommendation',
    )
  })

  it('keeps the odds between 4% and 96%', () => {
    for (let index = 0; index < 200; index += 1) {
      const chance = winChance(generateRound(), decision)
      expect(chance).toBeGreaterThanOrEqual(0.04)
      expect(chance).toBeLessThanOrEqual(0.96)
    }
  })
})

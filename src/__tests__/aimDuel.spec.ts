import { describe, expect, it } from 'vitest'
import {
  actualOdds,
  choiceCost,
  createMatch,
  estimateOdds,
  isOver,
  likelyWeapons,
  playRound,
  weaponsFor,
  type Choice,
  type Match,
} from '../games/aimDuel'

const WIN = () => 0
const LOSE = () => 0.99

const match: Match = {
  round: 2,
  side: 'T',
  score: 1,
  enemyScore: 0,
  money: 5000,
  enemyMoney: 5000,
  losses: 0,
  enemyLosses: 1,
  weapon: 'Glock-18',
  armor: false,
  enemy: {
    buy: 'Full buy',
    weapon: 'AWP',
    stance: 'Holding an angle',
    range: 'Long',
    hasFlash: false,
  },
}
const choice: Choice = { weapon: 'AK-47', armor: true, play: 'Flash and swing' }

describe('aim duel', () => {
  it('only charges for gear the player does not own', () => {
    expect(choiceCost(match, choice)).toBe(4000)
    expect(choiceCost({ ...match, weapon: 'AK-47', armor: true }, choice)).toBe(300)
    expect(() => playRound({ ...match, money: 3999 }, choice)).toThrow('afford')
  })

  it('offers each side its own weapons', () => {
    expect(weaponsFor('T')).toContain('AK-47')
    expect(weaponsFor('T')).not.toContain('M4A1-S')
    expect(weaponsFor('CT')).toContain('AWP')
  })

  it('keeps gear after a win and loses it after a loss', () => {
    const won = playRound(match, choice, WIN)
    expect(won.next).toMatchObject({ score: 2, money: 4550, weapon: 'AK-47', armor: true })

    const lost = playRound(match, choice, LOSE)
    expect(lost.next).toMatchObject({
      enemyScore: 1,
      money: 2400,
      weapon: 'Glock-18',
      armor: false,
    })
  })

  it('pays more for each loss in a row', () => {
    expect(playRound({ ...match, losses: 1 }, choice, LOSE).reward).toBe(1900)
    expect(playRound({ ...match, losses: 9 }, choice, LOSE).reward).toBe(3400)
  })

  it('swaps sides and resets money at halftime', () => {
    const { isHalftime, next } = playRound({ ...match, round: 6 }, choice, WIN)
    expect(isHalftime).toBe(true)
    expect(next).toMatchObject({ side: 'CT', money: 800, weapon: 'USP-S', armor: false })
  })

  it('rewards the right play for the situation', () => {
    const odds = (play: Choice['play']) => estimateOdds(match, { ...choice, play }).chance
    expect(odds('Molotov them out')).toBeGreaterThan(odds('Dry peek'))
    expect(actualOdds(match, { ...choice, play: 'Smoke and close in' })).toBeGreaterThan(
      actualOdds(match, { ...choice, play: 'Dry peek' }),
    )
  })

  it('finishes every match within 13 rounds with valid money and weapons', () => {
    for (let index = 0; index < 200; index += 1) {
      let current = createMatch()
      while (!isOver(current)) {
        expect(current.money).toBeGreaterThanOrEqual(0)
        expect(current.enemyMoney).toBeGreaterThanOrEqual(0)
        expect(likelyWeapons(current.enemy.buy, current.side === 'T' ? 'CT' : 'T')).toContain(
          current.enemy.weapon,
        )
        current = playRound(current, {
          weapon: current.weapon,
          armor: current.armor,
          play: 'Hold the angle',
        }).next
      }
      expect(current.score + current.enemyScore).toBeLessThanOrEqual(13)
    }
  })
})

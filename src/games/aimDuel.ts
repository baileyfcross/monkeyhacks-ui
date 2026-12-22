export const weaponData = {
  'AK-47': { Close: 0.77, Mid: 0.73, Long: 0.61, cost: 2700 },
  'M4A1-S': { Close: 0.72, Mid: 0.72, Long: 0.64, cost: 2900 },
  Galil: { Close: 0.67, Mid: 0.63, Long: 0.52, cost: 1800 },
  FAMAS: { Close: 0.66, Mid: 0.62, Long: 0.55, cost: 2050 },
  AWP: { Close: 0.61, Mid: 0.78, Long: 0.9, cost: 4750 },
  MP9: { Close: 0.78, Mid: 0.51, Long: 0.28, cost: 1250 },
  Deagle: { Close: 0.6, Mid: 0.52, Long: 0.45, cost: 700 },
  P250: { Close: 0.46, Mid: 0.41, Long: 0.28, cost: 300 },
} as const

const utilityCosts = { None: 0, Flashbang: 300, Smoke: 300, Molotov: 600 } as const
const ARMOR_COST = 1000

export const actions = [
  'Dry peek',
  'Shoulder bait',
  'Flash and swing',
  'Smoke isolate and peek',
  'Hold for teammate',
] as const

const moneyRanges = {
  'Won previous round': [3500, 6900],
  'Lost previous round': [1800, 3200],
  'Saved weapon': [2400, 5200],
  'Force buy situation': [1900, 3400],
  'Eco round': [1200, 2400],
} as const

const sides = ['T', 'CT'] as const
const economies = ['Weak', 'Stable', 'Strong'] as const
const ranges = ['Close', 'Mid', 'Long'] as const
const positions = ['Holding angle', 'Swinging', 'Rotating'] as const
const behaviors = ['Patient', 'Aggressive', 'Jiggle peeking'] as const
const enemyUtilities = ['Likely flash setup', 'Likely smoke setup', 'Low utility threat'] as const

export type WeaponName = keyof typeof weaponData
export type Utility = keyof typeof utilityCosts
export type Action = (typeof actions)[number]
type PreviousRound = keyof typeof moneyRanges
type Economy = (typeof economies)[number]

export const weapons = Object.keys(weaponData) as WeaponName[]
export const utilities = Object.keys(utilityCosts) as Utility[]
const previousRounds = Object.keys(moneyRanges) as PreviousRound[]

const enemyWeapons: Record<Economy, readonly WeaponName[]> = {
  Weak: ['Deagle', 'MP9', 'FAMAS', 'Galil', 'P250'],
  Stable: ['AK-47', 'M4A1-S', 'FAMAS', 'Galil', 'MP9', 'Deagle'],
  // Rifles are listed twice to make them twice as likely as the AWP.
  Strong: ['AK-47', 'M4A1-S', 'AWP', 'AK-47', 'M4A1-S'],
}

export interface BuyAdvice {
  label: string
  type: 'full' | 'light' | 'eco'
}

export interface RoundContext {
  side: (typeof sides)[number]
  previousRound: PreviousRound
  playerMoney: number
  teamEconomy: Economy
  recommendedBuy: BuyAdvice
  enemyWeapon: WeaponName
  enemyArmor: boolean
  enemyPosition: (typeof positions)[number]
  range: (typeof ranges)[number]
  enemyBehavior: (typeof behaviors)[number]
  enemyUtility: (typeof enemyUtilities)[number]
}

export interface PlayerDecision {
  weapon: WeaponName
  armor: boolean
  utility: Utility
  action: Action
}

function pickRandom<T>(options: readonly T[]): T {
  return options[Math.floor(Math.random() * options.length)] as T
}

export function recommendBuy(money: number, previousRound: PreviousRound): BuyAdvice {
  if (previousRound === 'Saved weapon') {
    return { label: 'Play around saved rifle, add utility', type: 'light' }
  }
  if (previousRound === 'Force buy situation') {
    return { label: 'Light force with armor and utility', type: 'light' }
  }
  if (previousRound === 'Eco round') return { label: 'Hard eco or pistols only', type: 'eco' }

  if (money >= 4300) return { label: 'Full buy', type: 'full' }
  if (money >= 2800) return { label: 'Save or light force', type: 'light' }
  return { label: 'Eco round recommended', type: 'eco' }
}

export function generateRound(): RoundContext {
  const previousRound = pickRandom(previousRounds)
  const [minMoney, maxMoney] = moneyRanges[previousRound]
  const playerMoney = Math.round((minMoney + Math.random() * (maxMoney - minMoney)) / 50) * 50
  const teamEconomy = pickRandom(economies)

  return {
    side: pickRandom(sides),
    previousRound,
    playerMoney,
    teamEconomy,
    recommendedBuy: recommendBuy(playerMoney, previousRound),
    enemyWeapon: pickRandom(enemyWeapons[teamEconomy]),
    enemyArmor: Math.random() > 0.28,
    enemyPosition: pickRandom(positions),
    range: pickRandom(ranges),
    enemyBehavior: pickRandom(behaviors),
    enemyUtility: pickRandom(enemyUtilities),
  }
}

export function totalSpend({ weapon, armor, utility }: PlayerDecision): number {
  return weaponData[weapon].cost + (armor ? ARMOR_COST : 0) + utilityCosts[utility]
}

/** Scores the decision in percentage points and explains each modifier. */
export function evaluateDecision(round: RoundContext, decision: PlayerDecision) {
  const spend = totalSpend(decision)
  const notes: string[] = []
  let score = 0

  const modify = (points: number, reason: string) => {
    score += points
    notes.push(`${points > 0 ? '+' : ''}${points}% ${reason}`)
  }

  if (spend > round.playerMoney) modify(-22, 'plan exceeds your money')
  else notes.push('Budget check passed')

  if (round.recommendedBuy.type === 'eco') {
    if (spend <= 1800) modify(8, 'economy discipline on eco recommendation')
    else modify(-10, 'over-commit on eco recommendation')
  }

  if (round.recommendedBuy.type === 'full') {
    if (spend >= 3200) modify(6, 'full buy aligns with recommendation')
    else modify(-6, 'under-buy on full buy recommendation')
  }

  if (round.enemyPosition === 'Holding angle') {
    if (decision.action === 'Dry peek') modify(-12, 'dry peeking held angle')
    if (decision.action === 'Flash and swing') {
      if (decision.utility === 'Flashbang') modify(12, 'flash entry into held angle')
      else modify(-5, 'flash action without flash')
    }
  }

  if (decision.action === 'Smoke isolate and peek') {
    if (decision.utility === 'Smoke') modify(8, 'smoke isolate used correctly')
    else modify(-4, 'smoke isolate called without smoke')
  }

  if (decision.armor) modify(3, 'armor durability')

  if (round.teamEconomy === 'Weak' && spend > round.playerMoney * 0.9) {
    modify(-6, 'little reserve in weak team economy')
  }

  if (decision.action === 'Hold for teammate') modify(4, 'lower-risk trade setup')

  return { score, notes }
}

export function winChance(round: RoundContext, decision: PlayerDecision): number {
  const advantage =
    weaponData[decision.weapon][round.range] - weaponData[round.enemyWeapon][round.range]
  let chance = 0.5 + advantage * 0.55 + evaluateDecision(round, decision).score / 100

  if (round.enemyArmor) chance -= 0.04
  if (round.enemyBehavior === 'Patient') chance -= 0.03
  if (round.enemyBehavior === 'Aggressive') chance += 0.02

  return Math.min(0.96, Math.max(0.04, chance))
}

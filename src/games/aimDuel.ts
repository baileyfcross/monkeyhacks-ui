/** Rules for the Aim Duel match: first to 7, sides swap after 6 rounds, money carries over. */
export const ROUNDS_TO_WIN = 7
const HALF_LENGTH = 6
const START_MONEY = 800
const MAX_MONEY = 16000
const WIN_REWARD = 3250
const KILL_REWARD = 300
const LOSS_REWARDS = [1400, 1900, 2400, 2900, 3400]
/** An even matchup slightly favors the enemy, so good reads and buys are needed to win. */
export const BASE_ODDS = 45
export const ARMOR_COST = 1000

export type Side = 'T' | 'CT'
export type Range = 'Close' | 'Mid' | 'Long'

interface Weapon {
  cost: number
  /** Leave out for weapons both sides can buy. */
  side?: Side
  power: Record<Range, number>
}

export const weapons = {
  'Glock-18': { cost: 0, side: 'T', power: { Close: 50, Mid: 40, Long: 26 } },
  'USP-S': { cost: 0, side: 'CT', power: { Close: 48, Mid: 43, Long: 32 } },
  'Desert Eagle': { cost: 700, power: { Close: 54, Mid: 50, Long: 43 } },
  'MAC-10': { cost: 1050, side: 'T', power: { Close: 76, Mid: 50, Long: 26 } },
  MP9: { cost: 1250, side: 'CT', power: { Close: 78, Mid: 51, Long: 28 } },
  'Galil AR': { cost: 1800, side: 'T', power: { Close: 67, Mid: 63, Long: 52 } },
  FAMAS: { cost: 1950, side: 'CT', power: { Close: 66, Mid: 62, Long: 55 } },
  'AK-47': { cost: 2700, side: 'T', power: { Close: 77, Mid: 74, Long: 64 } },
  'M4A1-S': { cost: 2900, side: 'CT', power: { Close: 74, Mid: 74, Long: 66 } },
  AWP: { cost: 4750, power: { Close: 58, Mid: 80, Long: 94 } },
} as const satisfies Record<string, Weapon>

export type WeaponName = keyof typeof weapons
const getWeapon = (name: WeaponName): Weapon => weapons[name]

export const stances = ['Holding an angle', 'Swinging wide', 'Jiggle peeking', 'Rotating'] as const
export type Stance = (typeof stances)[number]

interface Play {
  cost: number
  description: string
  /** Percentage points gained or lost against each enemy stance. */
  against: Record<Stance, number>
}

const matchups = (hold: number, swing: number, jiggle: number, rotate: number) => ({
  'Holding an angle': hold,
  'Swinging wide': swing,
  'Jiggle peeking': jiggle,
  Rotating: rotate,
})

export const plays = {
  'Dry peek': {
    cost: 0,
    description: 'Catches rotators off guard, but walks into held angles.',
    against: matchups(-12, -2, 0, 9),
  },
  'Hold the angle': {
    cost: 0,
    description: 'Punishes anyone swinging. Does little against patient players.',
    against: matchups(-6, 10, 0, 2),
  },
  'Bait the shot': {
    cost: 0,
    description: 'Shoulder peek first. Beats jigglers and wastes enemy flashes.',
    against: matchups(2, -6, 8, -4),
  },
  'Flash and swing': {
    cost: 300,
    description: 'Works against almost anything, best on held angles.',
    against: matchups(13, 5, 10, 12),
  },
  'Smoke and close in': {
    cost: 300,
    description: 'Moves the fight one range closer. Ruins an AWP.',
    against: matchups(4, -2, 4, 0),
  },
  'Molotov them out': {
    cost: 500,
    description: 'Forces out anyone sitting still. Wasted on moving targets.',
    against: matchups(16, -8, 8, -8),
  },
} as const satisfies Record<string, Play>

export type PlayName = keyof typeof plays

export type EnemyBuy = 'Eco' | 'Force buy' | 'Full buy'

export interface Enemy {
  buy: EnemyBuy
  /** Hidden from the player until the duel is over. */
  weapon: WeaponName
  stance: Stance
  range: Range
  hasFlash: boolean
}

export interface Match {
  round: number
  side: Side
  score: number
  enemyScore: number
  money: number
  enemyMoney: number
  losses: number
  enemyLosses: number
  /** Kept from the last round if the player survived. */
  weapon: WeaponName
  armor: boolean
  enemy: Enemy
}

export interface Choice {
  weapon: WeaponName
  armor: boolean
  play: PlayName
}

type Random = () => number

const pick = <T>(options: readonly T[], random: Random) =>
  options[Math.floor(random() * options.length)] as T
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const otherSide = (side: Side): Side => (side === 'T' ? 'CT' : 'T')
export const startingPistol = (side: Side): WeaponName => (side === 'T' ? 'Glock-18' : 'USP-S')

export const weaponsFor = (side: Side) =>
  (Object.keys(weapons) as WeaponName[]).filter((name) => (getWeapon(name).side ?? side) === side)

/** Weapons the enemy may have after this buy. Repeated entries are more likely. */
export function likelyWeapons(buy: EnemyBuy, side: Side): WeaponName[] {
  const isT = side === 'T'
  if (buy === 'Eco') return [startingPistol(side), startingPistol(side), 'Desert Eagle']
  if (buy === 'Force buy') {
    return [isT ? 'Galil AR' : 'FAMAS', isT ? 'MAC-10' : 'MP9', 'Desert Eagle']
  }
  const rifle = isT ? 'AK-47' : 'M4A1-S'
  return [rifle, rifle, rifle, 'AWP']
}

function createEnemy(side: Side, money: number, random: Random): Enemy {
  let buy: EnemyBuy = 'Eco'
  if (money >= 4200) buy = 'Full buy'
  else if (money >= 2800 && random() < 0.6) buy = 'Force buy'

  return {
    buy,
    weapon: pick(likelyWeapons(buy, side), random),
    stance: pick(stances, random),
    range: pick(['Close', 'Mid', 'Mid', 'Long'], random),
    hasFlash: buy !== 'Eco' && random() < 0.5,
  }
}

export function createMatch(random: Random = Math.random): Match {
  const side = pick(['T', 'CT'] as const, random)
  return {
    round: 1,
    side,
    score: 0,
    enemyScore: 0,
    money: START_MONEY,
    enemyMoney: START_MONEY,
    losses: 0,
    enemyLosses: 0,
    weapon: startingPistol(side),
    armor: false,
    enemy: createEnemy(otherSide(side), START_MONEY, random),
  }
}

export function choiceCost(match: Match, choice: Choice): number {
  return (
    (choice.weapon === match.weapon ? 0 : weapons[choice.weapon].cost) +
    (choice.armor && !match.armor ? ARMOR_COST : 0) +
    plays[choice.play].cost
  )
}

function fightRange(range: Range, play: PlayName): Range {
  if (play !== 'Smoke and close in') return range
  return range === 'Long' ? 'Mid' : 'Close'
}

function weaponPoints(match: Match, choice: Choice, enemyWeapon: WeaponName): number {
  const range = fightRange(match.enemy.range, choice.play)
  return (weapons[choice.weapon].power[range] - weapons[enemyWeapon].power[range]) * 0.55
}

function situationModifiers({ side, enemy }: Match, { armor, play }: Choice) {
  const modifiers = [
    {
      label: `${play} vs ${enemy.stance.toLowerCase()}`,
      points: plays[play].against[enemy.stance],
    },
  ]

  if (enemy.hasFlash) {
    modifiers.push(
      play === 'Bait the shot'
        ? { label: 'Baited out their flash', points: 6 }
        : { label: 'They have a flash', points: -4 },
    )
  }
  if (play === 'Hold the angle') {
    modifiers.push(
      side === 'CT'
        ? { label: 'Defending as CT', points: 3 }
        : { label: 'Waiting around as T', points: -4 },
    )
  }
  if (armor) modifiers.push({ label: 'You have armor', points: 6 })
  if (enemy.buy !== 'Eco') modifiers.push({ label: 'They have armor', points: -6 })

  return modifiers
}

const toChance = (points: number) => clamp(BASE_ODDS + points, 5, 95) / 100

/** Odds the player can see, averaged over the weapons the enemy is likely to have. */
export function estimateOdds(match: Match, choice: Choice) {
  const options = likelyWeapons(match.enemy.buy, otherSide(match.side))
  const matchup =
    options.reduce((sum, weapon) => sum + weaponPoints(match, choice, weapon), 0) / options.length
  const modifiers = [
    { label: `${choice.weapon} vs their likely weapons`, points: Math.round(matchup) },
    ...situationModifiers(match, choice),
  ]

  return {
    chance: toChance(modifiers.reduce((sum, { points }) => sum + points, 0)),
    modifiers,
  }
}

/** Real odds, using the weapon the enemy turned out to have. */
export function actualOdds(match: Match, choice: Choice): number {
  return toChance(
    weaponPoints(match, choice, match.enemy.weapon) +
      situationModifiers(match, choice).reduce((sum, { points }) => sum + points, 0),
  )
}

const lossReward = (losses: number) => LOSS_REWARDS[Math.min(losses, LOSS_REWARDS.length) - 1]!

export const isOver = ({ score, enemyScore }: Match) => Math.max(score, enemyScore) >= ROUNDS_TO_WIN

export function playRound(match: Match, choice: Choice, random: Random = Math.random) {
  const cost = choiceCost(match, choice)
  if (cost > match.money) throw new Error('Cannot afford this buy')

  const odds = actualOdds(match, choice)
  const won = random() < odds
  const losses = won ? 0 : match.losses + 1
  const enemyLosses = won ? match.enemyLosses + 1 : 0
  const reward = won ? WIN_REWARD + KILL_REWARD : lossReward(losses)
  const enemySpend = { Eco: 0, 'Force buy': 2600, 'Full buy': 3900 }[match.enemy.buy]
  // The enemy keeps their gear when they win, so they only pay for it when they lose.
  const enemyMoney = won
    ? match.enemyMoney - enemySpend + lossReward(enemyLosses)
    : match.enemyMoney + WIN_REWARD + KILL_REWARD

  const next: Match = {
    ...match,
    round: match.round + 1,
    score: match.score + (won ? 1 : 0),
    enemyScore: match.enemyScore + (won ? 0 : 1),
    money: Math.min(MAX_MONEY, match.money - cost + reward),
    enemyMoney: clamp(enemyMoney, 0, MAX_MONEY),
    losses,
    enemyLosses,
    weapon: won ? choice.weapon : startingPistol(match.side),
    armor: won && choice.armor,
  }

  const isHalftime = match.round === HALF_LENGTH
  if (isHalftime) {
    next.side = otherSide(match.side)
    next.money = START_MONEY
    next.enemyMoney = START_MONEY
    next.losses = 0
    next.enemyLosses = 0
    next.weapon = startingPistol(next.side)
    next.armor = false
  }
  next.enemy = createEnemy(otherSide(next.side), next.enemyMoney, random)

  return { won, odds, cost, reward, enemyWeapon: match.enemy.weapon, isHalftime, next }
}

export type RoundResult = ReturnType<typeof playRound>

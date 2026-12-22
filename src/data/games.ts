export interface GameInfo {
  icon: string
  title: string
  description: string
  route: string
  category: string
  buttonText: string
}

export const games: GameInfo[] = [
  {
    icon: '💸',
    title: 'Skin Deals & Prices',
    description: 'Find skins listed below their usual sale price and build a watchlist.',
    route: '/market',
    category: 'Market',
    buttonText: 'Find Deals',
  },
  {
    icon: '🎯',
    title: 'Aim Duel',
    description: 'Read the enemy, manage your money and win a first-to-7 match.',
    route: '/aim-duel',
    category: 'Mini Game',
    buttonText: 'Play Aim Duel',
  },
  {
    icon: '🎲',
    title: 'CS Site Roller',
    description: 'Let the dice pick A, B or Mid when nobody can decide.',
    route: '/diceGame',
    category: 'Utility',
    buttonText: 'Open Site Roller',
  },
  {
    icon: '🟠',
    title: 'Plinko',
    description: 'Drop balls between queues and see where they land.',
    route: '/plinko',
    category: 'Mini Game',
    buttonText: 'Play Plinko',
  },
]

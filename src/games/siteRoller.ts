/** Rules for the Site Roller: two dice decide where to go. */
export type Site = 'A' | 'B' | 'Mid'
export type Dice = [number, number]

// Each site has a 12 in 36 chance. Every other total means Mid.
const A_TOTALS = [2, 3, 5, 6]
const B_TOTALS = [4, 7, 10]

export const rollDie = () => Math.floor(Math.random() * 6) + 1

export function siteFor([first, second]: Dice): Site {
  const total = first + second
  if (A_TOTALS.includes(total)) return 'A'
  if (B_TOTALS.includes(total)) return 'B'
  return 'Mid'
}

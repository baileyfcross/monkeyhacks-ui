import type { SkinPrice, SkinPricesResponse } from '@/types/skinPrice'

export const wears = ['Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred']
export const kinds = ['Weapon skins', 'Knives & gloves', 'Stickers', 'Everything else'] as const

const WEAR_PATTERN = new RegExp(` \\((${wears.join('|')})\\)$`)
const PREFIX_PATTERN = /^(★ )?(StatTrak™ |Souvenir )?/
const LOAD_ERROR = 'Unable to load price data right now. Please try again shortly.'

export interface Skin extends SkinPrice {
  id: string
  title: string
  wear?: string
  weapon?: string
  kind: (typeof kinds)[number]
  /** Share below the usual price. Negative when it costs more than usual. */
  discount?: number
  searchText: string
}

export function toSkin(item: SkinPrice): Skin {
  const wear = item.name.match(WEAR_PATTERN)?.[1]
  const baseName = item.name.replace(WEAR_PATTERN, '')
  const title = item.version ? `${baseName} – ${item.version}` : baseName

  let kind: Skin['kind'] = 'Everything else'
  if (item.name.startsWith('★')) kind = 'Knives & gloves'
  else if (wear) kind = 'Weapon skins'
  else if (item.name.startsWith('Sticker')) kind = 'Stickers'

  return {
    ...item,
    id: `${item.name}|${item.version ?? ''}`,
    title,
    wear,
    // Only weapons, knives and gloves have a wear. Vanilla knives are the exception.
    weapon:
      wear || kind === 'Knives & gloves'
        ? baseName.split(' | ')[0]!.replace(PREFIX_PATTERN, '')
        : undefined,
    kind,
    discount: item.usual ? 1 - item.price / item.usual : undefined,
    searchText: `${title} ${wear ?? ''}`.toLowerCase(),
  }
}

/** Fetches every listed skin, or only the best deals when `top` is set. */
export async function fetchSkins(top?: number) {
  const response = await fetch(top ? `/api/prices?top=${top}` : '/api/prices')
  const payload = (await response.json().catch(() => null)) as SkinPricesResponse | null

  if (!response.ok || !payload) throw new Error(payload?.error ?? LOAD_ERROR)
  return { ...payload, items: payload.items.map(toSkin) }
}

const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const formatPrice = (price: number) => priceFormat.format(price)

export const skinUrl = (skin: SkinPrice) =>
  skin.page ? `https://skinport.com/item/${skin.page}` : undefined

export interface SkinPrice {
  name: string
  /** Tells apart items that share a name, such as Doppler phases. */
  version?: string
  price: number
  /** Typical recent sale price. Missing when too few have sold to tell. */
  usual?: number
  /** Sales in the last 30 days. */
  sold?: number
  quantity: number
  /** Item page on Skinport, relative to skinport.com/item/. */
  page?: string
  deal?: boolean
}

export interface SkinPricesResponse {
  items: SkinPrice[]
  updatedAt: string
  error?: string
}

export interface SkinPrice {
  marketHashName: string
  displayName: string
  weapon?: string
  wear?: string
  lowestPrice: number | null
  quantity?: number
  marketUrl?: string
  lastUpdated: string
}

export interface SkinPricesApiResponse {
  items: SkinPrice[]
  lastUpdated: string
  stale: boolean
  error?: string
}

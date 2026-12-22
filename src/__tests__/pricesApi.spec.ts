import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SkinPricesResponse } from '../types/skinPrice'

const require = createRequire(import.meta.url)
const modulePath = resolve(process.cwd(), 'api/prices/index.js')

const listing = (name: string, price: number, version: string | null = null, quantity = 3) => ({
  market_hash_name: name,
  version,
  min_price: price,
  quantity,
  item_page: 'https://skinport.com/item/some-skin',
})
const sales = (name: string, month: number[], week: number[], version: string | null = null) => ({
  market_hash_name: name,
  version,
  last_30_days: { median: month[0], volume: month[1] },
  last_7_days: { median: week[0], volume: week[1] },
})

const listings = [
  listing('Deal', 50),
  listing('Better deal', 20),
  listing('Pocket change', 0.5),
  listing('Rarely sold', 1),
  listing('Cheap', 0.1),
  listing('Sold out', 10, null, 0),
  listing('Doppler', 100, 'Phase 2'),
  listing('Doppler', 900, 'Ruby'),
]
const history = [
  sales('Deal', [100, 20], [80, 5]),
  sales('Better deal', [100, 20], [10, 1]),
  sales('Pocket change', [5, 20], [5, 10]),
  sales('Rarely sold', [100, 4], [100, 4]),
  sales('Cheap', [0.2, 50], [0.2, 20]),
  sales('Doppler', [105, 10], [0, 0], 'Phase 2'),
  sales('Doppler', [950, 10], [0, 0], 'Ruby'),
]

describe('prices API', () => {
  const fetchMock = vi.fn()
  let historyFails = false
  let everythingFails = false

  async function callApi(query = {}) {
    const context = { log: { error: vi.fn() }, res: { status: 0, body: {} } }
    await require(modulePath)(context, { query })
    return context.res as { status: number; body: SkinPricesResponse }
  }

  beforeEach(() => {
    historyFails = false
    everythingFails = false
    fetchMock.mockImplementation(async (url: string) => {
      const isHistory = url.includes('sales/history')
      if (everythingFails || (isHistory && historyFails)) return { ok: false, status: 500 }
      return { ok: true, json: async () => (isHistory ? history : listings) }
    })
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fetchMock)
    delete require.cache[require.resolve(modulePath)] // Clears the function's price cache.
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('only flags well-sold items that are clearly below their usual price', async () => {
    const { body } = await callApi()
    const deals = body.items.filter((item) => item.deal).map((item) => item.name)

    expect(deals).toEqual(['Deal', 'Better deal', 'Pocket change'])
    expect(body.items.find((item) => item.name === 'Deal')?.usual).toBe(80)
    expect(body.items.find((item) => item.name === 'Rarely sold')?.usual).toBeUndefined()
    expect(body.items.some((item) => item.name === 'Sold out')).toBe(false)
  })

  it('compares each Doppler phase with its own sales', async () => {
    const { body } = await callApi()
    const dopplers = body.items.filter((item) => item.name === 'Doppler')

    expect(dopplers.map((item) => [item.version, item.usual])).toEqual([
      ['Phase 2', 105],
      ['Ruby', 950],
    ])
  })

  it('returns only the best deals worth at least $1 when asked', async () => {
    const { body } = await callApi({ top: '1' })
    expect(body.items.map((item) => item.name)).toEqual(['Better deal'])
  })

  it('shares one refresh between simultaneous visitors and caches it', async () => {
    await Promise.all([callApi(), callApi()])
    await callApi()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('still returns prices when only the sales history fails', async () => {
    historyFails = true
    const { status, body } = await callApi()
    expect(status).toBe(200)
    expect(body.items).toHaveLength(7)
  })

  it('serves earlier prices when Skinport goes down', async () => {
    await callApi()
    vi.advanceTimersByTime(5 * 60 * 1000)
    everythingFails = true

    const { status, body } = await callApi()
    expect(status).toBe(200)
    expect(body.items).toHaveLength(7)
    expect(body.error).toContain('earlier prices')
  })

  it('returns a readable error and waits before retrying when nothing is cached', async () => {
    everythingFails = true
    const { status, body } = await callApi()
    expect(status).toBe(502)
    expect(body.error).toContain('Unable to load price data')

    await callApi()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    vi.advanceTimersByTime(60 * 1000)
    everythingFails = false
    expect((await callApi()).status).toBe(200)
  })
})

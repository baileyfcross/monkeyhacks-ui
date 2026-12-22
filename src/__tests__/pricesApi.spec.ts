import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const modulePath = resolve(process.cwd(), 'api/prices/index.js')

const skinportItems = [
  {
    market_hash_name: '★ StatTrak™ Karambit | Doppler (Factory New)',
    min_price: 900,
    quantity: 2,
  },
  { market_hash_name: 'Sticker | Crown (Foil)', min_price: null, quantity: 0 },
  { market_hash_name: '' },
]

async function callApi() {
  const context = { log: { error: vi.fn() }, res: { status: 0, body: {} as never } }
  await require(modulePath)(context)
  return context.res as {
    status: number
    body: { items: object[]; stale: boolean; error?: string }
  }
}

describe('prices API', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fetchMock)
    delete require.cache[require.resolve(modulePath)] // Clears the function's price cache.
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('parses names and only gives weapon skins a weapon', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => skinportItems })
    const { status, body } = await callApi()

    expect(status).toBe(200)
    expect(body.items).toHaveLength(2)
    expect(body.items[0]).toMatchObject({
      displayName: '★ StatTrak™ Karambit | Doppler',
      weapon: 'Karambit',
      wear: 'Factory New',
      lowestPrice: 900,
    })
    expect(body.items[1]).toMatchObject({ weapon: undefined, wear: undefined, lowestPrice: null })
  })

  it('caches prices and serves them as stale when Skinport fails', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => skinportItems })
    await callApi()
    expect((await callApi()).body.stale).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(5 * 60 * 1000)
    fetchMock.mockResolvedValue({ ok: false, status: 500 })
    const { status, body } = await callApi()
    expect(status).toBe(200)
    expect(body.stale).toBe(true)
    expect(body.items).toHaveLength(2)
  })

  it('returns a readable error when there is nothing cached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'))
    const { status, body } = await callApi()
    expect(status).toBe(502)
    expect(body.error).toContain('Unable to load price data')
  })
})

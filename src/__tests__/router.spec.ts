import { beforeEach, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
})

it.each([
  ['//', '/'],
  ['//plinko?x=1#top', '/plinko?x=1#top'],
  ['/market?view=all', '/market?view=all'],
])('opens %s as %s', async (address, expected) => {
  window.history.replaceState(null, '', window.location.origin + address)
  const { default: router } = await import('../router')

  const { pathname, search, hash } = window.location
  expect(pathname + search + hash).toBe(expected)
  expect(router.options.history.location).toBe(expected)
})

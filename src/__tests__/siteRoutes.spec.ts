import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import router from '../router'

const readPublicFile = (name: string) =>
  readFileSync(resolve(process.cwd(), 'public', name), 'utf8')
const appPaths = router.getRoutes().map((route) => route.path)

// Azure returns a 404 for any page missing from its config, so new routes must be added there too.
describe('hosting files match the router', () => {
  it('serves every app route and nothing else', () => {
    const config = JSON.parse(readPublicFile('staticwebapp.config.json'))
    const hostedPaths = config.routes.map((rule: { route: string }) => rule.route)

    expect(['/', ...hostedPaths].sort()).toEqual([...appPaths].sort())
    expect(config.navigationFallback).toBeUndefined()
  })

  it('lists every app route in the sitemap', () => {
    const urls = [...readPublicFile('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)]
    const sitemapPaths = urls.map((match) => new URL(match[1]!).pathname)

    expect(sitemapPaths.sort()).toEqual([...appPaths].sort())
  })
})

import { describe, expect, it } from 'vitest'
import { toSkin } from '../utils/skins'

const base = { price: 75, usual: 100, quantity: 1 }

describe('toSkin', () => {
  it('reads the weapon, wear and discount', () => {
    expect(toSkin({ ...base, name: 'StatTrak™ AK-47 | Redline (Field-Tested)' })).toMatchObject({
      title: 'StatTrak™ AK-47 | Redline',
      weapon: 'AK-47',
      wear: 'Field-Tested',
      kind: 'Weapon skins',
      discount: 0.25,
    })
  })

  it('gives each Doppler phase its own title and id', () => {
    const name = '★ Karambit | Doppler (Factory New)'
    const ruby = toSkin({ ...base, name, version: 'Ruby' })
    const phase = toSkin({ ...base, name, version: 'Phase 2' })

    expect(ruby).toMatchObject({
      title: '★ Karambit | Doppler – Ruby',
      weapon: 'Karambit',
      kind: 'Knives & gloves',
    })
    expect(ruby.id).not.toBe(phase.id)
  })

  it('handles vanilla knives, stickers and cases', () => {
    expect(toSkin({ ...base, name: '★ Bayonet' }).weapon).toBe('Bayonet')
    expect(toSkin({ ...base, name: 'Sticker | Crown (Foil)' })).toMatchObject({
      kind: 'Stickers',
      weapon: undefined,
    })
    expect(toSkin({ ...base, name: 'Kilowatt Case' }).kind).toBe('Everything else')
  })
})

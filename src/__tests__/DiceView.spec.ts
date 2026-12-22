import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DiceView from '../views/DiceView.vue'

const mountView = () => mount(DiceView, { global: { stubs: { RouterLink: true } } })

describe('DiceView', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('starts with two dice and no call', () => {
    const wrapper = mountView()
    expect(wrapper.findAll('.die')).toHaveLength(2)
    expect(wrapper.find('.result').text()).toBe('Ready to roll')
  })

  it.each([
    [1, 'Go to A site'],
    [2, 'Go to B site'],
    [3, 'Go to A site'],
    [4, 'Go to Mid'],
    [5, 'Go to B site'],
    [6, 'Go to Mid'],
  ])('calls the site when both dice land on %d', async (face, call) => {
    vi.spyOn(Math, 'random').mockReturnValue((face - 1) / 6 + 0.01)
    const wrapper = mountView()

    await wrapper.find('.roll-button').trigger('click')
    expect(wrapper.find('.result').text()).toBe('Rolling...')

    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.find('.result').text()).toBe(call)
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DiceObject from '../components/DiceObject.vue'

describe('DiceObject', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('starts on 1', () => {
    expect(mount(DiceObject).find('.die-value').text()).toBe('1')
  })

  it.each([
    [0, 1],
    [0.999, 6],
  ])('maps random value %d to face %d', async (random, face) => {
    vi.spyOn(Math, 'random').mockReturnValue(random)
    const wrapper = mount(DiceObject)

    await wrapper.trigger('click')
    expect(wrapper.vm.isRolling).toBe(true)

    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.vm.isRolling).toBe(false)
    expect(wrapper.find('.die-value').text()).toBe(String(face))
  })

  it('restarts the roll when clicked again', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0) // Rolls last 800ms.
    const wrapper = mount(DiceObject)

    await wrapper.trigger('click')
    await vi.advanceTimersByTimeAsync(500)
    await wrapper.trigger('click')
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.vm.isRolling).toBe(true)

    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.vm.isRolling).toBe(false)
  })

  it('stops its timers when removed', async () => {
    const wrapper = mount(DiceObject)
    await wrapper.trigger('click')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

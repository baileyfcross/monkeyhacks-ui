import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import MissionControl from '../components/MissionControl.vue'

// Stands in for a browser without 3D support.
vi.mock('@/scene/missionControl', () => ({
  createMissionControl() {
    throw new Error('WebGL is not available')
  },
}))

describe('MissionControl without 3D support', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  async function mountControl() {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:page(.*)*', component: { template: '<div />' } }],
    })
    const wrapper = mount(MissionControl, { global: { plugins: [router] } })
    await vi.dynamicImportSettled()
    await flushPromises()
    return { wrapper, router }
  }

  it('explains the problem and still opens the tools', async () => {
    const { wrapper, router } = await mountControl()
    expect(wrapper.get('[role=status]').text()).toContain('Use the tools below')

    await wrapper.get('[aria-label="Aim Duel"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/aim-duel')
  })

  it('still picks a site after the dice stop', async () => {
    const { wrapper } = await mountControl()
    vi.useFakeTimers()

    await wrapper.get('button').trigger('click')
    expect(wrapper.get('[role=status]').text()).toContain('let me check')

    await vi.advanceTimersByTimeAsync(900)
    expect(wrapper.get('[role=status]').text()).toMatch(/going A|Everybody B|Mid\./)
  })
})

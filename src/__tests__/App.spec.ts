import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'

async function mountAt(path: string) {
  const component = { template: '<main />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component },
      { path: '/plinko', component, meta: { tool: 'plinko' } },
    ],
  })
  await router.push(path)
  return mount(App, { global: { plugins: [router] } })
}

describe('App', () => {
  it('shows tools on a monitor with a way back', async () => {
    const wrapper = await mountAt('/plinko')
    expect(wrapper.get('nav a').attributes('href')).toBe('/')
  })

  it('shows the home page without a monitor frame', async () => {
    const wrapper = await mountAt('/')
    expect(wrapper.find('.on-monitor').exists()).toBe(false)
    expect(wrapper.find('nav').exists()).toBe(false)
  })
})

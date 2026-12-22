import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

// New pages also need an entry in public/staticwebapp.config.json and public/sitemap.xml.
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/diceGame',
      name: 'dice',
      component: () => import('@/views/DiceView.vue'),
      meta: { title: 'CS Site Roller' },
    },
    {
      path: '/plinko',
      name: 'plinko',
      component: () => import('@/views/PlinkoView.vue'),
      meta: { title: 'Plinko' },
    },
    {
      path: '/aim-duel',
      name: 'aim-duel',
      component: () => import('@/views/AimDuelView.vue'),
      meta: { title: 'Aim Duel' },
    },
    {
      path: '/market',
      name: 'market',
      component: () => import('@/views/MarketView.vue'),
      meta: { title: 'CS2 Skin Deals & Prices' },
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    // Switching tabs within a page only changes the query, so keep the scroll position.
    if (to.path === from.path) return false
    return savedPosition ?? { top: 0 }
  },
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | MonkeyHacks` : 'MonkeyHacks'
})

export default router

import { createRouter, createWebHistory } from 'vue-router';
import { layouts } from './layouts/index';
import HomePage from './pages/Home.page.vue';
import NotFound from './pages/404.page.vue';
import { tools } from './tools';
import { config } from './config';
import { routes as demoRoutes } from './ui/demo/demo.routes';
import { isPublicPath, visitor } from './utils/dk-account';

const toolsRoutes = tools.map(({ path, name, component, ...config }) => ({
  path,
  name,
  component,
  meta: { isTool: true, layout: layouts.toolLayout, name, ...config },
}));
const toolsRedirectRoutes = tools
  .filter(({ redirectFrom }) => redirectFrom && redirectFrom.length > 0)
  .flatMap(
    ({ path, redirectFrom }) => redirectFrom?.map(redirectSource => ({ path: redirectSource, redirect: path })) ?? [],
  );

const router = createRouter({
  history: createWebHistory(config.app.baseUrl),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomePage,
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('./pages/About.vue'),
    },
    {
      path: '/company/:section?',
      name: 'company',
      component: () => import('./pages/Company.page.vue'),
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('./pages/Admin.page.vue'),
    },
    {
      path: '/markets',
      name: 'markets',
      component: () => import('./pages/Markets.page.vue'),
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('./pages/Profile.page.vue'),
    },
    {
      path: '/casino',
      name: 'casino',
      component: () => import('./pages/Casino.page.vue'),
    },
    {
      path: '/learn',
      name: 'learn',
      component: () => import('./pages/Learn.page.vue'),
    },
    {
      path: '/status',
      name: 'status',
      component: () => import('./pages/Status.page.vue'),
    },
    {
      path: '/sports',
      name: 'sports',
      component: () => import('./pages/Sports.page.vue'),
    },
    ...toolsRoutes,
    ...toolsRedirectRoutes,
    ...(config.app.env === 'development' ? demoRoutes : []),
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
  ],
});

// A visitor (no account) only browses the public pages in the app; any other page is a full load,
// so the server answers it (with the sign-in page)
router.beforeEach((to) => {
  if (visitor.value && !isPublicPath(to.path)) {
    window.location.href = to.fullPath;
    return false;
  }
  return true;
});

// Dekrozo's own page counter (worker/stats.js): only the page path and, once, the site the visit came from.
// No cookie and nothing personal; skipped when the browser asks not to be tracked.
let firstHit = true;
router.afterEach((to) => {
  if (!import.meta.env.PROD || navigator.doNotTrack === '1' || typeof navigator.sendBeacon !== 'function') {
    return;
  }
  const r = firstHit ? document.referrer : '';
  firstHit = false;
  try {
    navigator.sendBeacon('/api/hit', JSON.stringify({ p: to.path, r }));
  }
  catch {}
});

export default router;

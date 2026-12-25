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

// The page content scrolls inside the layout's own box (not the window), so the router's default scroll handling
// does nothing: a new page used to open at the scroll position of the previous one, often at its very bottom.
// Here: a new page opens at the top; Back/Forward return to where that page was left.
const contentBox = () => document.querySelector<HTMLElement>('.n-layout.content > .n-layout-scroll-container');
const scrollPos = new Map<number, number>();
const historyPos = () => (typeof window.history.state?.position === 'number' ? window.history.state.position as number : -1);
// the history entry being shown; on Back the browser switches history.state before the router runs, so it is tracked here
let shownPos = historyPos();

const router = createRouter({
  history: createWebHistory(config.app.baseUrl),
  scrollBehavior(to, from, savedPosition) {
    if (to.hash && to.path === from.path) {
      return { el: to.hash, behavior: 'smooth' };
    }
    // same page, only the query changed (tabs inside a page): stay where you are
    if (to.path === from.path && !savedPosition) {
      return false;
    }
    const top = savedPosition ? (scrollPos.get(historyPos()) ?? 0) : 0;
    const apply = () => {
      contentBox()?.scrollTo({ top });
      window.scrollTo({ top });
    };
    apply();
    // pages load their content after the route changes: try again once it is there, so Back lands in the right place
    if (top > 0) {
      setTimeout(apply, 350);
      setTimeout(apply, 900);
    }
    return false;
  },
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
  const box = contentBox();
  if (box) {
    scrollPos.set(shownPos, box.scrollTop);
  }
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
  shownPos = historyPos();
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

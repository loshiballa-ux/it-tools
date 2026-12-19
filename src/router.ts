import { createRouter, createWebHistory } from 'vue-router';
import { layouts } from './layouts/index';
import HomePage from './pages/Home.page.vue';
import NotFound from './pages/404.page.vue';
import { tools } from './tools';
import { config } from './config';
import { routes as demoRoutes } from './ui/demo/demo.routes';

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

export default router;

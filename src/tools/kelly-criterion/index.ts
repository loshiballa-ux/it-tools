import { Math } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Smart stake (Kelly + simulator)',
  path: '/kelly-criterion',
  description: 'Stake sizes for the scanner\'s value bets from your virtual bankroll, and a 1,000-path simulator that shows what full, half and quarter Kelly really do.',
  keywords: ['kelly', 'stake', 'bankroll', 'simulator', 'monte carlo', 'kapital', 'vlera'],
  component: () => import('./kelly-criterion.tool.vue'),
  icon: Math,
  createdAt: new Date('2026-12-18'),
});

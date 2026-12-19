import { Adjustments } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Bankroll coach',
  path: '/bankroll-manager',
  description: 'Reads your virtual tickets automatically: drawdown, unit size, losing streaks and a risk-of-ruin simulator with clear advice.',
  keywords: ['bankroll', 'unit', 'stake', 'drawdown', 'risk of ruin', 'losing streak', 'kapital', 'njesi'],
  component: () => import('./bankroll-manager.tool.vue'),
  icon: Adjustments,
  createdAt: new Date('2026-12-18'),
});

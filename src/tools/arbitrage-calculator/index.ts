import { ArrowsLeftRight } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Arbitrage scanner',
  path: '/arbitrage-calculator',
  description: 'Scans the best prices of up to 15 bookmakers per match for sure-bets and splits your stake automatically.',
  keywords: ['arbitrage', 'surebet', 'arb', 'scanner', 'odds comparison', 'arbitrazh', 'bookmaker'],
  component: () => import('./arbitrage-calculator.tool.vue'),
  icon: ArrowsLeftRight,
  createdAt: new Date('2026-12-18'),
});

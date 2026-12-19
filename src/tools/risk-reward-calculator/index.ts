import { ArrowsLeftRight } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Risk / Reward (Trading)',
  path: '/risk-reward-calculator',
  description: 'Calculate position size, risk and the risk/reward ratio before entering a trade.',
  keywords: ['trading', 'risk', 'reward', 'position', 'stop', 'target', 'forex', 'crypto', 'stocks'],
  component: () => import('./risk-reward-calculator.tool.vue'),
  icon: ArrowsLeftRight,
  createdAt: new Date('2026-12-13'),
});

import { Certificate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Value bet finder (AI)',
  path: '/value-bet-calculator',
  description: 'Scans every upcoming match automatically and finds prices above the fair, margin-free probability, with AI explanations.',
  keywords: ['value', 'ev', 'expected value', 'scanner', 'ai', 'fair odds', 'vlera', 'finder'],
  component: () => import('./value-bet-calculator.tool.vue'),
  icon: Certificate,
  createdAt: new Date('2026-12-18'),
});

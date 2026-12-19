import { Percentage } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Odds converter',
  path: '/odds-converter',
  description: 'Convert odds between decimal, fractional and American formats, and see the implied probability and the bookmaker margin.',
  keywords: ['odds', 'kuota', 'decimal', 'american', 'fractional', 'betting', 'probability', 'margin', 'overround'],
  component: () => import('./odds-converter.tool.vue'),
  icon: Percentage,
  createdAt: new Date('2026-12-13'),
});

import { FileInvoice } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Compound interest',
  path: '/compound-interest',
  description: 'See how your capital grows with compound interest and monthly contributions, with a year-by-year chart.',
  keywords: ['interest', 'compound', 'invest', 'savings', 'interes', 'kursim', 'investim'],
  component: () => import('./compound-interest.tool.vue'),
  icon: FileInvoice,
  createdAt: new Date('2026-12-13'),
});

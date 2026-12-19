import { FileInvoice } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Bet & trade journal',
  path: '/bet-journal',
  description: 'Log every bet or trade and see profit, ROI, hit rate and drawdown. Saved in your account.',
  keywords: ['journal', 'bet', 'trade', 'roi', 'profit', 'ditar', 'yield', 'bankroll'],
  component: () => import('./bet-journal.tool.vue'),
  icon: FileInvoice,
  createdAt: new Date('2026-12-14'),
});

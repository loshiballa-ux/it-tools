import { ArrowsShuffle } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Wheel of names',
  path: '/wheel-of-names',
  description: 'Type names or options, spin the wheel and pick a completely random winner.',
  keywords: ['wheel', 'random', 'picker', 'giveaway', 'raffle', 'rrota', 'fitues'],
  component: () => import('./wheel-of-names.tool.vue'),
  icon: ArrowsShuffle,
  createdAt: new Date('2026-12-13'),
});

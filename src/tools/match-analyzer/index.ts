import { ChartBar } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Match analyzer (AI)',
  path: '/match-analyzer',
  description: 'Pick any upcoming match: fair probabilities, model, expected goals, score heatmap, every bookmaker\'s price and an AI analysis.',
  keywords: ['match', 'analysis', 'ai', 'prediction', 'xg', 'correct score', 'odds comparison', 'analize', 'ndeshje'],
  component: () => import('./match-analyzer.tool.vue'),
  icon: ChartBar,
  createdAt: new Date('2026-12-18'),
});

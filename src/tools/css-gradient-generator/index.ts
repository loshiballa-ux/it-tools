import { Artboard } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'CSS gradient generator',
  path: '/css-gradient-generator',
  description: 'Create beautiful gradients (linear, radial, conic) with a live preview and ready-to-use CSS.',
  keywords: ['css', 'gradient', 'linear', 'radial', 'conic', 'background', 'color'],
  component: () => import('./css-gradient-generator.tool.vue'),
  icon: Artboard,
  createdAt: new Date('2026-12-13'),
});

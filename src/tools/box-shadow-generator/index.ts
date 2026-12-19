import { Adjustments } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Box shadow generator',
  path: '/box-shadow-generator',
  description: 'Adjust an element shadow with sliders and get the CSS code instantly.',
  keywords: ['css', 'shadow', 'box-shadow', 'design', 'hije'],
  component: () => import('./box-shadow-generator.tool.vue'),
  icon: Adjustments,
  createdAt: new Date('2026-12-13'),
});

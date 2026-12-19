import { Palette } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Color palette generator',
  path: '/color-palette-generator',
  description: 'Create harmonious palettes from a base color: complementary, analogous, triadic and more.',
  keywords: ['color', 'palette', 'harmony', 'triadic', 'analogous', 'complementary', 'ngjyra'],
  component: () => import('./color-palette-generator.tool.vue'),
  icon: Palette,
  createdAt: new Date('2026-12-13'),
});

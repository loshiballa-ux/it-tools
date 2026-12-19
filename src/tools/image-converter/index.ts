import { Artboard } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Image converter & resizer',
  path: '/image-converter',
  description: 'Resize images and convert between JPG, PNG and WebP. Also removes hidden metadata (EXIF).',
  keywords: ['image', 'resize', 'convert', 'jpg', 'png', 'webp', 'exif', 'imazh', 'foto'],
  component: () => import('./image-converter.tool.vue'),
  icon: Artboard,
  createdAt: new Date('2026-12-14'),
});

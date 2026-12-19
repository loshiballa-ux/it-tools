import { Camera } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Image compressor',
  path: '/image-compressor',
  description: 'Reduce photo size right in the browser: change quality, dimensions and format, without uploading anywhere.',
  keywords: ['image', 'compress', 'resize', 'webp', 'jpeg', 'png', 'photo', 'foto'],
  component: () => import('./image-compressor.tool.vue'),
  icon: Camera,
  createdAt: new Date('2026-12-13'),
});

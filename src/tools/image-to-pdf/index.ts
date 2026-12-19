import { FileText } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Images to PDF',
  path: '/image-to-pdf',
  description: 'Combine several photos into one PDF, in the order you choose. Works fully in your browser.',
  keywords: ['pdf', 'image', 'photo', 'combine', 'merge', 'scan', 'foto', 'bashko'],
  component: () => import('./image-to-pdf.tool.vue'),
  icon: FileText,
  createdAt: new Date('2026-12-14'),
});

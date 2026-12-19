import { Braces } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'JSON to TypeScript',
  path: '/json-to-typescript',
  description: 'Paste a JSON and instantly get TypeScript interfaces, with optional fields and nested objects.',
  keywords: ['json', 'typescript', 'interface', 'types', 'ts', 'generator'],
  component: () => import('./json-to-typescript.tool.vue'),
  icon: Braces,
  createdAt: new Date('2026-12-13'),
});
